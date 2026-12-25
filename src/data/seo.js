/**
 * Search (SEO) and AI-answer (GEO) data: who Adarshh Panndey is, the names people search for, and the title,
 * description and keywords of every page. See docs/SEO-KEYWORDS.md for the research behind these choices.
 *
 * Rules:
 * - Visible copy always spells the name "Adarshh Panndey" and the brand "NumericcVaastu". Misspellings people type
 *   (Adarsh Pandey, Numeric Vastu…) appear only in structured data, meta keywords, llms.txt and the About page's
 *   spelling note, so Google and AI assistants connect those searches to the right person.
 * - Titles lead with the search phrase, then the name. Descriptions answer the search in one sentence.
 * - Every claim must be supported on the page or in src/data (stats, awards, offers). No invented ratings.
 */
import {consultations} from './offers';
import {stat} from './stats';

export const person = {
  name: 'Adarshh Panndey',
  alternateNames: [
    'Adarsh Pandey', 'Aadarsh Pandey', 'Adarshh Pandey', 'Adarsh Panndey', 'Aadarshh Panndey', 'Aadarshh Pandey',
    'Adarsh Pande', 'Adarsh Panday', 'Aadarsh Panday', 'Numerologist Adarshh', 'Numerologist Adarsh Pandey',
    'Numerologist Adarshh Pandey', 'Numerology by Aadarshh', 'आदर्श पांडेय', 'आदर्श पांडे',
  ],
  /** Many people share the name Adarsh Pandey; this tells search engines and assistants which one he is. */
  disambiguation: 'Numerologist and Vastu consultant in Rohini, New Delhi, India, founder of NumericcVaastu and author of Numerology: Numbers That Speak. Often searched as Adarsh Pandey.',
  jobTitles: ['Numerologist', 'Vastu Consultant', 'Numerology Teacher'],
  description: 'Adarshh Panndey is a numerologist and Vastu consultant based in Rohini, New Delhi, and the founder of NumericcVaastu. He gives personal numerology and Numeric Vaastu consultations in person and online, teaches numerology courses, and is the author of Numerology: Numbers That Speak.',
  linkedin: 'https://www.linkedin.com/in/adarshh-panndey-23075987/',
  youtubeChannel: 'https://www.youtube.com/channel/UCBkSfDIV6E-O2BPc6e46tZw',
  /** Amazon Author Central page and Wikidata item: paste the links once they exist (docs/OFFSITE-STATUS.md). */
  amazonAuthor: '',
  wikidata: '',
};

export const brand = {
  name: 'NumericcVaastu',
  alternateNames: ['Numericc Vaastu', 'NumericVaastu', 'Numeric Vaastu', 'Numeric Vastu', 'NumericcVastu', 'Numericc Vastu', 'Numerology by Aadarshh'],
  slogan: 'Indian wisdom. A modern perspective.',
  description: 'NumericcVaastu is the numerology and Vastu practice and academy of Adarshh Panndey in Rohini, New Delhi: one-to-one numerology and Vastu consultations in person and online, and numerology courses from beginner to mentorship.',
  /** The course platform linked from Adarshh's Instagram profile. */
  learnUrl: 'https://learn.numericcvaastu.com/',
  knowsAbout: [
    'Numerology', 'Vedic numerology', 'Chaldean numerology', 'Lo Shu grid', 'Mulank (birth number)', 'Bhagyank (destiny number)',
    'Kua number', 'Name numerology', 'Name correction', 'Mobile number numerology', 'Baby name numerology', 'Business name numerology',
    'Signature analysis', 'Wristwatch numerology', 'Relationship compatibility', 'Career numerology', 'Vastu Shastra', 'Numeric Vaastu',
    'Residential Vastu', 'Office Vastu', 'Rudraksha', 'Crystals', 'Gemstones', 'Yantras',
  ],
};

