export type Rng = () => number;

/** Fisher–Yates, returns a new array. */
export function shuffle<T>(items: readonly T[], rng: Rng = Math.random): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Deterministic PRNG for tests (mulberry32). */
export function seededRng(seed: number): Rng {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Shortage {
  levelId: string;
  requested: number;
  available: number;
  missing: number;
}

/**
 * FR-11 / BR-08: pick `counts[level]` distinct questions per level, once.
 * `exclude` holds ids already in the exam so they are never repeated.
 */
export function pickRandomByLevel(
  poolByLevel: Record<string, string[]>,
  counts: Record<string, number>,
  rng: Rng = Math.random,
  exclude: Iterable<string> = [],
): { ok: true; picked: string[] } | { ok: false; shortages: Shortage[] } {
  const excluded = new Set(exclude);
  const shortages: Shortage[] = [];
  const picked: string[] = [];
  const seen = new Set<string>();
  for (const [levelId, requested] of Object.entries(counts)) {
    if (!requested || requested <= 0) continue;
    const pool = [...new Set(poolByLevel[levelId] ?? [])].filter((id) => !excluded.has(id) && !seen.has(id));
    if (pool.length < requested) {
      shortages.push({ levelId, requested, available: pool.length, missing: requested - pool.length });
      continue;
    }
    for (const id of shuffle(pool, rng).slice(0, requested)) {
      picked.push(id);
      seen.add(id);
    }
  }
  if (shortages.length) return { ok: false, shortages };
  return { ok: true, picked };
}

/**
 * FR-11: how many questions each level still offers (pool minus `exclude`),
 * so the form only shows levels that can actually be picked.
 */
export function availableByLevel(poolByLevel: Record<string, string[]>, exclude: Iterable<string> = []): Record<string, number> {
  const excluded = new Set(exclude);
  return Object.fromEntries(
    Object.entries(poolByLevel).map(([levelId, ids]) => [levelId, [...new Set(ids)].filter((id) => !excluded.has(id)).length]),
  );
}
