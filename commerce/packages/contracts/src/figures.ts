import {z} from 'zod';

/**
 * The numbers numericcvaastu.com states about Adarshh's work, edited by the team in the back office (Website numbers).
 * Until a number is saved the website shows its own default, which must match `initial` here (src/data/stats.js).
 * `exact` numbers are shown as typed; the others get a "+" after them.
 */
export type SiteFigure = {key: string; label: string; where: string; initial: number; exact?: true};
export const SITE_FIGURES = [
  {key: 'views', label: 'Views across all platforms', where: 'Homepage counter', initial: 80_000_000},
  {key: 'followers', label: 'Instagram followers', where: 'Homepage counter and Instagram card', initial: 25_000},
  {key: 'consultations', label: 'Consultations given', where: 'Homepage counter, About, courses, city pages and Google description', initial: 20_000},
  {key: 'podcasts', label: 'Podcast conversations', where: 'Homepage, Podcasts and course pages', initial: 80},
  {key: 'years', label: 'Years of practice', where: 'Homepage, About, courses and city pages', initial: 7},
  {key: 'students', label: 'Students trained', where: 'Course pages', initial: 1_500},
  {key: 'instagramPosts', label: 'Instagram posts', where: 'Instagram card on the homepage', initial: 1_382, exact: true},
  {key: 'instagramFollowing', label: 'Instagram following', where: 'Instagram card on the homepage', initial: 410, exact: true},
  {key: 'galleryAwards', label: 'Awards', where: 'Gallery page', initial: 25},
  {key: 'galleryEvents', label: 'Events and talks', where: 'Gallery page', initial: 30},
  {key: 'galleryMedia', label: 'Media features', where: 'Gallery page', initial: 30},
  {key: 'galleryCertificates', label: 'Certificates', where: 'Gallery page', initial: 50},
] as const satisfies readonly SiteFigure[];
export type SiteFigureKey = (typeof SITE_FIGURES)[number]['key'];

const wholeNumber = z.number('Enter a number.').int('Use a whole number.').min(1, 'Enter a number above 0.').max(100_000_000_000, 'This number is too large.');
/** Only the numbers the team has saved; unknown names are refused. */
export const SiteFigures = z.partialRecord(z.enum(SITE_FIGURES.map((f) => f.key)), wholeNumber);
export type SiteFigures = z.infer<typeof SiteFigures>;