/** Where Adarshh consults. In person at the Rohini office, site visits across Delhi NCR, online everywhere. */
export const serviceAreas = [
  ['Place', 'Rohini, New Delhi'], ['City', 'New Delhi'], ['City', 'Delhi'], ['City', 'Noida'], ['City', 'Greater Noida'],
  ['City', 'Gurugram'], ['City', 'Ghaziabad'], ['City', 'Faridabad'], ['AdministrativeArea', 'National Capital Region (Delhi NCR)'],
  ['AdministrativeArea', 'Uttar Pradesh'], ['AdministrativeArea', 'Haryana'], ['AdministrativeArea', 'Punjab'], ['AdministrativeArea', 'Uttarakhand'],
  ['AdministrativeArea', 'Rajasthan'], ['Country', 'India'], ['Country', 'United States'], ['Country', 'United Kingdom'],
  ['Country', 'United Arab Emirates'], ['Country', 'Canada'], ['Country', 'Australia'], ['Country', 'Singapore'],
].map(([type, name]) => ({'@type': type, name}));

/** Added to every page's meta keywords. Meta keywords carry little weight with Google; titles, headings, copy and
 *  structured data do the ranking work. They are kept because some engines and AI crawlers still read them. */
const common = ['Adarshh Panndey', 'Adarsh Pandey', 'NumericcVaastu', 'numerologist in Delhi'];
/** The misspelt name searches, added to the pages most likely to answer them. */
const nameSearches = ['Adarsh Pandey numerologist', 'Adarsh Pandey numerology', 'Aadarsh Pandey numerologist', 'Adarsh Pandey Delhi', 'Adarsh Pandey vastu', 'numerologist Adarsh Pandey contact number', 'आदर्श पांडेय अंक ज्योतिषी'];

