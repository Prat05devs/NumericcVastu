# Hindi pages for search: plan

## Where things stand

The site already has a complete Hindi version. `src/i18n/hi.json` holds about 4,100 reviewed messages, and the EN / हि switch in the header translates every page (see `docs/LOCALIZATION.md`).

Search engines and AI assistants cannot see that Hindi:

- The switch works in the browser after the page loads. The server always sends English HTML.
- The language choice is kept in the browser (`localStorage`), not in the address, so there is no Hindi URL to crawl, link to or show in results.
- `<html lang>`, titles, meta descriptions and structured data are English only.

Many people search in Hindi or Hinglish ("अंक ज्योतिष", "मूलांक", "nameank calculator", "ank jyotishi Delhi"). Without Hindi URLs those searches can only match the English pages.

## Proposal: `/hi/` addresses

| | English (unchanged) | Hindi (new) |
|---|---|---|
| Home | `/` | `/hi` |
| A consultation | `/consultations/career-growth-precision` | `/hi/consultations/career-growth-precision` |
| Calculator | `/numerology-calculator` | `/hi/numerology-calculator` |
| Blog post | `/blog/what-is-numerology` | `/hi/blog/what-is-numerology` |

- **Same slugs in both languages.** Slugs stay in Latin letters, which keeps links simple and lets the two versions pair up automatically.
- **Server-rendered Hindi.** A `/hi/...` request renders the same page with the Hindi dictionary on the server, so the HTML that crawlers read is Hindi.
- **Language switch.** The EN / हि toggle moves between `/x` and `/hi/x` instead of only changing the text in place. The saved preference then sends returning visitors to `/hi`.
- **`hreflang` on every page:**
  ```html
  <link rel="alternate" hreflang="en-IN" href="https://www.numericcvaastu.com/x">
  <link rel="alternate" hreflang="hi-IN" href="https://www.numericcvaastu.com/hi/x">
  <link rel="alternate" hreflang="x-default" href="https://www.numericcvaastu.com/x">
  ```
  Each version's canonical points at itself, not at the English page.
- **Hindi meta.** Every page needs a Hindi title (≤60 characters) and description (≤155 characters), written for Hindi searches, not translated word for word, for example "मूलांक कैलकुलेटर – जन्मतिथि से लो शू ग्रिड | आदर्श पांडेय". The fields would be `titleHi` and `descriptionHi` in `src/data/seo.js` and `src/data/locations.js`.
- **`<html lang="hi">`** on `/hi/` pages, and `inLanguage: "hi-IN"` in their structured data.
- **Sitemap.** List both versions, with `xhtml:link` alternates. `llms.txt` stays English, with a line pointing to the Hindi pages.
- **Journal.** Back-office posts are written in one language. A Hindi post (like the Mulank post) should be published as Hindi, with `lang="hi"` on that post only. Code posts already translate through the dictionary.

## Work involved

1. Render with a server-side locale. Today `LocalizedContent` reads the locale from browser state. It needs to accept a locale from the route, so the server renders Hindi. This is the main piece: `[locale]` routing in the App Router, plus a check that every page renders correctly on the server in Hindi.
2. Add the `/hi` routes. Proxy rule: `/hi/:path*` renders the page with locale `hi`.
3. Write the Hindi titles and descriptions for about 45 pages.
4. Add `hreflang`, canonical, `lang` and sitemap alternates.
5. Change the toggle to link between the two addresses.
6. Test: both languages for every sitemap route in `tests/seo.spec.js`, and forms and checkout in Hindi.

Estimate: 2–3 days of development, plus review of the Hindi meta by a native speaker. This is too large to fold into the current SEO fixes, so it has not been built.

## Owner decision needed

- Do you approve `/hi/` addresses with English slugs, as above?
- Who reviews the Hindi titles and descriptions before they go live?

Both questions are also in `docs/OWNER-QUESTIONS.md` (B12).
