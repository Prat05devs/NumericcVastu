import {describe, expect, it} from 'vitest';
import {JournalBlock, JournalPostIn, JournalSlug, isSafeJournalHref, journalPublishProblems, journalSeoChecks, journalSeoScore, journalSlugify, plainInline, wordCount, youtubeIdFrom} from '../src/journal.js';

const KEY = 'journal/01JABCDEFGHJKMNPQRSTVWXYZ0/01JABCDEFGHJKMNPQRSTVWXYZ1.webp';
const words = (n: number, w = 'number') => Array.from({length: n}, () => w).join(' ');

describe('journal contract', () => {
  it('allows site, web and mail links but never script or protocol-relative ones', () => {
    for (const ok of ['/courses', '/blog/a-b#x', 'https://x.com/a?b=1', 'mailto:a@b.com']) expect(isSafeJournalHref(ok)).toBe(true);
    for (const bad of ['javascript:alert(1)', 'JAVASCRIPT:alert(1)', 'data:text/html,x', '//evil.com', 'ftp://x', 'vbscript:x']) expect(isSafeJournalHref(bad)).toBe(false);
    expect(JournalBlock.safeParse({type: 'paragraph', text: 'See [this](javascript:alert(1))'}).success).toBe(false);
    expect(JournalBlock.safeParse({type: 'paragraph', text: 'See [the courses](/courses)'}).success).toBe(true);
  });

  it('only accepts images uploaded through the journal presign', () => {
    expect(JournalBlock.safeParse({type: 'image', objectKey: KEY, alt: 'Adarshh on stage', caption: ''}).success).toBe(true);
    expect(JournalBlock.safeParse({type: 'image', objectKey: 'products/x/y.webp', alt: 'Adarshh on stage', caption: ''}).success).toBe(false);
    expect(JournalBlock.safeParse({type: 'image', objectKey: KEY, alt: 'x', caption: ''}).success).toBe(false);
  });

  it('makes clean slugs and reads YouTube links', () => {
    expect(journalSlugify('The 2027 Numerology Blueprint: Mulank 1 to 9!')).toBe('the-2027-numerology-blueprint-mulank-1-to-9');
    expect(journalSlugify('Vastu & Numerology — Café')).toBe('vastu-and-numerology-cafe');
    expect(journalSlugify('Blog: Numerology manifestation')).toBe('numerology-manifestation');
    const long = journalSlugify('Blog numerology manifestation mulank guide 2027 numerology predictions what will happen');
    expect(long.length).toBeLessThanOrEqual(60);
    expect(long.endsWith('-')).toBe(false);
    expect(JournalSlug.safeParse(long).success).toBe(true);
    for (const bad of ['blog-mulank', 'Mulank-Guide', 'mulank--guide', 'a'.repeat(61), 'mulank_guide']) expect(JournalSlug.safeParse(bad).success, bad).toBe(false);
    expect(youtubeIdFrom('https://www.youtube.com/watch?v=pLSlR_8o-EY&t=10')).toBe('pLSlR_8o-EY');
    expect(youtubeIdFrom('https://youtu.be/pLSlR_8o-EY')).toBe('pLSlR_8o-EY');
    expect(youtubeIdFrom('https://www.youtube.com/shorts/pLSlR_8o-EY')).toBe('pLSlR_8o-EY');
    expect(youtubeIdFrom('https://example.com/watch?v=pLSlR_8o-EY')).toBeNull();
  });

  it('strips inline markup for counting', () => {
    expect(plainInline('A **bold** and _soft_ [link](/x), **_both_**, file_name_here.')).toBe('A bold and soft link, both, file_name_here.');
    expect(wordCount('Mulank 1, 2027’s best-year')).toBe(4);
  });

  it('blocks publishing until the essentials are there', () => {
    const draft = JournalPostIn.parse({slug: 'a-post', title: 'A post', category: 'Numerology'});
    expect(journalPublishProblems(draft)).toHaveLength(4);
    const ready = {...draft, title: 'A proper long title', summary: 'x'.repeat(60), cover: {objectKey: KEY, alt: 'Adarshh on stage', title: '', subtitle: ''}, blocks: [{type: 'paragraph' as const, text: words(160)}]};
    expect(journalPublishProblems(ready)).toEqual([]);
  });

  it('scores on-page SEO around the focus keyword', () => {
    const kw = '2027 numerology';
    const post = JournalPostIn.parse({
      slug: '2027-numerology-predictions', title: '2027 numerology predictions for every Mulank', category: 'Predictions', focusKeyword: kw, seoTitle: '2027 numerology predictions for Mulank 1 to 9',
      summary: `What 2027 numerology says for Mulank 1 to 9: career, money and marriage, with remedies for each number. ${'x'.repeat(20)}`,
      cover: {objectKey: KEY, alt: 'Adarshh on a podcast', title: '', subtitle: ''},
      blocks: [
        {type: 'paragraph', text: `In 2027 numerology the year adds to 11. See [the calculator](/numerology-calculator) and [courses](/courses). ${words(150)}`},
        {type: 'heading', level: 2, text: 'What 2027 numerology means'},
        {type: 'paragraph', text: `${words(150)} 2027 numerology ${words(150)}`},
        {type: 'heading', level: 2, text: 'Remedies'},
        {type: 'paragraph', text: words(200)},
      ],
      faqs: [{question: 'What is 2027?', answer: 'A Master Number 11 year.'}, {question: 'Which Mulank?', answer: 'Mulank 1, 5 and 6 lead.'}],
    });
    const checks = journalSeoChecks(post);
    expect(checks.filter((c) => !c.ok).map((c) => c.id)).toEqual([]);
    expect(journalSeoScore(checks)).toBe(100);
    expect(journalSeoScore(journalSeoChecks({...post, focusKeyword: ''}))).toBeLessThan(60);
  });
});
