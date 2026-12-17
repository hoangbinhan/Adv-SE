import { useMutation, useQuery } from '@tanstack/react-query';
import { Archive, ClipboardList, Clock, FileText, ListChecks, PencilLine, PlayCircle, Plus, Users } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api, errorMessage } from '@/api/client';
import type { Exam } from '@/api/types';
import { Alert } from '@/components/ui/alert';
import { StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Field, Input, Select } from '@/components/ui/input';
import { Empty, PageHeader, Spinner, StatCard } from '@/components/ui/misc';
import { EXAM_STATUS, EXAM_TYPE_LABEL, formatVN } from '@/lib/format';
import { cn } from '@/lib/utils';

export function ExamListPage() {
  const [archived, setArchived] = useState(false);
  const [params, setParams] = useSearchParams();
  const [creating, setCreatingState] = useState(params.get('new') === '1');
  const setCreating = (v: boolean) => {
    setCreatingState(v);
    if (!v && params.has('new')) setParams({}, { replace: true });
  };
  const exams = useQuery({ queryKey: ['exams', archived], queryFn: () => api<Exam[]>(`/exams?archived=${archived}`), refetchInterval: 15_000 });
  return (
    <div>
      <PageHeader title="Đề của tôi" description="Tạo bài tập, bài kiểm tra, theo dõi trạng thái và gửi mã cho học sinh.">
        <Select aria-label="Hiển thị" className="w-40" value={String(archived)} onChange={(e) => setArchived(e.target.value === 'true')}>
          <option value="false">Đang dùng</option>
          <option value="true">Đã lưu trữ</option>
        </Select>
        <Button onClick={() => setCreating(true)}>
          <Plus className="h-4 w-4" /> Tạo đề
        </Button>
      </PageHeader>
      {!archived && !!exams.data?.length && (
        <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard icon={FileText} label="Tổng số đề" value={exams.data.length} />
          <StatCard icon={PlayCircle} tone="emerald" label="Đang mở" value={exams.data.filter((e) => e.status === 'OPEN').length} />
          <StatCard icon={PencilLine} tone="amber" label="Bản nháp" value={exams.data.filter((e) => e.status === 'DRAFT').length} />
          <StatCard icon={Users} tone="sky" label="Lượt làm bài" value={exams.data.reduce((a, e) => a + (e._count?.attempts ?? 0), 0)} />
        </div>
      )}
      {exams.isLoading ? (
        <Spinner />
      ) : !exams.data?.length ? (
        archived ? (
          <Empty icon={Archive} title="Chưa có đề lưu trữ">Đề bạn lưu trữ sẽ nằm ở đây.</Empty>
        ) : (
          <Empty
            icon={ClipboardList}
            title="Chưa có đề nào"
            action={<Button onClick={() => setCreating(true)}><Plus className="h-4 w-4" /> Tạo đề</Button>}
          >
            Tạo đề đầu tiên, chọn câu từ ngân hàng rồi xuất bản để lấy mã làm bài.
          </Empty>
        )
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {exams.data.map((e) => (
            <Link key={e.id} to={`/teacher/exams/${e.id}`} className="group">
              <Card className="relative h-full overflow-hidden p-5 pl-6 transition-all group-hover:-translate-y-0.5 group-hover:border-indigo-200 group-hover:shadow-md">
                <span aria-hidden className={cn('absolute inset-y-0 left-0 w-1.5', EXAM_STATUS[e.status]?.accent)} />
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">{EXAM_TYPE_LABEL[e.type]}</p>
                    <h2 className="mt-0.5 line-clamp-2 text-lg break-words font-semibold tracking-tight text-slate-900 group-hover:text-indigo-700">{e.title}</h2>
                  </div>
                  <StatusBadge status={e.status} />
                </div>
                <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600">
                  <span className="flex items-center gap-1.5"><Clock className="h-4 w-4 text-slate-400" />{e.durationMinutes} phút</span>
                  <span className="flex items-center gap-1.5"><ListChecks className="h-4 w-4 text-slate-400" />{e._count?.questions ?? 0} câu</span>
                  <span className="flex items-center gap-1.5"><Users className="h-4 w-4 text-slate-400" />{e._count?.attempts ?? 0} lượt làm</span>
                </div>
                {(e.code || e.openAt || e.closeAt) && (
                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
                    {e.code && <span className="rounded-md bg-slate-900 px-2 py-0.5 font-mono text-xs font-semibold tracking-widest text-white">{e.code}</span>}
                    {e.openAt && <span>Mở {formatVN(e.openAt)}</span>}
                    {e.closeAt && <span>· Đóng {formatVN(e.closeAt)}</span>}
                  </div>
                )}
              </Card>
            </Link>
          ))}
        </div>
      )}
      <CreateExamDialog open={creating} onClose={() => setCreating(false)} />
    </div>
  );
}

function CreateExamDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const nav = useNavigate();
  const [title, setTitle] = useState('');
  const [type, setType] = useState<'QUIZ' | 'EXAM'>('QUIZ');
  const [duration, setDuration] = useState(45);
  const [error, setError] = useState('');
  const create = useMutation({
    mutationFn: () => {
      // an EXAM needs open/close times: start with tomorrow 7:30 → 9:30 (Vietnam time), editable afterwards
      const base = new Date(Date.now() + 24 * 3600_000).toISOString().slice(0, 10);
      const extra = type === 'EXAM' ? { openAt: `${base}T00:30:00.000Z`, closeAt: `${base}T02:30:00.000Z` } : {};
      return api<Exam>('/exams', { method: 'POST', body: { title, type, durationMinutes: duration, ...extra } });
    },
    onSuccess: (e) => nav(`/teacher/exams/${e.id}`),
    onError: (e) => setError(errorMessage(e)),
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    create.mutate();
  };
  return (
    <Dialog open={open} onClose={onClose} title="Tạo đề mới">
      <form className="flex flex-col gap-4" onSubmit={submit}>
        {error && <Alert kind="error">{error}</Alert>}
        <Field label="Tiêu đề"><Input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={200} /></Field>
        <Field label="Loại" hint={type === 'EXAM' ? 'Bài kiểm tra: làm 1 lần trong giờ mở/đóng, có file báo cáo điểm và thống kê khi kết thúc' : 'Bài tập: mở ngay khi xuất bản, học sinh làm nhiều lần'}>
          <Select value={type} onChange={(e) => setType(e.target.value as 'QUIZ' | 'EXAM')}>
            <option value="QUIZ">Bài tập</option>
            <option value="EXAM">Bài kiểm tra</option>
          </Select>
        </Field>
        <Field label="Thời lượng (phút)"><Input type="number" min={1} max={600} value={duration} onChange={(e) => setDuration(Number(e.target.value))} required /></Field>
        <Button type="submit" loading={create.isPending}>Tạo đề</Button>
      </form>
    </Dialog>
  );
}
