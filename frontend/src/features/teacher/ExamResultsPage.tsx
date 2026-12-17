import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, Gauge, Inbox, TrendingDown, TrendingUp, Users } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, download, errorMessage } from '@/api/client';
import { curriculumLookup, useCurriculum } from '@/api/hooks';
import type { AttemptRow, ExamDetail, ExamStats, ResultQuestion } from '@/api/types';
import { ResultPaper } from '@/components/ResultPaper';
import { Alert } from '@/components/ui/alert';
import { Badge, LevelBadge, StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmDialog, Dialog } from '@/components/ui/dialog';
import { Empty, Spinner, StatCard } from '@/components/ui/misc';
import { Table, Td, Th } from '@/components/ui/table';
import { EVENT_LABEL, formatScore, formatVN, SUBMIT_REASON } from '@/lib/format';
import { useToast } from '@/lib/toast';

interface AttemptDetail {
  student: { username: string; fullName: string };
  blurCount: number;
  events: { id: string; type: string; at: string }[];
  attemptNo: number;
  score: number | null;
  submitReason: string | null;
  questions: ResultQuestion[];
}

const REPORTS = [
  { kind: 'scores', file: 'bao-cao-diem', label: 'File báo cáo điểm' },
  { kind: 'stats', file: 'thong-ke-diem', label: 'File thống kê điểm' },
];

const STATUS_VN: Record<string, string> = { IN_PROGRESS: 'Đang làm', SUBMITTED: 'Đã nộp', GRADED: 'Đã chấm' };

