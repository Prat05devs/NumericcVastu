import type {JSONContent} from '@tiptap/react';
import {isSafeJournalHref, plainInline, type JournalBlock} from '@sc/contracts';

/**
 * The editor (TipTap) works on its own JSON document; posts are stored as journal blocks (@sc/contracts journal.ts).
 * These two pure functions translate between them. Inline marks map to the journal's markup:
 * bold → **text**, italic → _text_, link → [text](href) (bold italic → **_text_**). Image blocks carry their public URL for display only.
 */
type Mark = NonNullable<JSONContent['marks']>[number];

// ───────────── Editor → blocks

function inline(nodes: JSONContent[] = []): string {
  return nodes.map((n) => {
    if (n.type === 'hardBreak') return ' ';
    let t = n.text ?? '';
    const marks = n.marks ?? [];
    if (!t.trim()) return t;
    if (marks.some((m) => m.type === 'italic')) t = `_${t}_`;
    if (marks.some((m) => m.type === 'bold')) t = `**${t}**`;
    const href = marks.find((m) => m.type === 'link')?.attrs?.['href'] as string | undefined;
    if (href && isSafeJournalHref(href)) t = `[${t.replace(/[[\]]/g, '')}](${href})`;
    return t;
  }).join('').replace(/\s+/g, ' ').trim();
}
const textOf = (node: JSONContent) => (node.content ?? []).filter((c) => c.type === 'paragraph' || c.type === 'heading').map((c) => inline(c.content)).filter(Boolean).join(' ');
/** Items of a list, with nested lists flattened into it. */
const itemsOf = (list: JSONContent): string[] => (list.content ?? []).flatMap((li) => [textOf(li), ...(li.content ?? []).filter((c) => c.type === 'bulletList' || c.type === 'orderedList').flatMap(itemsOf)]).filter(Boolean);
const plain = (node: JSONContent) => plainInline(textOf(node));

export function toBlocks(doc: JSONContent): JournalBlock[] {
  const out: JournalBlock[] = [];
  for (const n of doc.content ?? []) emit(n, out);
  return out;
}

/**
 * A post has no nesting, but the editor allows an image, video or table inside a list item, quote or table cell.
 * Those are moved to just after their container rather than lost.
 */
const MEDIA = new Set(['image', 'journalVideo', 'table']);
const nestedMedia = (node: JSONContent): JSONContent[] => (node.content ?? []).flatMap((c) => (MEDIA.has(c.type ?? '') ? [c] : nestedMedia(c)));
function emit(n: JSONContent, out: JournalBlock[]) {
  convert(n, out);
  if (n.type !== 'image' && n.type !== 'journalVideo') for (const m of nestedMedia(n)) emit(m, out);
}

function convert(n: JSONContent, out: JournalBlock[]) {
  switch (n.type) {
    case 'paragraph': { const text = inline(n.content); if (text) out.push({type: 'paragraph', text}); break; }
    case 'heading': { const text = inline(n.content); if (text) out.push({type: 'heading', level: Math.min(4, Math.max(2, Number(n.attrs?.['level'] ?? 2))) as 2 | 3 | 4, text}); break; }
    case 'bulletList': case 'orderedList': {
      const items = itemsOf(n);
      if (items.length) out.push({type: 'list', ordered: n.type === 'orderedList', items});
      break;
    }
    case 'blockquote': { const text = textOf(n); if (text) out.push({type: 'quote', text}); break; }
    case 'image': {
      const a = n.attrs ?? {};
      if (a['objectKey']) out.push({type: 'image', objectKey: String(a['objectKey']), alt: String(a['alt'] ?? ''), caption: String(a['title'] ?? '')});
      break;
    }
    case 'journalVideo': if (n.attrs?.['youtubeId']) out.push({type: 'video', youtubeId: String(n.attrs['youtubeId'])}); break;
    case 'table': {
      const rows = (n.content ?? []).map((row) => (row.content ?? []).map(plain));
      if (rows.length && rows[0]!.length) out.push({type: 'table', caption: '', head: rows[0]!, rows: rows.length > 1 ? rows.slice(1) : [rows[0]!.map(() => '')]});
      break;
    }
  }
}

// ───────────── Blocks → editor

const TOKEN = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|(?<![\p{L}\p{N}])_([^_]+)_(?![\p{L}\p{N}])/gu;
function marksText(text: string, marks: Mark[] = []): JSONContent[] {
  const out: JSONContent[] = [];
  let last = 0;
  for (const m of text.matchAll(TOKEN)) {
    if (m.index! > last) out.push({type: 'text', text: text.slice(last, m.index), ...(marks.length && {marks})});
    if (m[1]) out.push(...marksText(m[1], [...marks, {type: 'link', attrs: {href: m[2]}}]));
    else if (m[3]) out.push(...marksText(m[3], [...marks, {type: 'bold'}]));
    else if (m[4]) out.push(...marksText(m[4], [...marks, {type: 'italic'}]));
    last = m.index! + m[0].length;
  }
  if (last < text.length) out.push({type: 'text', text: text.slice(last), ...(marks.length && {marks})});
  return out;
}
const para = (text: string): JSONContent => ({type: 'paragraph', content: marksText(text)});
const cell = (type: 'tableHeader' | 'tableCell', text: string): JSONContent => ({type, content: [text ? para(text) : {type: 'paragraph'}]});

export function toDoc(blocks: (JournalBlock & {url?: string})[]): JSONContent {
  const content = blocks.map((b): JSONContent => {
    switch (b.type) {
      case 'paragraph': return para(b.text);
      case 'heading': return {type: 'heading', attrs: {level: b.level}, content: marksText(b.text)};
      case 'list': return {type: b.ordered ? 'orderedList' : 'bulletList', content: b.items.map((i) => ({type: 'listItem', content: [para(i)]}))};
      case 'quote': return {type: 'blockquote', content: [para(b.text)]};
      case 'image': return {type: 'image', attrs: {src: b.url ?? '', alt: b.alt, title: b.caption, objectKey: b.objectKey}};
      case 'video': return {type: 'journalVideo', attrs: {youtubeId: b.youtubeId}};
      case 'table': return {type: 'table', content: [
        {type: 'tableRow', content: b.head.map((h) => cell('tableHeader', h))},
        ...b.rows.map((r) => ({type: 'tableRow', content: r.map((c) => cell('tableCell', c))})),
      ]};
    }
  });
  return {type: 'doc', content: content.length ? content : [{type: 'paragraph'}]};
}
