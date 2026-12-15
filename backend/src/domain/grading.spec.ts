import { gradeAttempt, roundToStep } from './grading';

describe('gradeAttempt (FR-27, BR-18, BR-26)', () => {
  const qs = [
    { id: 'q1', points: 3.33, correctOptionId: 'a' },
    { id: 'q2', points: 3.33, correctOptionId: 'T' },
    { id: 'q3', points: 3.34, correctOptionId: 'c' },
  ];
  it('BR-18: right answers get full points, wrong get 0', () => {
    const r = gradeAttempt(qs, new Map([['q1', 'a'], ['q2', 'F'], ['q3', 'c']]));
    expect(r.rawScore).toBe(6.67);
    expect(r.perQuestion.map((p) => p.isCorrect)).toEqual([true, false, true]);
  });
  it('BR-26: blank answers count as 0 and are still graded', () => {
    const r = gradeAttempt(qs, new Map([['q1', null]]));
    expect(r.rawScore).toBe(0);
    expect(r.perQuestion).toHaveLength(3);
  });
  it('all correct = 10', () => {
    expect(gradeAttempt(qs, new Map([['q1', 'a'], ['q2', 'T'], ['q3', 'c']])).rawScore).toBe(10);
  });
});

describe('roundToStep (BR-19)', () => {
  it('BR-19: rounds to the nearest multiple of the step', () => {
    expect(roundToStep(6.67, 0.25)).toBe(6.75);
    expect(roundToStep(6.62, 0.25)).toBe(6.5);
    expect(roundToStep(6.625, 0.25)).toBe(6.75);
    expect(roundToStep(7.05, 0.1)).toBe(7.1);
    expect(roundToStep(7.24, 0.5)).toBe(7);
    expect(roundToStep(7.25, 0.5)).toBe(7.5);
  });
  it('BR-19: stays within 0–10', () => {
    expect(roundToStep(9.99, 0.5)).toBe(10);
    expect(roundToStep(0, 0.25)).toBe(0);
    expect(roundToStep(12, 0.25)).toBe(10);
  });
});
