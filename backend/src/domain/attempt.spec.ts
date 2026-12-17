import { acceptsAnswerAt, blurOutcome, buildAttemptOrder, computeDeadline, joinCheck, JoinExam } from './attempt';
import { seededRng } from './random';

const t = (iso: string) => new Date(iso);

describe('computeDeadline (BR-10)', () => {
  it('BR-10: start + duration when the close time is later', () => {
    expect(computeDeadline(t('2026-12-20T01:00:00Z'), 45, t('2026-12-20T03:00:00Z'))).toEqual(t('2026-12-20T01:45:00Z'));
  });
  it('BR-10: close time when it comes first (late start)', () => {
    expect(computeDeadline(t('2026-12-20T01:40:00Z'), 45, t('2026-12-20T02:00:00Z'))).toEqual(t('2026-12-20T02:00:00Z'));
  });
  it('BR-10: extending the close time never exceeds start + duration', () => {
    expect(computeDeadline(t('2026-12-20T01:40:00Z'), 45, t('2026-12-20T05:00:00Z'))).toEqual(t('2026-12-20T02:25:00Z'));
  });
});

describe('acceptsAnswerAt (BR-16)', () => {
  const deadline = t('2026-12-20T02:00:00Z');
  it('BR-16: accepts within 30 seconds after the deadline', () => {
    expect(acceptsAnswerAt(deadline, t('2026-12-20T02:00:29Z'))).toBe(true);
    expect(acceptsAnswerAt(deadline, t('2026-12-20T02:00:30Z'))).toBe(true);
  });
  it('BR-16: rejects more than 30 seconds late', () => {
    expect(acceptsAnswerAt(deadline, t('2026-12-20T02:00:31Z'))).toBe(false);
  });
});

describe('buildAttemptOrder (FR-18, BR-14)', () => {
  const qs = [
    { id: 'q1', type: 'SINGLE_CHOICE' as const, optionIds: ['a', 'b', 'c', 'd'] },
    { id: 'q2', type: 'TRUE_FALSE' as const, optionIds: ['T', 'F'] },
    { id: 'q3', type: 'SINGLE_CHOICE' as const, optionIds: ['e', 'f', 'g', 'h'] },
  ];
  it('BR-14: keeps the original order when shuffling is off', () => {
    const r = buildAttemptOrder(qs, { shuffleQuestions: false, shuffleOptions: false });
    expect(r.questionOrder).toEqual(['q1', 'q2', 'q3']);
    expect(r.optionOrder.q1).toEqual(['a', 'b', 'c', 'd']);
  });
  it('BR-14: shuffles a permutation and never shuffles Đúng/Sai', () => {
    const r = buildAttemptOrder(qs, { shuffleQuestions: true, shuffleOptions: true }, seededRng(9));
    expect([...r.questionOrder].sort()).toEqual(['q1', 'q2', 'q3']);
    expect([...r.optionOrder.q1].sort()).toEqual(['a', 'b', 'c', 'd']);
    expect(r.optionOrder.q2).toEqual(['T', 'F']);
  });
});

describe('joinCheck (FR-17, BR-09, BR-11, BR-12)', () => {
  const exam: JoinExam = {
    status: 'OPEN', archived: false, type: 'EXAM', durationMinutes: 45, maxAttempts: 1,
    openAt: t('2026-12-20T01:00:00Z'), closeAt: t('2026-12-20T02:00:00Z'),
  };
  const now = t('2026-12-20T01:30:00Z');
  const fresh = { attemptsUsed: 0, hasInProgress: false };
  it('BR-09: unknown, draft or archived exams look like a wrong code', () => {
    expect(joinCheck(null, now, fresh)).toEqual({ ok: false, error: 'INVALID_CODE' });
    expect(joinCheck({ ...exam, status: 'DRAFT' }, now, fresh)).toEqual({ ok: false, error: 'INVALID_CODE' });
    expect(joinCheck({ ...exam, archived: true }, now, fresh)).toEqual({ ok: false, error: 'INVALID_CODE' });
  });
  it('BR-09: not open yet / ended', () => {
    expect(joinCheck({ ...exam, status: 'SCHEDULED' }, now, fresh)).toEqual({ ok: false, error: 'NOT_OPEN_YET' });
    expect(joinCheck({ ...exam, status: 'CLOSED' }, now, fresh)).toEqual({ ok: false, error: 'EXAM_ENDED' });
  });
  it('BR-10: shows the real minutes left when joining late', () => {
    expect(joinCheck(exam, now, fresh)).toEqual({ ok: true, resume: false, attemptsLeft: 1, effectiveMinutes: 30, late: true });
  });
  it('BR-11: no attempts left', () => {
    expect(joinCheck(exam, now, { attemptsUsed: 1, hasInProgress: false })).toEqual({ ok: false, error: 'NO_ATTEMPTS_LEFT' });
  });
  it('FR-38: Bài tập with unlimited attempts never runs out', () => {
    const quiz = { ...exam, type: 'QUIZ' as const, maxAttempts: null, openAt: null, closeAt: null };
    expect(joinCheck(quiz, now, { attemptsUsed: 25, hasInProgress: false })).toMatchObject({ ok: true, attemptsLeft: null });
  });
  it('BR-12: resumes the attempt in progress', () => {
    expect(joinCheck(exam, now, { attemptsUsed: 1, hasInProgress: true })).toMatchObject({ ok: true, resume: true });
  });
});

describe('blurOutcome (BR-17)', () => {
  it('BR-17: warns up to 3 times', () => {
    expect(blurOutcome(3, 'AUTO_SUBMIT')).toBe('WARN');
  });
  it('BR-17: the 4th time follows the exam setting', () => {
    expect(blurOutcome(4, 'AUTO_SUBMIT')).toBe('AUTO_SUBMIT');
    expect(blurOutcome(4, 'LOG_ONLY')).toBe('LOG');
  });
});
