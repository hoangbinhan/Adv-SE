import { DashboardAttempt, DashboardExam } from './dashboard';
import { officialScore } from './results';

/** BR-32: a class name is required, at most 100 characters, unique among one teacher's classes. */
export function validateClassName(name: string | undefined): string[] {
  const n = (name ?? '').trim();
  if (!n) return ['Tên lớp không được để trống'];
  if (n.length > 100) return ['Tên lớp tối đa 100 ký tự'];
  return [];
}

/** Usernames pasted by a teacher: one per line, or separated by commas, semicolons or spaces. */
export function splitUsernames(text: string): string[] {
  return [...new Set(text.split(/[\s,;]+/).map((u) => u.trim().toLowerCase()).filter(Boolean))];
}

export interface AddPlan {
  toAdd: string[];
  added: string[];
  notFound: string[];
  notStudent: string[];
  already: string[];
}

/** BR-32: only existing STUDENT accounts join a class; every other name is reported back, nothing fails silently. */
export function planAddMembers(
  requested: string[],
  users: { id: string; username: string; role: 'ADMIN' | 'TEACHER' | 'STUDENT' }[],
  memberIds: Set<string>,
): AddPlan {
  const byName = new Map(users.map((u) => [u.username.toLowerCase(), u]));
  const plan: AddPlan = { toAdd: [], added: [], notFound: [], notStudent: [], already: [] };
  for (const name of [...new Set(requested.map((r) => r.trim().toLowerCase()).filter(Boolean))]) {
    const u = byName.get(name);
    if (!u) plan.notFound.push(name);
    else if (u.role !== 'STUDENT') plan.notStudent.push(name);
    else if (memberIds.has(u.id)) plan.already.push(name);
    else {
      plan.toAdd.push(u.id);
      plan.added.push(u.username);
      memberIds.add(u.id);
    }
  }
  return plan;
}

export interface StudentRef {
  id: string;
  username: string;
  fullName: string;
  locked: boolean;
}

export interface StudentExamRow {
  examId: string;
  title: string;
  status: DashboardExam['status'];
  attempts: number;
  submitted: number;
  official: number | null;
  lastSubmittedAt: Date | null;
  antiCheat: number;
}

/** BR-33: per-exam results of one student, only on the given (the teacher's own) exams. */
export function studentExamRows(studentId: string, exams: DashboardExam[], attempts: DashboardAttempt[]): StudentExamRow[] {
  const rows: StudentExamRow[] = [];
  for (const e of exams) {
    const mine = attempts.filter((a) => a.examId === e.id && a.studentId === studentId).sort((x, y) => x.attemptNo - y.attemptNo);
    if (!mine.length) continue;
    const done = mine.filter((a) => a.status !== 'IN_PROGRESS' && a.submittedAt);
    const graded = mine.filter((a) => a.status === 'GRADED');
    const last = done.reduce<Date | null>((m, a) => (!m || a.submittedAt! > m ? a.submittedAt! : m), null);
    rows.push({
      examId: e.id,
      title: e.title,
      status: e.status,
      attempts: mine.length,
      submitted: done.length,
      official: officialScore(graded.map((a) => a.score ?? 0), e.scoringMethod, e.roundingStep),
      lastSubmittedAt: last,
      antiCheat: done.filter((a) => a.submitReason === 'ANTI_CHEAT').length,
    });
  }
  return rows.sort((x, y) => (y.lastSubmittedAt?.getTime() ?? 0) - (x.lastSubmittedAt?.getTime() ?? 0));
}

export interface StudentSummary extends StudentRef {
  classes: { id: string; name: string }[];
  examsTaken: number;
  submitted: number;
  average: number | null;
  lastSubmittedAt: Date | null;
  antiCheat: number;
}

/** One row per student for the teacher's "Học sinh" page; figures come from the teacher's own exams only (BR-33). */
export function summarizeStudents(
  students: StudentRef[],
  classesOf: Map<string, { id: string; name: string }[]>,
  exams: DashboardExam[],
  attempts: DashboardAttempt[],
): StudentSummary[] {
  return students
    .map((s) => {
      const rows = studentExamRows(s.id, exams, attempts);
      const scores = rows.map((r) => r.official).filter((x): x is number => x !== null);
      const last = rows.reduce<Date | null>((m, r) => (r.lastSubmittedAt && (!m || r.lastSubmittedAt > m) ? r.lastSubmittedAt : m), null);
      return {
        ...s,
        classes: classesOf.get(s.id) ?? [],
        examsTaken: rows.length,
        submitted: rows.reduce((t, r) => t + r.submitted, 0),
        average: scores.length ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 100) / 100 : null,
        lastSubmittedAt: last,
        antiCheat: rows.reduce((t, r) => t + r.antiCheat, 0),
      };
    })
    .sort((x, y) => x.fullName.localeCompare(y.fullName, 'vi') || x.username.localeCompare(y.username));
}
