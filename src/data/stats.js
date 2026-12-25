/**
 * Every figure the site states (views, consultations, followers…), in one place. The team updates them in the back
 * office (Website numbers); lib/figures.js brings the saved numbers here before a page is rendered. Pages, meta
 * descriptions, structured data, llms.txt and the site guide read them through stat() while they render, so text that
 * holds a figure must be built then too (a function or a getter), never once when the file loads.
 *
 * DEFAULTS show until a number is saved in the back office, or if it cannot be reached. The same keys are listed in
 * commerce/packages/contracts/src/figures.ts. No imports, so plain Node scripts can load the data files that use it.
 */
const DEFAULTS = {
  views: 80_000_000, // client, 21 October 2026
  consultations: 20_000, // Instagram bio, October 2026
  podcasts: 80, // client, 3 November 2026
  years: 7, // Instagram bio, October 2026
  followers: 25_000, // client, 2 November 2026
  students: 1_500, // source not recorded; see docs/OWNER-QUESTIONS.md
  instagramPosts: 1_382, instagramFollowing: 410, // instagram.com, 10 October 2026
  galleryAwards: 25, galleryEvents: 30, galleryMedia: 30, galleryCertificates: 50, // client, 5 November 2026
};
let figures = DEFAULTS;

/** Takes the back office's numbers; anything missing or not a whole number keeps its default. */
export function setFigures(saved) {
  figures = Object.fromEntries(Object.entries(DEFAULTS).map(([key, value]) => [key, Number.isSafeInteger(saved?.[key]) && saved[key] > 0 ? saved[key] : value]));
}
/** The number itself, e.g. figure('podcasts') → 80. */
export const figure = (key) => figures[key];
/** The number as the site states it, e.g. stat('consultations') → '20,000+'. */
export const stat = (key) => `${figures[key].toLocaleString('en-US')}+`;

/** The homepage band. `live` makes a figure tick upwards on screen from the saved number: a random [min, max] added every
 *  `every` ms (components/LiveCount.jsx). Leave it off for figures that should stay fixed. */
export const homeStats = () => [
  {key: 'views', label: 'Views across all platforms', live: {step: [3, 19], every: 1600}},
  {key: 'consultations', label: 'Consultations', live: {step: [1, 1], every: 9000}},
  {key: 'podcasts', label: 'Podcast conversations'},
  {key: 'years', label: 'Years of practice'},
  {key: 'followers', label: 'Instagram followers', live: {step: [1, 2], every: 6000}},
].map((item) => ({...item, value: stat(item.key)}));

/** Career milestones on the gallery page. */
export const galleryMilestones = () => [[stat('galleryAwards'), 'Awards'], [stat('galleryEvents'), 'Events and talks'], [stat('galleryMedia'), 'Media features'], [stat('galleryCertificates'), 'Certificates']];
