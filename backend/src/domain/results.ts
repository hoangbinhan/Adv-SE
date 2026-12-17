import { ExamStatus } from './exam-status';
import { ExamType, ScoringMethod } from './exam-settings';
import { roundToStep } from './grading';

export interface VisibilityInput {
  exam: {
    type: ExamType;
    status: ExamStatus;
    showAnswers: boolean;
    showScoreImmediately: boolean;
    maxAttempts: number | null;
  };
  attempt: { status: 'IN_PROGRESS' | 'SUBMITTED' | 'GRADED' };
  attemptsUsed: number;
}

/** BR-22, BR-28, BR-35: decides whether a student may see the score and the correct answers. */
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
    else if (exam.maxAttempts === null) showAnswers = true; // BR-35: bài tập không giới hạn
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
    return { ok: false, code: 'EXAM_NOT_CLOSED', message: 'Chỉ công bố được khi đề đã đóng' };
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

/** BR-36: a test (bài kiểm tra) can be exported only after it has ended; an exercise (bài tập) any time. */
export function canExportReports(exam: { type: ExamType; status: ExamStatus }): { ok: boolean; code?: string; message?: string } {
  if (exam.type === 'EXAM' && exam.status !== 'CLOSED' && exam.status !== 'PUBLISHED')
    return { ok: false, code: 'TEST_NOT_ENDED', message: 'Bài kiểm tra chưa kết thúc, chưa xuất được báo cáo' };
  return { ok: true };
}

export type GradeBand = 'Giỏi' | 'Khá' | 'Trung bình' | 'Yếu' | 'Kém';
export const GRADE_BANDS: GradeBand[] = ['Giỏi', 'Khá', 'Trung bình', 'Yếu', 'Kém'];
export const PASS_MARK = 5;

/** Xếp loại theo điểm chính thức: ≥ 8, ≥ 6,5, ≥ 5, ≥ 3,5, còn lại. */
export function gradeBand(score: number): GradeBand {
  if (score >= 8) return 'Giỏi';
  if (score >= 6.5) return 'Khá';
  if (score >= PASS_MARK) return 'Trung bình';
  if (score >= 3.5) return 'Yếu';
  return 'Kém';
}

export interface ScoreSummary {
  count: number;
  average: number | null;
  median: number | null;
  stdDev: number | null;
  highest: number | null;
  lowest: number | null;
  passCount: number;
  passRate: number | null;
  bands: Record<GradeBand, number>;
}

const r2 = (x: number) => Math.round(x * 100) / 100;

/** FR-39: figures of the score statistics file. stdDev is the population standard deviation. */
export function scoreSummary(scores: number[]): ScoreSummary {
  const bands = Object.fromEntries(GRADE_BANDS.map((b) => [b, 0])) as Record<GradeBand, number>;
  for (const s of scores) bands[gradeBand(s)]++;
  const n = scores.length;
  if (!n) return { count: 0, average: null, median: null, stdDev: null, highest: null, lowest: null, passCount: 0, passRate: null, bands };
  const sorted = [...scores].sort((a, b) => a - b);
  const mean = sorted.reduce((a, b) => a + b, 0) / n;
  const median = n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
  const variance = sorted.reduce((a, b) => a + (b - mean) ** 2, 0) / n;
  const passCount = sorted.filter((s) => s >= PASS_MARK).length;
  return {
    count: n,
    average: r2(mean),
    median: r2(median),
    stdDev: r2(Math.sqrt(variance)),
    highest: sorted[n - 1],
    lowest: sorted[0],
    passCount,
    passRate: Math.round((passCount / n) * 1000) / 10,
    bands,
  };
}
