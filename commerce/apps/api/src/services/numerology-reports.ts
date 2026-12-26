import {SHOP_REPORTS, type ReportDetails, type ReportKey, type ShopReport} from '@sc/contracts';
import {env} from '../config/env.js';
import {decrypt} from '../lib/crypto.js';
import {AppError} from '../lib/errors.js';

/** The website makes the numerology reports; this asks it for one and says what the shop sells beside its pieces. */

/** Has the website check the details and prepare the report; returns the link that opens it. */
export async function prepareReport(details: ReportDetails): Promise<string> {
  const {SITE_URL, SITE_BOOKINGS_SECRET} = env();
  if (!SITE_BOOKINGS_SECRET) throw new AppError('SERVICE_UNAVAILABLE', 503, 'Reports need SITE_BOOKINGS_SECRET to be set.');
  const r = await fetch(`${SITE_URL}/api/report/staff-gift`, {method: 'POST', headers: {'Content-Type': 'application/json', Authorization: `Bearer ${SITE_BOOKINGS_SECRET}`}, body: JSON.stringify(details), signal: AbortSignal.timeout(20_000)}).catch(() => null);
  const out = r ? ((await r.json().catch(() => ({}))) as {link?: string; error?: string}) : {};
  if (r?.status === 400) throw new AppError('VALIDATION_FAILED', 422, out.error || 'Please check the details.');
  if (!out.link) throw new AppError('SERVICE_UNAVAILABLE', 503, 'The report could not be prepared just now. Please try again in a minute, or go on without it.');
  return out.link;
}

/** What the checkout may offer: nothing while the shop cannot reach the website. */
export const reportsOffered = (): ShopReport[] => (env().SITE_BOOKINGS_SECRET ? SHOP_REPORTS : []);
export const reportAddOns = (wanted: ReportKey[] = []) => reportsOffered().filter((r) => wanted.includes(r.report)).map((r) => ({id: r.report, label: r.title, amountPaise: BigInt(r.pricePaise)}));

/**
 * Prepares the ticked reports before the order is made, so a wrong detail is put right before paying, and nothing is
 * left to fail afterwards. The links stay with the order and are given out only once it is paid (openReports).
 */
export async function prepareOrderReports(wanted: ReportDetails[]) {
  const offered = reportsOffered();
  if (new Set(wanted.map((w) => w.report)).size !== wanted.length || wanted.some((w) => !offered.some((o) => o.report === w.report))) throw new AppError('CONFLICT', 409, 'This report is not available right now. Please untick it to continue.');
  return new Map(await Promise.all(wanted.map(async (w) => [w.report, await prepareReport(w)] as const)));
}

type Bought = {status: string; paidAt: Date | null; reports: {report: string; titleSnapshot: string; pricePaise: bigint; linkEncrypted: string}[]};
/** An order's reports. The link is there once the order is paid, unless the payment is being checked or was given back. */
export function openReports(o: Bought) {
  const open = o.paidAt && !['PAID_REVIEW', 'CANCELLED', 'REFUNDED'].includes(o.status);
  return o.reports.map((r) => ({report: r.report, title: r.titleSnapshot, pricePaise: r.pricePaise, link: open ? decrypt(r.linkEncrypted) : null}));
}
