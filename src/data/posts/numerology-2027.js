/**
 * Journal post written from Adarshh Panndey's 2027 numerology podcast on Podcast Hitzz07, hosted by Sandeep
 * (youtube.com/watch?v=pLSlR_8o-EY, published 17 November 2026, 50 min). Copy supplied by the client on
 * 19 November 2026 and edited to the site's house style: his name is spelt Adarshh Panndey, predictions are worded as
 * his reading rather than certainties, and the record of past calls only claims what /predictions documents.
 *
 * `blocks` is the rich article format (rendered by components/BlogBody.jsx):
 *   ['h2', text, id] · ['h3', text, id] · ['h4', text] · ['p', text] · ['ul', items] · ['formula', text]
 *   ['table', {caption, head, rows}] · ['note', text] · ['video'] · ['mulanks'] (jump links to Mulank 1–9)
 * Text may use **bold** and [label](/path) links. The nine Mulank readings live in data/yearOutlooks.js.
 */

import {YEAR_OUTLOOKS} from '../yearOutlooks.js';

const OUTLOOK = YEAR_OUTLOOKS[2027];
const mulank = ([n, {title, born, ruler, intro, outlook, watch, remedies}]) => [
  ['h3', `Mulank ${n}: ${title} (born on the ${born})`, `mulank-${n}`],
  ['p', `**Ruled by ${ruler}.** ${intro}`],
  ['h4', '2027 career and money outlook'],
  ['p', outlook],
  ['h4', 'What to watch out for'],
  ['ul', watch.map(([lead, text]) => `**${lead}** ${text}`)],
  ['h4', 'Suggested remedies'],
  ['ul', remedies],
];

