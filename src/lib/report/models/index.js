import {createFullReport} from '../../fullReport.js';
import {createCompatibilityReport} from './compatibility.js';
import {createMobileReport} from './mobile.js';
import {createNameReport} from './name.js';
import {createYearReport} from './year.js';

/**
 * Every PDF report, by the name used in passes, the back office and the API. Those with an offer (reportOffers in
 * data/offers.ts) are sold on the website; staff can make all of them in the back office (Tools). How each one looks is in
 * components/report/editions.jsx.
 */
export const REPORT_MODELS = {
  complete: createFullReport,
  'year-2027': createYearReport,
  name: createNameReport,
  mobile: createMobileReport,
  compatibility: createCompatibilityReport,
};
