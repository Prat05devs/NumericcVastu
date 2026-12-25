'use client';
import {INDIAN_STATES, type PinPlace} from '@sc/contracts';
import {useEffect, useRef, useState} from 'react';
import {get} from '@/lib/client';

/** A delivery address as it is typed. Phone and email are asked beside it, so the checkout holds them. */
export type AddressDraft = {postalCode: string; city: string; state: string; line1: string; line2: string; locality: string};
export const EMPTY_ADDRESS: AddressDraft = {postalCode: '', city: '', state: '', line1: '', line2: '', locality: ''};
const PIN = /^[1-9]\d{5}$/;

/** Indian mobile for delivery: +91, 0 and spaces are accepted; the API stores the 10 digits. */
export const tenDigits = (v: string) => v.replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '');
export const contactErrors = (name: string, phone: string) => ({
  name: name.trim().length < 2 ? 'Enter your full name.' : '',
  phone: /^[6-9]\d{9}$/.test(tenDigits(phone)) ? '' : 'Enter a 10-digit Indian mobile number.',
});
/** The address as the API takes it. */
export const addressBody = (name: string, phone: string, a: AddressDraft) => ({fullName: name.trim(), phone: tenDigits(phone), line1: a.line1.trim(), line2: a.line2.trim(), ...(a.locality.trim() && {locality: a.locality.trim()}), city: a.city.trim(), state: a.state, postalCode: a.postalCode});

export function addressErrors(a: AddressDraft): Partial<Record<keyof AddressDraft, string>> {
  return {
    ...(!PIN.test(a.postalCode) && {postalCode: 'Enter your 6-digit PIN code.'}),
    ...(a.city.trim().length < 2 && {city: 'Enter your city or district.'}),
    ...(!a.state && {state: 'Choose your state.'}),
    ...(!a.line1.trim() && {line1: 'Enter the flat or house number.'}),
    ...(a.line2.trim().length < 3 && {line2: 'Enter the street and area, so the courier can find you.'}),
  };
}

/**
 * PIN code first: it fills in the city and state and suggests the areas under that post office. Every field stays
 * editable, and the customer can fill them in when the lookup has no answer.
 */
export function AddressFields({value, onChange, errors}: {value: AddressDraft; onChange: (next: Partial<AddressDraft>) => void; errors: Record<string, string>}) {
  const [place, setPlace] = useState<PinPlace | null>(null);
  const filled = useRef(''); // the city we filled in: replaced when the PIN changes, never over what was typed by hand
  const {postalCode, city} = value;
  useEffect(() => {
    setPlace(null);
    if (!PIN.test(postalCode)) return;
    let current = true;
    void get<PinPlace>(`/delivery/pin/${postalCode}`).then((r) => {
      if (!current || !r.ok) return;
      setPlace(r.data);
      if (!r.data.known) return;
      const cityIsOurs = !city.trim() || city === filled.current;
      if (cityIsOurs) filled.current = r.data.city;
      onChange({...(r.data.state && {state: r.data.state}), ...(cityIsOurs && {city: r.data.city})});
    });
    return () => { current = false; };
  }, [postalCode]); // eslint-disable-line react-hooks/exhaustive-deps

  const field = (k: keyof AddressDraft) => ({id: k, className: 'in', value: value[k], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => onChange({[k]: e.target.value}), 'aria-invalid': Boolean(errors[k]), 'aria-describedby': errors[k] ? `${k}-err` : undefined});
  const error = (k: keyof AddressDraft) => errors[k] && <span id={`${k}-err`} className="hint err">{errors[k]}</span>;
  return (
    <>
      <div className="g3">
        <div className="field"><label htmlFor="postalCode">PIN code</label><input {...field('postalCode')} onChange={(e) => onChange({postalCode: e.target.value.replace(/\D/g, '').slice(0, 6)})} inputMode="numeric" autoComplete="postal-code" />{error('postalCode') || (place?.known === false && <span className="hint warn" role="status">We could not find this PIN code. Please check it.</span>)}</div>
        <div className="field"><label htmlFor="city">City</label><input {...field('city')} autoComplete="address-level2" />{error('city')}</div>
        <div className="field"><label htmlFor="state">State</label><select {...field('state')} autoComplete="address-level1"><option value="">Choose…</option>{INDIAN_STATES.map((s) => <option key={s}>{s}</option>)}</select>{error('state')}</div>
      </div>
      <div className="field"><label htmlFor="line1">Flat, house number, building</label><input {...field('line1')} autoComplete="address-line1" maxLength={200} />{error('line1')}</div>
      <div className="field"><label htmlFor="line2">Street, area, colony</label><input {...field('line2')} autoComplete="address-line2" maxLength={200} list="areas" />{error('line2')}<datalist id="areas">{place?.areas.map((a) => <option key={a} value={a} />)}</datalist></div>
      <div className="field"><label htmlFor="locality">Landmark <span className="hint">(optional)</span></label><input {...field('locality')} maxLength={120} placeholder="Near a school, temple or shop" /></div>
    </>
  );
}
