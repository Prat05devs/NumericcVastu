import {GUIDES, MULANKS, PURPOSES, RASHIS, guidePath, type GuideCode} from '@sc/contracts';
import type {StoreCategory} from '@/lib/catalogue';
import {stocked} from './nav';
import {guidePhoto} from './photos';

/** One way to shop by meaning, ready to show: a tile on the home page, a landing page, or a row of chips. */
export type GuideEntry = {code: GuideCode; value: string; title: string; note: string; line: string; href: string; photo: string};

const WORDS: Record<GuideCode, (value: string) => Pick<GuideEntry, 'title' | 'note' | 'line'>> = {
  purpose: (value) => { const p = PURPOSES.find((x) => x.label === value)!; return {title: p.mood, note: p.label, line: `“${p.affirmation}”`}; },
  rashi: (value) => { const r = RASHIS.find((x) => x.label === value)!; return {title: r.label, note: `${r.hindi} · ${r.dates}`, line: `Pieces traditionally worn for ${r.label}, ruled by ${r.lord}. Dates are for the sun sign; if you know the Rashi from your birth chart, use that one.`}; },
  mulank: (value) => { const m = MULANKS.find((x) => String(x.number) === value)!; return {title: `Mulank ${m.number}`, note: `${m.planet} · ${m.stone}`, line: `For birthdays whose day adds up to ${m.number}. Ruled by ${m.planet}, with ${m.stone} and ${m.mukhi} Mukhi Rudraksha as its traditional pieces.`}; },
};

export const guideEntry = (code: GuideCode, value: string): GuideEntry => ({code, value, ...WORDS[code](value), href: guidePath(code, value), photo: guidePhoto(code, value)});
/** Every answer of one guide that has something in the shop. */
export const guideEntries = (code: GuideCode, categories: StoreCategory[] | null) => GUIDES.find((g) => g.code === code)!.values.map((v) => guideEntry(code, v)).filter((e) => !categories || stocked(categories, e.href));
