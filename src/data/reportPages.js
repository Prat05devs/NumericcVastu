/**
 * The page of each report on sale (components/ReportSalesPage.jsx). Prices are in data/offers.ts (reportOffers), chapters
 * come from the report itself (components/report/editions.jsx), titles for search engines from data/seo.js.
 * answer: under the heading, also the Product description · faqs: its own questions, beside the ones every report shares.
 */
const everyReport = [
  ['How do I receive the report?', 'As soon as the payment is confirmed, the report is ready on this page. Open it in English or Hindi; the PDF opens in a new tab, where you can read and download it.'],
  ['Can I open it again later?', 'Yes. This browser keeps your report, so you can reopen it in either language without paying again. On another device, open numericcvaastu.com/my-report and enter your payment ID and phone number.'],
];
const everyPayment = ['How can I pay?', 'In India, with UPI, card or net banking through Razorpay. Outside India, the price is in US dollars and you pay with PayPal.'];
const optionalPieces = ['Do I have to buy the remedies?', 'No. Many remedies cost nothing: colours, days, directions and small habits. The report also names the stones, Rudraksha and other pieces from our crystal shop that match your numbers. They are optional.'];
const notConsultation = (session) => ['Is this a consultation?', `No. It is a written report. To talk through your numbers with Adarshh Panndey, book the ${session}.`];
const blueprint = 'Personal Numerology Blueprint Session';

export const reportPages = [
  {
    kind: 'complete', path: '/numerology-report', name: 'Complete numerology report', title: ['Your complete', 'numerology report.'],
    card: 'Your whole chart in 19 chapters: both grids, name and phone, career, love and the next six years.', reading: '/consultations/personal-numerology-blueprint',
    answer: 'The Complete Numerology Report is a 19-chapter PDF built from your name, phone number and date of birth. It combines your Lo Shu and Vedic grids with name and phone analysis, career, money and relationship themes, your Maha Dasha, the next six years, remedies for every missing number and a 7, 30 and 90-day action plan.',
    faqs: [
      ...everyReport,
      ['What details do I need?', 'Your full name, the phone number you use most and your date of birth. Gender is optional and adds your Kua number. At payment you add your WhatsApp number, and you can add a partner’s date of birth for the relationship chapter.'],
      everyPayment,
      ['How is it different from the free calculators?', 'The free tools show your grid and basic numbers. The report reads them in full across 19 chapters: career, money and relationships, every missing number with remedies, your Maha Dasha, the next six years and a 7, 30 and 90-day action plan.'],
      notConsultation(blueprint),
    ],
  },
  {
    kind: 'year-2027', path: '/numerology-report/2027', name: '2027 numerology report', title: ['Your 2027,', 'worth celebrating.'],
    card: 'Your year in health, love, career, business and money, each with its own remedies.', reading: '/consultations/personal-numerology-blueprint',
    answer: 'The 2027 Numerology Report is an 18-chapter PDF about your own year, built from your name, phone number and date of birth. It opens with your Lo Shu grid, then reads your health, love and family, career, business and money in 2027, each with its own remedies. Your Rudraksha, Vastu for your home and a plan for every quarter follow.',
    faqs: [
      ...everyReport,
      ['What does it say about my 2027?', '2027 adds up to 2. The report reads that number, your personal year and your running Maha Dasha beside your own birth numbers, then goes through health, love, career, business and money one by one.'],
      ['What details do I need?', 'Your full name, the phone number you use most and your date of birth. Gender is optional and adds your Kua number. At payment you add your WhatsApp number, and you can add a partner’s date of birth for the love and family chapter.'],
      ['Can I order it for my family?', 'Yes. Each report is made for one person, so order one for each family member with their own name, phone number and date of birth. The WhatsApp number at payment can stay yours.'],
      optionalPieces, everyPayment,
      ['How is it different from the complete report?', 'This report is about one year, with remedies for each part of life. The complete report reads your whole chart in 19 chapters, with both grids and the next six years.'],
      notConsultation(blueprint),
    ],
  },
  {
    kind: 'name', path: '/numerology-report/name', name: 'Name numerology report', title: ['Your name,', 'read in full.'],
    card: 'Your first name, full name and soul energy number, with remedies and a spelling guide.', reading: '/consultations/name-correction',
    answer: 'The Name Numerology Report is an 11-chapter PDF that reads your first name, full name and soul energy number beside your date of birth. It shows your Lo Shu grid, explains what works and what does not, gives the remedies, and compares up to five other spellings before you change anything.',
    faqs: [
      ...everyReport,
      ['What details do I need?', 'Your full name in English letters, as you use it now, and your date of birth. Gender is optional and adds your Kua number. You can add up to five other spellings to compare. At payment you add your WhatsApp number.'],
      ['Which method does it use?', 'The Chaldean letter table, the same one as our free calculators.'],
      ['Will it tell me how to spell my name?', 'It shows the number each spelling makes and how that number suits your birth numbers. Before you change official papers, confirm the spelling with Adarshh in the Name Correction Consultation.'],
      optionalPieces, everyPayment, notConsultation('Name Correction Consultation'),
    ],
  },
  {
    kind: 'mobile', path: '/numerology-report/mobile', name: 'Mobile number report', title: ['Your mobile number,', 'digit by digit.'],
    card: 'Your number’s total and every pair of digits, with remedies and how to choose a better one.', reading: '/consultations/mobile-number-energy',
    answer: 'The Mobile Number Report is a 10-chapter PDF that reads your number’s total and every pair of digits for your own date of birth. It shows your number on your Lo Shu grid, what is going wrong with its remedies, and how to choose a better number, with up to ten others compared.',
    faqs: [
      ...everyReport,
      ['What details do I need?', 'Your mobile number, your full name and your date of birth. Gender is optional and adds your Kua number. You can add up to ten other numbers to compare. At payment you add your WhatsApp number.'],
      ['Do I have to change my number?', 'Not always. The report shows how your number suits you and gives remedies for the one you have. If a change would help, it shows which totals and pairs to look for.'],
      ['Can it compare numbers I may buy?', 'Yes. Add up to ten numbers, separated by commas, and the report reads each one for your date of birth beside the number you use now.'],
      optionalPieces, everyPayment, notConsultation('Mobile Number Energy Reading'),
    ],
  },
];
export const reportPageFor = (path) => reportPages.find((page) => page.path === path);
