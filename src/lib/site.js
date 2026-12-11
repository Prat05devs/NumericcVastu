/**
 * The canonical address of the website. numericcvaastu.in and numericcvaastu.org (with or without www) redirect
 * every page here with a 301 (next.config.mjs, docs/DOMAINS.md), and every canonical link, the XML sitemap,
 * structured data and llms.txt use this origin, so search engines and AI assistants see one site.
 */
const CANONICAL = 'https://www.numericcvaastu.com';
const configured = (process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/+$/, '');

// The bare domain only redirects to www, so an older NEXT_PUBLIC_SITE_URL without www would make every
// canonical link point at a redirect. Treat it as the www address.
export const siteUrl = !configured || configured === 'https://numericcvaastu.com' ? CANONICAL : configured;


export const absoluteUrl = (path = '/') => (path === '/' ? siteUrl : `${siteUrl}${path.startsWith('/') ? path : `/${path}`}`);

/** A JSON-LD script body that is safe to inline. */
export const jsonLdHtml = (object) => ({__html: JSON.stringify(object).replace(/</g, '\\u003c')});
