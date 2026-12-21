import {createFullReport} from '../../fullReport.js';
import {createCompatibilityReport} from './compatibility.js';
import {createMobileReport} from './mobile.js';
import {createNameReport} from './name.js';
import {createYearReport} from './year.js';

/**
 * Every PDF report, by the name used in passes, the back office and the API. Only 'complete' is sold on the website; the
 * others are made in the back office (Tools) until the owner approves them. How each one looks is in ../editions.js.
 */
export const REPORT_MODELS = {
  complete: createFullReport,
  'year-2027': createYearReport,
  name: createNameReport,
  mobile: createMobileReport,
  compatibility: createCompatibilityReport,
};
