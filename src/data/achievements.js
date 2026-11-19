/**
 * Achievements page content, from the client's profile PDF ("Drx . Adarshh Panndey.pdf", August 2026).
 * Titles and years are copied from its "Key Achievement" list; leave `year` empty where the PDF gives none.
 *
 * The client asked (November 2026) that the page show no photographs of the certificates and trophies, which
 * were casual snapshots. The awards are written out as text instead: `place`, `date` and `note` were read off
 * those certificates (supplied October 2026), and quotes are the certificate's own wording.
 */

const img = (slug) => `/images/achievements/${slug}.webp`;

/** The four the page opens with, shown as text cards. */
export const highlights = [
  {title: '40 Under 40', year: '2026', by: 'The Popular Story', text: 'Named in The Popular Story’s 40 Under 40 for 2026, for transforming lives through numerology, spiritual guidance and modern learning. Presented with a trophy, a certificate of recognition and a feature in the magazine.'},
  {title: 'Numerology Career Coach of the Year', year: '2026', by: 'Rashtriya Udyog Ratna Puraskar', text: 'Certificate of Excellence for his “most promising and high benchmark role as Numerology Career Coach of the Year 2026”.', place: 'Holiday Inn, New Delhi', date: '21 June 2026'},
  {title: 'Book of the Year', year: '2025', by: 'GuruCool', text: 'His book, Numerology: Numbers That Speak, won the GuruCool Book of the Year award for 2025, presented on stage at the ceremony.'},
  {title: 'Jyotish Vibhushan Samman', year: '2025', text: 'Awarded the Jyotish Vibhushan Samman in 2025.'},
];

/** Everything else on the PDF's list, grouped. Highlights are not repeated here. */
export const groups = [
  {key: 'awards', title: 'Awards and honours', items: [
    {title: 'Baldev Raj Kalra Smriti Awards', year: '2025', by: 'Honoured as a numerologist and Vastu consultant', note: 'To acknowledge his outstanding dedication to the betterment of society.', place: 'Hyatt Centric Janakpuri, New Delhi', date: '2 February 2025'},
    {title: 'Vishisht Atithi Samman', year: '2025', by: 'Brij Future Point', note: 'Honoured as distinguished guest for taking part in, and advising at, the workshop on knowing Vastu and relationships from birth dates.', place: 'Hotel Metro View, Karol Bagh, New Delhi', date: '13 July 2025'},
    {title: 'Best Numerologist & Vastu Consultant', year: '2024', by: 'Presented by PPR Marketing Group'},
    {title: 'Best Numerologist', year: '2024', by: 'India@2047 Conference & Bharat Ke Maharathi 3.0', note: 'Honoured among the Adhyatm Ke Maharathi for his contribution to the Viksit Bharat 2047 initiative.', place: 'NDMC Convention Centre, Connaught Place, New Delhi', date: '21 December 2024'},
    {title: 'Numero Star Award'},
    {title: 'Anokha Achiever Award'},
  ]},
  {key: 'guest', title: 'Invited guest and speaker', items: [
    {title: 'Creator Affiliate Conclave', year: '2026', by: 'YouTube Hustlers', note: 'Organised by We Make Creators, Skyhut and Creatorsaathi.com.', place: 'India International Centre, New Delhi', date: '2 April 2026'},
    {title: 'VIP Guest', year: '2026', by: 'Sanatan Ka Darshan Learner’s Webinar', note: 'Spoke on business logos and mobile numbers.', place: 'Sanatan Dharam Mandir, Pitampura, Delhi', date: '10 May 2026'},
    {title: 'Chief Guest', year: '2024', by: 'Bharat Occult Science 2nd Maha Sammelan, GuruJeegyan Trust', note: 'Celebrating visionaries, scholars and educators advancing the traditional occult sciences.', place: 'ISKCON Temple, New Delhi', date: '2 June 2024'},
    {title: 'Anokha Trainer’s Growth Summit', year: '2023'},
  ]},
  {key: 'training', title: 'Training and certificates', items: [
    {title: 'Numerology Visharad Certificate', year: '2024', by: 'GuruJeegyan Trust, an occult sciences academy', place: 'ISKCON Temple, New Delhi', date: '2 June 2024'},
    {title: 'Aspire-25 Vastu Manthan', year: '2025', by: 'Pinnacle Vastu Student’s Summit, certificate of completion', place: 'Vrinda Anandam Resort, Vrindavan', date: '22 to 24 August 2025'},
    {title: 'Signature Analysis & Rudraksh Analysis Course', year: '2025', by: 'Bhartiya Prachya Vidya Sansthan', place: 'Delhi', date: '8 June 2025'},
    {title: 'Deep Connections of Astrology & Numerology', year: '2024', by: 'One-day educational workshop, Jyotish Punj', place: 'Hotel Metro View, Karol Bagh, New Delhi', date: '30 June 2024'},
    {title: 'Swabhas Reiki Level 1', year: '2024', by: 'Healer training course, Friends of Happiness Foundation', place: 'Online', date: '20 and 21 April 2024'},
    {title: '10X Sales Bootcamp', year: '2026', by: 'Gaurav Bhagat Academy, certificate of completion', place: 'Noida', date: '20 and 21 February 2026'},
    {title: 'Online Numerology Foundation Course', year: '2021', by: 'Destiny Science, a numerology, Vastu and Feng Shui research institute', date: 'Completed 3 August 2021'},
  ]},
];

