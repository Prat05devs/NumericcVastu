import fs from 'node:fs';
import path from 'node:path';
import React, {cloneElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {parse} from 'node-html-parser';
import {Document, Font, Image, Link, Page, Text, View, renderToBuffer} from '@react-pdf/renderer';
import {LocaleScope} from '../../i18n/LocaleScope';
import {translate} from '../../i18n/translate';
import {EDITIONS, peopleOf} from '../../components/report/editions';
import {contact} from '../../data/contact';

/**
 * Lays out a report (components/report/editions.jsx lists them) as an A4 PDF in the approved design (sindoor red, royal purple, temple gold):
 * cover with Lord Ganesh, a contents page whose titles link to their chapters (and appear as PDF bookmarks),
 * then every chapter running on with a header and page numbers.
 *
 * The chapter text is the edition's Document rendered to HTML, so the web copy and its Hindi translations stay the single
 * source; this file maps that HTML onto react-pdf's page primitives. Devanagari is shaped correctly by fontkit.
 */
const C = {sindoor: '#B3122E', sindoorSoft: '#FBEAEC', sindoorLine: '#E9C3C9', purple: '#4A1F7A', purpleDeep: '#2A1046', gold: '#C99A2E', goldText: '#8C6A12', goldLine: '#E5CF94', cream: '#FFFBF1', lavender: '#F7F2FB', ink: '#241B2F', body: '#3A2F46', muted: '#5E5869', line: '#E6DCEC', zebra: '#FCFAFD'};
const SITE = 'www.numericcvaastu.com';

// Fonts and images live in src/lib/report and are traced into the server build (next.config outputFileTracingIncludes).
// Hostinger may run the app from the project folder or from .next/standalone, so look in both and walk up from the
// compiled route as well.
function candidateRoots() {
  const roots = [process.cwd(), path.join(process.cwd(), '..', '..')];
  try { for (let dir = __dirname, i = 0; i < 8; i++, dir = path.dirname(dir)) roots.push(dir); } catch {}
  return [...new Set(roots)];
}
export function asset(rel) {
  for (const root of candidateRoots()) {
    const file = path.join(root, 'src/lib/report', rel);
    if (fs.existsSync(file)) return file;
  }
  throw new Error(`Report asset missing: ${rel} (looked in ${candidateRoots().join(', ')})`);
}
const FONTS = {
  Manrope: [['Manrope-400', 400], ['Manrope-700', 700], ['Manrope-800', 800]],
  Cormorant: [['Cormorant-600', 600], ['Cormorant-700', 700], ['Cormorant-600i', 600, 'italic']],
  DevaSans: [['NotoSansDeva-400', 400], ['NotoSansDeva-700', 700], ['NotoSansDeva-700', 800]],
  DevaSerif: [['NotoSerifDeva-600', 600], ['NotoSerifDeva-600', 700], ['NotoSerifDeva-600', 600, 'italic']],
};
let fontsReady;
/**
 * Registers the fonts once per process, then looks up every character the reports use. Without that, printing a ":" first
 * stores the "." it is drawn from with no character attached, and every later report loses its full stops.
 */
function registerFonts() {
  return (fontsReady ??= (async () => {
    Font.registerHyphenationCallback((word) => [word]); // never split words (or Devanagari clusters) across lines
    for (const [family, files] of Object.entries(FONTS)) {
      Font.register({family, fonts: files.map(([file, fontWeight, fontStyle = 'normal']) => ({src: asset(`fonts/${file}.ttf`), fontWeight, fontStyle}))});
      for (const [, fontWeight, fontStyle = 'normal'] of files) {
        const descriptor = {fontFamily: family, fontWeight, fontStyle};
        await Font.load(descriptor);
        const {data} = Font.getFont(descriptor);
        for (const [from, to] of [[0x20, 0x17f], [0x900, 0x97f], [0x2010, 0x2122], [0x2190, 0x2193]]) for (let code = from; code <= to; code++) if (data.hasGlyphForCodePoint(code)) data.glyphForCodePoint(code);
      }
    }
  })().catch((error) => { fontsReady = undefined; throw error; }));
}

/* ───────── Styles ───────── */
function styles(locale) {
  const hi = locale === 'hi';
  const sans = ['Manrope', 'DevaSans'];
  const serif = ['Cormorant', 'DevaSerif'];
  return {
    hi, sans, serif,
    page: {paddingTop: 64, paddingBottom: 58, paddingHorizontal: 54, fontFamily: sans, fontSize: hi ? 12 : 11.5, color: C.ink},
    // Never set lineHeight on the page: react-pdf re-multiplies an inherited lineHeight on the repeated header and
    // footer for every page until the numbers overflow. Each text style sets its own. react-pdf multiplies the font's
    // natural line height (about 1.37 em for Manrope), so 1.1 gives roughly 1.5 em.
    flow: {},
        header: {position: 'absolute', top: 24, left: 54, right: 54, flexDirection: 'row', justifyContent: 'space-between', borderBottomWidth: 0.75, borderBottomColor: C.line, paddingBottom: 6, fontSize: 8.5, color: C.muted},
    brand: {color: C.purple, fontWeight: 800, letterSpacing: 1.2},
    footer: {position: 'absolute', bottom: 20, left: 54, right: 54, flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 0.75, borderTopColor: C.line, paddingTop: 6, fontSize: 8.5, color: C.muted},
    pageNo: {color: C.sindoor, fontWeight: 800},
    p: {marginTop: 5, color: C.body, lineHeight: hi ? 1.05 : 1.1},
    h3: {fontSize: hi ? 14.5 : 14, fontWeight: 800, color: C.purple, marginTop: 14, marginBottom: 2, lineHeight: 1.0},
    h4: {fontSize: 12, fontWeight: 800, color: C.ink, marginTop: 10, lineHeight: 1.0},
    h5: {fontSize: 11, fontWeight: 800, color: C.purple, marginTop: 8, lineHeight: 1.0},
    label: {fontSize: 8.5, fontWeight: 800, color: C.sindoor, letterSpacing: 1, marginTop: 4, textTransform: hi ? 'none' : 'uppercase'},
    note: {lineHeight: 1.05, marginTop: 10, backgroundColor: C.lavender, borderLeftWidth: 3, borderLeftColor: C.gold, paddingVertical: 7, paddingHorizontal: 11, fontSize: 10.5, color: C.body},
    when: {marginTop: 2, fontSize: 10, color: C.muted, lineHeight: 1.0},
    link: {color: C.sindoor, textDecoration: 'none', fontWeight: 700},
  };
}

/* ───────── HTML → PDF ───────── */
const INLINE = new Set(['a', 'strong', 'b', 'em', 'i', 'small', 'span', 'br', 'abbr', 'code', 'sup', 'sub']);
const SKIP_CLASSES = ['sr-only'];
const cls = (node) => (node.getAttribute?.('class') || '').split(/\s+/).filter(Boolean);
const has = (node, name) => cls(node).includes(name);
const isText = (node) => node.nodeType === 3;
const tag = (node) => (node.rawTagName || '').toLowerCase();
const clean = (text) => text.replace(/\s+/g, ' ');
const decode = (text) => text.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, '’').replace(/&nbsp;/g, ' ');
const textOf = (node) => clean(decode(node.text || '')).trim();
const isInline = (node) => isText(node) || INLINE.has(tag(node));
let keySeq = 0;
const k = () => `k${keySeq++}`;

