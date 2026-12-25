import {env} from '../config/env.js';
import {prisma} from '../lib/db.js';
import {decrypt} from '../lib/crypto.js';
import {esc, sendStyled} from '../lib/mail-layout.js';

/**
 * Emails for website bookings (courses, consultations, the numerology report): the customer's confirmation with
 * what happens next, and an alert to the team. Queued in the outbox when a booking is first paid.
 */
type Stored = {customer: Record<string, string>; details: Record<string, string>; links?: Record<string, string>};

const money = (minor: bigint, currency: string) => new Intl.NumberFormat(currency === 'USD' ? 'en-US' : 'en-IN', {style: 'currency', currency, maximumFractionDigits: currency === 'USD' ? 2 : 0}).format(Number(minor) / 100);
const LABELS: Record<string, string> = {fullName: 'Name on report', dob: 'Date of birth', gender: 'Gender', reportPhone: 'Phone analysed', partnerDob: 'Second person’s date of birth', relationship: 'Relationship', preferredDate: 'Preferred date', preferredTime: 'Preferred time', mode: 'Session mode', language: 'Language', updates: 'Agreed to offers', addOn: 'Added to the booking', reportName: 'Report for', reportDob: 'Report date of birth'};

async function load(id: string) {
  const booking = await prisma.serviceBooking.findUnique({where: {id}});
  if (!booking) return null;
  return {booking, stored: JSON.parse(decrypt(booking.contactRef)) as Stored};
}

export async function customerBookingMail(id: string) {
  const found = await load(id);
  if (!found) return;
  const {booking: b, stored} = found;
  const to = stored.customer.email;
  if (!to || b.paymentStatus !== 'PAID') return;
  const name = esc(stored.customer.name || 'there');
  const amount = money(b.amountMinor, b.currency);
  const phone = esc(stored.customer.phone || '');
  const paid = `<b>${esc(b.offerName)}</b> · ${amount}${b.couponCode ? ` (coupon ${esc(b.couponCode)} saved ${money(b.discountMinor, b.currency)})` : ''}<br>Payment ID: ${esc(b.providerPaymentId || b.providerOrderId)}`;
  const site = env().SITE_URL;
  let title: string, lines: string[], button: {label: string; href: string} | undefined;
  if (b.kind === 'report') {
    title = 'Your numerology report is ready';
    const url = stored.links?.report;
    button = {label: 'Open my report', href: url || `${site}/my-report`};
    lines = [`Namaste ${name},`, 'Thank you for your purchase. Your personal numerology report is ready in English and Hindi.', paid,
      url ? 'Use the button below to open it. The PDF opens in your browser, where you can read and download it.' : `Open it at ${site}/my-report with your payment ID and phone number.`,
      `You can reopen it on any device for a year at ${site}/my-report with the payment ID above and your phone number.`,
      'Want a personal reading of these numbers? Reply to this email or WhatsApp us and we will help you choose the right session.'];
  } else if (b.kind === 'course') {
    title = `Enrolment confirmed: ${b.offerName}`;
    lines = [`Namaste ${name},`, 'Thank you for enrolling. Your payment has been received.', paid,
      `<b>What happens next:</b> our team will contact you on WhatsApp${phone ? ` at ${phone}` : ''} with your batch details and how to join. If you prefer email, simply reply to this message.`];
  } else {
    const slot = [stored.details.preferredDate, stored.details.preferredTime].filter(Boolean).join(', ');
    title = `Booking confirmed: ${b.offerName}`;
    lines = [`Namaste ${name},`, 'Thank you for booking with Adarshh Panndey. Your payment has been received.', paid,
      `<b>What happens next:</b> our team will contact you on WhatsApp${phone ? ` at ${phone}` : ''} to confirm your session date and time${slot ? ` (you asked for ${esc(slot)})` : ''}.`,
      'Please keep your date of birth details and any questions ready for the session.'];
  }
  // The report bought together with a course or consultation (`addOn`, set by the website's checkout).
  if (b.kind !== 'report' && stored.details.addOn) {
    const url = stored.links?.report;
    button = {label: 'Open my report', href: url || `${site}/my-report`};
    lines.push(url ? 'Your <b>numerology report</b> is ready in English and Hindi. Use the button below to open it.' : `Open your <b>numerology report</b> at ${site}/my-report with your payment ID and phone number.`);
  }
  await sendStyled({to, title, blocks: lines, button, tag: `site_${b.kind}_confirmation`});
}

export async function teamBookingMail(id: string) {
  const to = env().TEAM_EMAIL;
  const found = await load(id);
  if (!to || !found) return;
  const {booking: b, stored} = found;
  const amount = money(b.amountMinor, b.currency);
  const rows = [['Booking', b.offerName], ['Amount', `${amount}${b.couponCode ? ` after coupon ${b.couponCode} (−${money(b.discountMinor, b.currency)})` : ''}`], ['Payment ID', b.providerPaymentId || b.providerOrderId],
    ['Name', stored.customer.name], ['WhatsApp', stored.customer.phone], ['Email', stored.customer.email], ['City', stored.customer.city],
    ...Object.entries(stored.details).filter(([k, v]) => v && !['offer', 'offer_id', 'name', 'phone', 'email', 'city'].includes(k)).map(([k, v]) => [LABELS[k] ?? k, v])]
    .filter((r): r is [string, string] => Boolean(r[1]));
  const subject = `New ${b.kind}: ${b.offerName} · ${amount} · ${stored.customer.name || ''}`.trim();
  await sendStyled({to, title: 'New paid booking', subject, blocks: [rows.map(([k, v]) => `<b>${esc(k)}:</b> ${esc(v)}`).join('<br>')], button: {label: 'Open Website bookings', href: `${env().APP_BASE_URL}/admin/bookings`}, tag: 'site_booking_team', replyTo: stored.customer.email || undefined});
}
