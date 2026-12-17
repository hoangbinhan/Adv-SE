import { ClipboardList } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '@/api/client';
import type { MyExamResult } from '@/api/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Empty, PageHeader, Spinner } from '@/components/ui/misc';
import { EXAM_TYPE_LABEL, formatScore, formatVN, SUBMIT_REASON } from '@/lib/format';

const METHOD: Record<string, string> = { HIGHEST: 'lần cao nhất', LATEST: 'lần cuối', AVERAGE: 'trung bình các lần' };

export function MyResultsPage() {
  const q = useQuery({ queryKey: ['my-attempts'], queryFn: () => api<MyExamResult[]>('/me/attempts') });
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Kết quả của tôi" description="Các bài bạn đã nộp, điểm và lần làm." />
      {!q.data ? (
        <Spinner />
      ) : !q.data.length ? (
        <Empty icon={ClipboardList} title="Chưa có kết quả">Bạn chưa làm bài nào. Nhập mã đề ở trang Vào làm bài để bắt đầu.</Empty>
      ) : (
        q.data.map((e) => (
          <Card key={e.examId}>
            <CardHeader className="flex-row items-start justify-between gap-2">
              <div>
                <CardTitle>{e.title}</CardTitle>
                <p className="text-xs text-slate-500">{e.type === 'EXAM' ? EXAM_TYPE_LABEL.EXAM : `${EXAM_TYPE_LABEL.QUIZ} · tính điểm theo ${METHOD[e.scoringMethod] ?? e.scoringMethod}`}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-500">Điểm</p>
                <p className="text-2xl font-semibold">{e.officialScore === null ? '—' : formatScore(e.officialScore)}</p>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col divide-y divide-slate-100 p-0">
              {e.attempts.map((a) => (
                <Link key={a.attemptId} to={a.status === 'IN_PROGRESS' ? `/attempts/${a.attemptId}` : `/me/attempts/${a.attemptId}`} className="flex items-center justify-between gap-2 px-4 py-3 text-sm hover:bg-slate-50">
                  <span>
                    Lượt {a.attemptNo} · {a.status === 'IN_PROGRESS' ? 'Đang làm (bấm để làm tiếp)' : formatVN(a.submittedAt)}
                    {a.submitReason && a.submitReason !== 'MANUAL' && <span className="ml-1 text-amber-700">({SUBMIT_REASON[a.submitReason] ?? a.submitReason})</span>}
                  </span>
                  <span className="font-medium">{a.scoreVisible ? formatScore(a.score) : 'Chờ công bố'}</span>
                </Link>
              ))}
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
