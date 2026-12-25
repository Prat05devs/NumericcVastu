import {describe, expect, it} from 'vitest';
import {GUIDES, MULANKS, SHARED_ATTRIBUTES, guidePath, guideValue, mulankOf, rashiOf} from '../src/index.js';

describe('shop by purpose, Rashi and Mulank', () => {
  it('adds the day of birth down to one digit', () => {
    expect([1, 9, 10, 19, 28, 29, 31].map(mulankOf)).toEqual([1, 9, 1, 1, 1, 2, 4]);
  });
  it('gives every number its own planet and mukhi', () => {
    expect(new Set(MULANKS.map((m) => m.planet)).size).toBe(9);
    expect(new Set(MULANKS.map((m) => m.mukhi)).size).toBe(9);
  });
  it('finds the sun sign on the first and last day of a sign, and across New Year', () => {
    const sign = (month: number, day: number) => rashiOf(month, day).label.split(' ')[0];
    expect([sign(3, 21), sign(4, 19), sign(4, 20)]).toEqual(['Aries', 'Aries', 'Taurus']);
    expect([sign(12, 21), sign(12, 22), sign(1, 1), sign(1, 19), sign(1, 20)]).toEqual(['Sagittarius', 'Capricorn', 'Capricorn', 'Capricorn', 'Aquarius']);
  });
  it('gives every answer its own page address that leads back to it', () => {
    const paths = GUIDES.flatMap((g) => g.values.map((v) => { const path = guidePath(g.code, v); expect(guideValue(g.code, path.split('/').at(-1)!)).toBe(v); return path; }));
    expect(new Set(paths).size).toBe(paths.length);
    expect(guideValue('rashi', 'nobody')).toBeUndefined();
    expect(guideValue('other', 'aries')).toBeUndefined();
  });
  it('never uses a comma inside an answer, because several answers are separated by one', () => {
    expect(SHARED_ATTRIBUTES.flatMap((a) => a.options ?? []).filter((o) => o.includes(','))).toEqual([]);
  });
});