/** Inline content as nested <Text>/<Link> runs. */
function inline(node, s) {
  if (isText(node)) return clean(decode(node.rawText));
  const t = tag(node);
  if (cls(node).some((c) => SKIP_CLASSES.includes(c))) return null;
  if (t === 'br') return '\n';
  const kids = node.childNodes.map((child) => inline(child, s)).filter((x) => x !== null && x !== '');
  if (t === 'a') {
    const href = node.getAttribute('href') || '';
    return <Link key={k()} src={href} style={s.link}>{kids}</Link>;
  }
  if (t === 'strong' || t === 'b') return <Text key={k()} style={{fontWeight: 800, color: C.ink}}>{kids}</Text>;
  if (t === 'em' || t === 'i') return <Text key={k()} style={{color: C.purple, fontWeight: 700}}>{kids}</Text>;
  if (t === 'small') return <Text key={k()} style={{fontSize: 8.5, color: C.muted}}>{kids}</Text>;
  return <Text key={k()}>{kids}</Text>;
}
/** A block's children: inline runs become one <Text>, blocks recurse. */
function children(node, s, textStyle) {
  const out = [];
  const nodes = new Map();
  collect(node, s, textStyle, out, nodes);
  return keepHeadings(out, nodes);
}
const SPACED = ['fr-detail-block', 'fr-year', 'fr-period', 'fr-remedy-card', 'fr-relationship-topic', 'fr-love-phase', 'fr-trait'];
/**
 * Adds a node's children to out. Plain containers add theirs directly instead of nesting a View: react-pdf squashes text
 * that must stay whole when it comes first inside two nested Views at the end of a page.
 */
