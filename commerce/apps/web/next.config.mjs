/**
 * The web app never talks to MySQL. Browser calls to /api/v1/* are proxied to the commerce API so cookies stay
 * first-party (same origin) and CSRF/Origin checks work; server components call the API directly (API_INTERNAL_URL).
 *
 * This file stays JavaScript. To read a next.config.ts, the running server loads Next's compiler, which starts a thread
 * for each of Hostinger's 64 cores: 73 of the plan's 120 processes for one copy of this app, instead of 9.
 */
const api = process.env.API_INTERNAL_URL ?? 'http://localhost:4000';

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // Hostinger's build machine reports 64 cores, and Next would start 63 helpers there: over half of the 120 processes
  // the plan allows for all its websites together. Two are enough for this many pages.
  experimental: {cpus: 2},
  transpilePackages: ['@sc/contracts'],
  // admin.<domain> is the back office: its home page opens /admin, and nothing on that host is indexed. The storefront
  // stays at / on any other host (local development, a future shop domain).
  async redirects() {
    return [{source: '/', has: [{type: 'host', value: 'admin\\..+'}], destination: '/admin', permanent: false}];
  },
  async rewrites() {
    return [{source: '/api/v1/:path*', destination: `${api}/api/v1/:path*`}];
  },
  async headers() {
    const security = [
      {key: 'X-Content-Type-Options', value: 'nosniff'},
      {key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin'},
      {key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()'},
      {key: 'X-Frame-Options', value: 'DENY'},
    ];
    return [
      {source: '/:path*', headers: security},
      {source: '/:path*', has: [{type: 'host', value: 'admin\\..+'}], headers: [{key: 'X-Robots-Tag', value: 'noindex, nofollow'}]},
      // Never cache personal or back-office pages at the CDN.
      {source: '/(account|admin|partner|checkout|cart|orders)/:path*', headers: [{key: 'Cache-Control', value: 'private, no-store'}, {key: 'X-Robots-Tag', value: 'noindex'}]},
    ];
  },
};
export default nextConfig;
