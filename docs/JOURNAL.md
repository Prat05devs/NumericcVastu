# Journal (blog)

Articles at numericcvaastu.com/blog come from two places:

| Source | Where it lives | Use it for |
|---|---|---|
| Back office | Commerce back office → **Journal (website blog)** (`/admin/journal`) | Everyday writing by the team: no code, no deploy |
| Code | `src/data/content.js` and `src/data/posts/*.js` | Posts that ship with the site (also the fallback if the API is down) |

The website merges both in `src/lib/journal.js` (`getAllPosts`, `getPost`). Every page that shows posts reads through it: `/blog`, the post pages, the home page carousel, `sitemap.xml`, `llms.txt` and the site guide. A back-office post with the same slug as a code post replaces it.

## How a back-office post gets to the website

```
Back office editor ──PATCH/publish──▶ commerce API ──▶ MySQL (journal_posts)
                                           │  job site.revalidate (on publish, unpublish, edits to a live post)
                                           ▼
numericcvaastu.com /api/revalidate ──▶ refreshes the "journal" cache tag
numericcvaastu.com pages ──GET /api/v1/site/journal[/:slug]──▶ commerce API (cached 60 s, tag "journal")
```

Without `SITE_REVALIDATE_SECRET` set on both sides, published changes still appear within a minute.

## The pieces

| Concern | File |
|---|---|
| Post shape, validation, inline markup, publish rules, SEO checklist (single source of truth, unit-tested) | `commerce/packages/contracts/src/journal.ts` |
| Table and migration | `commerce/prisma/schema.prisma` (`JournalPost`), `commerce/prisma/migrations/20261119090000_journal_posts` |
| API: back office and public endpoints, image upload, website refresh | `commerce/apps/api/src/routes/journal.ts`, job `site.revalidate` in `services/jobs.ts` |
| API tests | `commerce/apps/api/tests/integration/journal.test.ts` (RBAC is covered by `auth-rbac.test.ts`) |
| Editor pages | `commerce/apps/web/src/app/admin/journal/` |
| Editor components: TipTap editor, side panels, zustand store, editor ⇄ blocks converter | `commerce/apps/web/src/components/admin/journal/` |
| Image upload and in-browser compression (shared with product photos and lab reports) | `commerce/apps/web/src/lib/upload.ts` |
| Website: loader, article renderer, refresh endpoint | `src/lib/journal.js`, `src/components/BlogBody.jsx`, `src/app/api/revalidate/route.js` |

Inline text uses a small markup, `**bold**`, `_italic_` and `[label](href)`, defined in the contract and rendered by `BlogBody.jsx`. React escapes all text, and links are only rendered for `/paths`, `http(s)` and `mailto`.

## SEO

The editor's **Google & SEO** panel scores each post against `journalSeoChecks` in the contract. The checks look at the focus keyword in the title, web address, description, first paragraph and a heading; keyword density; title and description length; article length; headings; internal links; cover alt text; and an FAQ. Search engines rank on visible content, so the focus keyword belongs in the text. **Topics** (tags) are shown as chips on the article and sent as page keywords; hashtags do nothing for Google. Each post also gets canonical and Open Graph tags, `BlogPosting` and `FAQPage` structured data, and a `sitemap.xml` entry.

## Adding something

- **A category:** add it to `JOURNAL_CATEGORIES` in the contract.
- **A block type** (e.g. a call-to-action box): add it to `JournalBlock` in the contract, then to `convert.ts` (editor) and `toArticleBlocks` in `src/lib/journal.js` plus `BlogBody.jsx` (website).
- **An SEO check:** add it to `journalSeoChecks` and its test.
