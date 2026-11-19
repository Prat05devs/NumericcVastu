import {parse} from 'node-html-parser';

/**
 * Turns a rendered page into Markdown for AI agents that ask for it (Accept: text/markdown; see proxy.js and
 * app/api/markdown). Keeps the page's <main> content (headings, text, lists, links, tables, image alt text) and drops
 * scripts, icons, navigation and controls, which cost agents tokens and carry no meaning.
 */
const DROP = 'script, style, noscript, template, svg, iframe, video, audio, canvas, button, form, input, select, textarea, nav, [aria-hidden="true"], [hidden], .skip-link';

const squash = (text) => text.replace(/\s+/g, ' ');
const absolute = (href, base) => { try { return new URL(href, base).href; } catch { return null; } };

function inline(node, base) {
  return node.childNodes.map((child) => {
    if (child.nodeType === 3) return squash(child.text);
    if (child.nodeType !== 1) return '';
    const tag = child.rawTagName?.toLowerCase();
    const inner = inline(child, base).trim();
    switch (tag) {
      case 'strong': case 'b': return inner && `**${inner}**`;
      case 'em': case 'i': return inner && `_${inner}_`;
      case 'code': return inner && `\`${inner}\``;
      case 'br': return ' ';
      case 'img': { const alt = child.getAttribute('alt'); return alt ? alt : ''; }
      case 'a': {
        const href = absolute(child.getAttribute('href') || '', base);
        return inner && href && /^(https?|mailto|tel):/.test(href) ? `[${inner}](${href})` : inner;
      }
      default: return ` ${inner} `;
    }
  }).join('');
}

const clean = (text) => squash(text).replace(/\s+([.,;:!?])/g, '$1').trim();

function list(node, base, depth) {
  const ordered = node.rawTagName.toLowerCase() === 'ol';
  return node.childNodes.filter((li) => li.rawTagName?.toLowerCase() === 'li').map((li, i) => {
    const nested = li.childNodes.filter((c) => /^(ul|ol)$/i.test(c.rawTagName ?? ''));
    nested.forEach((n) => n.remove());
    const line = `${'  '.repeat(depth)}${ordered ? `${i + 1}.` : '-'} ${clean(inline(li, base))}`;
    return [line, ...nested.map((n) => list(n, base, depth + 1))].join('\n');
  }).join('\n');
}

function table(node, base) {
  const rows = node.querySelectorAll('tr').map((tr) => tr.querySelectorAll('th, td').map((c) => clean(inline(c, base)).replace(/\|/g, '\\|')));
  if (!rows.length) return '';
  const width = Math.max(...rows.map((r) => r.length));
  const pad = (r) => [...r, ...Array(width - r.length).fill('')];
  const caption = node.querySelector('caption');
  return [caption ? `**${clean(caption.text)}**\n` : '', `| ${pad(rows[0]).join(' | ')} |`, `|${' --- |'.repeat(width)}`, ...rows.slice(1).map((r) => `| ${pad(r).join(' | ')} |`)].join('\n');
}

function blocks(node, base) {
  return node.childNodes.map((child) => {
    if (child.nodeType === 3) { const t = clean(child.text); return t ? `${t}\n\n` : ''; }
    if (child.nodeType !== 1) return '';
    const tag = child.rawTagName.toLowerCase();
    const heading = /^h([1-6])$/.exec(tag);
    if (heading) { const t = clean(inline(child, base)); return t ? `${'#'.repeat(Number(heading[1]))} ${t}\n\n` : ''; }
    switch (tag) {
      case 'p': case 'figcaption': case 'address': case 'dt': case 'dd': { const t = clean(inline(child, base)); return t ? `${t}\n\n` : ''; }
      case 'ul': case 'ol': { const t = list(child, base, 0); return t ? `${t}\n\n` : ''; }
      case 'table': return `${table(child, base)}\n\n`;
      case 'blockquote': return `${blocks(child, base).trim().split('\n').map((l) => `> ${l}`).join('\n')}\n\n`;
      case 'summary': return `**${clean(inline(child, base))}**\n\n`;
      case 'img': { const alt = child.getAttribute('alt'); return alt ? `![${alt}](${absolute(child.getAttribute('src') || '', base)})\n\n` : ''; }
      // A link used as a block (a card): its text becomes one linked paragraph.
      case 'a': { const t = clean(inline({childNodes: [child]}, base)); return t ? `${t}\n\n` : ''; }
      default: return blocks(child, base);
    }
  }).join('');
}

/** { title, description, canonical, markdown } for a full HTML document. */
export function htmlToMarkdown(html, pageUrl) {
  const root = parse(html);
  const title = root.querySelector('title')?.text.trim() ?? '';
  const description = root.querySelector('meta[name="description"]')?.getAttribute('content') ?? '';
  const canonical = root.querySelector('link[rel="canonical"]')?.getAttribute('href') ?? pageUrl;
  const main = root.querySelector('main') ?? root.querySelector('body') ?? root;
  main.querySelectorAll(DROP).forEach((n) => n.remove());
  const body = blocks(main, pageUrl).replace(/\n{3,}/g, '\n\n').trim();
  const head = [`# ${title}`, description && `> ${description}`, `Source: ${canonical}`].filter(Boolean).join('\n\n');
  return {title, description, canonical, markdown: `${head}\n\n---\n\n${body}\n`};
}

/** Rough token count (about four characters per token), for the x-markdown-tokens header. */
export const estimateTokens = (text) => Math.ceil(text.length / 4);
