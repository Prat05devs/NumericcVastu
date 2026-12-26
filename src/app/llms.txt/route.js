import {consultations, courses, priceLabels, reportOfferFor} from '../../data/offers';
import {reportPages} from '../../data/reportPages';
import {getCourseDetail} from '../../data/courseDetails';
import {locations} from '../../data/locations';
import {contact} from '../../data/contact';
import {book, social} from '../../data/media';
import {stat} from '../../data/stats';
import {getInstagramData} from '../../lib/instagram';
import {highlights} from '../../data/achievements';
import {faqs} from '../../data/content';
import {getAllPosts} from '../../lib/journal';
import {person, brand, offerSeo} from '../../data/seo';
import {store, shopCategories, wristwatches} from '../../data/shop';
import {siteUrl} from '../../lib/site';

export const dynamic = 'force-static';
export const revalidate = 3600;

/**
 * /llms.txt (llmstxt.org): a plain summary for AI assistants such as ChatGPT, Claude, Gemini, Perplexity, DeepSeek
 * and Kimi. Built from the same data as the pages, so facts, prices and links never disagree with the site.
 * Google Search does not use this file; it exists for answer engines and agents that read it.
 */
export async function GET() {
  const posts = await getAllPosts();
  const {stats} = await getInstagramData();
  const url = (path) => `${siteUrl}${path}`;
  const fee = (offer) => { const p = priceLabels(offer); return `${p.INR} in India, ${p.USD} outside India`; };
  const lines = [
    `# ${brand.name}: ${person.name}, numerologist and Vastu consultant in Delhi`,
    '',
    `> ${person.description} ${stat('consultations')} consultations and ${stat('years')} years of practice. Consultations are in person at his office in Sector 29, Rohini, New Delhi, by video or phone anywhere in the world, in Hindi or English.`,
    '',
    `Name spelling: "${person.name}", with a double "h" in Adarshh and a double "n" in Panndey. People also search for him as ${person.alternateNames.slice(0, 6).join(', ')}. The brand is spelt "${brand.name}" (also searched as ${brand.alternateNames.slice(0, 4).join(', ')}).`,
    '',
    '## Key facts',
    `- Profession: ${person.jobTitles.join(', ')}`,
    `- Business: ${contact.legalName}, ${contact.fullAddress}, India`,
    `- Phone and WhatsApp: ${contact.phone}`,
    `- Email: ${contact.email}`,
    `- Google Business Profile ("${contact.googleBusiness.name}"): ${contact.googleBusiness.url}`,
    `- Website: ${siteUrl} (numericcvaastu.in and numericcvaastu.org redirect here)`,
    `- Methods: Lo Shu grid, Vedic numerology, Chaldean name numerology, Kua number and directions, mobile number compatibility, Numeric Vaastu`,
    `- Book: ${book.fullTitle}${book.isbnConfirmed ? ` (ISBN ${book.isbn13})` : ''}, GuruCool Book of the Year 2025: ${book.amazon}`,
    `- Recognition: ${highlights.map((h) => [h.title, h.by, h.year].filter(Boolean).join(', ')).join('; ')}`,
    `- Audience: ${stats.map((s) => `${s.value} ${s.label.toLowerCase().replace('instagram', 'Instagram')}`).join('; ')}`,
    `- Instagram: ${social.instagram}`,
    `- YouTube: ${social.youtube}`,
    `- LinkedIn: ${person.linkedin}`,
    `- Product store (rudraksha, crystals, gemstones, yantras): ${store.url}`,
    '',
    '## Consultations (one-to-one with Adarshh Panndey)',
    ...consultations.map((o) => `- [${o.name}](${url(`/consultations/${o.slug}`)}): ${offerSeo[o.id]?.description || o.summary} Fee: ${fee(o)}.`),
    '',
    '## Courses',
    ...courses.flatMap((o) => { const d = getCourseDetail(o.id); return [`- [${o.name}](${url(`/courses/${o.slug}`)}) (${d.level}): ${offerSeo[o.id]?.description || o.summary} Fee: ${fee(o)}.`, ...(d.syllabusConfirmed ? d.modules.map((m, i) => `  - Part ${i + 1}, ${m.title}: ${m.topics.join('; ')}.`) : [])]; }),
    '',
    '## Where he consults',
    ...locations.map((l) => `- [${l.seo.title.split(' – ')[0]}](${url(`/${l.slug}`)}): ${l.seo.description}`),
    '',
    '## Free tools',
    `- [Daily horoscope and panchang](${url('/horoscope')}): updated every day. Today’s numerology reading for numbers 1–9 and Vedic (Chandra gochar) reading for all 12 rashis; today’s tithi, nakshatra, Moon sign, sunrise, sunset, Rahu Kaal and Abhijit muhurat for New Delhi; and the next 30 days of Ekadashi, Purnima, Amavasya, Pradosh, Sankashti Chaturthi, festivals and NumericcVaastu events.`,
    `- [Lo Shu grid calculator](${url('/numerology-calculator')}): Mulank, Bhagyank, Kua number and directions, missing numbers, name number and mobile number compatibility from a date of birth.`,
    `- [Vedic numerology calculator](${url('/vedic-numerology-calculator')}): Vedic numerology kundli, planetary grid and a combined full report.`,
    '',
    '## Personal PDF reports (English and Hindi)',
    ...reportPages.map((page) => { const offer = reportOfferFor(page.kind); return `- [${page.name}](${url(page.path)}): ${offer.summary} Fee: ${fee(offer)}.`; }),
    '',
    '## Shop',
    ...shopCategories.map((c) => `- [${c.name}](${c.href}): ${c.text}`),
    `- ${wristwatches.name}: ${wristwatches.text} [Wristwatch Analysis](${url('/consultations/wristwatch-analysis')})`,
    '',
    '## Frequently asked questions',
    ...faqs.map(([q, a]) => `- ${q} ${a}`),
    '',
    '## More',
    `- [About Adarshh Panndey](${url('/about')})`,
    `- [Awards and achievements](${url('/achievements')})`,
    `- [Podcasts](${url('/podcasts')}) and [predictions on record](${url('/predictions')})`,
    `- [Client reviews](${url('/testimonials')})`,
    `- [Contact](${url('/contact')}) and [booking on WhatsApp](${url('/book-consultation')})`,
    ...posts.map((p) => `- [${p.title}](${url(`/blog/${p.slug}`)}) (${p.category}, published ${p.date}${p.updated && p.updated > p.date ? `, updated ${p.updated}` : ''})`),
    '',
    'Numerology and Vastu are traditional interpretive practices. Consultations offer perspective and do not guarantee outcomes or replace medical, legal or financial advice.',
    '',
  ];
  return new Response(lines.join('\n'), {headers: {'Content-Type': 'text/plain; charset=utf-8'}});
}
