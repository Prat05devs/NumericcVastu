import {NextResponse} from 'next/server';
import {CURRENCY_COOKIE, PREVIEW_COOKIE, countryFromHeaders, currencyForCountry} from './lib/currency';

/** q-value of a media type in an Accept header (0 when absent); `order` breaks ties in favour of the one listed first. */
function accepts(accept, type) {
  const parts = accept.split(',').map((p) => p.trim().toLowerCase());
  const i = parts.findIndex((p) => p.split(';')[0].trim() === type);
  if (i < 0) return {q: 0, order: Infinity};
  const q = /;\s*q=([\d.]+)/.exec(parts[i]);
  return {q: q ? Number(q[1]) : 1, order: i};
}
/** True when the client asks for Markdown at least as strongly as for HTML (AI agents; browsers ask for HTML). */
function wantsMarkdown(request) {
  const accept = request.headers.get('accept') || '';
  const md = accepts(accept, 'text/markdown'), html = accepts(accept, 'text/html');
  return md.q > 0 && (md.q > html.q || (md.q === html.q && md.order < html.order));
}

/**
 * Every page: Accept: text/markdown is answered with the page as Markdown (app/api/markdown); HTML responses carry a
 * Link header pointing agents to that Markdown, /llms.txt and the MCP server card. Also records the visitor's currency
 * (rupees in India, dollars elsewhere) from their country; see lib/currency.js.
 */
export function proxy(request) {
  const {pathname} = request.nextUrl;
  if (wantsMarkdown(request)) {
    return NextResponse.rewrite(new URL(`/api/markdown${pathname === '/' ? '' : pathname}`, request.url));
  }
  // ?currency=USD|INR previews the site in that currency for this browser; ?currency=auto ends the preview.
  const preview = request.nextUrl.searchParams.get('currency')?.toUpperCase();
  if (preview) {
    const url = request.nextUrl.clone();
    url.searchParams.delete('currency');
    const redirect = NextResponse.redirect(url);
    if (preview === 'USD' || preview === 'INR') redirect.cookies.set(PREVIEW_COOKIE, preview, {path: '/', maxAge: 60 * 60 * 24 * 7, sameSite: 'lax'});
    else redirect.cookies.delete(PREVIEW_COOKIE);
    return redirect;
  }
  const response = NextResponse.next();
  response.headers.set('Vary', 'Accept');
  response.headers.set('Link', [
    `<${pathname}>; rel="alternate"; type="text/markdown"`,
    '</llms.txt>; rel="describedby"; type="text/markdown"',
    '</.well-known/mcp/server-card.json>; rel="service-desc"; type="application/json"',
  ].join(', '));
  const country = countryFromHeaders(request.headers);
  if (!country) return response;
  const currency = currencyForCountry(country);
  if (request.cookies.get(CURRENCY_COOKIE)?.value !== currency) response.cookies.set(CURRENCY_COOKIE, currency, {path: '/', maxAge: 60 * 60 * 24 * 30, sameSite: 'lax'});
  return response;
}

export const config = {matcher: ['/((?!api|_next/static|_next/image|images|videos|.*\\.\\w+$).*)']};
