'use client';
import {useMemo} from 'react';
import {LocaleContext} from './LocaleProvider';
import {translate} from './translate';

/** A local language boundary for exports (the report PDF); does not change the page or saved preference. */
export function LocaleScope({locale, children}) {
  const language = locale === 'hi' ? 'hi' : 'en';
  const value = useMemo(() => ({locale: language, t: (text) => translate(text, language), setLocale: () => {}}), [language]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}
