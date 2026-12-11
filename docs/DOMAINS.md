# Domains

The website has one address: **https://www.numericcvaastu.com**. Every other domain sends visitors there and keeps the rest of the address, so `numericcvaastu.in/courses` opens `www.numericcvaastu.com/courses`.

| Domain | What happens | Status code |
|---|---|---|
| `www.numericcvaastu.com` | Serves the site | 200 |
| `numericcvaastu.com` | Redirects to `www` | 308 (permanent) |
| `numericcvaastu.in`, `www.numericcvaastu.in` | Redirects to `www.numericcvaastu.com` | 301 |
| `numericcvaastu.org`, `www.numericcvaastu.org` | Redirects to `www.numericcvaastu.com` | 301 |

`/api/...` is **not** redirected on `.in` and `.org`. Payment providers do not follow redirects, so a webhook still set to an old domain keeps working.

The redirects are in `next.config.mjs` (`otherDomains`), and the canonical address is in `src/lib/site.js`.

## Hostinger setup

The website app performs the redirect, so Hostinger only has to deliver requests for every domain to that app.

1. In hPanel, open the Node.js website for `numericcvaastu.com` and look at its connected domains.
   - `numericcvaastu.in`, `www.numericcvaastu.in`, `numericcvaastu.org` and `www.numericcvaastu.org` must all be connected to this same website, as additional or parked domains.
   - Add any that are missing.
2. Give each domain an active SSL certificate. Without one, `https://numericcvaastu.in` shows a browser warning before the redirect can happen.
3. Point each domain's DNS at Hostinger: Hostinger's nameservers, or the A and CNAME records hPanel shows for the website.
4. Do **not** also add a redirect in Hostinger's own "Redirects" tool. Two redirects in a row slow the first visit, and one of them could drop the path.

## Check it works

After deploying, run:

```sh
curl -sI https://numericcvaastu.in/courses       | grep -iE '^(HTTP|location)'
curl -sI https://www.numericcvaastu.org/blog     | grep -iE '^(HTTP|location)'
curl -sI https://numericcvaastu.com/faq          | grep -iE '^(HTTP|location)'
```

Each should show a 301 (or 308 for the bare `.com`) and a `location:` on `https://www.numericcvaastu.com` with the same path.

## Search engines and payments

- **Google Search Console:**
  - Keep the `.com` Domain property and submit `https://www.numericcvaastu.com/sitemap.xml` there.
  - Keep any existing `.in` and `.org` properties. They will show the redirects, which is expected.
- **Bing Webmaster Tools:** the same as Search Console.
- **Razorpay and PayPal:** if a webhook or return address uses `.in` or `.org`, change it to `https://www.numericcvaastu.com/...` in the provider's dashboard. It keeps working meanwhile, because `/api` is not redirected.
- **Google Business Profile, Instagram, YouTube and other profiles:** use `https://www.numericcvaastu.com` as the website link.