function collect(node, s, textStyle, out, nodes) {
  let run = [];
  const flush = () => {
    const parts = run.map((child) => inline(child, s)).filter((x) => x !== null && x !== '');
    if (parts.length) {
      if (typeof parts[0] === 'string') parts[0] = parts[0].replace(/^\s+/, '');
      const last = parts.length - 1;
      if (typeof parts[last] === 'string') parts[last] = parts[last].replace(/\s+$/, '');
      if (parts.some((p) => typeof p !== 'string' || p.trim())) out.push(<Text key={k()} style={textStyle}>{parts}</Text>);
    }
    run = [];
  };
  for (const child of node.childNodes) {
    if (isText(child) && !child.rawText.trim() && !run.length) continue;
    if (isInline(child)) run.push(child);
    else {
      flush();
      if (isPlain(child)) {
        const start = out.length;
        collect(child, s, s.p, out, nodes);
        if (out[start]) out[start] = lead(child, out[start], nodes);
      } else { const b = block(child, s); if (b) { nodes.set(b, child); out.push(b); } }
    }
  }
  flush();
}
/** Puts a plain container's link target and space above on its first element. */
function lead(container, element, nodes) {
  const id = container.getAttribute('id');
  const spaced = SPACED.some((c) => has(container, c));
  if (!id && !spaced) return element;
  const {style = {}} = element.props;
  const first = id && element.props.id
    ? <View key={k()} id={id} wrap={element.props.wrap} style={spaced ? {marginTop: 6} : undefined}>{element}</View>
    : cloneElement(element, {...(id && {id}), ...(spaced && {style: {...style, marginTop: (style.marginTop || 0) + 6}})});
  if (nodes.has(element)) nodes.set(first, nodes.get(element));
  return first;
}
/** A problem with its remedy is kept on one page up to this many characters (about a third of a page). */
const KEEP_WHOLE = 600;
const HEADINGS = ['h3', 'h4', 'h5', 'summary'];
/** What may be kept whole beside its heading: anything short. Long boxes and tables must stay free to split. */
const isShort = (node) => !node || ['p', 'a'].includes(tag(node)) || ['fr-facts', 'fr-calc'].some((c) => has(node, c)) || (tag(node) === 'table' ? node.querySelectorAll('tr').length <= 6 : ['ul', 'ol', 'div'].includes(tag(node)) && textOf(node).length < 500);
/** Joins each heading to the text after it, so a page never ends on a heading. nodes: element → its HTML node (none for plain text). */
function keepHeadings(elements, nodes) {
  const out = [];
  for (let i = 0; i < elements.length; i++) {
    let end = i;
    while (end < elements.length && HEADINGS.includes(tag(nodes.get(elements[end]) || {}))) end++;
    if (end === i || end === elements.length) { out.push(elements[i]); continue; }
    if (isShort(nodes.get(elements[end]))) end++;
    out.push(<View key={k()} wrap={false}>{elements.slice(i, end)}</View>);
    i = end - 1;
  }
  return out;
}
const withId = (node, element) => {
  const id = node.getAttribute?.('id');
  return id ? <View key={k()} id={id}>{element}</View> : element;
};

function table(node, s) {
  const rows = node.querySelectorAll('tr');
  if (!rows.length) return null;
  const cells = (row) => row.childNodes.filter((c) => ['td', 'th'].includes(tag(c)));
  const columns = Math.max(...rows.map((row) => cells(row).length));
  // Column widths follow how much text each column holds (narrow numbers, wide readings), but never less than its longest word.
  const column = (i) => rows.map((row) => textOf(cells(row)[i] || {text: ''}));
  const longest = (text) => Math.max(...text.split(' ').map((word) => word.length));
  const least = Array.from({length: columns}, (_, i) => Math.min(Math.max(...column(i).map((text, r) => ((longest(text) * (r ? 5.8 : 7) + 16) / 487) * 100)), 60 / columns + 15));
  const weight = Array.from({length: columns}, (_, i) => Math.min(Math.max(column(i).reduce((a, text) => a + text.length, 0) / rows.length, 4), 60));
  const spare = Math.max(100 - least.reduce((a, b) => a + b, 0), 0), total = weight.reduce((a, b) => a + b, 0), used = least.reduce((a, b) => a + b, 0) + spare;
  const width = weight.map((w, i) => `${((least[i] + (w / total) * spare) / used) * 100}%`);
  const header = node.querySelector('thead');
  const line = (row, r) => {
    const head = header && header.querySelectorAll('tr').includes(row);
    return <View key={k()} wrap={false} style={{flexDirection: 'row', backgroundColor: head ? C.purple : r % 2 ? C.zebra : '#FFFFFF', borderBottomWidth: r === rows.length - 1 ? 0 : 0.6, borderBottomColor: C.line}}>
      {cells(row).map((cell, i) => <View key={k()} style={{width: width[i], paddingVertical: 5, paddingHorizontal: 7}}>
        {children(cell, s, head ? {lineHeight: 0.95, fontSize: 8.5, fontWeight: 800, color: '#FFFFFF', letterSpacing: s.hi ? 0 : 0.6, textTransform: s.hi ? 'none' : 'uppercase'} : {fontSize: s.hi ? 10.5 : 10, lineHeight: s.hi ? 1.0 : 1.05, color: C.body, fontWeight: tag(cell) === 'th' ? 700 : 400})}
      </View>)}
    </View>;
  };
  // The heading row stays with the first row under it, so a page never ends on a heading row.
  const opening = header ? 2 : 1;
  return <View key={k()} style={{marginTop: 10, borderWidth: 0.6, borderColor: C.line, borderRadius: 4}}>
    <View wrap={false}>{rows.slice(0, opening).map(line)}</View>
    {rows.slice(opening).map((row, r) => line(row, r + opening))}
  </View>;
}

