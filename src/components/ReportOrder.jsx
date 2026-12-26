'use client';
import LocalizedContent from '../i18n/LocalizedContent';

import {useRef, useState} from 'react';
import {useLocale} from '../i18n/LocaleProvider';
import {readChart} from '../lib/numerology';
import {nameNumbers, phoneNumbers} from '../lib/profileNumbers';
import {nationalDigits, othersProblem, several} from '../lib/report/access-rules';
import FullReportGenerator from './home/FullReportGenerator';

/** Only checks the number here, so any birth numbers do; the report reads it with the buyer's own. */
const phoneDigits = (value) => phoneNumbers(nationalDigits(value), 1, 1).digits;
/** The fields of the order form; `check` turns what was typed into what the report needs, or throws with the reason. */
const FIELDS = {
  name: {label: 'Your full name', hint: 'Use English letters for the Chaldean name calculation.', props: {autoComplete: 'name', required: true, maxLength: 120, placeholder: 'e.g. Priya Sharma'}, check: (value) => nameNumbers(value).name},
  phone: {label: 'Phone number', hint: 'The number you use most, without +91. The report reads its numbers.', props: {type: 'tel', inputMode: 'tel', autoComplete: 'tel-national', required: true, maxLength: 24, placeholder: '9876543210'}, check: phoneDigits},
  dob: {label: 'Date of birth', props: {type: 'date', required: true, min: '1900-01-01'}, check: (value) => { readChart(value); return value; }},
  gender: {label: 'Gender', note: '(for Kua number)', options: [['', 'Skip Kua'], ['male', 'Male'], ['female', 'Female']], check: (value) => value},
  otherNames: {label: 'Other spellings to compare', note: '(optional)', hint: 'Up to 5, separated by commas.', props: {autoComplete: 'off', maxLength: 230, placeholder: 'e.g. Priyaa Sharma, Priya Sharmaa'}, check: (value) => several(value, (name) => name.trim() && nameNumbers(name).name)},
  otherPhones: {label: 'Other numbers to compare', note: '(optional)', hint: 'Up to 10, separated by commas, such as numbers you may buy.', props: {inputMode: 'tel', autoComplete: 'off', maxLength: 230, placeholder: '9876543211, 9876543212'}, check: (value) => several(value, (number) => number.trim() && phoneDigits(number))},
};
const ASKS = {
  complete: ['name', 'phone', 'dob', 'gender'],
  'year-2027': ['name', 'phone', 'dob', 'gender'],
  name: ['name', 'dob', 'gender', 'otherNames'],
  mobile: ['name', 'phone', 'dob', 'gender', 'otherPhones'],
};

/**
 * Buy a report straight away (/numerology-report and the pages under it): the details that report is built from, then
 * the same payment box the free calculators use (FullReportGenerator), so price, coupons, Razorpay, PayPal and the
 * saved report pass work exactly as they do there.
 */
export default function ReportOrder({kind, readingHref}) {
  const {t} = useLocale();
  const [details, setDetails] = useState(null);
  const [error, setError] = useState('');
  const payment = useRef(null);
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  // Read the form, not state, so details typed before the page finished loading still count.
  function submit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setError('');
    try {
      const read = Object.fromEntries(ASKS[kind].map((field) => [field, FIELDS[field].check(String(data.get(field) || ''))]));
      const problem = othersProblem(read);
      if (problem) throw new Error(problem);
      setDetails(read);
      requestAnimationFrame(() => payment.current?.scrollIntoView({behavior: 'smooth', block: 'start'}));
    } catch (cause) { setError(cause.message); setDetails(null); }
  }
  const reset = () => setDetails(null);

  return <LocalizedContent><div className="ro">
    <form className="hv-loshu__form ro-form" onSubmit={submit}>
      <div className="hv-loshu__inputs">
        {ASKS[kind].map((field) => { const {label, note, hint, options, props} = FIELDS[field], id = `ro-${field}`; return <div key={field} className="hv-loshu__input">
          <label htmlFor={id}>{label}{note && <> <span>{note}</span></>}</label>
          {options ? <select id={id} name={field} defaultValue="" onChange={reset}>{options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}</select>
            : <input id={id} name={field} {...props} {...(field === 'dob' && {max: today})} {...(props.placeholder && {placeholder: t(props.placeholder)})} aria-describedby={hint ? `${id}-hint` : undefined} onChange={reset}/>}
          {hint && <small id={`${id}-hint`}>{hint}</small>}
        </div>; })}
      </div>
      <button type="submit" className="hv-button hv-button--gold">Continue to payment</button>
      {error && <p role="alert" className="fr-error">{error}</p>}
    </form>
    <div ref={payment} className="ro-pay">{details && <FullReportGenerator kind={kind} details={details} readingHref={readingHref} from="order"/>}</div>
  </div></LocalizedContent>;
}
