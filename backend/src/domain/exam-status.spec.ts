import {
  allowedEditsFor, canArchiveExam, canDeleteExam, canPublish, EXAM_CODE_PATTERN, generateExamCode,
  nextExamStatus, statusAfterPublish,
} from './exam-status';
import { seededRng } from './random';

const t = (iso: string) => new Date(iso);
const open = t('2026-12-20T01:00:00Z');
const close = t('2026-12-20T02:00:00Z');

describe('exam status machine (BR-09)', () => {
  it('BR-09: published EXAM waits for its open time', () => {
    expect(statusAfterPublish({ type: 'EXAM', openAt: open, closeAt: close }, t('2026-12-20T00:00:00Z'))).toBe('SCHEDULED');
  });
  it('BR-09: QUIZ without times opens immediately', () => {
    expect(statusAfterPublish({ type: 'QUIZ', openAt: null, closeAt: null }, t('2026-12-20T00:00:00Z'))).toBe('OPEN');
  });
  it('BR-34: Bài tập (QUIZ) opens at publish even if it has an open time', () => {
    expect(statusAfterPublish({ type: 'QUIZ', openAt: open, closeAt: close }, t('2026-12-20T00:00:00Z'))).toBe('OPEN');
  });
  it('BR-09: moves SCHEDULED → OPEN → CLOSED by time', () => {
    const e = { type: 'EXAM' as const, openAt: open, closeAt: close };
    expect(nextExamStatus({ ...e, status: 'SCHEDULED' }, t('2026-12-20T01:00:00Z'))).toBe('OPEN');
    expect(nextExamStatus({ ...e, status: 'OPEN' }, t('2026-12-20T01:59:59Z'))).toBe('OPEN');
    expect(nextExamStatus({ ...e, status: 'OPEN' }, t('2026-12-20T02:00:00Z'))).toBe('CLOSED');
    expect(nextExamStatus({ ...e, status: 'SCHEDULED' }, t('2026-12-21T00:00:00Z'))).toBe('CLOSED');
  });
  it('BR-09: never goes backwards and never leaves DRAFT by itself', () => {
    const e = { type: 'EXAM' as const, openAt: open, closeAt: close };
    expect(nextExamStatus({ ...e, status: 'CLOSED' }, t('2026-12-19T00:00:00Z'))).toBe('CLOSED');
    expect(nextExamStatus({ ...e, status: 'PUBLISHED' }, t('2026-12-19T00:00:00Z'))).toBe('PUBLISHED');
    expect(nextExamStatus({ ...e, status: 'DRAFT' }, t('2026-12-21T00:00:00Z'))).toBe('DRAFT');
  });
});

describe('canPublish (BR-05)', () => {
  const now = t('2026-12-20T00:00:00Z');
  it('BR-05: blocks an empty exam', () => {
    expect(canPublish({ status: 'DRAFT', questionCount: 0, totalPoints: 0, closeAt: null }, now).code).toBe('EXAM_EMPTY');
  });
  it('BR-05: blocks when the total is not 10 and reports it', () => {
    const r = canPublish({ status: 'DRAFT', questionCount: 3, totalPoints: 9.99, closeAt: null }, now);
    expect(r).toMatchObject({ ok: false, code: 'TOTAL_POINTS_NOT_10' });
    expect(r.message).toContain('9,99');
  });
  it('BR-05: allows exactly 10', () => {
    expect(canPublish({ status: 'DRAFT', questionCount: 3, totalPoints: 10, closeAt: close }, now).ok).toBe(true);
  });
  it('blocks when the close time is already past', () => {
    expect(canPublish({ status: 'DRAFT', questionCount: 1, totalPoints: 10, closeAt: open }, close).code).toBe('CLOSE_TIME_PASSED');
  });
});

describe('generateExamCode (BR-07)', () => {
  it('BR-07: 6 upper-case letters or digits', () => {
    const rng = seededRng(42);
    for (let i = 0; i < 200; i++) expect(generateExamCode(rng)).toMatch(EXAM_CODE_PATTERN);
  });
});

describe('edit / delete / archive rules (BR-06, BR-24)', () => {
  it('BR-06: published and not closed → only title and later close time', () => {
    expect(allowedEditsFor('DRAFT')).toBe('ALL');
    expect(allowedEditsFor('OPEN')).toBe('TITLE_AND_EXTEND_CLOSE');
    expect(allowedEditsFor('SCHEDULED')).toBe('TITLE_AND_EXTEND_CLOSE');
    expect(allowedEditsFor('CLOSED')).toBe('NONE');
  });
  it('BR-24: an exam with attempts can never be deleted', () => {
    expect(canDeleteExam({ status: 'CLOSED', attemptCount: 3 })).toBe(false);
    expect(canDeleteExam({ status: 'DRAFT', attemptCount: 0 })).toBe(true);
  });
  it('BR-24: archive only when not open', () => {
    expect(canArchiveExam({ status: 'OPEN', attemptCount: 3 })).toBe(false);
    expect(canArchiveExam({ status: 'CLOSED', attemptCount: 3 })).toBe(true);
  });
});
