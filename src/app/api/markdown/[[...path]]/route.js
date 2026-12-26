import {estimateTokens, htmlToMarkdown} from '../../../../lib/markdown';
import {GET as llmsTxt} from '../../../llms.txt/route';
import {siteUrl} from '../../../../lib/site';

/**
 * Markdown version of a page, for AI agents that send Accept: text/markdown. proxy.js rewrites those requests here
 * (/api/markdown/<page path>); browsers and search engines keep getting HTML. The homepage answers with /llms.txt, the site's
 * own Markdown summary; other pages are converted from their rendered HTML (lib/markdown.js).
 */
const headers = (markdown, canonical) => ({
  'Content-Type': 'text/markdown; charset=utf-8',
  'Vary': 'Accept',
  // private: shared caches must never hand this Markdown to a browser asking for the same URL as HTML.
  'Cache-Control': 'private, max-age=300',
  'x-markdown-tokens': String(estimateTokens(markdown)),
  'Link': `<${canonical}>; rel="canonical"`,
});

/** This same server, never an address taken from the request (whose Host header a client controls). */
const SELF = `http://127.0.0.1:${process.env.PORT || 3000}`;

export async function GET(_request, {params}) {
  const path = `/${((await params).path ?? []).join('/')}`;
  if (!/^\/[a-z0-9\-/]{0,200}$/.test(path) || path.includes('//')) return new Response('# Not found\n', {status: 404, headers: {'Content-Type': 'text/markdown; charset=utf-8'}});
  // The page is rendered by this same server; links and the canonical address use the public .com origin.
  if (path === '/') {
    const markdown = await (await llmsTxt()).text();
    return new Response(markdown, {headers: headers(markdown, `${siteUrl}/`)});
  }
  const page = await fetch(`${SELF}${path}`, {headers: {Accept: 'text/html'}, next: {revalidate: 300}, signal: AbortSignal.timeout(15000)}).catch(() => null);
  if (!page?.ok) return new Response('# Page not found\n', {status: page?.status === 404 ? 404 : 502, headers: {'Content-Type': 'text/markdown; charset=utf-8'}});
  const {markdown, canonical} = htmlToMarkdown(await page.text(), `${siteUrl}${path}`);
  return new Response(markdown, {headers: headers(markdown, canonical)});
}
