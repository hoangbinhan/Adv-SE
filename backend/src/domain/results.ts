import { ExamStatus } from './exam-status';
import { ExamType, ScoringMethod } from './exam-settings';
import { roundToStep } from './grading';

export interface VisibilityInput {
  exam: {
    type: ExamType;
    status: ExamStatus;
    showAnswers: boolean;
    showScoreImmediately: boolean;
    maxAttempts: number;
  };
  attempt: { status: 'IN_PROGRESS' | 'SUBMITTED' | 'GRADED' };
  attemptsUsed: number;
}

/** BR-22, BR-28: decides whether a student may see the score and the correct answers. */
export function resultVisibility({ exam, attempt, attemptsUsed }: VisibilityInput): {
  showScore: boolean;
  showAnswers: boolean;
} {
  const graded = attempt.status === 'GRADED';
  const published = exam.status === 'PUBLISHED';
  const showScore = graded && (published || (exam.type === 'QUIZ' && exam.showScoreImmediately));
  let showAnswers = false;
  if (graded && exam.showAnswers) {
    if (exam.type === 'EXAM') showAnswers = published;
    else showAnswers = attemptsUsed >= exam.maxAttempts || exam.status === 'CLOSED' || published;
  }
  return { showScore, showAnswers };
}

/** BR-21: scores ordered by attempt number. */
export function officialScore(scores: number[], method: ScoringMethod, step: number): number | null {
  if (!scores.length) return null;
  if (method === 'HIGHEST') return Math.max(...scores);
  if (method === 'LATEST') return scores[scores.length - 1];
  return roundToStep(scores.reduce((a, b) => a + b, 0) / scores.length, step);
}

/** BR-23 */
export function canPublishResults(input: { status: ExamStatus; ungradedCount: number }): {
  ok: boolean;
  code?: string;
  message?: string;
} {
  if (input.status === 'PUBLISHED') return { ok: false, code: 'ALREADY_PUBLISHED', message: 'Kết quả đã được công bố' };
  if (input.status !== 'CLOSED')
    return { ok: false, code: 'EXAM_NOT_CLOSED', message: 'Chỉ công bố được khi bài thi đã đóng' };
  if (input.ungradedCount > 0)
    return {
      ok: false,
      code: 'UNGRADED_ATTEMPTS',
      message: `Còn ${input.ungradedCount} lượt làm chưa chấm xong`,
    };
  return { ok: true };
}

export interface ExamStats {
  empty: boolean;
  submitted: number;
  average: number | null;
  highest: number | null;
  lowest: number | null;
  /** 10 bins: [0,1), [1,2), … [9,10] */
  histogram: number[];
  questions: { examQuestionId: string; correct: number; total: number; rate: number }[];
}

/** FR-31 */
export function buildStats(
  officialScores: number[],
  perQuestion: { examQuestionId: string; correct: number; total: number }[],
): ExamStats {
  const histogram = Array.from({ length: 10 }, () => 0);
  for (const s of officialScores) histogram[Math.min(9, Math.max(0, Math.floor(s)))]++;
  const n = officialScores.length;
  return {
    empty: n === 0,
    submitted: n,
    average: n ? Math.round((officialScores.reduce((a, b) => a + b, 0) / n) * 100) / 100 : null,
    highest: n ? Math.max(...officialScores) : null,
    lowest: n ? Math.min(...officialScores) : null,
    histogram,
    questions: perQuestion.map((q) => ({ ...q, rate: q.total ? Math.round((q.correct / q.total) * 1000) / 10 : 0 })),
  };
}
