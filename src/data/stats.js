/**
 * Every figure the site states (consultations, years, views…), in one place. Pages, meta descriptions, structured data,
 * llms.txt and the site guide read them through stat(). No imports beyond podcasts.js, so plain Node scripts
 * (tests/catalogue.mjs) can load the data files that use it.
 */
import {PODCAST_CONVERSATIONS} from './podcasts.js';

/** Reconfirm each figure with the client before launch; `source` records where it came from.
 *  `live` makes the figure tick upwards on screen like a live subscriber counter: a random [min, max]
 *  added every `every` ms (components/LiveCount.jsx). Leave it off for figures that should stay fixed. */
export const stats = [
  {value: '80,000,000+', label: 'Views across all platforms', source: 'Client, 21 October 2026', live: {step: [3, 19], every: 1600}},
  {value: '20,000+', label: 'Consultations', source: 'Instagram bio, October 2026', live: {step: [1, 1], every: 9000}},
  {value: `${PODCAST_CONVERSATIONS}+`, label: 'Podcast conversations', source: 'Client, 3 November 2026'},
  {value: '7+', label: 'Years of practice', source: 'Instagram bio, October 2026'},
  {value: '25,000+', label: 'Instagram followers', source: 'Client, 2 November 2026', live: {step: [1, 2], every: 6000}},
];
/** A figure from `stats` by its label, e.g. stat('Consultations') → '20,000+'. Pages, meta descriptions and structured data all read figures through this. */
export const stat = (label) => stats.find((s) => s.label === label)?.value;
/** Shown on course pages only. Source not recorded; listed in docs/OWNER-QUESTIONS.md. */
export const studentsTrained = '1,500+';
