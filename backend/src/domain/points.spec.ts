import { splitPoints, sumPoints, isValidPoints } from './points';

describe('points (BR-05)', () => {
  it('BR-05: splits 10 evenly with 2 decimals, last question takes the remainder', () => {
    expect(splitPoints(3)).toEqual([3.33, 3.33, 3.34]);
    expect(splitPoints(4)).toEqual([2.5, 2.5, 2.5, 2.5]);
    expect(splitPoints(7)).toEqual([1.42, 1.42, 1.42, 1.42, 1.42, 1.42, 1.48]);
  });
  it('BR-05: total is always exactly 10', () => {
    for (let n = 1; n <= 60; n++) expect(sumPoints(splitPoints(n))).toBe(10);
  });
  it('BR-05: returns nothing for 0 questions', () => {
    expect(splitPoints(0)).toEqual([]);
  });
  it('sums decimals without floating point drift', () => {
    expect(sumPoints([0.1, 0.2, 9.7])).toBe(10);
    expect(sumPoints(['3.33', '3.33', '3.33'])).toBe(9.99);
  });
  it('validates per-question points', () => {
    expect(isValidPoints(0.25)).toBe(true);
    expect(isValidPoints(0)).toBe(false);
    expect(isValidPoints(0.125)).toBe(false);
  });
});
