import { MAX_SCORE, fromCents, toCents } from './points';

export interface GradableQuestion {
  id: string;
  points: number;
  correctOptionId: string;
}

/** FR-27 / BR-18 / BR-26: right = full points, wrong or blank = 0. */
export function gradeAttempt(
  questions: GradableQuestion[],
  answers: Map<string, string | null | undefined>,
): { perQuestion: { id: string; isCorrect: boolean; points: number }[]; rawScore: number } {
  let total = 0;
  const perQuestion = questions.map((q) => {
    const chosen = answers.get(q.id);
    const isCorrect = !!chosen && chosen === q.correctOptionId;
    const cents = isCorrect ? toCents(q.points) : 0;
    total += cents;
    return { id: q.id, isCorrect, points: fromCents(cents) };
  });
  return { perQuestion, rawScore: fromCents(total) };
}

/** BR-19: round to the nearest multiple of `step` (half up), clamp to 0–10. */
export function roundToStep(raw: number, step: number): number {
  const stepCents = toCents(step);
  const rawCents = toCents(raw);
  const rounded = Math.floor((rawCents + stepCents / 2) / stepCents) * stepCents;
  return fromCents(Math.min(Math.max(rounded, 0), toCents(MAX_SCORE)));
}
