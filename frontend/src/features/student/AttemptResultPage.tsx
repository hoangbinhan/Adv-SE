import { useQuery } from '@tanstack/react-query';
import { Trophy } from 'lucide-react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { api, ApiError } from '@/api/client';
import type { AttemptResult } from '@/api/types';
import { ResultPaper } from '@/components/ResultPaper';
import { Alert } from '@/components/ui/alert';
import { Card, CardContent } from '@/components/ui/card';
import { Spinner } from '@/components/ui/misc';
import { formatScore, formatVN, SUBMIT_REASON } from '@/lib/format';

export function AttemptResultPage() {
  const { id = '' } = useParams();
  const notice = (useLocation().state as { notice?: string } | null)?.notice;
  const r = useQuery({
    queryKey: ['result', id],
    queryFn: () => api<AttemptResult>(`/attempts/${id}/result`),
    // grading runs right after submit; ask again until it is done
    refetchInterval: (q) => (q.state.data && q.state.data.status === 'SUBMITTED' ? 2000 : false),
    retry: (n, e) => !(e instanceof ApiError && e.status < 500) && n < 3,
  });
  if (r.error) return <Alert kind="error">{(r.error as Error).message}</Alert>;
  if (!r.data) return <Spinner />;
  const d = r.data;
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      {notice && <Alert kind="info">{notice}</Alert>}
      <Card className="overflow-hidden">
        <div className="flex flex-col items-center gap-2 bg-gradient-to-br from-indigo-600 via-indigo-600 to-violet-600 px-6 py-8 text-center text-white">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/15 ring-1 ring-white/25">
            <Trophy className="h-6 w-6" />
          </span>
          <p className="text-sm text-indigo-100">{d.examTitle} · lượt {d.attemptNo}</p>
          {d.showScore ? (
            <p className="text-4xl font-bold tracking-tight">{formatScore(d.score)}<span className="text-lg font-medium text-indigo-200"> / 10</span></p>
          ) : (
            <p className="text-lg font-semibold">Đã nộp bài. Điểm sẽ có khi giáo viên công bố kết quả.</p>
          )}
        </div>
        <CardContent className="py-3 text-center text-xs text-slate-500">
          Nộp lúc {formatVN(d.submittedAt)}
          {d.submitReason && d.submitReason !== 'MANUAL' && ` · ${SUBMIT_REASON[d.submitReason] ?? d.submitReason}`}
        </CardContent>
      </Card>
      {d.showAnswers && <ResultPaper questions={d.questions} showAnswers />}
      <Link to="/me/results" className="text-center text-sm font-medium text-indigo-700 hover:underline">Xem tất cả kết quả</Link>
    </div>
  );
}
