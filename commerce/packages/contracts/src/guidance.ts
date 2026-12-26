/**
 * How shoppers find a piece when they do not know its name: by purpose (or mood, or the affirmation they are working
 * with), by Mulank and by Rashi. One table feeds the product details, the filters, the menus and the landing pages.
 * These are traditional associations and the shop says so wherever it shows them; none promises a result.
 */
export type Purpose = {label: string; mood: string; affirmation: string};
export const PURPOSES: Purpose[] = [
  {label: 'Money and prosperity', mood: 'Money is on my mind', affirmation: 'I welcome prosperity and use it wisely.'},
  {label: 'Career and success', mood: 'I want to move ahead', affirmation: 'I do good work, and it opens doors.'},
  {label: 'Love and relationships', mood: 'My heart needs care', affirmation: 'I give love freely and receive it openly.'},
  {label: 'Calm and patience', mood: 'I feel restless', affirmation: 'I slow down. I am calm, here and now.'},
  {label: 'Focus and study', mood: 'I can’t concentrate', affirmation: 'My mind is clear, and I finish what I begin.'},
  {label: 'Confidence and courage', mood: 'I doubt myself', affirmation: 'I trust myself, and I speak up.'},
  {label: 'Protection and grounding', mood: 'I feel drained', affirmation: 'I am safe, steady and protected.'},
  {label: 'Harmony at home', mood: 'There is tension around me', affirmation: 'My home is peaceful, and so am I.'},
  {label: 'Prayer and intuition', mood: 'I want to go inward', affirmation: 'I am quiet enough to hear my own answer.'},
  {label: 'New beginnings', mood: 'I am starting again', affirmation: 'I let go of what is over, and I begin again.'},
];

export type Planet = 'Sun' | 'Moon' | 'Jupiter' | 'Rahu' | 'Mercury' | 'Venus' | 'Ketu' | 'Saturn' | 'Mars';
export type Mulank = {number: number; planet: Planet; gemstone: string; mukhi: number; stone: string};
/** The same table as the calculator on numericcvaastu.com. `stone` is the crystal most often worn for that planet. */
export const MULANKS: Mulank[] = [
  {number: 1, planet: 'Sun', gemstone: 'Ruby (Manik)', mukhi: 1, stone: 'Sunstone'},
  {number: 2, planet: 'Moon', gemstone: 'Pearl (Moti)', mukhi: 2, stone: 'Moonstone'},
  {number: 3, planet: 'Jupiter', gemstone: 'Yellow Sapphire (Pukhraj)', mukhi: 5, stone: 'Citrine'},
  {number: 4, planet: 'Rahu', gemstone: 'Hessonite (Gomed)', mukhi: 8, stone: 'Smoky Quartz'},
  {number: 5, planet: 'Mercury', gemstone: 'Emerald (Panna)', mukhi: 4, stone: 'Green Aventurine'},
  {number: 6, planet: 'Venus', gemstone: 'Diamond or Opal', mukhi: 6, stone: 'Rose Quartz'},
  {number: 7, planet: 'Ketu', gemstone: 'Cat’s Eye (Lehsunia)', mukhi: 9, stone: 'Tiger Eye'},
  {number: 8, planet: 'Saturn', gemstone: 'Blue Sapphire (Neelam)', mukhi: 7, stone: 'Lapis Lazuli'},
  {number: 9, planet: 'Mars', gemstone: 'Red Coral (Moonga)', mukhi: 3, stone: 'Carnelian'},
];

/** `from` is the first day as month × 100 + day. */
export type Rashi = {label: string; hindi: string; dates: string; from: number; lord: Planet};
/** Dates are for the sun sign, as printed on the zodiac pieces; a rashi read from the birth chart (moon sign) can differ. */
export const RASHIS: Rashi[] = [
  {label: 'Aries (Mesh)', hindi: 'मेष', dates: '21 Mar – 19 Apr', from: 321, lord: 'Mars'},
  {label: 'Taurus (Vrishabh)', hindi: 'वृषभ', dates: '20 Apr – 20 May', from: 420, lord: 'Venus'},
  {label: 'Gemini (Mithun)', hindi: 'मिथुन', dates: '21 May – 20 Jun', from: 521, lord: 'Mercury'},
  {label: 'Cancer (Kark)', hindi: 'कर्क', dates: '21 Jun – 22 Jul', from: 621, lord: 'Moon'},
  {label: 'Leo (Simha)', hindi: 'सिंह', dates: '23 Jul – 22 Aug', from: 723, lord: 'Sun'},
  {label: 'Virgo (Kanya)', hindi: 'कन्या', dates: '23 Aug – 22 Sep', from: 823, lord: 'Mercury'},
  {label: 'Libra (Tula)', hindi: 'तुला', dates: '23 Sep – 22 Oct', from: 923, lord: 'Venus'},
  {label: 'Scorpio (Vrishchik)', hindi: 'वृश्चिक', dates: '23 Oct – 21 Nov', from: 1023, lord: 'Mars'},
  {label: 'Sagittarius (Dhanu)', hindi: 'धनु', dates: '22 Nov – 21 Dec', from: 1122, lord: 'Jupiter'},
  {label: 'Capricorn (Makar)', hindi: 'मकर', dates: '22 Dec – 19 Jan', from: 1222, lord: 'Saturn'},
  {label: 'Aquarius (Kumbh)', hindi: 'कुंभ', dates: '20 Jan – 18 Feb', from: 120, lord: 'Saturn'},
  {label: 'Pisces (Meen)', hindi: 'मीन', dates: '19 Feb – 20 Mar', from: 219, lord: 'Jupiter'},
];

/** The day of the month, added until one digit is left: 29 → 11 → 2. */
export const mulankOf = (day: number): number => (day > 9 ? mulankOf([...String(day)].reduce((sum, d) => sum + Number(d), 0)) : day);

/** The sun sign for a birthday. Capricorn runs over New Year, so it also covers the days before Aquarius starts. */
export function rashiOf(month: number, day: number): Rashi {
  const birthday = month * 100 + day;
  const latest = (all: Rashi[]) => all.reduce((a, b) => (b.from > a.from ? b : a));
  const begun = RASHIS.filter((r) => r.from <= birthday);
  return latest(begun.length ? begun : RASHIS);
}

/** The three ways to shop by meaning, in menu order. `code` is the product detail (and filter) that holds the answer. */
export const GUIDES = [
  {code: 'purpose', title: 'Shop by purpose', values: PURPOSES.map((p) => p.label)},
  {code: 'rashi', title: 'Shop by Rashi', values: RASHIS.map((r) => r.label)},
  {code: 'mulank', title: 'Shop by Mulank', values: MULANKS.map((m) => String(m.number))},
] as const;
export type GuideCode = (typeof GUIDES)[number]['code'];
export const guideSlug = (value: string) => value.toLowerCase().replace(/ \(.*/, '').replace(/[^a-z0-9]+/g, '-');
/** /shop-by/rashi/aries, /shop-by/purpose/calm-and-patience, /shop-by/mulank/3 */
export const guidePath = (code: GuideCode, value: string) => `/shop-by/${code}/${guideSlug(value)}`;
export const guideValue = (code: string, slug: string) => GUIDES.find((g) => g.code === code)?.values.find((v) => guideSlug(v) === slug);
