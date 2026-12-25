import {env} from '../config/env.js';
import {sendMail} from './mail.js';

/** One look for every email to a customer or the team: brand colours, readable HTML, and a text version of the same words. */
const PHONE = '+91 98701 97315';
export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]!);
const strip = (html: string) => html.replace(/<br>/g, '\n').replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');

/** A paragraph (HTML, already escaped) or a two-column table such as a receipt; a row marked `strong` is a total. */
export type MailBlock = string | {rows: {label: string; value: string; strong?: boolean}[]};
export type MailButton = {label: string; href: string};

function toHtml(block: MailBlock): string {
  if (typeof block === 'string') return `<p style="margin:0 0 14px;line-height:1.6">${block}</p>`;
  const cell = 'padding:9px 0;border-bottom:1px solid #ece4f3;vertical-align:top;line-height:1.5';
  return `<table role="presentation" width="100%" style="border-collapse:collapse;margin:0 0 18px;font-size:15px">${block.rows.map((r) => `<tr><td style="${cell}${r.strong ? ';font-weight:700' : ''}">${r.label}</td><td align="right" style="${cell};padding-left:16px;white-space:nowrap${r.strong ? ';font-weight:700' : ''}">${r.value}</td></tr>`).join('')}</table>`;
}
const toText = (block: MailBlock) => strip(typeof block === 'string' ? block : block.rows.map((r) => `${r.label}: ${r.value}`).join('<br>'));

export function mailBody(title: string, blocks: MailBlock[], button?: MailButton): {html: string; text: string} {
  const cta = button ? `<p style="margin:22px 0"><a href="${esc(button.href)}" style="background:#b3122e;color:#fff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:700;display:inline-block">${esc(button.label)}</a></p>` : '';
  const html = `<!doctype html><html><body style="margin:0;background:#f7f2fb;font-family:Arial,Helvetica,sans-serif;color:#241b2f">
<div style="max-width:560px;margin:0 auto;padding:24px 16px"><div style="background:#fff;border-radius:12px;padding:28px 24px;border-top:4px solid #b3122e">
<p style="margin:0 0 6px;font-size:12px;letter-spacing:2px;color:#4a1f7a;font-weight:700">NUMERICCVAASTU</p>
<h1 style="font-size:22px;margin:0 0 18px;color:#2a1046">${esc(title)}</h1>${blocks.map(toHtml).join('')}${cta}
<p style="margin:24px 0 0;font-size:13px;color:#5e5869;line-height:1.6">Questions? Reply to this email or WhatsApp us on ${PHONE}.<br>NumericcVaastu Training &amp; Consultancy LLP · <a href="https://www.numericcvaastu.com" style="color:#4a1f7a">www.numericcvaastu.com</a></p>
</div></div></body></html>`;
  return {html, text: blocks.map(toText).join('\n\n') + (button ? `\n\n${button.label}: ${button.href}` : '')};
}

export async function sendStyled(m: {to: string; title: string; subject?: string; blocks: MailBlock[]; button?: MailButton | undefined; tag: string; replyTo?: string | undefined}) {
  await sendMail({to: m.to, subject: m.subject ?? m.title, ...mailBody(m.title, m.blocks, m.button), tag: m.tag, replyTo: m.replyTo ?? env().TEAM_EMAIL});
}
