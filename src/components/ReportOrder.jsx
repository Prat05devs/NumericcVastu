'use client';
import LocalizedContent from '../i18n/LocalizedContent';

import {useRef, useState} from 'react';
import {useLocale} from '../i18n/LocaleProvider';
import {readProfile} from '../lib/profileNumbers';
import FullReportGenerator from './home/FullReportGenerator';

/**
 * Buy the complete report straight away (/numerology-report): the four details the report is built from, then the
 * same payment box the free calculators use (FullReportGenerator), so price, coupons, Razorpay, PayPal and the
 * saved report pass work exactly as they do there.
 */
export default function ReportOrder({readingHref}) {
  const {t} = useLocale();
  const [chart, setChart] = useState(null);
  const [gender, setGender] = useState('');
  const [error, setError] = useState('');
  const payment = useRef(null);
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  // Read the form, not state, so details typed before the page finished loading still count.
  function submit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const g = String(data.get('gender') || '');
    setError('');
    try {
      setChart(readProfile({dob: String(data.get('dob') || ''), gender: g, name: String(data.get('name') || ''), phone: String(data.get('phone') || '')}));
      setGender(g);
      requestAnimationFrame(() => payment.current?.scrollIntoView({behavior: 'smooth', block: 'start'}));
    } catch (cause) { setError(cause.message); setChart(null); }
  }
  const reset = () => setChart(null);

  return <LocalizedContent><div className="ro">
    <form className="hv-loshu__form ro-form" onSubmit={submit}>
      <div className="hv-loshu__inputs">
        <div className="hv-loshu__input">
          <label htmlFor="ro-name">Your full name</label>
          <input id="ro-name" name="name" autoComplete="name" required maxLength={120} placeholder={t('e.g. Priya Sharma')} aria-describedby="ro-name-hint" onChange={reset}/>
          <small id="ro-name-hint">Use English letters for the Chaldean name calculation.</small>
        </div>
        <div className="hv-loshu__input">
          <label htmlFor="ro-phone">Phone number</label>
          <input id="ro-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel-national" required maxLength={24} placeholder="9876543210" aria-describedby="ro-phone-hint" onChange={reset}/>
          <small id="ro-phone-hint">The number you use most, without +91. The report reads its numbers.</small>
        </div>
        <div className="hv-loshu__input">
          <label htmlFor="ro-dob">Date of birth</label>
          <input id="ro-dob" name="dob" type="date" required min="1900-01-01" max={today} onChange={reset}/>
        </div>
        <div className="hv-loshu__input">
          <label htmlFor="ro-gender">Gender <span>(for Kua number)</span></label>
          <select id="ro-gender" name="gender" defaultValue="" onChange={reset}>
            <option value="">Skip Kua</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
          </select>
        </div>
      </div>
      <button type="submit" className="hv-button hv-button--gold">Continue to payment</button>
      {error && <p role="alert" className="fr-error">{error}</p>}
    </form>
    <div ref={payment} className="ro-pay">{chart && <FullReportGenerator chart={chart} gender={gender} readingHref={readingHref} from="order"/>}</div>
  </div></LocalizedContent>;
}
