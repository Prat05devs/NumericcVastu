# NumericcVaastu

A responsive Next.js site for Adarshh Panndey’s consultation and education brand. The homepage, multipage routes, founder image library, journal, structured metadata, XML sitemap, robots policy, and booking enquiry are in the project.

## Run

```sh
npm install
npm run dev
```

Open http://localhost:3000 (or the port reported by Next.js). Use `npm run build` for a production check and `npm test` for browser tests.

## Edit offers and prices

**[`src/data/offers.ts`](src/data/offers.ts) is the only commercial catalogue.** Courses, consultations, pricing cards, homepage previews, enquiry selection, and future checkout price resolution depend on it. See [the offer editing and Razorpay guide](docs/OFFERS.md). Source prices are awaiting confirmation, so live payment stays off for every offer until its price is verified.

## Contact and hosting configuration

Copy `.env.example` to `.env.local`. `NEXT_PUBLIC_SITE_URL` is the canonical production origin. The booking enquiry prepares a WhatsApp message locally; the visitor chooses whether to send it. Calculator profiles and reports stay in browser memory. Checkout sends booking details to the server and configured payment providers. `NEXT_PUBLIC_BOOKING_URL` is retained from the earlier prototype but the new booking page owns the current journey.

The image assets downloaded from the former site are in `public/images/adarshh/`; their provenance is in `docs/existing-site-assets.json`. Confirm captions and permissions for people at certificate events before adding names. Use the owner-confirmed name “Adarshh Panndey” everywhere in website copy. Existing image filenames retain their original `adarshh-pandey-` slug.

## Loader preview

Visit `/loader-preview` to review a NumericcVaastu adaptation of Aceternity’s Multi Step Loader. The preview simulates booking, enrolment and report preparation. In production, pass a **controlled** `value` and `status` from the actual process. The underlying request must decide when the loader completes. The component lives in `src/components/ui/multi-step-loader.tsx` and supports `loadingStates`, `loading`, `duration`, `loop`, `value`, `status` and `onClose`.

The provided shadcn installer could not complete because automatic approval review reported a usage limit. The supplied component source was integrated manually in the requested `components/ui` structure and adapted to the brand. TypeScript and Tailwind v4 support were added without resetting the existing CSS.

## Content and launch

The site plan is in [docs/WEBSITE-PLAN.md](docs/WEBSITE-PLAN.md). Course prices, schedule, syllabus, certification, testimonial attribution, business contacts, and commercial policies need owner review. Legal pages are marked `noindex` until approved. Online payment runs through Razorpay (India) and PayPal (other countries); configure the keys from `.env.example`. Publish after reviewing all content and replacing draft policy text with approved terms.

## Calculator, full report and languages

The calculator now collects name, national phone number, date of birth and optional Kua gender. It shows separate Lo Shu and Vedic numerology kundlis, source digits, birth-date calculations, Chaldean name totals and a phone-total compatibility evaluation. The full report uses those same inputs and is free during testing. Download a self-contained HTML copy or choose **Print / save PDF**. Names and phone numbers stay in browser memory.

See [calculation references and differences requiring review](docs/NUMEROLOGY-METHODS.md), including the Biyyani sample fixtures and the missing full phone/Vedic specification. Charging later requires a verified report entitlement and protected delivery flow.

Use the navigation **EN / हिं** button to switch the interface and report between English and Hindi. The choice persists locally. See [localization conventions](docs/LOCALIZATION.md). Original quotations and external provider content retain their own language.

Checks: `npm run test:payments`, `npm run test:checkout`, `npm run test:numerology`, `npm run typecheck`, `npm run build`, `npm run test:catalogue` (after building), and `npm test`. GitHub runs all but the last on every push ([website.yml](.github/workflows/website.yml)).

The grouped header and page search are documented in [docs/NAVIGATION.md](docs/NAVIGATION.md). Use `npm run build` followed by `npx playwright test --config=playwright.production.config.js` for a complete browser check against production on port 3002. The development preview remains on port 3001.

## Search, local and AI visibility

The site works on `www.numericcvaastu.com`, `.in` and `.org`; each domain stays on its own address, and every page's canonical link points to `.com` so search engines list one domain. Page titles, descriptions and keywords live in `src/data/seo.js`, local landing pages (Delhi, Rohini, Delhi NCR, Noida, Gurugram, North India, online/international and Vastu) in `src/data/locations.js`, and the Google Business Profile link in `src/data/contact.js`. Structured data comes from `src/lib/schema.js`; `/llms.txt`, `robots.txt` and `sitemap.xml` are generated from the same data. The Shop menu opens the crystal store, numericcvaastucrystal.in; its categories are in `src/data/shop.js`. Instagram counts refresh every five days once the API token is set ([docs/INSTAGRAM.md](docs/INSTAGRAM.md)). See [docs/SEO-KEYWORDS.md](docs/SEO-KEYWORDS.md) for the keyword map, name spellings and the off-site checklist.

## Images

Hostinger cannot resize images, so photos are resized ahead of time: after adding or replacing a photo in `public/images`, run `node scripts/image-sizes.mjs` and commit the copies it writes to `public/images/w256`, `w640` and `w1080`. `src/lib/imageLoader.js` serves each screen the size it needs. `npm run build` stops with a list if a photo is missing its copies.

## AI agents

Agents can read any page as Markdown (send `Accept: text/markdown`; `src/proxy.js` → `src/app/api/markdown`), call read-only tools over MCP at `/api/mcp` (advertised by `/.well-known/mcp/server-card.json`) or in the browser through WebMCP; the tools are defined once in `src/lib/agentTools.js`. `robots.txt` (`src/app/robots.txt/route.js`) declares Content Signals. Each page's `Link` header points to its Markdown, `/llms.txt` and the server card.

## Journal (blog)

Articles are written in the commerce back office (**Journal (website blog)**) or in code (`src/data/posts/`); `src/lib/journal.js` merges both for every page, the sitemap and `llms.txt`. See [docs/JOURNAL.md](docs/JOURNAL.md).

## Back office and crystal shop (commerce)

[`commerce/`](commerce/README.md) holds the crystal shop, the API and the back office that both websites share: coupons, partner links, festive sales, bookings, reports, the journal and payment keys. This website reads sales, coupons and articles from that API, and sends it every booking (`src/lib/bookings.js`, `COMMERCE_API_URL`, `SITE_BOOKINGS_SECRET`).
