import { ExamStatus } from './exam-status';
import { ExamType, ScoringMethod } from './exam-settings';
import { officialScore } from './results';

export const EXAM_STATUSES: ExamStatus[] = ['DRAFT', 'SCHEDULED', 'OPEN', 'CLOSED', 'PUBLISHED'];
const VN_OFFSET_MS = 7 * 3600_000;
const DAY_MS = 86_400_000;

export interface DashboardExam {
  id: string;
  title: string;
  type: ExamType;
  status: ExamStatus;
  code: string | null;
  openAt: Date | null;
  closeAt: Date | null;
  closedAt: Date | null;
  scoringMethod: ScoringMethod;
  roundingStep: number;
}

export interface DashboardAttempt {
  id: string;
  examId: string;
  studentId: string;
  studentName: string;
  attemptNo: number;
  status: 'IN_PROGRESS' | 'SUBMITTED' | 'GRADED';
  score: number | null;
  submittedAt: Date | null;
  submitReason: string | null;
}

export interface Dashboard {
  totals: {
    exams: number;
    byStatus: Record<ExamStatus, number>;
    submitted: number;
    inProgress: number;
    students: number;
    antiCheat: number;
  };
  scores: { graded: number; average: number | null; passRate: number | null; histogram: number[] };
  activity: { date: string; count: number }[];
  upcoming: { id: string; title: string; status: ExamStatus; code: string | null; at: Date; kind: 'OPENS' | 'CLOSES' }[];
  awaitingResults: { id: string; title: string; closedAt: Date | null }[];
  topExams: { id: string; title: string; status: ExamStatus; submitted: number; average: number | null }[];
  recent: {
    attemptId: string;
    examId: string;
    examTitle: string;
    studentName: string;
    submittedAt: Date;
    submitReason: string | null;
    score: number | null;
  }[];
}

/** Calendar day (YYYY-MM-DD) in Vietnam time (UTC+7). */
export function vnDay(d: Date): string {
  return new Date(d.getTime() + VN_OFFSET_MS).toISOString().slice(0, 10);
}

const round = (n: number, digits: number) => Math.round(n * 10 ** digits) / 10 ** digits;

/** Teacher dashboard (spec teacher-dashboard): every figure from the teacher's own, non-archived exams. */
export function buildDashboard({ exams, attempts, now }: { exams: DashboardExam[]; attempts: DashboardAttempt[]; now: Date }): Dashboard {
  const examById = new Map(exams.map((e) => [e.id, e]));
  const mine = attempts.filter((a) => examById.has(a.examId));
  const done = mine.filter((a) => a.status !== 'IN_PROGRESS' && a.submittedAt);

  const byStatus = Object.fromEntries(EXAM_STATUSES.map((s) => [s, 0])) as Record<ExamStatus, number>;
  for (const e of exams) byStatus[e.status]++;

  // official score per (exam, student), graded attempts only, ordered by attempt number (BR-21)
  const gradedByKey = new Map<string, DashboardAttempt[]>();
  for (const a of mine) {
    if (a.status !== 'GRADED') continue;
    const key = `${a.examId}|${a.studentId}`;
    gradedByKey.set(key, [...(gradedByKey.get(key) ?? []), a]);
  }
  const officialByExam = new Map<string, number[]>();
  for (const list of gradedByKey.values()) {
    const exam = examById.get(list[0].examId)!;
    const sorted = [...list].sort((x, y) => x.attemptNo - y.attemptNo);
    const s = officialScore(sorted.map((a) => a.score ?? 0), exam.scoringMethod, exam.roundingStep);
    if (s !== null) officialByExam.set(exam.id, [...(officialByExam.get(exam.id) ?? []), s]);
  }
  const official = [...officialByExam.values()].flat();
  const histogram = Array.from({ length: 10 }, () => 0);
  for (const s of official) histogram[Math.min(9, Math.max(0, Math.floor(s)))]++;
  const avg = (xs: number[]) => (xs.length ? round(xs.reduce((a, b) => a + b, 0) / xs.length, 2) : null);

  const today = vnDay(now);
  const start = Date.parse(today) - 13 * DAY_MS;
  const activity = Array.from({ length: 14 }, (_, i) => ({ date: new Date(start + i * DAY_MS).toISOString().slice(0, 10), count: 0 }));
  const dayIndex = new Map(activity.map((d, i) => [d.date, i]));
  for (const a of done) {
    const i = dayIndex.get(vnDay(a.submittedAt!));
    if (i !== undefined) activity[i].count++;
  }

  const upcoming: Dashboard['upcoming'] = [];
  for (const e of exams) {
    if (e.status === 'SCHEDULED' && e.openAt && e.openAt >= now) upcoming.push({ id: e.id, title: e.title, status: e.status, code: e.code, at: e.openAt, kind: 'OPENS' });
    if (e.status === 'OPEN' && e.closeAt && e.closeAt >= now) upcoming.push({ id: e.id, title: e.title, status: e.status, code: e.code, at: e.closeAt, kind: 'CLOSES' });
  }
  upcoming.sort((x, y) => x.at.getTime() - y.at.getTime());

  const lastSubmit = new Map<string, number>();
  const submittedStudents = new Map<string, Set<string>>();
  for (const a of done) {
    lastSubmit.set(a.examId, Math.max(lastSubmit.get(a.examId) ?? 0, a.submittedAt!.getTime()));
    submittedStudents.set(a.examId, (submittedStudents.get(a.examId) ?? new Set()).add(a.studentId));
  }
  const topExams = [...lastSubmit.entries()]
    .sort((x, y) => y[1] - x[1])
    .slice(0, 5)
    .map(([id]) => {
      const e = examById.get(id)!;
      return { id, title: e.title, status: e.status, submitted: submittedStudents.get(id)!.size, average: avg(officialByExam.get(id) ?? []) };
    });

  const recent = [...done]
    .sort((x, y) => y.submittedAt!.getTime() - x.submittedAt!.getTime())
    .slice(0, 8)
    .map((a) => ({
      attemptId: a.id,
      examId: a.examId,
      examTitle: examById.get(a.examId)!.title,
      studentName: a.studentName,
      submittedAt: a.submittedAt!,
      submitReason: a.submitReason,
      score: a.status === 'GRADED' ? a.score : null,
    }));

  return {
    totals: {
      exams: exams.length,
      byStatus,
      submitted: done.length,
      inProgress: mine.filter((a) => a.status === 'IN_PROGRESS').length,
      students: new Set(mine.map((a) => a.studentId)).size,
      antiCheat: done.filter((a) => a.submitReason === 'ANTI_CHEAT').length,
    },
    scores: {
      graded: official.length,
      average: avg(official),
      passRate: official.length ? round((official.filter((s) => s >= 5).length / official.length) * 100, 1) : null,
      histogram,
    },
    activity,
    upcoming: upcoming.slice(0, 5),
    awaitingResults: exams.filter((e) => e.status === 'CLOSED').map((e) => ({ id: e.id, title: e.title, closedAt: e.closedAt })),
    topExams,
    recent,
  };
}
