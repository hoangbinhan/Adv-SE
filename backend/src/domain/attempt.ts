import { ExamStatus } from './exam-status';
import { ExamType } from './exam-settings';
import { Rng, shuffle } from './random';

export const LATE_ANSWER_GRACE_SECONDS = 30;
export const BLUR_LIMIT = 3;

/** BR-10: deadline = min(start + duration, closeAt). */
export function computeDeadline(startedAt: Date, durationMinutes: number, closeAt: Date | null): Date {
  const byDuration = startedAt.getTime() + durationMinutes * 60_000;
  return new Date(closeAt ? Math.min(byDuration, closeAt.getTime()) : byDuration);
}

/** BR-16: answers arriving more than 30 seconds after the deadline are rejected. */
export function acceptsAnswerAt(deadlineAt: Date, now: Date, graceSeconds = LATE_ANSWER_GRACE_SECONDS): boolean {
  return now.getTime() <= deadlineAt.getTime() + graceSeconds * 1000;
}

export interface OrderableQuestion {
  id: string;
  type: 'SINGLE_CHOICE' | 'TRUE_FALSE';
  optionIds: string[];
}

/** FR-18 / BR-14: shuffle once per attempt; TRUE_FALSE options keep the Đúng/Sai order. */
export function buildAttemptOrder(
  questions: OrderableQuestion[],
  opts: { shuffleQuestions: boolean; shuffleOptions: boolean },
  rng: Rng = Math.random,
): { questionOrder: string[]; optionOrder: Record<string, string[]> } {
  const questionOrder = opts.shuffleQuestions ? shuffle(questions.map((q) => q.id), rng) : questions.map((q) => q.id);
  const optionOrder: Record<string, string[]> = {};
  for (const q of questions) {
    optionOrder[q.id] = opts.shuffleOptions && q.type === 'SINGLE_CHOICE' ? shuffle(q.optionIds, rng) : [...q.optionIds];
  }
  return { questionOrder, optionOrder };
}

export type JoinError = 'INVALID_CODE' | 'NOT_OPEN_YET' | 'EXAM_ENDED' | 'NO_ATTEMPTS_LEFT';

export interface JoinExam {
  status: ExamStatus;
  archived: boolean;
  type: ExamType;
  openAt: Date | null;
  closeAt: Date | null;
  durationMinutes: number;
  /** null = không giới hạn (BR-34) */
  maxAttempts: number | null;
}

/** FR-17, BR-09, BR-10, BR-11, BR-12 */
export function joinCheck(
  exam: JoinExam | null,
  now: Date,
  ctx: { attemptsUsed: number; hasInProgress: boolean },
):
  | { ok: true; resume: boolean; attemptsLeft: number | null; effectiveMinutes: number; late: boolean }
  | { ok: false; error: JoinError } {
  if (!exam || exam.archived || exam.status === 'DRAFT') return { ok: false, error: 'INVALID_CODE' };
  if (exam.status === 'SCHEDULED') return { ok: false, error: 'NOT_OPEN_YET' };
  if (exam.status === 'CLOSED' || exam.status === 'PUBLISHED') return { ok: false, error: 'EXAM_ENDED' };
  const attemptsLeft = exam.maxAttempts === null ? null : Math.max(0, exam.maxAttempts - ctx.attemptsUsed);
  if (ctx.hasInProgress) {
    return { ok: true, resume: true, attemptsLeft, effectiveMinutes: exam.durationMinutes, late: false };
  }
  if (attemptsLeft !== null && attemptsLeft <= 0) return { ok: false, error: 'NO_ATTEMPTS_LEFT' };
  const deadline = computeDeadline(now, exam.durationMinutes, exam.closeAt);
  const effectiveMinutes = Math.max(0, Math.floor((deadline.getTime() - now.getTime()) / 60_000));
  return { ok: true, resume: false, attemptsLeft, effectiveMinutes, late: effectiveMinutes < exam.durationMinutes };
}

/** BR-17: more than 3 blurs → auto submit or just log, depending on the exam setting. */
export function blurOutcome(blurCount: number, action: 'AUTO_SUBMIT' | 'LOG_ONLY'): 'WARN' | 'AUTO_SUBMIT' | 'LOG' {
  if (blurCount <= BLUR_LIMIT) return 'WARN';
  return action === 'AUTO_SUBMIT' ? 'AUTO_SUBMIT' : 'LOG';
}
