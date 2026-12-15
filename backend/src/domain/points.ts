/** Points are handled as integer hundredths ("cents") to avoid floating point drift. */
export const MAX_SCORE = 10;
export const toCents = (v: number | string): number => Math.round(Number(v) * 100);
export const fromCents = (c: number): number => Math.round(c) / 100;

/** BR-05: split 10 points over n questions, 2 decimals, last one takes the remainder. */
export function splitPoints(n: number, total = MAX_SCORE): number[] {
  if (!Number.isInteger(n) || n <= 0) return [];
  const totalCents = toCents(total);
  const base = Math.floor(totalCents / n);
  const result = Array.from({ length: n }, () => base);
  result[n - 1] = totalCents - base * (n - 1);
  return result.map(fromCents);
}

export function sumPoints(points: Array<number | string>): number {
  return fromCents(points.reduce<number>((acc, p) => acc + toCents(p), 0));
}

export function isValidPoints(p: number): boolean {
  return Number.isFinite(p) && p > 0 && p <= MAX_SCORE && Math.abs(p * 100 - Math.round(p * 100)) < 1e-9;
}