export const numerology2027 = {
  slug: '2027-numerology-predictions-mulank-1-to-9',
  date: '2026-11-19',
  category: 'Predictions',
  cover: {title: 'The 2027 Numerology Blueprint', subtitle: 'Predictions for Mulank 1 to 9', image: '/images/gallery/media-podcast-portrait.webp', alt: 'Adarshh Panndey seated at a podcast microphone, looking at the camera'},
  title: 'The 2027 numerology blueprint: predictions for Mulank 1 to 9',
  seoTitle: '2027 Numerology Predictions, Mulank 1 to 9 | Adarshh Panndey',
  description: 'What 2027, a Master Number 11 year ruled by the Moon, holds for Mulank 1 to 9: career, money, marriage and remedies, from Adarshh Panndey’s podcast.',
  keywords: ['2027 numerology predictions', 'Mulank 1 to 9 2027', '2027 numerology', 'Mulank predictions 2027', 'Master Number 11', 'universal year 2', 'numerology remedies 2027', 'Adarsh Pandey 2027 predictions', 'Adarshh Panndey'],
  byline: 'From Adarshh Panndey’s podcast on Podcast Hitzz07',
  video: {id: 'pLSlR_8o-EY', title: 'Mulank 1 to 9: 2027 numerology predictions', show: 'Podcast Hitzz07', host: 'Sandeep', uploadDate: '2026-11-17', duration: 'PT50M2S', minutes: '50 min'},
  blocks: [
    ['p', 'In a numerology special on **Podcast Hitzz07**, hosted by Sandeep, Adarshh Panndey set out what 2027 may bring for career, relationships, money and spiritual growth for every Mulank from 1 to 9. He has a public record of calls made before the event, including his December 2025 forecast that gold would run to ₹1.4–1.5 lakh in 2026; it crossed ₹1.5 lakh. In the episode he also looks back at his 2026 readings on box-office films such as Dhurandhar and Drishyam and on aviation, before turning to 2027. See the documented record on the [predictions page](/predictions).'],
    ['video'],
    ['mulanks'],

    ['h2', 'The energy of 2027: Master Number 11 and the Moon', 'energy-of-2027'],
    ['p', 'To read a year, numerology adds its digits:'],
    ['formula', '2 + 0 + 2 + 7 = 11   →   1 + 1 = 2'],
    ['p', '**11 is a Master Number**, linked with spiritual insight, intuition, healing and heightened awareness. Reduced to a single digit it becomes **2**, which places 2027 under the **Moon (Chandrama)** and the **water element**.'],
    ['h3', 'From action to nurturing', 'action-to-nurturing'],
    ['p', 'Adarshh reads 2027 as the middle of a three-year cycle:'],
    ['ul', [
      '**2026, Universal Year 1 (Sun):** light, initiative and planting seeds. The year to act boldly and start new projects.',
      '**2027, Universal Year 2 (Moon):** reflection, collaboration, emotional balance and care. A newly planted seed needs watering, not digging up, so 2027 is for supporting and balancing what you began rather than forcing aggressive new moves.',
      '**2028, Universal Year 3 (Jupiter):** natural expansion, growth in knowledge and the harvest of long-term effort.',
    ]],
    ['table', {caption: 'The 2026 to 2028 cycle', head: ['Year and universal number', 'Ruling body', 'Element and focus', 'What it asks of you'], rows: [
      ['2026 (1)', 'Sun (Surya)', 'Fire and light', 'Direct action and planting seeds'],
      ['2027 (2)', 'Moon (Chandrama)', 'Water', 'Nurturing, balance and collaboration'],
      ['2028 (3)', 'Jupiter (Guru)', 'Growth and knowledge', 'Expansion and harvest'],
    ]}],
    ['p', 'The Moon brings gentle support, but its water element can also bring sudden emotional surges and unpredictable shifts on a larger scale. Adarshh expects gold and silver to keep rising overall in 2027, with sharp and unexpected dips along the way, and a year of unpredictable world events that rewards emotional steadiness and calm decisions.'],

    ['h2', 'Predictions and remedies for Mulank 1 to 9', 'mulank-predictions'],
    ['p', 'Your **Mulank** (root number) comes from the day of the month you were born, reduced to a single digit: someone born on the 23rd is Mulank 5 (2 + 3). Not sure of yours? Work it out with the [free Lo Shu numerology calculator](/numerology-calculator).'],

    ...Object.entries(OUTLOOK.mulanks).flatMap(mulank),

    ['h2', '2027 at a glance: which Mulank for what', 'at-a-glance'],
    ['p', 'Adarshh groups the nine numbers by where 2027 is likely to favour them, and where it asks for care:'],
    ['table', {caption: '2027 focus areas by Mulank', head: ['Focus area', 'Mulank', 'What to focus on'], rows: OUTLOOK.areas.map(({area, mulanks, focus}) => [area, mulanks.join(', '), focus])}],

    ['h2', 'A 2027 checklist for everyone', 'checklist'],
    ['p', 'Whatever your Mulank, Adarshh suggests these habits to make the most of a Master Number 11, Universal Year 2:'],
    ['ul', [
      '**Make time for reflection:** set aside quiet time every week for meditation and taking stock.',
      '**Nurture what you started:** protect and refine what you began in 2026. Water the garden rather than turning over the soil.',
      '**Honour family and mentors:** look after your parents, thank your teachers and keep peace at home.',
      '**Keep your emotional balance:** the Moon heightens sensitivity, so avoid big decisions at emotional highs or lows.',
      '**Invest in your skills:** upgrading your skills and practical knowledge remains the surest path to lasting wealth in 2027.',
    ]],
    ['note', 'Your Mulank is only one layer of a reading. Your Bhagyank (destiny number), name number and personal year change how 2027 plays out for you, which is why Adarshh personalises remedies rather than prescribing the same one to everyone. These are numerological interpretations shared for reflection, not financial, legal or medical advice; see the [disclaimer](/disclaimer). For a reading of your own numbers, [book a consultation](/book-consultation).'],
  ],
  faqs: [
    ['What is the numerology number of 2027?', '2027 adds up to 11 (2 + 0 + 2 + 7), a Master Number associated with intuition and spiritual insight. Reduced to a single digit it is 2, so 2027 is a Universal Year 2, ruled by the Moon and the water element.'],
    ['How do I find my Mulank?', 'Your Mulank is the day of the month you were born, reduced to a single digit. Someone born on the 1st, 10th, 19th or 28th is Mulank 1; someone born on the 23rd is Mulank 5, because 2 + 3 = 5.'],
    ['Which Mulank numbers are most favoured in 2027?', 'Adarshh Panndey sees Mulank 1, 5 and 6 as the strongest all-round, with Mulank 2 and 3 also well placed. Mulank 4, 8 and 9 are advised to take extra care.'],
    ['Why does Adarshh call 2027 a year of nurturing?', '2026 was a Universal Year 1, ruled by the Sun, for action and planting seeds. 2027 is a Year 2, ruled by the Moon, for nurturing and balancing what was started, before 2028, a Year 3 ruled by Jupiter, brings expansion.'],
  ],
};
