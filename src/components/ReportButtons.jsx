'use client';
import {ArrowUpRight} from 'lucide-react';
import LocalizedContent from '../i18n/LocalizedContent';
import {track} from '../lib/analytics';
import {openReport} from '../lib/reportPasses';

/** Opens a paid report in English or Hindi. */
export default function ReportButtons({pass}) {
  const open = (lang) => { track('report', 'opened'); openReport(pass, lang); };
  return <LocalizedContent><div className="fr-toolbar"><button className="hv-button hv-button--gold" type="button" onClick={() => open('en')}>Open my report (English PDF) <ArrowUpRight size={18}/></button><button className="hv-button" type="button" onClick={() => open('hi')}><span lang="hi" translate="no">हिंदी PDF खोलें</span> <ArrowUpRight size={18}/></button></div></LocalizedContent>;
}