export const press = [
  {name: 'The Popular Story', title: 'Featured in 40 Under 40 as a leading numerology career coach', image: img('popular-story-40-under-40'), w: 1120, h: 840},
  {name: 'Hindustan Metro', title: 'Mr. Adarshh Panndey, one of India’s leading numerology career coaches and the founder of NumericcVaastu Training & Consultancy', image: img('hindustan-metro-feature'), w: 1326, h: 939},
  {name: 'Inkspire, September 2025', title: 'Cover story', image: img('inkspire-cover-story-1'), w: 638, h: 903},
];

/** Launch of Numerology: Numbers That Speak at The Trainers’ Camp. The page shows the first two beside the book video. */
export const bookLaunch = [
  {src: img('book-launch-release'), w: 1200, h: 1600, caption: 'Releasing the book at The Trainers’ Camp'},
  {src: img('book-launch-talk'), w: 908, h: 1210, caption: 'Speaking at the launch'},
  {src: img('book-presented-01'), w: 630, h: 1120},
  {src: img('book-presented-02'), w: 540, h: 960},
];

export const moments = [
  {src: img('book-of-the-year-plaque'), w: 1280, h: 854, caption: 'Receiving the GuruCool Book of the Year award, 2025'},
  {src: img('international-awards-spotlight'), w: 1280, h: 853, caption: 'International Awards Spotlight & Book Ceremony'},
  {src: img('aspire-25-certificate'), w: 1232, h: 821, caption: 'Receiving his certificate at Pinnacle Vastu’s Aspire-25'},
  {src: img('award-presentation-01'), w: 600, h: 800},
  {src: img('talk-astro-gyaan-mahakumbh'), w: 1050, h: 700, caption: 'Speaking at Astro Gyaan Ka Mahakumbh'},
  {src: img('award-presentation-02'), w: 1120, h: 747},
  {src: img('talk-hot-media-house'), w: 590, h: 1050},
  {src: img('aspire-25-group'), w: 1280, h: 720, caption: 'Aspire-25 with Pinnacle Vastu'},
  {src: img('talk-audience'), w: 1050, h: 700},
  {src: img('inkspire-cover-story-2'), w: 797, h: 1128, caption: 'Inkspire cover story, September 2025'},
];

export const achievementCount = highlights.length + groups.reduce((n, g) => n + g.items.length, 0);