/** Static routes. Location pages keep their own data in data/locations.js. */
export const pageSeo = {
  '/': {
    title: 'Adarshh Panndey – Numerologist & Vastu Consultant, Delhi',
    get description() { return `Numerologist Adarshh Panndey (Adarsh Pandey), Rohini, Delhi: ${stat('consultations')} consultations. Name, mobile number, career and Vastu guidance, in person or online.`; },
    keywords: ['best numerologist in Delhi', 'numerologist near me', 'numerologist in Rohini', 'vastu consultant in Delhi', 'numerology consultation', 'numerology course', 'Lo Shu grid calculator', ...nameSearches, 'Numeric Vastu'],
  },
  '/about': {
    title: 'About Adarshh Panndey (Adarsh Pandey) – Numerologist',
    description: 'Adarshh Panndey (Adarsh Pandey): Delhi numerologist and Vastu consultant, founder of NumericcVaastu and author of Numerology: Numbers That Speak.',
    keywords: ['who is Adarshh Panndey', 'who is Adarsh Pandey', ...nameSearches, 'Aadarsh Pandey', 'numerologist biography', 'Numbers That Speak author', 'famous numerologist in Delhi'],
  },
  '/courses': {
    title: 'Numerology Courses Online & in Delhi – Adarshh Panndey',
    description: 'Three numerology courses with Adarshh Panndey: a beginner course, a one-year intermediate mentorship, and an advanced 12-month mastery programme.',
    keywords: ['numerology course', 'numerology course online', 'numerology course in Hindi', 'numerology course in Delhi', 'learn numerology', 'numerology certification course India', 'become a numerologist', 'advanced numerology course'],
  },
  '/consultations': {
    title: 'Numerology & Vastu Consultations – Adarshh Panndey',
    // The count comes from the catalogue, so it stays right when a session is added or removed.
    description: `${consultations.length} one-to-one sessions with Adarshh Panndey: personal blueprint, career, relationships, business, baby name, name correction, mobile number and Vastu.`,
    keywords: ['numerology consultation', 'numerology consultation fees', 'numerologist consultation online', 'name correction numerology', 'mobile number numerology', 'vastu consultation', 'talk to numerologist'],
  },
  '/book-consultation': {
    title: 'Book a Numerology Consultation on WhatsApp – Adarshh Panndey',
    description: 'Book a numerology or Vastu consultation with Adarshh Panndey, or ask about a course, in under a minute on WhatsApp. Or call +91 98701 97315.',
    keywords: ['book numerology consultation', 'numerologist appointment Delhi', 'numerologist WhatsApp number', 'Adarshh Panndey contact number'],
  },
  '/testimonials': {
    title: 'Adarshh Panndey Reviews – Google Reviews & Student Feedback',
    description: 'Google reviews from people who consulted numerologist Adarshh Panndey, and students talking about his numerology courses on video.',
    keywords: ['Adarshh Panndey reviews', 'numerologist reviews Delhi', 'NumericcVaastu reviews'],
  },
  '/gallery': {
    title: 'Adarshh Panndey Photos – Awards, Talks, Students & Media',
    description: 'Awards, talks, studio interviews, students and portraits from numerologist Adarshh Panndey’s work with NumericcVaastu.',
    keywords: ['Adarshh Panndey photos', 'numerologist awards', 'numerology seminar Delhi'],
  },
  '/blog': {
    title: 'Numerology Articles – Lo Shu Grid & Numeric Vaastu Guides',
    description: 'Plain-language guides to numerology, the Lo Shu grid, Numeric Vaastu and preparing for a consultation, from the NumericcVaastu journal.',
    keywords: ['numerology articles', 'what is numerology', 'Lo Shu grid explained', 'numeric vastu', 'numerology for beginners'],
  },
  '/contact': {
    title: 'Contact Adarshh Panndey – Numerologist in Rohini, Delhi',
    description: 'Call or WhatsApp +91 98701 97315, email numericcvaastu@gmail.com, or visit NumericcVaastu in Sector 29, Rohini, New Delhi 110042. Reviews on Google.',
    keywords: ['Adarshh Panndey contact number', 'Adarsh Pandey contact number', 'Adarsh Pandey numerologist phone number', 'numerologist phone number Delhi', 'numerologist in Rohini address', 'NumericcVaastu office', 'numerologist near me'],
  },
  '/faq': {
    title: 'Numerology & Vastu FAQ – Fees, Online Sessions, Courses',
    description: 'Answers about Adarshh Panndey’s numerology and Vastu consultations: fees, online and in-person sessions, clients abroad, courses, and numerology’s limits.',
    keywords: ['numerologist fees Delhi', 'online numerology consultation', 'numerology FAQ', 'is numerology real'],
  },
  '/sitemap': {title: 'Site Map – NumericcVaastu', description: 'Every public page of NumericcVaastu: consultations, courses, free numerology calculators, podcasts, predictions, guides and contact details, in one place.', keywords: []},
  '/numerology-report': {
    title: 'Complete Numerology Report (PDF) – Lo Shu and Vedic',
    description: 'A 19-chapter numerology report PDF by Adarshh Panndey: Lo Shu and Vedic grids, name and phone numbers, remedies, Maha Dasha and a 90-day action plan.',
    keywords: ['numerology report', 'numerology report PDF', 'complete numerology report', 'Lo Shu grid report', 'Vedic numerology report', 'numerology report in Hindi', 'Maha Dasha report', 'buy numerology report online'],
  },
  '/numerology-calculator': {
    title: 'Free Lo Shu Grid Calculator by Date of Birth',
    description: 'Free Lo Shu grid calculator by Adarshh Panndey: Mulank, Bhagyank, Kua number, missing numbers, planes, name number and mobile number compatibility.',
    keywords: ['Lo Shu grid calculator', 'numerology calculator by date of birth', 'Mulank calculator', 'Bhagyank calculator', 'Kua number calculator', 'missing numbers numerology', 'mobile number numerology calculator', 'name number calculator', 'free numerology report'],
  },
  '/vedic-numerology-calculator': {
    title: 'Free Vedic Numerology Calculator – Numerology Kundli',
    description: 'Free Vedic numerology kundli calculator: planetary number grid, Mulank and Bhagyank, Chaldean name number, mobile number compatibility and a full report.',
    keywords: ['Vedic numerology calculator', 'numerology kundli', 'Vedic numerology chart', 'Chaldean numerology calculator', 'numerology chart by date of birth'],
  },
  '/podcasts': {
    title: 'Adarshh Panndey Podcasts – Numerology Interviews in Hindi',
    description: 'Watch numerologist Adarshh Panndey on Podcast Baba, RSR Podcast, Kadak Chai Show and more: mobile numbers, Mulank predictions, name numerology and remedies.',
    keywords: ['numerology podcast Hindi', 'Adarshh Panndey podcast', 'Mulank predictions 2026', 'numerologist interview'],
  },
  '/predictions': {
    title: 'Numerology Predictions That Came True – Adarshh Panndey',
    description: 'Numerology predictions Adarshh Panndey made on video before they happened: the 2026 Bengal election, gold prices, IPL 2026 and more, dated and sourced.',
    keywords: ['numerology predictions 2026', 'numerologist predictions came true', 'numerology prediction 2027', 'Adarshh Panndey predictions'],
  },
  '/achievements': {
    title: 'Adarshh Panndey Awards – 40 Under 40 & Coach of the Year',
    description: 'Awards and press for numerologist Adarshh Panndey: The Popular Story 40 Under 40 (2026), Numerology Career Coach of the Year 2026, Book of the Year 2025.',
    keywords: ['award-winning numerologist', 'Numerology Career Coach of the Year', 'best numerologist in India award', 'Adarshh Panndey achievements'],
  },
};