function list(node, s) {
  const ordered = tag(node) === 'ol';
  const items = node.childNodes.filter((c) => tag(c) === 'li');
  return <View key={k()} style={{marginTop: 6}}>
    {items.map((item, i) => {
      const blocks = item.childNodes.some((c) => !isInline(c) && !(isText(c)));
      return <View key={k()} wrap={blocks} style={{flexDirection: 'row', marginTop: 3}}>
        <Text style={{width: 18, color: ordered ? C.sindoor : C.gold, fontWeight: 800, lineHeight: s.hi ? 1.0 : 1.05}}>{ordered ? `${i + 1}.` : '•'}</Text>
        <View style={{flex: 1}}>{children(item, s, {color: C.body, lineHeight: s.hi ? 1.0 : 1.05})}</View>
      </View>;
    })}
  </View>;
}

function facts(node, s) {
  const items = node.childNodes.filter((c) => tag(c) === 'div');
  return <View key={k()} style={{flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 10}}>
    {items.map((item) => <View key={k()} wrap={false} style={{lineHeight: 0.95, width: '49%', marginBottom: 6, backgroundColor: C.lavender, borderRadius: 5, borderLeftWidth: 2.5, borderLeftColor: C.purple, paddingVertical: 6, paddingHorizontal: 9}}>
      <Text style={{fontSize: 8, fontWeight: 800, color: C.muted, letterSpacing: s.hi ? 0 : 0.8, textTransform: s.hi ? 'none' : 'uppercase'}}>{textOf(item.querySelector('dt'))}</Text>
      <Text style={{fontSize: 12.5, fontWeight: 800, color: C.ink, marginTop: 1, lineHeight: 1.35}}>{textOf(item.querySelector('dd'))}</Text>
    </View>)}
  </View>;
}

function calc(node, s) {
  const title = textOf(node.querySelector('h4'));
  const rows = node.childNodes.filter((c) => tag(c) === 'div');
  return <View key={k()} wrap={false} style={{lineHeight: 1.0, marginTop: 12, backgroundColor: C.sindoorSoft, borderWidth: 0.9, borderColor: C.sindoorLine, borderRadius: 7, paddingVertical: 9, paddingHorizontal: 12}}>
    <Text style={{fontSize: 8.5, fontWeight: 800, color: C.sindoor, letterSpacing: s.hi ? 0 : 1.2, textTransform: s.hi ? 'none' : 'uppercase'}}>{title}</Text>
    {rows.map((row) => {const [label, eq] = row.querySelectorAll('p'); return <View key={k()} style={{marginTop: 5}}>
      <Text style={{fontSize: 10, color: C.body}}>{textOf(label)}</Text>
      <Text style={{fontSize: 13, fontWeight: 800, color: C.purpleDeep, marginTop: 1}}>{textOf(eq)}</Text>
    </View>;})}
  </View>;
}

