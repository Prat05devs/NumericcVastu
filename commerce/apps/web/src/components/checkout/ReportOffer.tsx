'use client';
import type {ReportKey, ShopReport} from '@sc/contracts';
import {inr} from '@/lib/format';

/** Who the report is about: often the buyer, but it can be a gift. */
export type ReportFor = {reportName: string; reportDob: string; reportPhone: string; reportGender: string};
export const EMPTY_REPORT_FOR: ReportFor = {reportName: '', reportDob: '', reportPhone: '', reportGender: ''};
const today = () => new Date().toISOString().slice(0, 10);

export function reportErrors(v: ReportFor): Partial<Record<keyof ReportFor, string>> {
  return {
    ...(!/[a-z]/i.test(v.reportName) && {reportName: 'Enter the full name in English letters.'}),
    ...((!v.reportDob || v.reportDob > today()) && {reportDob: 'Enter the date of birth.'}),
    ...(!/^\+?[\d\s-]{7,20}$/.test(v.reportPhone.trim()) && {reportPhone: 'Enter the phone number the report should read.'}),
  };
}
/** The ticked reports as the API takes them. Each one uses the details it needs. */
export const reportBody = (chosen: ReportKey[], v: ReportFor) => chosen.map((report) => ({report, name: v.reportName.trim(), dob: v.reportDob, phone: v.reportPhone.trim(), gender: v.reportGender}));

/** Numerology reports offered above the payment step. Never ticked in advance; the reports offered and their prices come from the API. */
export function ReportOffer({offered, chosen, value, errors, onChoose, onChange}: {offered: ShopReport[]; chosen: ReportKey[]; value: ReportFor; errors: Record<string, string>; onChoose: (next: ReportKey[]) => void; onChange: (next: Partial<ReportFor>) => void}) {
  if (!offered.length) return null;
  const field = (k: keyof ReportFor) => ({id: k, className: 'in', value: value[k], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => onChange({[k]: e.target.value}), 'aria-invalid': Boolean(errors[k]), 'aria-describedby': errors[k] ? `${k}-err` : undefined});
  const err = (k: keyof ReportFor) => errors[k] && <span id={`${k}-err`} className="hint err">{errors[k]}</span>;
  return (
    <section className={`card step bump${chosen.length ? ' on' : ''}`} aria-labelledby="bump-h">
      <h2 id="bump-h">Add to your order</h2>
      {offered.map((r) => (
        <label key={r.report} className="tick">
          <input type="checkbox" checked={chosen.includes(r.report)} onChange={(e) => onChoose(e.target.checked ? [...chosen, r.report] : chosen.filter((c) => c !== r.report))} />
          <span><span className="between"><b>{r.title}</b><span className="price"><s><span className="sr">Usual price </span>{inr(r.alonePaise)}</s> {inr(r.pricePaise)}</span></span>{r.text}</span>
        </label>
      ))}
      {chosen.length > 0 && <>
        <p><b>Who is it for?</b> It opens as soon as your payment is confirmed.</p>
        <div className="g2">
          <div className="field"><label htmlFor="reportName">Full name</label><input {...field('reportName')} maxLength={80} autoComplete="off" />{err('reportName')}</div>
          <div className="field"><label htmlFor="reportDob">Date of birth</label><input {...field('reportDob')} type="date" min="1900-01-01" max={today()} />{err('reportDob')}</div>
          <div className="field"><label htmlFor="reportPhone">Phone number to read</label><input {...field('reportPhone')} type="tel" inputMode="tel" maxLength={20} autoComplete="off" />{err('reportPhone')}</div>
          <div className="field"><label htmlFor="reportGender">Gender <span className="hint">(for the Kua number)</span></label><select {...field('reportGender')}><option value="">Skip Kua</option><option value="female">Female</option><option value="male">Male</option></select></div>
        </div>
      </>}
    </section>
  );
}