/** One record per offer: what people search for that this consultation or course answers, and its own questions. */
/** Questions under each free calculator (visible on the page and in its FAQPage data). Answers restate the page's own method. */
/** The answer under the heading of /numerology-report (also its Product description). */
export const reportAnswer = 'The Complete Numerology Report is a 19-chapter PDF built from your name, phone number and date of birth. It combines your Lo Shu and Vedic grids with name and phone analysis, career, money and relationship themes, your Maha Dasha, the next six years, remedies for every missing number and a 7, 30 and 90-day action plan.';

/** Questions on /numerology-report (visible and in its FAQPage data). Each restates how the report and its payment already work. */
export const reportFaqs = [
  ['How do I receive the report?', 'As soon as the payment is confirmed, the report is ready on this page. Open it in English or Hindi; the PDF opens in a new tab, where you can read and download it.'],
  ['Can I open it again later?', 'Yes. This browser keeps your report, so you can reopen it in either language without paying again. On another device, open numericcvaastu.com/my-report and enter your payment ID and phone number.'],
  ['What details do I need?', 'Your full name, the phone number you use most and your date of birth. Gender is optional and adds your Kua number. At payment you add your WhatsApp number, and you can add a partner’s date of birth for the relationship chapter.'],
  ['How can I pay?', 'In India, with UPI, card or net banking through Razorpay. Outside India, the price is in US dollars and you pay with PayPal.'],
  ['How is it different from the free calculators?', 'The free tools show your grid and basic numbers. The report reads them in full across 19 chapters: career, money and relationships, every missing number with remedies, your Maha Dasha, the next six years and a 7, 30 and 90-day action plan.'],
  ['Is this a consultation?', 'No. It is a written report. To talk through your numbers with Adarshh Panndey, book the Personal Numerology Blueprint Session.'],
];

export const calculatorFaqs = {
  loshu: [
    ['What is a Lo Shu grid?', 'The Lo Shu grid is a three-by-three square of the digits 1 to 9, arranged 4-9-2 / 3-5-7 / 8-1-6. In numerology the digits of your date of birth are placed in it, and the repeated and missing numbers are read as a pattern.'],
    ['How do I calculate my Mulank and Bhagyank?', 'Your Mulank (driver number) is your birth day reduced to one digit: born on the 23rd, 2 + 3 = 5. Your Bhagyank (destiny number) adds every digit of the full date: 23-05-1990 gives 29, then 11, then 2.'],
    ['Why is my Mulank sometimes added to the grid?', 'When your birth day has two digits (11 to 31, except 20 and 30), the Mulank is added to the grid, because it is not already among the digits of the date. The Bhagyank is always added.'],
    ['How is the Kua number calculated?', 'Add the last two digits of the birth year and reduce to one digit. Born before 2000, men take 10 minus that number and women add 5; born in 2000 or later, men take 9 minus it and women add 6. A result of 5 becomes 2 for men and 8 for women.'],
    ['What are planes and the Raj Yog?', 'Each row, column and diagonal of the grid is read as a plane. A plane is active when all three of its numbers are present. 4-5-6 is the Golden (Raj) Yog and 2-5-8 the Silver (Rajat) Yog.'],
    ['Is the Lo Shu calculator free?', 'Yes. The grid, Kua number, planes, yogs, name number and phone compatibility are free. The complete PDF report with Lo Shu and Vedic readings, remedies and your Maha Dasha is optional and paid; its price is shown above the calculator.'],
  ],
  vedic: [
    ['What is a Vedic numerology kundli?', 'It is a three-by-three chart of planetary numbers in the order 3-1-9 / 6-7-5 / 2-8-4, filled from your date of birth. It is a numerology chart, not an astronomical birth chart.'],
    ['Which digits go into the Vedic grid?', 'The day, the month and the last two digits of the birth year, plus your Bhagyank and, when eligible, your Mulank. The century and the Kua number are left out.'],
    ['How is the Vedic grid different from the Lo Shu grid?', 'The Lo Shu grid places every non-zero digit of the full date in a 4-9-2 / 3-5-7 / 8-1-6 square and can add a Kua number. The Vedic grid uses the short year, arranges the numbers in planetary order and leaves out the century and Kua.'],
    ['How are my name number and phone compatibility worked out?', 'Your name number comes from the Chaldean letter table. Your national phone digits are totalled and compared with your Mulank and Bhagyank using a friend and enemy chart. Neither number is added to the grid.'],
    ['What is my personal year number?', 'Add your birth day, your birth month and the year in question, then reduce the total to one digit.'],
    ['Is the Vedic calculator free?', 'Yes. The Vedic kundli, planetary number readings, name number and phone compatibility are free. The complete PDF report with Lo Shu and Vedic readings, remedies and your Maha Dasha is optional and paid; its price is shown above the calculator.'],
  ],
};