function offer(node, s) {
  const get = (selector) => node.querySelector(selector);
  const a = get('.fr-offer-link a');
  const url = get('.fr-offer-link span');
  const body = node.querySelectorAll('p').find((p) => !cls(p).length);
  return <View key={k()} wrap={false} style={{lineHeight: 1.05, marginTop: 14, backgroundColor: C.cream, borderWidth: 0.9, borderColor: C.goldLine, borderLeftWidth: 3, borderLeftColor: C.gold, borderRadius: 6, paddingVertical: 10, paddingHorizontal: 13}}>
    <Text style={{fontSize: 8.5, fontWeight: 800, color: C.goldText, letterSpacing: s.hi ? 0 : 1.2, textTransform: s.hi ? 'none' : 'uppercase'}}>{textOf(get('.fr-offer-label'))}</Text>
    <View style={{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 3}}>
      <Text style={{fontSize: 13, fontWeight: 800, color: C.purpleDeep, flex: 1, paddingRight: 10, lineHeight: 1.3}}>{textOf(get('h4'))}</Text>
      <Text style={{fontSize: 13, fontWeight: 800, color: C.sindoor}}>{textOf(get('.fr-offer-price'))}</Text>
    </View>
    {body && <Text style={{marginTop: 4, fontSize: s.hi ? 10.5 : 10.5, color: C.body}}>{textOf(body)}</Text>}
    {a && <Text style={{marginTop: 5, fontSize: 10}}><Link src={a.getAttribute('href')} style={s.link}>{textOf(a)} →</Link><Text style={{color: C.muted}}>  {textOf(url)}</Text></Text>}
  </View>;
}

function grids(node, s) {
  const items = node.childNodes.filter((c) => tag(c) === 'div');
  return <View key={k()} wrap={false} style={{flexDirection: 'row', justifyContent: 'space-between', marginTop: 8}}>
    {items.map((item) => {
      const cells = item.querySelectorAll('.fr-grid > span');
      return <View key={k()} style={{width: '47%'}}>
        <Text style={{...s.h5, marginTop: 4, marginBottom: 5, fontSize: 10, letterSpacing: s.hi ? 0 : 1, textTransform: s.hi ? 'none' : 'uppercase'}}>{textOf(item.querySelector('h3'))}</Text>
        <View style={{flexDirection: 'row', flexWrap: 'wrap', borderWidth: 1.4, borderColor: C.purple, borderRadius: 3}}>
          {cells.map((cell) => {
            const note = textOf(cell.querySelector('small'));
            const digits = clean(cell.childNodes.filter(isText).map((t) => t.rawText).join('')).trim();
            const missing = digits === '·';
            return <View key={k()} style={{width: '33.333%', height: 64, alignItems: 'center', justifyContent: 'center', borderWidth: 0.5, borderColor: C.line, backgroundColor: missing ? C.sindoorSoft : digits.length > 1 || has(cell, 'is-marked') ? C.lavender : '#FFFFFF'}}>
              <Text style={{fontSize: 17, fontWeight: 800, color: missing ? C.sindoor : C.purpleDeep, lineHeight: 1.1}}>{missing ? '–' : digits}</Text>
              <Text style={{fontSize: 7.5, color: C.muted, marginTop: 2, textAlign: 'center'}}>{note}</Text>
            </View>;
          })}
        </View>
      </View>;
    })}
  </View>;
}

function boxed(node, s, style) {
  return withId(node, <View key={k()} style={style}>{children(node, s, s.p)}</View>);
}

const isSkipped = (node) => !tag(node) || tag(node) === 'caption' || cls(node).some((c) => SKIP_CLASSES.includes(c));
const BLOCK_TAGS = ['table', 'ul', 'ol', 'dl', 'summary', 'h3', 'h4', 'h5', 'p', 'a'];
const BLOCK_CLASSES = ['fr-calc', 'fr-offer', 'fr-grid-pair', 'fr-remedy-box', 'fr-current', 'fr-missing'];
/** section, div, article, details and anything else without a look of its own. */
const isPlain = (node) => !isSkipped(node) && !BLOCK_TAGS.includes(tag(node)) && !BLOCK_CLASSES.some((c) => has(node, c));

