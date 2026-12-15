import { availableByLevel, pickRandomByLevel, seededRng, shuffle } from './random';

const pool = {
  NB: ['n1', 'n2', 'n3', 'n4', 'n5'],
  TH: ['t1', 't2', 't3'],
  VD: ['v1'],
};

describe('pickRandomByLevel (FR-11, BR-08)', () => {
  it('BR-08: picks the requested number per level without repeats', () => {
    const r = pickRandomByLevel(pool, { NB: 3, TH: 2, VD: 1 }, seededRng(1));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.picked).toHaveLength(6);
    expect(new Set(r.picked).size).toBe(6);
    expect(r.picked.filter((id) => id.startsWith('n'))).toHaveLength(3);
  });
  it('BR-08: is deterministic for the same seed (one pick shared by all students)', () => {
    expect(pickRandomByLevel(pool, { NB: 2 }, seededRng(7))).toEqual(pickRandomByLevel(pool, { NB: 2 }, seededRng(7)));
  });
  it('BR-08: reports the missing count for each short level and picks nothing', () => {
    const r = pickRandomByLevel(pool, { NB: 2, TH: 5, VD: 3 }, seededRng(1));
    expect(r).toEqual({
      ok: false,
      shortages: [
        { levelId: 'TH', requested: 5, available: 3, missing: 2 },
        { levelId: 'VD', requested: 3, available: 1, missing: 2 },
      ],
    });
  });
  it('BR-08: never re-picks questions already in the exam', () => {
    const r = pickRandomByLevel(pool, { TH: 2 }, seededRng(3), ['t1']);
    expect(r.ok && r.picked.sort()).toEqual(['t2', 't3']);
    expect(pickRandomByLevel(pool, { TH: 3 }, seededRng(3), ['t1']).ok).toBe(false);
  });
  it('shuffle keeps every element', () => {
    const items = Array.from({ length: 50 }, (_, i) => i);
    expect(shuffle(items, seededRng(5)).sort((a, b) => a - b)).toEqual(items);
  });
});

describe('availableByLevel (FR-11)', () => {
  it('counts distinct questions per level, minus those already in the exam', () => {
    expect(availableByLevel({ NB: ['a', 'b', 'b', 'c'], TH: ['d'], VDC: [] }, ['a', 'd'])).toEqual({ NB: 2, TH: 0, VDC: 0 });
  });
});
