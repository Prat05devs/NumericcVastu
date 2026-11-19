import LocalizedContent from '../i18n/LocalizedContent';
import Link from 'next/link';
import YouTubeInline from './YouTubeInline';

/**
 * Inline markup in post text: **bold**, _italic_ and [label](href), nested as in **_both_** (the grammar is defined in
 * commerce/packages/contracts/src/journal.ts). React escapes all text; links are only rendered for /paths, http(s) and mailto.
 */
const TOKEN = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|(?<![\p{L}\p{N}])_([^_]+)_(?![\p{L}\p{N}])/gu;
const SAFE_HREF = /^(\/(?!\/)\S*|https?:\/\/\S+|mailto:\S+)$/i;
function rich(text, key = 'r') {
  const out = [];
  let last = 0, n = 0;
  for (const m of text.matchAll(TOKEN)) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const k = `${key}-${n++}`;
    if (m[1]) {
      const href = m[2];
      if (!SAFE_HREF.test(href)) out.push(...rich(m[1], k));
      else if (href.startsWith('/')) out.push(<Link key={k} href={href}>{rich(m[1], k)}</Link>);
      else out.push(<a key={k} href={href} target="_blank" rel="noopener noreferrer">{rich(m[1], k)}</a>);
    } else if (m[3]) out.push(<strong key={k}>{rich(m[3], k)}</strong>);
    else out.push(<em key={k}>{rich(m[4], k)}</em>);
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}
/** Text without markup, for the contents box. */
const plain = (text) => text.replace(TOKEN, (_, label, _h, bold, italic) => label ?? bold ?? italic);

/**
 * Rich journal article body (block format: data/posts/numerology-2027.js; back-office posts are mapped onto it in
 * lib/journal.js): headings with anchors, lists, quotes, images, tables, a formula line, videos, Mulank jump links,
 * a contents box, topic chips and an FAQ.
 */
export default function BlogBody({post}) {
  const contents = post.blocks.filter(([type]) => type === 'h2');
  const mulanks = post.blocks.filter(([type, , id]) => type === 'h3' && id?.startsWith('mulank-'));
  const render = ([type, value, id], i) => {
    switch (type) {
      case 'h2': return <h2 key={i} id={id}>{rich(value)}</h2>;
      case 'h3': return <h3 key={i} id={id}>{rich(value)}</h3>;
      case 'h4': return <h4 key={i}>{rich(value)}</h4>;
      case 'p': return <p key={i}>{rich(value)}</p>;
      case 'ul': return <ul key={i}>{value.map((item, j) => <li key={j}>{rich(item)}</li>)}</ul>;
      case 'ol': return <ol key={i} className="nb-ol">{value.map((item, j) => <li key={j}>{rich(item)}</li>)}</ol>;
      case 'quote': return <blockquote key={i} className="nb-quote"><p>{rich(value)}</p></blockquote>;
      case 'image': return <figure key={i} className="nb-figure"><img src={value.src} alt={value.alt} loading="lazy" decoding="async"/>{value.caption && <figcaption>{value.caption}</figcaption>}</figure>;
      case 'formula': return <p key={i} className="nb-formula" translate="no">{value}</p>;
      case 'note': return <aside key={i} className="nb-note"><p>{rich(value)}</p></aside>;
      case 'table': return <div key={i} className="nb-table" role="region" aria-label={value.caption || 'Table'} tabIndex={0}>
        <table>{value.caption && <caption>{value.caption}</caption>}
          <thead><tr>{value.head.map((h, c) => <th key={c} scope="col">{h}</th>)}</tr></thead>
          <tbody>{value.rows.map((row, r) => <tr key={r}>{row.map((cell, c) => c === 0 ? <th key={c} scope="row">{cell}</th> : <td key={c}>{cell}</td>)}</tr>)}</tbody>
        </table>
      </div>;
      case 'video': {
        // ['video'] plays the post's podcast (code posts); ['video', {id}] is a video placed in a back-office post. Its poster
        // is the post's cover, so nothing loads from YouTube until the reader presses play.
        if (value) return <figure key={i} className="nb-video"><YouTubeInline id={value.id} title={`Video: ${post.title}`} poster={post.cover.image} label="Watch the video"/></figure>;
        return post.video && <figure key={i} className="nb-video">
          <YouTubeInline id={post.video.id} title={`${post.video.title} | ${post.video.show}`} poster={`/images/podcasts/${post.video.id}.webp`} label={`Watch the podcast · ${post.video.minutes}`}/>
          <figcaption>Adarshh Panndey with {post.video.host} on <span translate="no">{post.video.show}</span>. The episode is in Hindi.</figcaption>
        </figure>;
      }
      case 'mulanks': return <nav key={i} className="nb-jump" aria-label="Jump to your Mulank">
        <span>Jump to your Mulank</span>
        <ol>{mulanks.map(([, , mid]) => <li key={mid}><a href={`#${mid}`}>{mid.split('-')[1]}</a></li>)}</ol>
      </nav>;
      default: return null;
    }
  };
  return <LocalizedContent><div className="nb">
    {contents.length > 2 && <nav className="nb-contents" aria-label="In this article">
      <span>In this article</span>
      <ol>{[...contents, ...(post.faqs?.length ? [['h2', 'Frequently asked questions', 'faq']] : [])].map(([, label, id]) => <li key={id}><a href={`#${id}`}>{plain(label)}</a></li>)}</ol>
    </nav>}
    {post.blocks.map(render)}
    {post.tags?.length > 0 && <ul className="nb-tags" aria-label="Topics">{post.tags.map((t) => <li key={t}>{t}</li>)}</ul>}
    {post.faqs?.length > 0 && <section className="nb-faq" aria-labelledby="faq">
      <h2 id="faq">Frequently asked questions</h2>
      {post.faqs.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
    </section>}
  </div></LocalizedContent>;
}
