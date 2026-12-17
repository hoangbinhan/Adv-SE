import {
  buildStats, canExportReports, canPublishResults, gradeBand, officialScore, resultVisibility, scoreSummary, VisibilityInput,
} from './results';

const quiz: VisibilityInput['exam'] = {
  type: 'QUIZ', status: 'OPEN', showAnswers: true, showScoreImmediately: true, maxAttempts: 3,
};
const graded = { status: 'GRADED' as const };

describe('resultVisibility (BR-22, BR-28)', () => {
  it('BR-22: EXAM hides score and answers until results are published', () => {
    const exam = { ...quiz, type: 'EXAM' as const, maxAttempts: 1, status: 'CLOSED' as const };
    expect(resultVisibility({ exam, attempt: graded, attemptsUsed: 1 })).toEqual({ showScore: false, showAnswers: false });
    expect(resultVisibility({ exam: { ...exam, status: 'PUBLISHED' }, attempt: graded, attemptsUsed: 1 })).toEqual({
      showScore: true, showAnswers: true,
    });
  });
  it('BR-22: QUIZ with "show score now" shows the score after grading', () => {
    expect(resultVisibility({ exam: quiz, attempt: graded, attemptsUsed: 1 }).showScore).toBe(true);
    expect(resultVisibility({ exam: { ...quiz, showScoreImmediately: false }, attempt: graded, attemptsUsed: 1 }).showScore).toBe(false);
  });
  it('BR-28: multi-attempt QUIZ shows answers only when attempts are used up or it is closed', () => {
    expect(resultVisibility({ exam: quiz, attempt: graded, attemptsUsed: 1 }).showAnswers).toBe(false);
    expect(resultVisibility({ exam: quiz, attempt: graded, attemptsUsed: 3 }).showAnswers).toBe(true);
    expect(resultVisibility({ exam: { ...quiz, status: 'CLOSED' }, attempt: graded, attemptsUsed: 1 }).showAnswers).toBe(true);
  });
  it('BR-35: Bài tập with unlimited attempts shows answers after each graded attempt', () => {
    expect(resultVisibility({ exam: { ...quiz, maxAttempts: null }, attempt: graded, attemptsUsed: 1 }).showAnswers).toBe(true);
    expect(resultVisibility({ exam: { ...quiz, maxAttempts: null, showAnswers: false }, attempt: graded, attemptsUsed: 1 }).showAnswers).toBe(false);
  });
  it('FR-30: answers stay hidden when the teacher did not enable them', () => {
    expect(resultVisibility({ exam: { ...quiz, showAnswers: false }, attempt: graded, attemptsUsed: 3 }).showAnswers).toBe(false);
  });
  it('nothing is visible before grading', () => {
    expect(resultVisibility({ exam: quiz, attempt: { status: 'SUBMITTED' }, attemptsUsed: 3 })).toEqual({ showScore: false, showAnswers: false });
  });
});

describe('officialScore (BR-21)', () => {
  const scores = [6, 8.5, 7];
  it('BR-21: highest / latest / average', () => {
    expect(officialScore(scores, 'HIGHEST', 0.25)).toBe(8.5);
    expect(officialScore(scores, 'LATEST', 0.25)).toBe(7);
    expect(officialScore(scores, 'AVERAGE', 0.25)).toBe(7.25);
  });
  it('no attempts → null', () => {
    expect(officialScore([], 'HIGHEST', 0.25)).toBeNull();
  });
});

describe('canPublishResults (BR-23)', () => {
  it('BR-23: only when closed and fully graded', () => {
    expect(canPublishResults({ status: 'OPEN', ungradedCount: 0 }).code).toBe('EXAM_NOT_CLOSED');
    expect(canPublishResults({ status: 'CLOSED', ungradedCount: 2 }).code).toBe('UNGRADED_ATTEMPTS');
    expect(canPublishResults({ status: 'CLOSED', ungradedCount: 0 }).ok).toBe(true);
  });
});

describe('buildStats (FR-31)', () => {
  it('FR-31: empty when nobody submitted', () => {
    expect(buildStats([], []).empty).toBe(true);
  });
  it('FR-31: average, highest, lowest, histogram and per-question rate', () => {
    const s = buildStats([10, 7.5, 4], [{ examQuestionId: 'q1', correct: 2, total: 3 }]);
    expect(s).toMatchObject({ empty: false, submitted: 3, average: 7.17, highest: 10, lowest: 4 });
    expect(s.histogram[9]).toBe(1);
    expect(s.histogram[7]).toBe(1);
    expect(s.histogram[4]).toBe(1);
    expect(s.questions[0].rate).toBe(66.7);
  });
});

describe('reports after the test (FR-39, BR-36)', () => {
  it('BR-36: Bài kiểm tra reports only after it ends', () => {
    expect(canExportReports({ type: 'EXAM', status: 'OPEN' })).toMatchObject({ ok: false, code: 'TEST_NOT_ENDED' });
    expect(canExportReports({ type: 'EXAM', status: 'SCHEDULED' }).ok).toBe(false);
    expect(canExportReports({ type: 'EXAM', status: 'CLOSED' }).ok).toBe(true);
    expect(canExportReports({ type: 'EXAM', status: 'PUBLISHED' }).ok).toBe(true);
    expect(canExportReports({ type: 'QUIZ', status: 'OPEN' }).ok).toBe(true);
  });
  it('gradeBand uses the 10-point bands', () => {
    expect([10, 8, 7.9, 6.5, 6.4, 5, 4.9, 3.5, 3.4, 0].map(gradeBand)).toEqual([
      'Giỏi', 'Giỏi', 'Khá', 'Khá', 'Trung bình', 'Trung bình', 'Yếu', 'Yếu', 'Kém', 'Kém',
    ]);
  });
  it('scoreSummary counts, averages and splits by band', () => {
    const s = scoreSummary([9, 7, 5, 3]);
    expect(s).toMatchObject({ count: 4, average: 6, median: 6, highest: 9, lowest: 3, passCount: 3, passRate: 75 });
    expect(s.stdDev).toBe(2.24);
    expect(s.bands).toMatchObject({ 'Giỏi': 1, 'Khá': 1, 'Trung bình': 1, 'Yếu': 0, 'Kém': 1 });
  });
  it('scoreSummary of no scores is empty', () => {
    expect(scoreSummary([])).toMatchObject({ count: 0, average: null, passCount: 0 });
  });
});