/** One element with a look of its own, or null for what the PDF leaves out. */
function block(node, s) {
  if (isSkipped(node)) return null;
  const t = tag(node);
  if (t === 'table') return table(node, s);
  if (t === 'ul' || t === 'ol') return list(node, s);
  if (t === 'dl' && has(node, 'fr-facts')) return facts(node, s);
  if (t === 'dl') return <View key={k()} style={{marginTop: 4}}>{node.childNodes.filter((c) => tag(c) === 'div').map((item) => <Text key={k()} style={{...s.p, marginTop: 3}}><Text style={{fontWeight: 800, color: C.ink}}>{textOf(item.querySelector('dt'))}: </Text>{textOf(item.querySelector('dd'))}</Text>)}</View>;
  if (has(node, 'fr-calc')) return calc(node, s);
  if (has(node, 'fr-offer')) return offer(node, s);
  if (has(node, 'fr-grid-pair')) return grids(node, s);
  if (has(node, 'fr-remedy-box')) return boxed(node, s, {marginTop: 8, backgroundColor: C.lavender, borderLeftWidth: 3, borderLeftColor: C.purple, borderRadius: 5, paddingTop: 2, paddingBottom: 9, paddingHorizontal: 12});
  if (has(node, 'fr-current')) return boxed(node, s, {marginTop: 10, backgroundColor: C.sindoorSoft, borderLeftWidth: 3, borderLeftColor: C.sindoor, borderRadius: 5, paddingBottom: 8, paddingHorizontal: 11});
  // A short problem and its remedy stay on one page. A divider line rather than a border: react-pdf mis-draws top borders on boxes that split across pages.
  if (has(node, 'fr-missing')) {
    const [opening, ...content] = children(node, s, s.p);
    return withId(node, <View key={k()} wrap={textOf(node).length > KEEP_WHOLE} style={{marginTop: 14}}>
      <View wrap={false}><View style={{height: 1.2, backgroundColor: C.sindoorLine, marginBottom: 2}}/>{opening}</View>{content}
    </View>);
  }
  if (t === 'summary') return <Text key={k()} style={s.h5} minPresenceAhead={30}>{textOf(node)}</Text>;
  if (t === 'h3') return withId(node, <Text key={k()} style={s.h3} minPresenceAhead={60}>{children(node, s).flatMap((x) => x.props.children)}</Text>);
  if (t === 'h4') return withId(node, <Text key={k()} style={s.h4} minPresenceAhead={40}>{children(node, s).flatMap((x) => x.props.children)}</Text>);
  if (t === 'h5') return <Text key={k()} style={s.h5} minPresenceAhead={30}>{children(node, s).flatMap((x) => x.props.children)}</Text>;
  if (t === 'p') {
    const style = has(node, 'fr-note') ? s.note : has(node, 'fr-label') ? s.label : has(node, 'fr-when') ? s.when : s.p;
    const kids = children(node, s, style);
    if (has(node, 'fr-note')) return withId(node, <View key={k()} wrap={false}>{kids}</View>);
    return withId(node, kids.length === 1 ? kids[0] : <View key={k()}>{kids}</View>);
  }
  return <Text key={k()} style={{...s.p, marginTop: 4}}>{inline(node, s)}</Text>; // a link on a line of its own
}

/** One chapter: opener (number, part, title) that never sits alone at a page bottom, then its content. */
function chapter(section, s, t, pages, parts) {
  const number = Number(section.getAttribute('data-chapter'));
  const title = textOf(section.querySelector('h2'));
  const part = parts.find((p) => p.chapters.includes(number));
  const body = parse('<div></div>').firstChild;
  body.childNodes = section.childNodes.filter((c) => tag(c) !== 'h2');
  const [opening, ...content] = children(body, s, s.p);
  const first = body.childNodes.find((c) => !isText(c) || c.rawText.trim());
  const together = !first || HEADINGS.includes(tag(first)) || isShort(first); // the opener stays with a short first block
  return <View key={k()} id={`fr-chapter-${number}`} bookmark={{title: `${number}. ${title}`, fit: true}} break={number === 1} style={{marginTop: number === 1 ? 0 : 26}}>
    <View wrap={false}><View style={{flexDirection: 'row', alignItems: 'flex-end', paddingBottom: 8, borderBottomWidth: 1.5, borderBottomColor: C.sindoor}}>
      <Text render={({pageNumber}) => { pages[number] = pageNumber; return ''; }} style={{fontSize: 1, width: 1}}/>
      <Text style={{fontSize: 40, fontWeight: 800, color: C.sindoor, lineHeight: 1, marginRight: 12}}>{String(number).padStart(2, '0')}</Text>
      <View style={{flex: 1}}>
        <Text style={{...s.label, marginTop: 0}}>{t(part.title)}</Text>
        <Text style={{fontFamily: s.serif, fontWeight: 600, fontSize: s.hi ? 20 : 24, color: C.purpleDeep, lineHeight: 1.15}}>{title}</Text>
      </View>
    </View>{together ? opening : null}</View>
    {together ? null : opening}
    {content}
  </View>;
}

const longDate = (value, locale) => new Date(value).toLocaleDateString(locale === 'hi' ? 'hi-IN' : 'en-IN', {day: 'numeric', month: 'long', year: 'numeric'});
const bornOn = (people, locale) => people.map((p) => longDate(`${p.dob}T00:00:00`, locale)).join(' & ');
const namesOf = (people) => people.map((p) => p.names.name).join(' & ');

