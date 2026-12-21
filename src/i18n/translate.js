import hi from './hi.json';
import hiReports from './hi-reports.json';
import {createTranslator} from './translator';

/**
 * Synchronous translation for the PDF reports, which always need the dictionary. Wording used only in the reports is in
 * hi-reports.json, so visitors who switch the website to Hindi do not download it.
 */
const toHindi = createTranslator({...hi, ...hiReports});
export function translate(text, locale = 'en') {
  return locale === 'hi' ? toHindi(text) : text;
}
