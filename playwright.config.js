import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests',
  use: { baseURL: 'http://localhost:3001', headless: true },
  // The test server never reads the live commerce API, so a sale, coupon or blog post running on the real site
  // (festive pop-up, sale prices) cannot change what the tests see. Every API call fails fast and pages fall back.
  webServer: { command: 'npm run dev -- --port 3001', url: 'http://localhost:3001', reuseExistingServer: true, env: { COMMERCE_API_URL: 'http://127.0.0.1:9' } },
  workers: 2,
  reporter: 'list',
});