function Cover({report, edition, s, t, locale}) {
  const people = peopleOf(edition, report);
  const name = namesOf(people);
  const tiles = edition.tiles(report);
  return <Page size="A4" style={{fontFamily: s.sans, color: C.ink, backgroundColor: '#FFFFFF'}}>
    <View style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 210, backgroundColor: '#FAF6FC'}}/>
    <View style={{position: 'absolute', top: 0, left: 0, right: 0, height: 12, backgroundColor: C.sindoor}}/>
    <View style={{position: 'absolute', top: 15, left: 0, right: 0, height: 2, backgroundColor: C.gold}}/>
    <View style={{position: 'absolute', top: 30, left: 28, right: 28, bottom: 28, borderWidth: 0.9, borderColor: C.gold}}/>
    <View style={{position: 'absolute', top: 35, left: 33, right: 33, bottom: 33, borderWidth: 0.5, borderColor: '#C99A2E80'}}/>
    <View style={{position: 'absolute', top: 52, left: 52, right: 52, bottom: 46, alignItems: 'center', textAlign: 'center'}}>
      <View style={{width: 176, height: 176, borderRadius: 88, borderWidth: 1, borderColor: C.sindoor, alignItems: 'center', justifyContent: 'center', marginTop: 4}}>
        <View style={{width: 166, height: 166, borderRadius: 83, borderWidth: 1.6, borderColor: C.gold, backgroundColor: '#3A1012', alignItems: 'center', justifyContent: 'center'}}>
          <Image src={asset('assets/ganesh-medallion.jpg')} style={{width: 162, height: 162, borderRadius: 81}}/>
        </View>
      </View>
      <Text style={{fontFamily: 'DevaSerif', fontWeight: 600, fontSize: 13, color: C.sindoor, marginTop: 12}}>॥ श्री गणेशाय नमः ॥</Text>
      <Text style={{...s.label, color: C.purple, marginTop: 16, letterSpacing: s.hi ? 0 : 2.2}}>{t(edition.label)}</Text>
      <Text style={{fontFamily: s.serif, fontWeight: 600, fontSize: s.hi ? 28 : 34, color: C.purpleDeep, lineHeight: 1.1, marginTop: 6}}>{t(edition.title[0])}</Text>
      <Text style={{fontFamily: s.serif, fontWeight: 600, fontStyle: 'italic', fontSize: s.hi ? 28 : 34, color: C.sindoor, lineHeight: 1.1}}>{t(edition.title[1])}</Text>
      <Text style={{fontSize: 9.5, color: C.muted, letterSpacing: s.hi ? 0 : 1, textTransform: s.hi ? 'none' : 'uppercase', marginTop: 20}}>{t('Prepared exclusively for')}</Text>
      <Text style={{fontFamily: s.serif, fontWeight: 700, fontSize: name.length > 34 ? 20 : 27, color: C.ink, lineHeight: 1.2, marginTop: 3}}>{name}</Text>
      <Text style={{fontSize: 11, color: C.muted, marginTop: 2}}>{t('Born')} {bornOn(people, locale)}</Text>
      <View style={{flexDirection: 'row', marginTop: 18}}>
        {tiles.map(([value, label], i) => <View key={i} style={{width: 92, marginHorizontal: 7, paddingVertical: 8, borderRadius: 7, backgroundColor: '#FFFFFF', borderWidth: 0.9, borderColor: C.line, borderTopWidth: 3, borderTopColor: C.sindoor, alignItems: 'center'}}>
          <Text style={{fontSize: 26, fontWeight: 800, color: C.sindoor, lineHeight: 1}}>{value}</Text>
          <Text style={{fontSize: 8.5, fontWeight: 800, color: C.purple, marginTop: 4, letterSpacing: s.hi ? 0 : 1, textTransform: s.hi ? 'none' : 'uppercase'}}>{t(label)}</Text>
        </View>)}
      </View>
      <Text style={{marginTop: 18, paddingTop: 9, borderTopWidth: 0.75, borderTopColor: C.goldLine, fontSize: 9.5, color: C.purple, fontWeight: 700, maxWidth: 340}}>{t(edition.summary)}</Text>
      <View style={{marginTop: 'auto', width: '100%', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', fontSize: 8.5, color: C.muted, textAlign: 'left'}}>
        <View>
          <Image src={asset('assets/logo-nv.png')} style={{width: 34, height: 31, marginBottom: 3}}/>
          <Text style={{color: C.purple, fontWeight: 800}}>NumericcVaastu</Text>
          <Text>Training & Consultancy LLP</Text>
        </View>
        <View style={{alignItems: 'flex-end'}}>
          <Text>{SITE}</Text>
          <Text>{contact.phone}</Text>
          <Text>{t('Report date')}: {longDate(report.generatedAt, locale)}</Text>
        </View>
      </View>
    </View>
  </Page>;
}

function Contents({edition, s, t, pages}) {
  return <View>
    <Text style={{...s.label, marginTop: 0}}>{t('Contents')}</Text>
    <Text style={{fontFamily: s.serif, fontWeight: 600, fontSize: s.hi ? 22 : 26, color: C.purpleDeep, lineHeight: 1.15, marginTop: 2}}>{t('What is inside your report')}</Text>
    <Text style={{fontSize: 9.5, color: C.muted, marginTop: 4}}>{t('Tap or click any title to go straight to that chapter. The same list appears in your PDF viewer’s bookmarks.')}</Text>
    {edition.parts.map((part) => <View key={part.title} style={{marginTop: 10}}>
      <Text style={{fontSize: 8, fontWeight: 800, color: C.goldText, letterSpacing: s.hi ? 0 : 1.6, textTransform: s.hi ? 'none' : 'uppercase', marginBottom: 1}}>{t(part.title)}</Text>
      {part.chapters.map((n) => <View key={n} style={{flexDirection: 'row', alignItems: 'center', paddingVertical: 3, borderBottomWidth: 0.6, borderBottomColor: C.line}}>
        <Text style={{width: 24, fontSize: 10, fontWeight: 800, color: C.sindoor, lineHeight: 1.3}}>{String(n).padStart(2, '0')}</Text>
        <Link src={`#fr-chapter-${n}`} style={{flex: 1, fontSize: 11, color: C.ink, textDecoration: 'none', lineHeight: 1.3}}>{t(edition.chapters[n - 1])}</Link>
        <Link src={`#fr-chapter-${n}`} style={{width: 30, textAlign: 'right', fontSize: 10.5, fontWeight: 800, color: C.purple, textDecoration: 'none', lineHeight: 1.3}}>{pages[n] ? String(pages[n]) : ''}</Link>
      </View>)}
    </View>)}
  </View>;
}

function ReportPdf({report, edition, html, locale, pages}) {
  const s = styles(locale);
  const t = (text) => translate(text, locale);
  const root = parse(html);
  const sections = root.querySelectorAll('section.fr-page');
  const people = peopleOf(edition, report);
  const label = t(edition.label);
  keySeq = 0;
  return <Document title={`${label} · ${namesOf(people)}`} author="NumericcVaastu" subject={label} creator={SITE} producer="NumericcVaastu" language={locale === 'hi' ? 'hi-IN' : 'en-IN'} pageMode="useOutlines">
    <Cover report={report} edition={edition} s={s} t={t} locale={locale}/>
    <Page size="A4" style={s.page} wrap>
      <View fixed style={s.header}><Text style={s.brand}>NUMERICCVAASTU</Text><Text>{namesOf(people)}{people.length === 1 ? ` · ${bornOn(people, locale)}` : ''}</Text></View>
      <View fixed style={s.footer}><Text>{SITE}</Text><Text style={s.pageNo} render={({pageNumber}) => `${pageNumber}`}/></View>
      <View style={s.flow}>
      <View bookmark={{title: t('Contents'), fit: true}}><Contents edition={edition} s={s} t={t} pages={pages}/></View>
      {sections.map((section) => chapter(section, s, t, pages, edition.parts))}
      </View>
    </Page>
  </Document>;
}

/** The report's chapter HTML in the chosen language, exactly as LocalizedContent translates it on the site. */
export function reportHtml(report, locale, currency, kind = 'complete') {
  const {Document: Content} = EDITIONS[kind];
  return renderToStaticMarkup(<LocaleScope locale={locale}><Content report={report} locale={locale} currency={currency}/></LocaleScope>);
}

/** Builds the PDF twice: the first pass finds each chapter's page, the second prints those numbers in the contents. */
export async function renderReportPdf(report, {kind = 'complete', locale = 'en', currency = 'INR'} = {}) {
  await registerFonts();
  const props = {report, edition: EDITIONS[kind], html: reportHtml(report, locale, currency, kind), locale};
  const pages = {};
  await renderToBuffer(<ReportPdf {...props} pages={pages}/>);
  return renderToBuffer(<ReportPdf {...props} pages={{...pages}}/>);
}