export function ExamResultsPage() {
  const { id = '' } = useParams();
  const qc = useQueryClient();
  const toast = useToast();
  const { data: cur } = useCurriculum();
  const lk = curriculumLookup(cur);
  const exam = useQuery({ queryKey: ['exam', id], queryFn: () => api<ExamDetail>(`/exams/${id}`), refetchInterval: 15_000 });
  const stats = useQuery({ queryKey: ['stats', id], queryFn: () => api<ExamStats>(`/exams/${id}/stats`), refetchInterval: 15_000 });
  const rows = useQuery({ queryKey: ['attempts', id], queryFn: () => api<AttemptRow[]>(`/exams/${id}/attempts`), refetchInterval: 15_000 });
  const [detailId, setDetailId] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const publish = useMutation({
    mutationFn: () => api(`/exams/${id}/publish-results`, { method: 'POST' }),
    onSuccess: () => {
      toast('Đã công bố kết quả');
      setConfirm(false);
      qc.invalidateQueries({ queryKey: ['exam', id] });
    },
    onError: (e) => toast(errorMessage(e), 'error'),
  });
  const [exporting, setExporting] = useState<string | null>(null);

  if (exam.isLoading) return <Spinner />;
  if (!exam.data) return <Alert kind="error">Không tìm thấy đề</Alert>;
  const s = stats.data;
  // BR-36: bài kiểm tra chỉ xuất file khi đã kết thúc; bài tập xuất lúc nào cũng được
  const reportsReady = exam.data.type === 'QUIZ' || exam.data.status === 'CLOSED' || exam.data.status === 'PUBLISHED';
  const maxBin = Math.max(1, ...(s?.histogram ?? []));

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <Link to={`/teacher/exams/${id}`} className="text-sm text-indigo-700 hover:underline">← Về đề</Link>
          <h1 className="mt-1 flex flex-wrap items-center gap-2 text-2xl font-bold tracking-tight">
            Kết quả: {exam.data.title} <StatusBadge status={exam.data.status} />
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {exam.data.status === 'CLOSED' && <Button variant="success" onClick={() => setConfirm(true)}>Công bố kết quả</Button>}
          {REPORTS.map((r) => (
            <Button
              key={r.kind}
              variant="outline"
              loading={exporting === r.kind}
              disabled={!reportsReady}
              title={reportsReady ? undefined : 'Có sau khi bài kiểm tra kết thúc'}
              onClick={async () => {
                setExporting(r.kind);
                try {
                  await download(`/exams/${id}/reports/${r.kind}`, `${r.file}-${exam.data?.code ?? id}.xlsx`);
                } catch (e) {
                  toast(errorMessage(e), 'error');
                } finally {
                  setExporting(null);
                }
              }}
            >
              <Download className="h-4 w-4" /> {r.label}
            </Button>
          ))}
          {!reportsReady && <p className="basis-full text-xs text-slate-500 md:text-right">Có sau khi bài kiểm tra kết thúc</p>}
        </div>
      </div>

      {!s ? (
        <Spinner />
      ) : s.empty ? (
        <Empty icon={Inbox} title="Chưa có bài nộp nào">Kết quả sẽ hiện ở đây khi học sinh nộp bài.</Empty>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <StatCard icon={Users} label="Số bài nộp" value={String(s.submitted)} />
            <StatCard icon={Gauge} tone="sky" label="Điểm trung bình" value={formatScore(s.average)} />
            <StatCard icon={TrendingUp} tone="emerald" label="Cao nhất" value={formatScore(s.highest)} />
            <StatCard icon={TrendingDown} tone="rose" label="Thấp nhất" value={formatScore(s.lowest)} />
          </div>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader><CardTitle>Phổ điểm</CardTitle></CardHeader>
              <CardContent>
                <div className="flex h-40 items-end gap-1" role="img" aria-label="Biểu đồ phổ điểm">
                  {s.histogram.map((n, i) => (
                    <div key={i} className="flex flex-1 flex-col items-center gap-1">
                      <span className="text-xs text-slate-600">{n || ''}</span>
                      <div className="w-full rounded-t-md bg-gradient-to-t from-indigo-600 to-violet-500" style={{ height: `${(n / maxBin) * 120}px` }} />
                    </div>
                  ))}
                </div>
                <div className="mt-1 flex gap-1 text-center text-[10px] text-slate-500">
                  {s.histogram.map((_, i) => <span key={i} className="flex-1">{i}-{i + 1}</span>)}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>Tỉ lệ đúng theo câu</CardTitle></CardHeader>
              <CardContent className="max-h-72 overflow-y-auto">
                <ul className="flex flex-col gap-3.5">
                  {s.questions.map((q) => (
                    <li key={q.examQuestionId} className="text-sm">
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex min-w-0 items-center gap-2">
                          {q.levelId && <LevelBadge levelId={q.levelId} name={lk.levels.get(q.levelId)} />}
                          <span className="truncate">Câu {q.position}. {q.content}</span>
                        </span>
                        <span className="shrink-0 font-medium text-slate-700">{String(q.rate).replace('.', ',')}%</span>
                      </div>
                      <div className="mt-1.5 h-2 rounded-full bg-slate-100">
                        <div className={q.rate < 30 ? 'h-2 rounded-full bg-rose-500' : 'h-2 rounded-full bg-emerald-500'} style={{ width: `${q.rate}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>
        </>
      )}

      <Card>
        <CardHeader><CardTitle>Danh sách lượt làm</CardTitle></CardHeader>
        <CardContent className="p-0">
          {!rows.data ? (
            <Spinner />
          ) : !rows.data.length ? (
            <Empty>Chưa có học sinh làm bài</Empty>
          ) : (
            <Table>
              <thead>
                <tr><Th>Học sinh</Th><Th>Lượt</Th><Th>Trạng thái</Th><Th>Nộp lúc</Th><Th>Rời màn hình</Th><Th>Điểm</Th><Th /></tr>
              </thead>
              <tbody>
                {rows.data.map((r) => (
                  <tr key={r.attemptId}>
                    <Td><div className="font-medium">{r.student.fullName}</div><div className="text-xs text-slate-500">{r.student.username}</div></Td>
                    <Td>{r.attemptNo}</Td>
                    <Td>
                      {STATUS_VN[r.status] ?? r.status}
                      {r.submitReason && r.submitReason !== 'MANUAL' && <Badge className="ml-1 bg-amber-100 text-amber-800">{SUBMIT_REASON[r.submitReason] ?? r.submitReason}</Badge>}
                    </Td>
                    <Td>{formatVN(r.submittedAt)}</Td>
                    <Td>{r.blurCount}</Td>
                    <Td className="font-semibold">{formatScore(r.score)}</Td>
                    <Td><Button size="sm" variant="ghost" onClick={() => setDetailId(r.attemptId)}>Xem bài</Button></Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </CardContent>
      </Card>

      <AttemptDialog examId={id} attemptId={detailId} onClose={() => setDetailId(null)} />
      <ConfirmDialog open={confirm} title="Công bố kết quả?" confirmLabel="Công bố" loading={publish.isPending} onClose={() => setConfirm(false)} onConfirm={() => publish.mutate()}>
        Học sinh sẽ thấy điểm{exam.data.showAnswers ? ' và đáp án đúng' : ''}. Không thể hoàn tác.
      </ConfirmDialog>
    </div>
  );
}

function AttemptDialog({ examId, attemptId, onClose }: { examId: string; attemptId: string | null; onClose: () => void }) {
  const d = useQuery({
    queryKey: ['attempt-detail', examId, attemptId],
    queryFn: () => api<AttemptDetail>(`/exams/${examId}/attempts/${attemptId}`),
    enabled: !!attemptId,
  });
  return (
    <Dialog open={!!attemptId} onClose={onClose} title={d.data ? `${d.data.student.fullName} · lượt ${d.data.attemptNo}` : 'Bài làm'} className="sm:max-w-3xl">
      {!d.data ? (
        <Spinner />
      ) : (
        <div className="flex flex-col gap-4">
          <p className="text-sm">
            Điểm: <b>{formatScore(d.data.score)}</b>
            {d.data.submitReason && <> · {SUBMIT_REASON[d.data.submitReason] ?? d.data.submitReason}</>} · Rời màn hình {d.data.blurCount} lần
          </p>
          <details className="rounded border border-slate-200 p-2 text-sm">
            <summary className="cursor-pointer font-medium">Nhật ký làm bài ({d.data.events.length})</summary>
            <ul className="mt-2 flex flex-col gap-1">
              {d.data.events.map((e) => (
                <li key={e.id} className="flex justify-between gap-2">
                  <span>{EVENT_LABEL[e.type] ?? e.type}</span>
                  <span className="text-slate-500">{formatVN(e.at)}</span>
                </li>
              ))}
            </ul>
          </details>
          <ResultPaper questions={d.data.questions} showAnswers />
        </div>
      )}
    </Dialog>
  );
}
