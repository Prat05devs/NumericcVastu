import {MULANKS, PURPOSES, RASHIS, type Planet} from '@sc/contracts';
import type {CatalogueItem} from './types.js';

/**
 * What each piece is traditionally linked with, so shoppers can find it by purpose, Rashi or Mulank. Worked out once, when
 * the import file is made; staff can change any product's answers afterwards on its page. The rules read the "traditionally
 * linked with" line of the product's own description, so a filter never claims more than the page does.
 */
const PURPOSE_WORDS: [string, RegExp][] = [
  ['Money and prosperity', /prosper|wealth|money|fortune|luck/],
  ['Career and success', /success|leadership|business|willpower|drive|motivation|new chances|commitment/],
  ['Love and relationships', /\blove\b|affection|tender|kindness|forgiveness|venus|follow the heart/],
  ['Calm and patience', /calm|patien|peace\b|comfort|gentle|balance|simplicity|letting go/],
  ['Focus and study', /focus|learning|concentration|clear thinking|clarity|order|wisdom|logic|learn/],
  ['Confidence and courage', /confiden|courage|strength|stamina|creativity|self-belief|energy|honest speech|resolve|self-worth/],
  ['Protection and grounding', /protect|ground|steadi/],
  ['Harmony at home', /harmony|peace at home|positive energy|good cheer|\bjoy\b/],
  ['Prayer and intuition', /intuition|insight|shiva|inner|foresight|truth|nine planets/],
  ['New beginnings', /beginnings|change|hope|growth|fresh starts|renewal|new chances|optimism/],
];
const PLANET_PURPOSE: Record<Planet, string> = {
  Sun: 'Confidence and courage', Moon: 'Calm and patience', Jupiter: 'Focus and study', Rahu: 'New beginnings', Mercury: 'Focus and study',
  Venus: 'Love and relationships', Ketu: 'Prayer and intuition', Saturn: 'Career and success', Mars: 'Confidence and courage',
};
/** The planet each stone is commonly worn for. A stone that tradition does not tie to one planet is simply not listed. */
const STONE_PLANET: [RegExp, Planet][] = [
  [/sunstone|garnet|amber|ruby zoisite|golden rutile/, 'Sun'], [/moonstone|mother of pearl|selenite|howlite|white quartz/, 'Moon'],
  [/citrine|yellow calcite|yellow jade|ametrine|golden obsidian/, 'Jupiter'], [/smoky quartz|vesuvianite|labradorite|sulemani|lava/, 'Rahu'],
  [/green aventurine|green jade|peridot|malachite|moss agate|prehnite|chrysoprase|amazonite|tree agate/, 'Mercury'],
  [/rose quartz|clear quartz|rhodochrosite|rhodonite|kunzite|morganite|opalite|cherry quartz/, 'Venus'], [/cat's eye|^tiger eye/, 'Ketu'],
  [/amethyst|lapis|black obsidian|black tourmaline|iolite|sodalite|blue tiger eye|blue kyanite|black quartz|hematite|shungite/, 'Saturn'],
  [/carnelian|red jasper|bloodstone|red onyx|red aventurine|mahogany/, 'Mars'],
];
/** Yantras drawn for one planet; the others follow their stated purpose alone. */
const YANTRA_PLANET: Record<string, Planet> = {Surya: 'Sun', Budh: 'Mercury'};
/** Stones set in our own Rashi cuffs; they add to the Rashis ruled by the stone's planet. */
const CUFF_STONES: Record<string, RegExp> = {
  'Aries (Mesh)': /red jasper|^tiger eye/, 'Taurus (Vrishabh)': /carnelian|sunstone/, 'Gemini (Mithun)': /green aventurine/, 'Leo (Simha)': /^tiger eye|citrine/, 'Virgo (Kanya)': /carnelian/, 'Libra (Tula)': /howlite|lapis/,
  'Scorpio (Vrishchik)': /black obsidian/, 'Sagittarius (Dhanu)': /lapis|black obsidian/, 'Capricorn (Makar)': /garnet/, 'Aquarius (Kumbh)': /amethyst|lapis/, 'Pisces (Meen)': /citrine|^tiger eye/,
};
const MUKHI_PURPOSES: Record<number, string[]> = {
  1: ['Prayer and intuition', 'Career and success'], 2: ['Love and relationships', 'Harmony at home'], 3: ['Confidence and courage', 'New beginnings'], 4: ['Focus and study', 'Confidence and courage'],
  5: ['Calm and patience', 'Prayer and intuition'], 6: ['Love and relationships', 'Confidence and courage'], 7: ['Money and prosperity', 'Career and success'], 8: ['New beginnings', 'Career and success'],
  9: ['Confidence and courage', 'Protection and grounding'], 10: ['Protection and grounding', 'Harmony at home'], 11: ['Confidence and courage', 'Protection and grounding'], 12: ['Career and success', 'Confidence and courage'],
  13: ['Love and relationships', 'Money and prosperity'], 14: ['Protection and grounding', 'Prayer and intuition'],
};

export type Guidance = {purposes: string[]; rashis: string[]; mulanks: number[]};
const inOrder = (all: string[], some: Iterable<string>) => { const chosen = new Set(some); return all.filter((x) => chosen.has(x)); };
const ruledBy = (planet: Planet | undefined) => RASHIS.filter((r) => r.lord === planet).map((r) => r.label);

export function guidanceFor(item: CatalogueItem): Guidance {
  const done = (purposes: string[], rashis: string[], mulanks: number[]): Guidance => ({
    purposes: inOrder(PURPOSES.map((p) => p.label), purposes).slice(0, 4), rashis: inOrder(RASHIS.map((r) => r.label), rashis), mulanks: [...new Set(mulanks)].sort(),
  });
  if (item.range === 'MALA') return done(['Prayer and intuition', 'Calm and patience'], [], []);
  if (item.range === 'RUDRAKSHA') {
    if (/ganesh/i.test(item.title)) return done(['New beginnings', 'Career and success'], [], []);
    if (/gauri/i.test(item.title)) return done(['Love and relationships', 'Harmony at home'], [], []);
    const m = MULANKS.find((x) => x.mukhi === item.mukhi);
    return done(MUKHI_PURPOSES[item.mukhi] ?? [], ruledBy(m?.planet), m ? [m.number] : []);
  }
  if (item.range === 'HOME') return done(['Prayer and intuition', 'Harmony at home'], [], []);
  const number = /^(Ruling|Missing) Number (\d)/.exec(item.title);
  if (number) {
    const m = MULANKS.find((x) => x.number === Number(number[2]))!;
    return number[1] === 'Ruling' ? done([PLANET_PURPOSE[m.planet]], ruledBy(m.planet), [m.number]) : done([PLANET_PURPOSE[m.planet]], [], []);
  }
  const sign = RASHIS.find((r) => item.title.startsWith(r.label));
  if (sign) return done([PLANET_PURPOSE[sign.lord]], [sign.label], []);

  const tradition = (/Traditionally[^.]*\./.exec(item.body)?.[0] ?? '').toLowerCase();
  const purposes = PURPOSE_WORDS.filter(([, words]) => words.test(tradition)).map(([label]) => label);
  // A mix of stones follows its stated purpose; a named stone also follows its planet.
  const stones = (item.range === 'YANTRA' ? [] : item.stone !== 'Mixed' ? [item.stone] : item.range === 'BRACELET' ? item.title.replace(/ Bracelet$/, '').split(' and ') : []).map((s) => s.toLowerCase());
  const planets = item.range === 'YANTRA' ? Object.entries(YANTRA_PLANET).filter(([name]) => item.yantra.includes(name)).map(([, planet]) => planet) : stones.flatMap((s) => STONE_PLANET.filter(([re]) => re.test(s)).map(([, planet]) => planet));
  const cuffs = Object.entries(CUFF_STONES).filter(([, re]) => stones.some((s) => re.test(s))).map(([label]) => label);
  return done(purposes, [...planets.flatMap(ruledBy), ...cuffs], MULANKS.filter((m) => planets.includes(m.planet)).map((m) => m.number));
}
