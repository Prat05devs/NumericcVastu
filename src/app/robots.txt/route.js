import {siteUrl} from '../../lib/site';

/**
 * robots.txt, written as text so it can carry a Content Signals line (contentsignals.org), which Next's robots
 * helper cannot express.
 *
 * AI search and answer engines are named explicitly so they can read and cite the site: ChatGPT (OpenAI),
 * Claude (Anthropic), Perplexity, Gemini (Google-Extended), Apple, Microsoft Copilot (Bingbot), DuckDuckGo, Meta,
 * Amazon, Mistral, Cohere and Common Crawl, whose open dataset feeds many models such as DeepSeek and Kimi.
 * A crawler that matches a named group ignores the * group, so each group repeats the same rules.
 *
 * Content signals: search and AI answers may use the pages, and so may model training. Being known to AI models is
 * part of the visibility plan (docs/SEO-KEYWORDS.md); set ai-train=no here to opt out of training.
 */
const CONTENT_SIGNAL = 'search=yes, ai-input=yes, ai-train=yes';
const disallow = ['/loader-preview', '/booking/', '/enquiry/', '/api/'];
// Inside /api, agents may use the MCP server and the Markdown versions of pages (the longest matching rule wins).
const allowApi = ['/api/mcp', '/api/markdown'];
const aiCrawlers = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'anthropic-ai', 'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot', 'Applebot-Extended', 'Bingbot', 'DuckAssistBot', 'Meta-ExternalAgent', 'Amazonbot', 'MistralAI-User', 'cohere-ai', 'CCBot'];

const group = (agents) => [...agents.map((a) => `User-Agent: ${a}`), `Content-Signal: ${CONTENT_SIGNAL}`, 'Allow: /', ...disallow.map((d) => `Disallow: ${d}`), ...allowApi.map((a) => `Allow: ${a}`)].join('\n');

export const dynamic = 'force-static';

export function GET() {
  const body = [group(['*']), group(aiCrawlers), `Host: ${siteUrl}\nSitemap: ${siteUrl}/sitemap.xml`].join('\n\n') + '\n';
  return new Response(body, {headers: {'Content-Type': 'text/plain; charset=utf-8'}});
}
