# Questions for the owner

Some fixes need facts only you can confirm. Until you answer, the site keeps its current wording. Nothing has been guessed.

Answer next to each question, then send the file back to the developer or tell them the answers.

## A. Edits to make yourself in the back office

### The journal post "Mulank manifestation" (live now)

The post was written in the back office, so it lives in the database, not in the code. Open **Back office → Journal → the post** and make these changes:

1. **Web address.** Change it to `mulank-manifestation-guide`. The old address redirects to the new one automatically.
2. **Title.**
   - Use the same title for the Title, the Card title and the SEO title, so the blog card, the browser tab and the heading all match.
   - Suggested: "Mulank 1–9: Manifestation and Life Purpose Guide".
3. **"Dr."**
   - Remove "Dr." from the summary, the image alt text and the article, unless you hold a doctorate (see question B1).
   - Use the name exactly as "Adarshh Panndey".
4. **Meta description and card subtitle.**
   - The old editor cut pasted text at a fixed length; that is how the description ended at "remedies for".
   - It no longer cuts. A counter turns red when the text is too long.
   - Rewrite both so they end in a full sentence: up to 160 characters for the description and 80 for the subtitle.
5. **FAQ "Which Mulank numbers manifest money fastest?"** Start the answer with the direct answer in one or two sentences, then add the call to action.
6. **Headings.**
   - Make each "Mulank 1" … "Mulank 9" line a Heading 3, not bold text.
   - Headings appear in the contents box and help search engines.
7. **Tags.** Add 3–5 tags, for example Mulank, manifestation, life purpose, numerology remedies.
8. **A different angle from the 2027 post.**
   - "The 2027 numerology blueprint" covers what 2027 holds for each Mulank.
   - Keep this post on what does not change from year to year: each Mulank's nature, how to set and pursue goals, and life purpose.
   - Cut the 2027 predictions from it. Both posts are in the Predictions category, so each now links to the other under "Related reading".
9. **Cover image.**
   - Keep a copy of the cover image on your computer.
   - Images uploaded in the back office are stored on the API server's disk, and a redeploy can remove them. If the cover disappears, upload it again.

## B. Facts to confirm

| # | Question | Where it is used | Your answer |
|---|---|---|---|
| B1 | Do you hold a doctorate? If not, "Dr." stays off the site. | Journal post above | |
| B2 | In what year was NumericcVaastu founded? The footer now reads "© 2020–2026" because it already said 2020. If you started in another year, give the year. Once confirmed, it can also go in the business's structured data (`foundingDate`). | Footer, Google structured data | |
| B3 | The address says "Creative **Hight** Apartment". What is the exact spelling on your Google Business Profile ("Hight" or "Heights")? The address must match Google letter for letter. | Footer, contact page, FAQ, structured data (`src/data/contact.js`) | |
| B4 | For each consultation, please confirm: (a) how long the session lasts, (b) what the client receives afterwards (for example a written summary, a PDF or a voice note), and (c) how soon the team replies after booking. Format ("video, phone or in person"; Vastu "online or site visit") and language ("Hindi or English") are already on the site. Several inclusions still say "details to confirm" (Personal Blueprint follow-up, Vastu written action plan). | Each consultation page, `Service` structured data (`session` in `src/data/offers.ts`) | |
| B5 | For each course (Career Launchpad, Income Accelerator, Legacy Mastery), please confirm: (a) the length (the Launchpad has none on the site; the others say "1 year" and "12 months"), (b) the next start date, (c) whether classes are online, in person in Rohini, or both, (d) the teaching language, (e) what a student must complete to get the certificate, (f) whether the fee includes GST, and (g) whether instalments are available. Only confirmed answers are published; each one also adds the course's `hasCourseInstance` data for Google automatically. | Course pages, `Course` structured data (`facts` in `src/data/courseDetails.ts`) | |
| B6 | The Launchpad page says its syllabus is called the "Numerology Professional Success Program". Should visitors see one name only? If yes, which: "Numerology Career Launchpad" (the course name everywhere else) or "Numerology Professional Success Program"? | Course page, search keywords | |
| B7 | The Vedic calculator page says: "This provisional convention uses the short birth year; Adarshh can review the method." Does Adarshh approve the method as it is (day, month and last two digits of the year, plus Bhagyank and eligible Mulank, in the order 3-1-9 / 6-7-5 / 2-8-4, without the century or Kua)? If yes, the "provisional" line is removed. If not, what should change? | /vedic-numerology-calculator | |
| B8 | Please confirm the ISBN of *Numerology – Numbers That Speak*: ISBN-10 9348518496 / ISBN-13 9789348518491 (taken from the Amazon listing). Google gets the book's structured data only after you confirm. | Business and person structured data (`book` in `src/data/media.js`) | |
| B9 | How many consultations have you given? The site and your Instagram bio say **20,000+**; some outside profiles say **15,000**. Give one current number, and list where the other number appears (Google, Justdial, Sulekha, podcast descriptions…) so those can be corrected too. All site pages now take this number from one place. | Home page, About, Delhi page, course pages, structured data, llms.txt (`stats` in `src/data/stats.js`) | |
| B10 | Course pages say **1,500+ students trained**. Is that current, and where does it come from? | Course pages (back office → Website numbers) | |
| B11 | Is there an Amazon Author Central page for Adarshh, or a Wikidata item? Paste the links; they will be added to his profile data (`sameAs`). | Person structured data (`amazonAuthor`, `wikidata` in `src/data/seo.js`) | |
| B12 | Hindi pages for Google: do you approve separate Hindi addresses (`/hi/...`, with the same English slugs), and who will review the Hindi titles and descriptions? Details and effort: `docs/HINDI-SEO-PLAN.md`. | Whole site | |

