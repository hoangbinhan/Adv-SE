import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, BarChart3, Copy, Dice5, Eye, Lock, Plus, Rocket, Save, Scale, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, errorMessage } from '@/api/client';
import { curriculumLookup, useCurriculum } from '@/api/hooks';
import type { ExamDetail, Question } from '@/api/types';
import { Alert } from '@/components/ui/alert';
import { LevelBadge, StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmDialog, Dialog } from '@/components/ui/dialog';
import { Checkbox, Field, Input, Select } from '@/components/ui/input';
import { Empty, Spinner } from '@/components/ui/misc';
import { formatScore, fromLocalInput, toLocalInput } from '@/lib/format';
import { useToast } from '@/lib/toast';
import { cn } from '@/lib/utils';
import { QuestionPickerDialog, RandomPickDialog } from './PickerDialogs';

interface Row {
  questionId: string;
  points: number;
  content: string | null;
  levelId: string | null;
  missing?: boolean;
}

const cents = (n: number) => Math.round(n * 100);

export function ExamEditorPage() {
  const { id = '' } = useParams();
  const qc = useQueryClient();
  const toast = useToast();
  const nav = useNavigate();
  const exam = useQuery({ queryKey: ['exam', id], queryFn: () => api<ExamDetail>(`/exams/${id}`), refetchInterval: 15_000 });
  const setData = (d: ExamDetail) => {
    qc.setQueryData(['exam', id], d);
    qc.invalidateQueries({ queryKey: ['exams'] });
  };
  const [dialog, setDialog] = useState<null | 'pick' | 'random' | 'preview' | 'close' | 'publish-results' | 'delete'>(null);

  const act = useMutation({
    mutationFn: ({ path, method = 'POST', body }: { path: string; method?: string; body?: unknown }) => api<ExamDetail>(`/exams/${id}${path}`, { method, body }),
    onError: (e) => toast(errorMessage(e), 'error'),
  });

  if (exam.isLoading) return <Spinner />;
  if (!exam.data) return <Alert kind="error">Không tìm thấy đề</Alert>;
  const d = exam.data;
  const draft = d.status === 'DRAFT';

  const run = (path: string, ok: string, after?: (r: ExamDetail) => void, method?: string, body?: unknown) =>
    act.mutate({ path, method, body }, {
      onSuccess: (r) => {
        if (r && 'questions' in r) setData(r);
        else qc.invalidateQueries({ queryKey: ['exam', id] });
        toast(ok);
        after?.(r);
      },
    });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <Link to="/teacher/exams" className="text-sm text-indigo-700 hover:underline">← Đề của tôi</Link>
          <h1 className="mt-1 flex flex-wrap items-center gap-2 text-xl font-semibold">
            {d.title} <StatusBadge status={d.status} />
          </h1>
          {d.code && (
            <div className="mt-2 flex items-center gap-2">
              <span className="text-sm text-slate-600">Mã vào thi:</span>
              <span className="rounded bg-slate-900 px-3 py-1 font-mono text-lg tracking-widest text-white">{d.code}</span>
              <Button size="sm" variant="outline" onClick={() => navigator.clipboard?.writeText(d.code!).then(() => toast('Đã sao chép mã'))}>
                <Copy className="h-4 w-4" /> Sao chép
              </Button>
            </div>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setDialog('preview')} disabled={!d.questions.length}>
            <Eye className="h-4 w-4" /> Xem trước
          </Button>
          {draft && (
            <Button onClick={() => run('/publish', 'Đã xuất bản đề')} loading={act.isPending && act.variables?.path === '/publish'}>
              <Rocket className="h-4 w-4" /> Xuất bản
            </Button>
          )}
          {(d.status === 'SCHEDULED' || d.status === 'OPEN') && (
            <Button variant="destructive" onClick={() => setDialog('close')}>
              <Lock className="h-4 w-4" /> Đóng bài
            </Button>
          )}
          {d.status === 'CLOSED' && (
            <Button variant="success" onClick={() => setDialog('publish-results')}>Công bố kết quả</Button>
          )}
          {!draft && (
            <Button variant="outline" onClick={() => nav(`/teacher/exams/${id}/results`)}>
              <BarChart3 className="h-4 w-4" /> Kết quả
            </Button>
          )}
          <Button variant="outline" onClick={() => act.mutate({ path: '/duplicate' }, { onSuccess: (r) => { toast('Đã tạo bản sao'); nav(`/teacher/exams/${r.id}`); } })}>
            <Copy className="h-4 w-4" /> Nhân bản
          </Button>
          {draft && d.attemptCount === 0 ? (
            <Button variant="ghost" className="text-red-600" onClick={() => setDialog('delete')}>
              <Trash2 className="h-4 w-4" /> Xóa
            </Button>
          ) : (
            d.status !== 'OPEN' && (
              <Button variant="ghost" onClick={() => run('/archive', d.archived ? 'Đã bỏ lưu trữ' : 'Đã lưu trữ đề', undefined, 'POST', { archived: !d.archived })}>
                {d.archived ? 'Bỏ lưu trữ' : 'Lưu trữ'}
              </Button>
            )
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
        <SettingsCard exam={d} onSaved={setData} />
        <QuestionsCard exam={d} onSaved={setData} openPicker={() => setDialog('pick')} openRandom={() => setDialog('random')} />
      </div>

      <RandomPickDialog open={dialog === 'random'} onClose={() => setDialog(null)} examId={id} onDone={(r) => { setData(r); toast(`Đề có ${r.questions.length} câu`); }} />
      <PreviewDialog open={dialog === 'preview'} onClose={() => setDialog(null)} examId={id} />
      <CloseDialog open={dialog === 'close'} onClose={() => setDialog(null)} examId={id} onDone={() => { qc.invalidateQueries({ queryKey: ['exam', id] }); setDialog(null); }} />
      <ConfirmDialog
        open={dialog === 'publish-results'}
        title="Công bố kết quả?"
        confirmLabel="Công bố"
        loading={act.isPending}
        onClose={() => setDialog(null)}
        onConfirm={() => run('/publish-results', 'Đã công bố kết quả', () => setDialog(null))}
      >
        Học sinh sẽ thấy điểm{d.showAnswers ? ' và đáp án đúng' : ''}. Không thể hoàn tác.
      </ConfirmDialog>
      <ConfirmDialog
        open={dialog === 'delete'}
        title="Xóa đề?"
        confirmLabel="Xóa đề"
        destructive
        onClose={() => setDialog(null)}
        onConfirm={() => act.mutate({ path: '', method: 'DELETE' }, { onSuccess: () => { toast('Đã xóa đề'); qc.invalidateQueries({ queryKey: ['exams'] }); nav('/teacher/exams'); } })}
      >
        Đề nháp sẽ bị xóa hẳn.
      </ConfirmDialog>
      {draft && (
        <PickerHost open={dialog === 'pick'} onClose={() => setDialog(null)} exam={d} onSaved={setData} />
      )}
    </div>
  );
}

function SettingsCard({ exam, onSaved }: { exam: ExamDetail; onSaved: (d: ExamDetail) => void }) {
  const toast = useToast();
  const draft = exam.status === 'DRAFT';
  const locked = exam.status === 'CLOSED' || exam.status === 'PUBLISHED';
  const initial = useMemo(
    () => ({
      title: exam.title,
      type: exam.type,
      durationMinutes: exam.durationMinutes,
      openAt: toLocalInput(exam.openAt),
      closeAt: toLocalInput(exam.closeAt),
      maxAttempts: exam.maxAttempts,
      scoringMethod: exam.scoringMethod,
      roundingStep: exam.roundingStep,
      shuffleQuestions: exam.shuffleQuestions,
      shuffleOptions: exam.shuffleOptions,
      showAnswers: exam.showAnswers,
      showScoreImmediately: exam.showScoreImmediately,
      antiCheat: exam.antiCheat,
      antiCheatAction: exam.antiCheatAction,
    }),
    [exam],
  );
  const [s, setS] = useState(initial);
  const [errors, setErrors] = useState<string[]>([]);
  useEffect(() => setS(initial), [initial]);
  const save = useMutation({
    mutationFn: () => {
      const body = draft
        ? { ...s, openAt: fromLocalInput(s.openAt), closeAt: fromLocalInput(s.closeAt) }
        : { title: s.title, closeAt: fromLocalInput(s.closeAt) ?? undefined };
      return api(`/exams/${exam.id}`, { method: 'PATCH', body });
    },
    onSuccess: async () => {
      onSaved(await api<ExamDetail>(`/exams/${exam.id}`));
      toast('Đã lưu cài đặt');
    },
    onError: (e: unknown) => setErrors((e as { details?: { errors?: string[] } }).details?.errors ?? [errorMessage(e)]),
  });
  const isExam = s.type === 'EXAM';
  return (
    <Card>
      <CardHeader>
        <CardTitle>Cài đặt</CardTitle>
        {!draft && !locked && <p className="text-xs text-slate-500">Đề đã xuất bản: chỉ sửa tiêu đề và lùi giờ đóng (hạn chót).</p>}
      </CardHeader>
      <CardContent>
        <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); setErrors([]); save.mutate(); }}>
          {errors.length > 0 && <Alert kind="error"><ul className="list-disc pl-4">{errors.map((x) => <li key={x}>{x}</li>)}</ul></Alert>}
          <Field label="Tiêu đề"><Input value={s.title} disabled={locked} onChange={(e) => setS({ ...s, title: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Loại">
              <Select value={s.type} disabled={!draft} onChange={(e) => setS(e.target.value === 'EXAM'
                ? { ...s, type: 'EXAM', antiCheat: true, maxAttempts: 1 }
                : { ...s, type: 'QUIZ', openAt: '', maxAttempts: null, showScoreImmediately: true })}>
                <option value="QUIZ">Bài tập</option>
                <option value="EXAM">Bài kiểm tra</option>
              </Select>
            </Field>
            <Field label="Thời lượng (phút)"><Input type="number" min={1} max={600} disabled={!draft} value={s.durationMinutes} onChange={(e) => setS({ ...s, durationMinutes: Number(e.target.value) })} /></Field>
          </div>
          {isExam ? (
            <Field label="Giờ mở"><Input type="datetime-local" disabled={!draft} value={s.openAt} onChange={(e) => setS({ ...s, openAt: e.target.value })} /></Field>
          ) : (
            <p className="rounded-lg bg-indigo-50 px-3 py-2 text-xs text-indigo-800">Bài tập mở ngay khi xuất bản, không cần giờ mở.</p>
          )}
          <Field label={isExam ? 'Giờ đóng' : 'Hạn chót (không bắt buộc)'} hint="Giờ Việt Nam (UTC+7)"><Input type="datetime-local" disabled={locked} value={s.closeAt} onChange={(e) => setS({ ...s, closeAt: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Số lần làm" hint={isExam ? 'Bài kiểm tra chỉ 1 lần' : 'Từ 1 đến 20'}>
              <Input type="number" min={1} max={20} disabled={!draft || isExam || s.maxAttempts === null} value={isExam ? 1 : (s.maxAttempts ?? '')} placeholder="Không giới hạn" onChange={(e) => setS({ ...s, maxAttempts: Number(e.target.value) })} />
            </Field>
            <Field label="Cách tính điểm">
              <Select disabled={!draft || isExam} value={s.scoringMethod} onChange={(e) => setS({ ...s, scoringMethod: e.target.value as typeof s.scoringMethod })}>
                <option value="HIGHEST">Lần cao nhất</option>
                <option value="LATEST">Lần cuối</option>
                <option value="AVERAGE">Trung bình</option>
              </Select>
            </Field>
          </div>
          {!isExam && <Checkbox label="Không giới hạn số lần làm" disabled={!draft} checked={s.maxAttempts === null} onChange={(v) => setS({ ...s, maxAttempts: v ? null : 3 })} />}
          <Field label="Làm tròn điểm">
            <Select disabled={!draft} value={String(s.roundingStep)} onChange={(e) => setS({ ...s, roundingStep: Number(e.target.value) })}>
              <option value="0.1">0,1</option>
              <option value="0.25">0,25</option>
              <option value="0.5">0,5</option>
            </Select>
          </Field>
          <div className="grid grid-cols-1 gap-0 sm:grid-cols-2 lg:grid-cols-1">
            <Checkbox label="Trộn thứ tự câu" disabled={!draft} checked={s.shuffleQuestions} onChange={(v) => setS({ ...s, shuffleQuestions: v })} />
            <Checkbox label="Trộn phương án" disabled={!draft} checked={s.shuffleOptions} onChange={(v) => setS({ ...s, shuffleOptions: v })} />
            <Checkbox label="Cho xem đáp án đúng sau khi có kết quả" disabled={!draft} checked={s.showAnswers} onChange={(v) => setS({ ...s, showAnswers: v })} />
            {!isExam && <Checkbox label="Hiện điểm ngay sau khi nộp" disabled={!draft} checked={s.showScoreImmediately} onChange={(v) => setS({ ...s, showScoreImmediately: v })} />}
            <Checkbox label="Chống gian lận (theo dõi rời màn hình, chặn sao chép)" disabled={!draft} checked={s.antiCheat} onChange={(v) => setS({ ...s, antiCheat: v })} />
          </div>
          {s.antiCheat && (
            <Field label="Khi rời màn hình quá 3 lần">
              <Select disabled={!draft} value={s.antiCheatAction} onChange={(e) => setS({ ...s, antiCheatAction: e.target.value as typeof s.antiCheatAction })}>
                <option value="AUTO_SUBMIT">Tự động nộp bài</option>
                <option value="LOG_ONLY">Chỉ ghi nhận</option>
              </Select>
            </Field>
          )}
          {!locked && (
            <Button type="submit" className="self-start" loading={save.isPending}>
              <Save className="h-4 w-4" /> Lưu cài đặt
            </Button>
          )}
        </form>
      </CardContent>
    </Card>
  );
}

function toRows(d: ExamDetail): Row[] {
  return d.questions.map((q) => ({ questionId: q.questionId, points: q.points, content: q.content, levelId: q.levelId, missing: q.missing }));
}

function QuestionsCard({ exam, onSaved, openPicker, openRandom }: { exam: ExamDetail; onSaved: (d: ExamDetail) => void; openPicker: () => void; openRandom: () => void }) {
  const toast = useToast();
  const { data: cur } = useCurriculum();
  const lk = curriculumLookup(cur);
  const draft = exam.status === 'DRAFT';
  const [rows, setRows] = useState<Row[]>(toRows(exam));
  useEffect(() => setRows(toRows(exam)), [exam]);
  const dirty = JSON.stringify(rows.map((r) => [r.questionId, r.points])) !== JSON.stringify(exam.questions.map((q) => [q.questionId, q.points]));
  const total = rows.reduce((s, r) => s + cents(r.points || 0), 0) / 100;
  const save = useMutation({
    mutationFn: () => api<ExamDetail>(`/exams/${exam.id}/questions`, { method: 'PUT', body: { items: rows.map((r) => ({ questionId: r.questionId, points: Number(r.points) })) } }),
    onSuccess: (d) => { onSaved(d); toast('Đã lưu danh sách câu hỏi'); },
    onError: (e) => toast(errorMessage(e), 'error'),
  });
  const split = useMutation({
    mutationFn: async () => {
      if (dirty) await save.mutateAsync();
      return api<ExamDetail>(`/exams/${exam.id}/split-points`, { method: 'POST' });
    },
    onSuccess: (d) => { onSaved(d); toast('Đã chia đều 10 điểm'); },
    onError: (e) => toast(errorMessage(e), 'error'),
  });
  const move = (i: number, by: number) => {
    const next = [...rows];
    const [r] = next.splice(i, 1);
    next.splice(i + by, 0, r);
    setRows(next);
  };
  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
        <div>
          <CardTitle>Câu hỏi ({rows.length})</CardTitle>
          <p className={cn('text-sm', cents(total) === 1000 ? 'text-green-700' : 'text-red-600')}>
            Tổng điểm: {formatScore(total)} / 10
          </p>
        </div>
        {draft && (
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={openPicker}><Plus className="h-4 w-4" /> Chọn từ ngân hàng</Button>
            <Button size="sm" variant="outline" onClick={openRandom}><Dice5 className="h-4 w-4" /> Bốc ngẫu nhiên</Button>
            <Button size="sm" variant="outline" disabled={!rows.length} loading={split.isPending} onClick={() => split.mutate()}><Scale className="h-4 w-4" /> Chia đều 10 điểm</Button>
          </div>
        )}
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        {!rows.length ? (
          <Empty>Đề chưa có câu hỏi</Empty>
        ) : (
          rows.map((r, i) => (
            <div key={r.questionId} className={cn('flex gap-3 rounded-xl border p-3 transition-colors', r.missing ? 'border-rose-300 bg-rose-50' : 'border-slate-200/80 hover:border-indigo-200 hover:bg-indigo-50/30')}>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-sm font-semibold text-slate-600">{i + 1}</span>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-sm">{r.missing ? 'Câu hỏi không còn trong ngân hàng' : r.content}</p>
                {r.levelId && <div className="mt-1"><LevelBadge levelId={r.levelId} name={lk.levels.get(r.levelId)} /></div>}
              </div>
              <div className="flex shrink-0 items-start gap-1">
                <Input
                  aria-label={`Điểm câu ${i + 1}`}
                  type="number"
                  step="0.01"
                  min={0.01}
                  className="h-9 w-20"
                  disabled={!draft}
                  value={r.points}
                  onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, points: Number(e.target.value) } : x)))}
                />
                {draft && (
                  <>
                    <Button size="icon" variant="ghost" className="h-9 w-9 min-h-9" aria-label="Lên" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp className="h-4 w-4" /></Button>
                    <Button size="icon" variant="ghost" className="h-9 w-9 min-h-9" aria-label="Xuống" disabled={i === rows.length - 1} onClick={() => move(i, 1)}><ArrowDown className="h-4 w-4" /></Button>
                    <Button size="icon" variant="ghost" className="h-9 w-9 min-h-9 text-red-600" aria-label="Gỡ câu" onClick={() => setRows(rows.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></Button>
                  </>
                )}
              </div>
            </div>
          ))
        )}
        {draft && dirty && (
          <div className="sticky bottom-2 flex items-center justify-between gap-2 rounded-md border border-amber-200 bg-amber-50 p-2 text-sm">
            <span>Danh sách câu hỏi có thay đổi chưa lưu</span>
            <Button size="sm" loading={save.isPending} onClick={() => save.mutate()}><Save className="h-4 w-4" /> Lưu</Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/** Adds picked questions at the end of the list and saves at once. */
function PickerHost({ open, onClose, exam, onSaved }: { open: boolean; onClose: () => void; exam: ExamDetail; onSaved: (d: ExamDetail) => void }) {
  const toast = useToast();
  const add = useMutation({
    mutationFn: (qs: Question[]) =>
      api<ExamDetail>(`/exams/${exam.id}/questions`, {
        method: 'PUT',
        body: { items: [...exam.questions.map((q) => ({ questionId: q.questionId, points: q.points })), ...qs.map((q) => ({ questionId: q.id, points: 1 }))] },
      }),
    onSuccess: (d, qs) => { onSaved(d); toast(`Đã thêm ${qs.length} câu (1 điểm mỗi câu, có thể chia đều lại)`); },
    onError: (e) => toast(errorMessage(e), 'error'),
  });
  return <QuestionPickerDialog open={open} onClose={onClose} existing={new Set(exam.questions.map((q) => q.questionId))} onAdd={(qs) => add.mutate(qs)} />;
}

interface Preview {
  title: string;
  durationMinutes: number;
  questions: { number: number; id: string; type: string; content: string; points: number; options: { id: string; content: string }[] }[];
}

function PreviewDialog({ open, onClose, examId }: { open: boolean; onClose: () => void; examId: string }) {
  const p = useQuery({ queryKey: ['preview', examId], queryFn: () => api<Preview>(`/exams/${examId}/preview`), enabled: open, gcTime: 0 });
  return (
    <Dialog open={open} onClose={onClose} title="Xem trước (như học sinh thấy)" className="sm:max-w-2xl">
      {!p.data ? (
        <Spinner />
      ) : (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-slate-600">{p.data.title} · {p.data.durationMinutes} phút · {p.data.questions.length} câu</p>
          {p.data.questions.map((q) => (
            <div key={q.id}>
              <p className="text-sm font-medium">Câu {q.number} ({formatScore(q.points)} điểm). {q.content}</p>
              <ul className="mt-1 flex flex-col gap-1">
                {q.options.map((o, i) => (
                  <li key={o.id} className="rounded border border-slate-200 px-3 py-2 text-sm">
                    {q.type === 'TRUE_FALSE' ? '' : `${'ABCD'[i]}. `}{o.content}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </Dialog>
  );
}

function CloseDialog({ open, onClose, examId, onDone }: { open: boolean; onClose: () => void; examId: string; onDone: () => void }) {
  const toast = useToast();
  const pre = useQuery({ queryKey: ['close-preview', examId], queryFn: () => api<{ inProgressCount: number }>(`/exams/${examId}/close-preview`), enabled: open, gcTime: 0 });
  const close = useMutation({
    mutationFn: () => api<{ submittedCount: number }>(`/exams/${examId}/close`, { method: 'POST' }),
    onSuccess: (r) => { toast(`Đã đóng bài, tự nộp ${r.submittedCount} bài đang làm`); onDone(); },
    onError: (e) => toast(errorMessage(e), 'error'),
  });
  return (
    <ConfirmDialog open={open} title="Đóng bài ngay?" confirmLabel="Đóng bài" destructive loading={close.isPending} onClose={onClose} onConfirm={() => close.mutate()}>
      {pre.data ? (
        <p>
          Đang có <b>{pre.data.inProgressCount}</b> học sinh làm bài. Bài của các em sẽ được nộp ngay. Bài đã đóng không mở lại được.
        </p>
      ) : (
        <Spinner />
      )}
    </ConfirmDialog>
  );
}
