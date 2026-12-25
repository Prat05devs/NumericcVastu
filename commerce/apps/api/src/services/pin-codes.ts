import {INDIAN_STATES, type PinPlace} from '@sc/contracts';
import {z} from 'zod';
import {env} from '../config/env.js';
import {logger} from '../lib/logger.js';

/**
 * City, state and post office areas of a PIN code, so a customer types six digits instead of three fields. Only the PIN
 * is sent, from our server. Checkout never waits on this: when the directory is slow or down the customer fills it in.
 */
const Reply = z.array(z.object({PostOffice: z.array(z.object({Name: z.string().trim(), District: z.string().trim(), State: z.string(), DeliveryStatus: z.string().nullish()})).nullable()})).min(1);
const UNKNOWN: PinPlace = {known: null, city: '', state: '', areas: []};
const MAX = 5000;
const cache = new Map<string, PinPlace>();

const key = (s: string) => s.toLowerCase().replace(/\band\b/g, '').replace(/[^a-z]/g, '');
const OLD_NAMES: Record<string, string> = {pondicherry: 'Puducherry', orissa: 'Odisha', chattisgarh: 'Chhattisgarh', uttaranchal: 'Uttarakhand', dadranagarhaveli: 'Dadra and Nagar Haveli and Daman and Diu', damandiu: 'Dadra and Nagar Haveli and Daman and Diu'};
const stateName = (s: string) => INDIAN_STATES.find((x) => key(x) === key(s)) ?? OLD_NAMES[key(s)] ?? '';

export async function pinPlace(pin: string): Promise<PinPlace> {
  const url = env().PIN_LOOKUP_URL;
  const hit = cache.get(pin);
  if (hit || !url) return hit ?? UNKNOWN;
  try {
    const res = await fetch(`${url}/${pin}`, {signal: AbortSignal.timeout(4000)});
    if (!res.ok) throw new Error(`status ${res.status}`);
    const offices = Reply.parse(await res.json())[0]!.PostOffice ?? [];
    const first = offices[0];
    const state = first ? stateName(first.State) : '';
    // Delhi's eleven districts are not what anyone writes on a parcel.
    const place: PinPlace = first ? {known: true, state, city: state === 'Delhi' ? 'Delhi' : first.District, areas: [...new Set(offices.filter((o) => o.DeliveryStatus !== 'Non-Delivery').map((o) => o.Name))].slice(0, 25)} : {known: false, city: '', state: '', areas: []};
    if (cache.size >= MAX) cache.delete(cache.keys().next().value!);
    cache.set(pin, place);
    return place;
  } catch (err) {
    logger.warn({err}, 'PIN lookup failed');
    return UNKNOWN;
  }
}
