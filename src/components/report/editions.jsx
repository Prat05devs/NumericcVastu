import {COMPATIBILITY_CHAPTERS, COMPATIBILITY_PARTS} from './CompatibilityReport';
import {MOBILE_CHAPTERS, MOBILE_PARTS} from './MobileReport';
import {NAME_CHAPTERS, NAME_PARTS} from './NameReport';
import {ShortReport} from './parts';
import {REPORT_CHAPTERS, REPORT_PARTS, ReportDocument} from './ReportDocument';
import {YEAR_CHAPTERS, YEAR_PARTS} from './YearReport';

const core = (r) => [[r.chart.mulank, 'Mulank'], [r.chart.bhagyank, 'Bhagyank']];
/**
 * How each report looks, by the same key as lib/report/models. label: the document's name · title: the cover's two lines ·
 * summary: the cover's last line · file: used in the download's name · tiles: the numbers on the cover · people: who it is for.
 */
export const EDITIONS = {
  complete: {
    label: 'Personal numerology report', title: ['Your numbers.', 'Your next steps.'], file: 'Report', chapters: REPORT_CHAPTERS, parts: REPORT_PARTS, Document: ReportDocument,
    summary: '19 chapters · Lo Shu and Vedic grids · name and phone · six years ahead · remedies and action plan',
    tiles: (r) => [...core(r), r.chart.kua ? [r.chart.kua, 'Kua'] : [r.names.number, 'Name number']],
  },
  'year-2027': short('How your 2027 will be', ['Your 2027.', 'Celebrate it well.'], '2027', YEAR_CHAPTERS, YEAR_PARTS,
    'Your Lo Shu grid · health, love, career, business and money in 2027 · remedies, Rudraksha, Vastu and a plan', (r) => [[r.personal.number, 'Personal year'], ...core(r)]),
  name: short('Name numerology report', ['Your name.', 'And its remedies.'], 'Name', NAME_CHAPTERS, NAME_PARTS,
    'Your Lo Shu grid · first name, full name and soul energy number · remedies, Rudraksha and spelling guide', (r) => [[r.names.number, 'Name number'], ...core(r)]),
  mobile: short('Mobile number report', ['Your mobile number.', 'And its remedies.'], 'Mobile', MOBILE_CHAPTERS, MOBILE_PARTS,
    'Your Lo Shu grid · mobile total · every digit pair · remedies, Rudraksha and choosing a number', (r) => [[r.mobile.number, 'Mobile total'], ...core(r)]),
  compatibility: {
    ...short('Marriage compatibility report', ['Two charts.', 'One life together.'], 'Marriage', COMPATIBILITY_CHAPTERS, COMPATIBILITY_PARTS,
      'Mulank, Bhagyank and name match · both grids · problems, remedies and the years ahead', (r) => r.people.flatMap((p) => core({chart: p.chart}))),
    people: (r) => r.people,
  },
};
function short(label, title, file, chapters, parts, summary, tiles) {
  return {label, title, file, parts, summary, tiles, chapters: chapters.map(([heading]) => heading), Document: (props) => <ShortReport chapters={chapters} label={label} {...props}/>};
}
/** The people a report is about; one, except for a couple. */
export const peopleOf = (edition, report) => (edition.people ? edition.people(report) : [report]);
