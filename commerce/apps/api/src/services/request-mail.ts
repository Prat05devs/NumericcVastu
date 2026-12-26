import {formatInr} from '@sc/contracts';
import {env} from '../config/env.js';
import {decrypt, requestMailToken} from '../lib/crypto.js';
import {prisma} from '../lib/db.js';
import {esc, sendStyled} from '../lib/mail-layout.js';
import {day} from './order-mail.js';

/** Emails about made-to-order requests and guidance enquiries. Personal details stay encrypted in the database, never in the queue. */
async function load(requestId: string) {
  const request = await prisma.customRequest.findUnique({where: {id: requestId}, include: {quotations: {where: {status: 'SENT'}, include: {items: true}, orderBy: {version: 'desc'}, take: 1}}});
  if (!request) return null;
  const {name, email} = JSON.parse(decrypt(request.privateDetailsEncrypted)) as {name: string; email: string};
  const code = request.referenceCode;
  return {code, email, quote: request.quotations[0], hello: `Namaste ${esc(name.split(' ')[0] || 'there')},`, link: `${env().APP_BASE_URL}/custom-wristwatch/status?ref=${code}&t=${requestMailToken(code)}`};
}

export async function requestReceivedMail(requestId: string) {
  const r = await load(requestId);
  if (!r) return;
  await sendStyled({to: r.email, title: 'We have your watch request', subject: `We have your watch request ${r.code}`, tag: 'request', button: {label: 'See my request', href: r.link}, blocks: [
    r.hello, `Thank you. Your request <b>${esc(r.code)}</b> is with Adarshh Panndey’s team.`,
    `<b>What happens next:</b> we read your numbers, contact you if we have a question, and email you a written quotation. Nothing is charged before you accept it.`]});
}

/** Sent for the quotation that is open now; one that was replaced or taken back in the meantime sends nothing. */
export async function quoteSentMail(requestId: string) {
  const r = await load(requestId);
  if (!r?.quote) return;
  await sendStyled({to: r.email, title: 'Your quotation is ready', subject: `Your watch quotation ${r.code}: ${formatInr(r.quote.totalPaise)}`, tag: 'quote', button: {label: 'See and accept', href: r.link}, blocks: [
    r.hello, `Here is the price for the watch made around your numbers.`,
    {rows: [...r.quote.items.map((i) => ({label: `${esc(i.description)} × ${i.qty}`, value: formatInr(i.unitPaise * BigInt(i.qty) + i.taxPaise)})), {label: 'Total', value: formatInr(r.quote.totalPaise), strong: true}]},
    `This price is held until ${day(r.quote.expiresAt)}. To go ahead, open it, tell us where to send the watch, and pay.`,
    `<b>Terms</b><br>${esc(r.quote.termsSnapshot).replace(/\n/g, '<br>')}`]});
}

const ENQUIRY = {
  watch: {title: 'New watch request', path: (id: string) => `/admin/requests/${id}`},
  guidance: {title: 'New request for guidance', path: () => '/admin/consultations'},
};
export type EnquiryKind = keyof typeof ENQUIRY;
export async function enquiryTeamMail(kind: EnquiryKind, reference: string, id: string) {
  const to = env().TEAM_EMAIL;
  if (!to) return;
  const {title, path} = ENQUIRY[kind];
  await sendStyled({to, title, subject: `${title} ${reference}`, tag: 'enquiry_team', button: {label: 'Open it', href: `${env().APP_BASE_URL}${path(id)}`}, blocks: [
    `<b>${esc(reference)}</b> is waiting for a reply. The name, contact details and message are in the back office.`]});
}