## C. The four new reports (Back office → Tools)

These are not on sale. Please read a sample of each, then answer here.

| # | Question | Where it is used | Your answer |
|---|---|---|---|
| C1 | Do you approve the text of each report: 2027, Name, Mobile, Marriage? Mark anything to change on the PDF. | All four reports | |
| C2 | Month-by-month: do you use a personal month? If yes, how is it calculated, and what does each month number mean? It is left out for now. | 2027 report | |
| C3 | Mobile numbers: your master sheet is now used. Please confirm: (a) a total must be lucky for both Mulank and Bhagyank, as in your completed reports; (b) "number repeats 3 or more times" means the same digit three times anywhere in the number; (c) "many 7" and "multiple 1" in the birth date mean two or more; (d) 7 for King number 3 is lucky; (e) your sample says to keep 7, 8 and 4 out of the number: is that for everyone or only for that person? (f) "Knowledge to conceive" for total 3: does it mean gaining knowledge? | Mobile report | |
| C9 | Your master sheet differs from the chart used in the complete report and the free calculators (for example, 6 for Mulank 1). Should those change to the master sheet too? | Complete report, 2027 report, calculators | |
| C10 | Name report: "soul energy number" is now worked out from the vowels of the full name (A, E, I, O, U) with the same Chaldean values, and Y is not counted. For example, Viekram Biyyani: I, E, A, I, A, I = 10 → 1. Is that how you calculate it? Do you use the full name or the first name only, and do you ever count Y as a vowel? | Name report | |
| C4 | Do you use meanings for compound numbers (such as 33 or 45)? Your sample report has a paragraph for a mobile total of 46/1. If yes, please send the list for all totals. | Name and Mobile reports | |
| C5 | Marriage: the overall result comes from Mulank with Mulank and Bhagyank with Bhagyank. Both friendly is "strong"; one difficult and one friendly is "mixed"; a difficult one without a friendly one is "needs care". Is this right? Do you want a score, and if so, how is it counted? | Marriage report | |
| C6 | Remedies: we have your detailed ones for 2, 3, 4, 5 and 6, and for Mulank 8. For 7 and 9 the reports use the website's shorter ones, and 1 has only simple daily suggestions, with no prayer or item. Please send your remedies for 1, 7 and 9. | All four reports | |
| C7 | Which remedy items will you sell, and at what price? The reports now ask people to order on WhatsApp, with no prices. | "Get your remedy items" box | |
| C8 | What price should the marriage report have when it goes on sale? (2027, name and mobile: ₹499, shown beside ₹799, since 26 December 2026.) What should they cost in dollars? They are $10 for now, like the complete report. | Website | |