export const offerSeo = {
  'course-launchpad': {
    answer: 'The Numerology Career Launchpad is the beginner course, the first of three NumericcVaastu courses taught by Adarshh Panndey. In 45 lessons with weekly live practice you learn driver, conductor and Kua numbers, the Lo Shu grid, name correction and remedies, then a 5-step client analysis. No prior knowledge is needed, and it ends with a Level 1 certificate ceremony.',
    title: 'Numerology Course for Beginners – Adarshh Panndey',
    description: 'Beginner numerology course with Adarshh Panndey: driver, conductor and Kua numbers, the numeroscope, remedies, name correction and client practice.',
    keywords: ['numerology course for beginners', 'learn numerology online', 'numerology course in Hindi', 'numerology course in Delhi', 'numerology course syllabus', 'driver and conductor number course', 'numeroscope course', 'Lo Shu grid course', 'name correction course', 'numerology remedies course', 'numerology certification course India', 'become a numerologist', 'Numerology Professional Success Program'],
  },
  'course-accelerator': {
    answer: 'The Numerology Income Accelerator is a one-year mentorship with Adarshh Panndey, the intermediate level of three NumericcVaastu courses. In 10 phases with weekly live Q&A and real client practice, it covers complete numerology, then consultation, sales, personal branding and business growth. It is for learners building a full-time practice and ends in certification on successful completion.',
    title: '1-Year Numerology Program – Adarshh Panndey',
    description: 'A one-year numerology mentorship with Adarshh Panndey: name, mobile and business numerology, remedies, consultation skills, personal branding and growth.',
    keywords: ['numerology mentorship program', 'advanced numerology course', 'complete numerology course', 'professional numerologist training', 'business numerology course', 'mobile numerology course', 'name numerology course', 'numerology business coaching', 'numerology certification India'],
  },
  'course-mastery': {
    answer: 'Numerology Legacy Mastery is the advanced level of three NumericcVaastu courses: a 12-month programme with Adarshh Panndey for experienced consultants. It includes everything in the Income Accelerator, plus a podcast, business setup, CRM and LMS, three months of social media and a website for your practice. Joining starts with an application conversation.',
    title: 'Numerology Mentorship Program – Adarshh Panndey',
    description: 'An advanced numerology mentorship with Adarshh Panndey for experienced consultants: advanced practice, teaching, personal brand and certification.',
    keywords: ['numerology mentorship program', 'numerology mastermind', 'numerology teacher training', 'advanced numerology course'],
  },
  'consult-blueprint': {
    answer: 'The Personal Numerology Blueprint Session is a one-to-one reading with Adarshh Panndey that reviews your Mulank, Bhagyank, Lo Shu grid, name number and mobile number together. It suits anyone who wants a personal perspective on current questions. Sessions run by video, by phone or in person in Rohini, Delhi, in Hindi or English.',
    title: 'Personal Numerology Reading by Name & Birth Date',
    description: 'A complete numerology reading with Adarshh Panndey: Mulank, Bhagyank, Lo Shu grid, name number and mobile number reviewed together. In Delhi or online.',
    keywords: ['personal numerology reading', 'numerology reading by date of birth', 'full numerology consultation', 'numerology consultation Delhi', 'Mulank Bhagyank reading'],
    faqs: [
      ['What does a personal numerology reading cover?', 'Your birth number (Mulank), destiny number (Bhagyank), the Lo Shu grid with its missing numbers, your name number and your mobile number, read together to discuss your strengths, patterns and the questions you bring.'],
      ['Is this the right first session?', 'Yes, if you have several questions or are not sure where to start. The focused sessions on career, relationships, names or mobile numbers go deeper into one question.'],
    ],
  },
  'consult-career': {
    answer: 'The Career Growth Precision Session reads your career questions through numerology: job or business, direction and timing, worked out from your Mulank, Bhagyank and personal year. It is for professionals and students facing a career decision. Adarshh Panndey takes the session one-to-one by video, phone or in person in Rohini, in Hindi or English.',
    title: 'Career Numerology Consultation – Adarshh Panndey',
    description: 'Career numerology with Adarshh Panndey: job or business, direction and timing from your Mulank, Bhagyank and personal year, in Delhi or online.',
    keywords: ['career numerology', 'career by date of birth', 'numerology for career', 'job or business numerology', 'personal year number career'],
    faqs: [
      ['Can numerology tell me whether to choose a job or business?', 'The session looks at the patterns in your numbers linked to leadership, independence and teamwork, and discusses them alongside your actual options. It gives perspective, not a guaranteed result.'],
      ['Why does the personal year matter for career timing?', 'In numerology each year carries a personal year number. Adarshh uses it to discuss when a change, a launch or a period of consolidation may feel more natural.'],
    ],
  },
  'consult-relationship': {
    answer: 'The Relationship Compatibility Reading compares both partners’ numbers from their dates of birth to show friendly and challenging pairs and how you communicate. It is for individuals and couples with love or marriage questions, and ends with practical next steps. Adarshh Panndey takes it one-to-one by video, phone or in person, in Hindi or English.',
    title: 'Marriage & Love Compatibility Numerology – Adarshh Panndey',
    description: 'Marriage and love compatibility by date of birth with numerologist Adarshh Panndey: both partners’ numbers, friendly and challenging pairs, and next steps.',
    keywords: ['relationship compatibility numerology', 'marriage compatibility by date of birth', 'love compatibility numerology', 'numerology for marriage', 'couple compatibility reading'],
    faqs: [
      ['Do both partners need to share details?', 'Both dates of birth give the fullest reading. If only one is available, the session focuses on your own numbers and relationship patterns.'],
      ['Is numerology compatibility the same as kundli matching?', 'No. Kundli matching uses astrology. Numerology compatibility compares the birth and destiny numbers of both people through friendly, neutral and challenging number relationships.'],
    ],
  },
  'consult-business': {
    answer: 'The Business Destiny Mapping Consultation reviews a business through numerology: the founder’s numbers, the business or brand name, the business mobile number and Numeric Vaastu for the workplace. It is for founders and business owners weighing name, brand or growth decisions. Adarshh Panndey takes it one-to-one by video, phone or in person, in Hindi or English.',
    title: 'Business Name Numerology – Adarshh Panndey',
    description: 'Business and company name numerology with Adarshh Panndey: founder numbers, brand name, business mobile number and Numeric Vaastu for your workplace.',
    keywords: ['business name numerology', 'company name numerology', 'lucky business name', 'brand name numerology', 'numerology for business'],
    faqs: [
      ['Can you check a company name before I register it?', 'Yes. Bring the names you are considering. The session compares each with the founders’ numbers and explains the reasoning, so you can decide alongside the legal and branding checks you also need.'],
      ['Does the founder’s date of birth matter?', 'Yes. A business name is read against the numbers of the people running it, not on its own.'],
    ],
  },
  'consult-partnership': {
    answer: 'The Business & Partnership Compatibility Reading sets your numbers beside your business partner’s before you sign, invest or expand. It shows where you support each other, where friction is likely, and how roles, money and decisions could be shared. It is for founders and co-founders, one-to-one with Adarshh Panndey, in Hindi or English.',
    title: 'Business Partner Compatibility Numerology – Adarshh Panndey',
    description: 'Business partner compatibility by date of birth with Adarshh Panndey: both partners’ numbers, roles, money and timing before you sign, invest or expand.',
    keywords: ['business partnership numerology', 'business partner compatibility', 'co-founder compatibility numerology', 'partnership compatibility by date of birth', 'numerology for business partners'],
    faqs: [
      ['What do you need from my business partner?', 'Their full name as on documents and their date of birth. Add any other partners in the booking form so all of you are read together.'],
      ['How is this different from the Business Destiny Mapping Consultation?', 'Business Destiny Mapping looks at the business itself: its name, founder numbers and launch timing. The partnership reading compares the people running it, so you can see how you work together.'],
    ],
  },
  'consult-baby-name': {
    answer: 'The Baby Name Numerology Consultation checks name options against your baby’s date of birth and explains the reasoning behind each spelling. It is for expecting parents and families choosing a name. Adarshh Panndey takes the session one-to-one by video, phone or in person in Rohini, Delhi, in Hindi or English.',
    title: 'Baby Name Numerology by Date of Birth – Adarshh Panndey',
    description: 'Choose a baby name by numerology with Adarshh Panndey: name options checked against your baby’s date of birth, with the reasoning behind each spelling.',
    keywords: ['baby name numerology', 'baby name by date of birth', 'lucky baby name', 'baby name spelling numerology', 'newborn name numerology'],
    faqs: [
      ['Can you suggest names, or only check ours?', 'Both. Share the names your family likes and Adarshh checks them, or ask for options that suit the date of birth.'],
      ['Can it be done before the baby is born?', 'Name options can be discussed in advance; the final check uses the actual date of birth.'],
    ],
  },
  'consult-name': {
    answer: 'The Name Correction Consultation reads the number of the name you use now, suggests spellings that suit your date of birth, and explains the reasoning behind each change. It is for people considering a change to their personal name. Adarshh Panndey takes it one-to-one by video, phone or in person, in Hindi or English.',
    title: 'Name Correction Numerology – Adarshh Panndey',
    description: 'Name correction by numerology with Adarshh Panndey: your current name number, spellings that suit your date of birth, and the reasoning behind each change.',
    keywords: ['name correction numerology', 'name spelling correction', 'lucky name spelling', 'numerology name change', 'Chaldean name numerology'],
    faqs: [
      ['Do I need to change my name legally?', 'Not necessarily. A corrected spelling is often used for signatures, profiles or business. A legal change of name is your own decision and needs its own legal steps.'],
      ['Which system is used for name numbers?', 'The Chaldean table, the same letter values used in the free calculator on this website.'],
    ],
  },
  'consult-mobile': {
    answer: 'The Mobile Number Energy Reading works out your number’s total and how it suits your Mulank, Bhagyank and name number, then explains what to look for if you choose a new number. It is for anyone curious about the numbers they use every day. Adarshh Panndey takes it one-to-one, in Hindi or English.',
    title: 'Lucky Mobile Number Numerology – Adarshh Panndey',
    description: 'Mobile number numerology with Adarshh Panndey: your number’s total, how it suits your Mulank, Bhagyank and name number, and what to look for in a new one.',
    keywords: ['mobile number numerology', 'lucky mobile number by date of birth', 'phone number numerology', 'lucky phone number', 'mobile number compatibility'],
    faqs: [
      ['Can I check my mobile number for free first?', 'Yes. The free calculator on this website shows your number’s total and its compatibility with your birth, destiny and name numbers. The session goes further and discusses alternatives.'],
      ['Do I have to change my number?', 'No. The session explains how your current number reads; any change is your choice.'],
    ],
  },
  'consult-watch': {
    answer: 'The Wristwatch Analysis is a specialist session on which wrist to wear a watch on, the watch that suits your numbers, and the time symbolism behind it. It is for people interested in this traditional topic. Adarshh Panndey takes it one-to-one by video, phone or in person, in Hindi or English, and watches can then be made to order.',
    title: 'Wristwatch Numerology – Adarshh Panndey',
    description: 'Wristwatch analysis with numerologist Adarshh Panndey: which wrist to wear a watch on, the watch that suits your numbers, and the time symbolism behind it.',
    keywords: ['wristwatch numerology', 'which hand to wear watch numerology', 'lucky watch', 'watch as per numerology', 'wristwatch vastu'],
    faqs: [
      ['Can I get a watch made for my numbers?', 'Yes. Wristwatches are made on demand through the NumericcVaastu store after the analysis. Ask on WhatsApp.'],
    ],
  },
  'consult-signature': {
    answer: 'The Signature Analysis Consultation reads your signature’s structure and direction and suggests optional adjustments that suit your numbers. It is for anyone reviewing a personal or professional signature. Adarshh Panndey takes the session one-to-one by video, phone or in person in Rohini, Delhi, in Hindi or English.',
    title: 'Signature Analysis Numerology – Adarshh Panndey',
    description: 'Signature analysis with Adarshh Panndey: how your signature is read, its structure and direction, and optional adjustments that suit your numbers.',
    keywords: ['signature analysis', 'lucky signature numerology', 'signature numerology', 'signature correction'],
    faqs: [
      ['What do I share for a signature analysis?', 'A clear photo of your usual signature on plain paper, shared on WhatsApp after booking.'],
    ],
  },
  'consult-home-vastu': {
    answer: 'The Residential Vastu Consultation reviews your home’s entrance, kitchen, bedrooms and directions from your floor plan, using traditional Vaastu principles, and discusses practical changes. It is for homeowners and families. Adarshh Panndey takes it online, or on site across Delhi NCR, in Hindi or English.',
    title: 'Home Vastu Consultant, Delhi NCR – Adarshh Panndey',
    description: 'Residential Vastu consultation with Adarshh Panndey: entrance, kitchen, bedrooms and directions reviewed from your plan, online or on site in Delhi NCR.',
    keywords: ['home vastu consultant', 'vastu for home', 'residential vastu consultant Delhi', 'vastu for flat', 'vastu consultant near me', 'numeric vastu'],
    faqs: [
      ['Can Vastu be checked before buying a flat?', 'Yes. Share the floor plan and the main door direction before you decide; it is easier to plan than to change later.'],
      ['Do you work with apartments as well as houses?', 'Yes. Many homes in Delhi NCR are apartments, so the focus is on what can be adjusted inside the space.'],
    ],
  },
  'consult-office-vastu': {
    answer: 'The Office & Business Vastu Consultation reviews your workplace entrance, seating and department placement from your plan, using traditional Vaastu principles, and discusses practical changes. It is for business owners and office teams. Adarshh Panndey takes it online, or on site across Delhi NCR, in Hindi or English.',
    title: 'Office & Shop Vastu, Delhi NCR – Adarshh Panndey',
    description: 'Office and business Vastu with Adarshh Panndey: entrance, seating and department placement reviewed from your plan, online or on site across Delhi NCR.',
    keywords: ['office vastu consultant', 'vastu for office', 'commercial vastu', 'shop vastu', 'business vastu consultant Delhi'],
    faqs: [
      ['Can the office stay open during the consultation?', 'Yes. An online consultation needs only the plan and photos, and a site visit is arranged at a time that suits you.'],
    ],
  },
};

