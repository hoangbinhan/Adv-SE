import { ExamType } from './exam-settings';
import { MAX_SCORE, toCents } from './points';
import { Rng } from './random';

export type ExamStatus = 'DRAFT' | 'SCHEDULED' | 'OPEN' | 'CLOSED' | 'PUBLISHED';
const ORDER: ExamStatus[] = ['DRAFT', 'SCHEDULED', 'OPEN', 'CLOSED', 'PUBLISHED'];
export const statusRank = (s: ExamStatus) => ORDER.indexOf(s);

export interface ExamTiming {
  status: ExamStatus;
  type: ExamType;
  openAt: Date | null;
  closeAt: Date | null;
}

/** BR-09: the status the exam should have at `now`. Never moves backwards, never leaves DRAFT by itself. */
export function nextExamStatus(exam: ExamTiming, now: Date): ExamStatus {
  const { status, openAt, closeAt } = exam;
  if (status === 'DRAFT' || status === 'CLOSED' || status === 'PUBLISHED') return status;
  let next: ExamStatus = status;
  if (next === 'SCHEDULED' && (!openAt || openAt.getTime() <= now.getTime())) next = 'OPEN';
  if (next === 'OPEN' && closeAt && closeAt.getTime() <= now.getTime()) next = 'CLOSED';
  return next;
}

/** BR-09, BR-34: status right after publishing a DRAFT. A QUIZ (bài tập) ignores openAt and opens at once. */
export function statusAfterPublish(exam: Omit<ExamTiming, 'status'>, now: Date): ExamStatus {
  const openAt = exam.type === 'QUIZ' ? null : exam.openAt;
  return nextExamStatus({ ...exam, openAt, status: 'SCHEDULED' }, now);
}

/** BR-05 + timing sanity before publishing. */
export function canPublish(
  input: { status: ExamStatus; questionCount: number; totalPoints: number; closeAt: Date | null },
  now: Date,
): { ok: boolean; code?: string; message?: string } {
  if (input.status !== 'DRAFT') return { ok: false, code: 'EXAM_NOT_DRAFT', message: 'Đề đã được xuất bản' };
  if (input.questionCount === 0) return { ok: false, code: 'EXAM_EMPTY', message: 'Đề chưa có câu hỏi' };
  if (toCents(input.totalPoints) !== toCents(MAX_SCORE)) {
    const shown = String(input.totalPoints).replace('.', ',');
    return {
      ok: false,
      code: 'TOTAL_POINTS_NOT_10',
      message: `Tổng điểm hiện tại là ${shown}. Tổng điểm phải bằng 10.`,
    };
  }
  if (input.closeAt && input.closeAt.getTime() <= now.getTime())
    return { ok: false, code: 'CLOSE_TIME_PASSED', message: 'Giờ đóng đã qua, hãy đặt lại giờ đóng' };
  return { ok: true };
}

const CODE_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
/** BR-07: 6 characters, upper-case letters and digits. Uniqueness is enforced by the caller + DB. */
export function generateExamCode(rng: Rng = Math.random): string {
  let code = '';
  for (let i = 0; i < 6; i++) code += CODE_ALPHABET[Math.floor(rng() * CODE_ALPHABET.length)];
  return code;
}
export const EXAM_CODE_PATTERN = /^[A-Z0-9]{6}$/;

/** BR-06 */
export function allowedEditsFor(status: ExamStatus): 'ALL' | 'TITLE_AND_EXTEND_CLOSE' | 'NONE' {
  if (status === 'DRAFT') return 'ALL';
  if (status === 'SCHEDULED' || status === 'OPEN') return 'TITLE_AND_EXTEND_CLOSE';
  return 'NONE';
}

/** BR-24 */
export function canDeleteExam(input: { status: ExamStatus; attemptCount: number }): boolean {
  return input.attemptCount === 0 && input.status === 'DRAFT';
}

/** BR-24: an exam with attempts can only be archived when it is no longer open. */
export function canArchiveExam(input: { status: ExamStatus; attemptCount: number }): boolean {
  if (input.status === 'OPEN') return false;
  if (input.attemptCount > 0 && input.status === 'SCHEDULED') return false;
  return true;
}
