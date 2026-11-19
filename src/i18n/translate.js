import hi from './hi.json';
import {createTranslator} from './translator';

/** Synchronous translation for server rendering and the report (which always need the dictionary). */
const toHindi = createTranslator(hi);
export function translate(text, locale = 'en') {
  return locale === 'hi' ? toHindi(text) : text;
}