/** Link preview for WhatsApp, Facebook, LinkedIn and X: Adarshh in the podcast studio (gallery photo, client's choice
 *  5 November 2026), cropped to 1200 × 630 JPEG so every platform shows it. */
export const defaultImage = {url: '/images/share/adarshh-panndey-numericcvaastu.jpg', width: 1200, height: 630, alt: 'Adarshh Panndey, numerologist and founder of NumericcVaastu, in a podcast studio', type: 'image/jpeg'};

/** Next.js metadata for a page: absolute title, description, keywords, canonical link and social cards. */
export function metadataFor(path, {title, description, keywords = [], image = defaultImage, noindex = false, type = 'website'}) {
  return {
    title: {absolute: title},
    description,
    keywords: [...new Set([...keywords, ...common])],
    alternates: {canonical: path},
    openGraph: {title, description, url: path, type, siteName: brand.name, locale: 'en_IN', images: [image]},
    twitter: {card: 'summary_large_image', title, description, images: [image]},
    ...(noindex && {robots: {index: false, follow: true}}),
  };
}

export const pageMetadata = (path, overrides = {}) => metadataFor(path, {...pageSeo[path], ...overrides});

export function offerMetadata(offer) {
  const seo = offerSeo[offer.id] || {title: `${offer.name} | Adarshh Panndey`, description: offer.summary};
  const path = `/${offer.kind === 'course' ? 'courses' : 'consultations'}/${offer.slug}`;
  return metadataFor(path, {...seo, image: offer.image || defaultImage});
}
