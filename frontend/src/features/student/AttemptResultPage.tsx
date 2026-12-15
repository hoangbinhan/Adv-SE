import { useQuery } from '@tanstack/react-query';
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
      <Card>
        <CardContent className="flex flex-col gap-1 text-center">
          <p className="text-sm text-slate-500">{d.examTitle} · lượt {d.attemptNo}</p>
          {d.showScore ? (
            <p className="text-4xl font-bold">{formatScore(d.score)}<span className="text-lg text-slate-500"> / 10</span></p>
          ) : (
            <p className="text-lg font-semibold">Đã nộp bài. Điểm sẽ có khi giáo viên công bố kết quả.</p>
          )}
          <p className="text-xs text-slate-500">
            Nộp lúc {formatVN(d.submittedAt)}
            {d.submitReason && d.submitReason !== 'MANUAL' && ` · ${SUBMIT_REASON[d.submitReason] ?? d.submitReason}`}
          </p>
        </CardContent>
      </Card>
      {d.showAnswers && <ResultPaper questions={d.questions} showAnswers />}
      <Link to="/me/results" className="text-center text-sm text-blue-700 hover:underline">Xem tất cả kết quả</Link>
    </div>
  );
}
