import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle, ArrowRight, BarChart3, CalendarClock, ClipboardList, Gauge, LayoutDashboard, Megaphone, PenLine, Plus, Radio, Target,
  UserRound, Users,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '@/api/client';
import type { TeacherDashboard } from '@/api/types';
import { StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Empty, PageHeader, Spinner, StatCard } from '@/components/ui/misc';
import { EXAM_STATUS, formatScore, formatVN, SUBMIT_REASON } from '@/lib/format';
import { useAuth } from '@/lib/auth';
import { cn } from '@/lib/utils';

const STATUS_ORDER = ['DRAFT', 'SCHEDULED', 'OPEN', 'CLOSED', 'PUBLISHED'];
const dayLabel = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

function Panel({ title, icon: Icon, action, children, className }: { title: string; icon: typeof Users; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <Card className={cn('flex flex-col', className)}>
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <CardTitle className="flex min-w-0 items-center gap-2">
          <Icon className="h-4 w-4 shrink-0 text-indigo-600" />
          <span className="truncate">{title}</span>
        </CardTitle>
        {action}
      </CardHeader>
      <CardContent className="flex-1">{children}</CardContent>
    </Card>
  );
}

export function DashboardPage() {
  const { user } = useAuth();
  const nav = useNavigate();
  const q = useQuery({ queryKey: ['teacher-dashboard'], queryFn: () => api<TeacherDashboard>('/teacher/dashboard'), refetchInterval: 30_000 });
  if (q.isLoading || !q.data) return <Spinner />;
  const d = q.data;
  const firstName = user?.fullName.trim().split(/\s+/).pop() ?? '';
  const maxDay = Math.max(1, ...d.activity.map((a) => a.count));
  const maxBin = Math.max(1, ...d.scores.histogram);
  const week = d.activity.slice(-7).reduce((t, a) => t + a.count, 0);

  return (
    <div>
      <PageHeader title={`Chào ${firstName}`} description="Tình hình các đề và học sinh của bạn.">
        <Button variant="outline" onClick={() => nav('/teacher/students')}><Users className="h-4 w-4" /> Học sinh</Button>
        <Button onClick={() => nav('/teacher/exams?new=1')}><Plus className="h-4 w-4" /> Tạo đề</Button>
      </PageHeader>

      {d.totals.exams === 0 ? (
        <Empty icon={LayoutDashboard} title="Chưa có đề nào" action={<Button onClick={() => nav('/teacher/exams?new=1')}><Plus className="h-4 w-4" /> Tạo đề đầu tiên</Button>}>
          Tạo đề, xuất bản rồi gửi mã cho học sinh. Số liệu sẽ hiện ở đây khi có người làm bài.
        </Empty>
      ) : (
        <div className="flex flex-col gap-5">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard icon={ClipboardList} label="Đề của tôi" value={d.totals.exams} hint={`${d.totals.byStatus.OPEN ?? 0} đang mở`} />
            <StatCard icon={Users} label="Học sinh" value={d.totals.students} hint={`${d.classes} lớp`} tone="sky" />
            <StatCard icon={BarChart3} label="Lượt đã nộp" value={d.totals.submitted} hint={`${week} trong 7 ngày`} tone="emerald" />
            <StatCard icon={Radio} label="Đang làm bài" value={d.totals.inProgress} hint="ngay lúc này" tone="amber" />
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <Panel title="Lượt nộp 14 ngày qua" icon={BarChart3} className="lg:col-span-2">
              <div className="flex h-40 items-end gap-1 sm:gap-1.5" role="img" aria-label="Biểu đồ lượt nộp theo ngày">
                {d.activity.map((a) => (
                  <div key={a.date} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1" title={`${dayLabel(a.date)}: ${a.count} lượt`}>
                    <span className="text-[10px] text-slate-500">{a.count || ''}</span>
                    <div className={cn('w-full rounded-t-md', a.count ? 'bg-gradient-to-t from-indigo-600 to-violet-500' : 'bg-slate-100')} style={{ height: `${Math.max(4, (a.count / maxDay) * 120)}px` }} />
                  </div>
                ))}
              </div>
              <div className="mt-1.5 flex gap-1 text-center text-[10px] text-slate-500 sm:gap-1.5">
                {d.activity.map((a, i) => (
                  <span key={a.date} className={cn('min-w-0 flex-1 whitespace-nowrap', (d.activity.length - 1 - i) % 3 !== 0 && 'max-sm:invisible')}>{dayLabel(a.date)}</span>
                ))}
              </div>
            </Panel>

            <Panel title="Trạng thái đề" icon={ClipboardList} action={<Link to="/teacher/exams" className="text-sm font-medium whitespace-nowrap text-indigo-700 hover:underline">Xem đề</Link>}>
              <div className="mb-4 flex h-2.5 overflow-hidden rounded-full bg-slate-100">
                {STATUS_ORDER.map((s) => (d.totals.byStatus[s] ? <div key={s} className={EXAM_STATUS[s].accent} style={{ width: `${(d.totals.byStatus[s] / d.totals.exams) * 100}%` }} /> : null))}
              </div>
              <ul className="flex flex-col gap-2 text-sm">
                {STATUS_ORDER.map((s) => (
                  <li key={s} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-slate-600"><span className={cn('h-2 w-2 rounded-full', EXAM_STATUS[s].dot)} />{EXAM_STATUS[s].label}</span>
                    <span className="font-semibold text-slate-900">{d.totals.byStatus[s] ?? 0}</span>
                  </li>
                ))}
              </ul>
            </Panel>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <Panel title="Điểm" icon={Gauge}>
              {d.scores.graded === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">Chưa có bài chấm</p>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-xs text-slate-500">Trung bình</p>
                      <p className="text-2xl font-bold tracking-tight">{formatScore(d.scores.average)}</p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="flex items-center gap-1 text-xs text-slate-500"><Target className="h-3.5 w-3.5" /> Từ 5 điểm</p>
                      <p className="text-2xl font-bold tracking-tight">{String(d.scores.passRate).replace('.', ',')}%</p>
                    </div>
                  </div>
                  <div className="mt-4 flex h-24 items-end gap-1" role="img" aria-label="Phổ điểm">
                    {d.scores.histogram.map((n, i) => (
                      <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-0.5" title={`${i}–${i + 1} điểm: ${n}`}>
                        <span className="text-[10px] text-slate-500">{n || ''}</span>
                        <div className={cn('w-full rounded-t', i < 5 ? 'bg-rose-300' : 'bg-emerald-400')} style={{ height: `${Math.max(3, (n / maxBin) * 70)}px` }} />
                      </div>
                    ))}
                  </div>
                  <div className="mt-1 flex gap-1 text-center text-[10px] text-slate-500">
                    {d.scores.histogram.map((_, i) => <span key={i} className="flex-1">{i}</span>)}
                  </div>
                  <p className="mt-2 text-xs text-slate-500">{d.scores.graded} điểm chính thức (mỗi học sinh một điểm trên mỗi đề)</p>
                </>
              )}
            </Panel>

            <Panel title="Cần để ý" icon={AlertTriangle}>
              <ul className="flex flex-col gap-3 text-sm">
                {d.awaitingResults.map((e) => (
                  <li key={e.id}>
                    <Link to={`/teacher/exams/${e.id}/results`} className="flex items-start gap-2.5 rounded-lg p-2 -m-2 hover:bg-slate-50">
                      <Megaphone className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                      <span className="min-w-0"><span className="block truncate font-medium">{e.title}</span><span className="text-xs text-slate-500">Đã đóng, chưa công bố kết quả</span></span>
                    </Link>
                  </li>
                ))}
                {d.upcoming.map((u) => (
                  <li key={`${u.id}-${u.kind}`}>
                    <Link to={`/teacher/exams/${u.id}`} className="flex items-start gap-2.5 rounded-lg p-2 -m-2 hover:bg-slate-50">
                      <CalendarClock className={cn('mt-0.5 h-4 w-4 shrink-0', u.kind === 'OPENS' ? 'text-amber-600' : 'text-emerald-600')} />
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{u.title}</span>
                        <span className="text-xs text-slate-500">{u.kind === 'OPENS' ? 'Mở' : 'Đóng'} lúc {formatVN(u.at)}{u.code ? ` · mã ${u.code}` : ''}</span>
                      </span>
                    </Link>
                  </li>
                ))}
                {d.totals.antiCheat > 0 && (
                  <li className="flex items-start gap-2.5">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                    <span>{d.totals.antiCheat} lượt bị nộp tự động vì rời màn hình quá số lần</span>
                  </li>
                )}
                {!d.awaitingResults.length && !d.upcoming.length && !d.totals.antiCheat && <li className="py-4 text-center text-slate-500">Không có gì cần làm ngay</li>}
              </ul>
            </Panel>

            <Panel title="Đề có bài nộp gần đây" icon={PenLine}>
              {d.topExams.length ? (
                <ul className="flex flex-col gap-1 text-sm">
                  {d.topExams.map((e) => (
                    <li key={e.id}>
                      <Link to={`/teacher/exams/${e.id}/results`} className="flex items-center gap-3 rounded-lg px-2 py-2 -mx-2 hover:bg-slate-50">
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">{e.title}</span>
                          <span className="text-xs text-slate-500">{e.submitted} học sinh đã nộp</span>
                        </span>
                        <span className="shrink-0 text-right">
                          <span className="block font-semibold">{formatScore(e.average)}</span>
                          <StatusBadge status={e.status} />
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="py-4 text-center text-sm text-slate-500">Chưa có bài nộp</p>
              )}
            </Panel>
          </div>

          <Panel title="Lượt nộp mới nhất" icon={UserRound} action={<Link to="/teacher/students" className="flex items-center gap-1 text-sm font-medium whitespace-nowrap text-indigo-700 hover:underline">Học sinh <ArrowRight className="h-3.5 w-3.5" /></Link>}>
            {d.recent.length ? (
              <ul className="-my-2 divide-y divide-slate-100 text-sm">
                {d.recent.map((r) => (
                  <li key={r.attemptId}>
                    <Link to={`/teacher/exams/${r.examId}/results`} className="flex items-start gap-3 py-2.5 hover:text-indigo-700 sm:items-center">
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-center sm:gap-3">
                        <span className="min-w-0 sm:flex-1 sm:truncate">
                          <span className="font-medium">{r.studentName}</span>
                          <span className="text-slate-500"> · {r.examTitle}</span>
                        </span>
                        <span className="shrink-0 text-xs text-slate-500">{formatVN(r.submittedAt)} · {SUBMIT_REASON[r.submitReason ?? ''] ?? 'Đã nộp'}</span>
                      </span>
                      <span className="w-10 shrink-0 text-right font-semibold">{r.score === null ? '—' : formatScore(r.score)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-4 text-center text-sm text-slate-500">Chưa có bài nộp</p>
            )}
          </Panel>
        </div>
      )}
    </div>
  );
}
