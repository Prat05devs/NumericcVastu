import {expect, test} from '@playwright/test';
import {addToCart, orderAsGuest, payAsGuest} from './shop';

test('home and category pages show products, filters and SEO basics', async ({page}) => {
  await page.goto('/');
  await expect(page.getByRole('heading', {level: 1})).toContainText('Crystals for your home');
  await page.goto('/crystals');
  await expect(page.getByRole('heading', {name: 'Crystals', level: 1})).toBeVisible();
  expect(await page.locator('link[rel="canonical"]').getAttribute('href')).toContain('/crystals');
  await page.getByRole('link', {name: 'Bracelet', exact: true}).first().click();
  await expect(page).toHaveURL(/attr_product_form=bracelet/);
  await expect(page.getByRole('link', {name: /Amethyst bead bracelet/}).first()).toBeVisible();
  await expect(page.getByRole('link', {name: /Clear quartz tower/})).toHaveCount(0);
  const robots = await page.request.get('/robots.txt');
  expect(await robots.text()).toContain('Disallow: /admin');
});

test('a guest buys, sees the receipt and finds the order again', async ({page}) => {
  await addToCart(page, '/products/demo-amethyst-bracelet');
  await page.goto('/cart');
  await expect(page.getByText('Amethyst bead bracelet').first()).toBeVisible();
  await page.goto('/checkout');
  const code = await payAsGuest(page, {email: 'e2e-buyer@example.test', name: 'E2E Buyer', phone: '9876543210'});
  await expect(page.getByRole('heading', {name: 'Receipt'})).toBeVisible();
  await expect(page.getByText('Total paid')).toBeVisible();
  await expect(page.getByRole('button', {name: 'Print or save receipt'})).toBeVisible();
  await expect(page.getByText(/Expected between/)).toBeVisible();

  await page.goto('/track');
  await page.getByLabel('Order number').fill(code);
  await page.getByLabel('Email used at checkout').fill('e2e-buyer@example.test');
  await page.getByRole('button', {name: 'Track'}).click();
  await expect(page.getByRole('heading', {name: new RegExp(`Order ${code}`)})).toBeVisible();
});

test('checkout says what is missing, field by field, and keeps what was typed', async ({page}) => {
  await addToCart(page, '/products/demo-amethyst-bracelet');
  await page.goto('/checkout');
  await page.getByRole('button', {name: /^Pay ₹/}).click();
  await expect(page.getByLabel('Full name')).toBeFocused();
  await expect(page.getByText('Enter your 6-digit PIN code.')).toBeVisible();
  await expect(page.getByText('Enter your full name.')).toBeVisible();
  await page.getByLabel('Full name').fill('E2E Buyer');
  await expect(page.getByText('Enter your full name.')).toHaveCount(0);
  await page.reload();
  await expect(page.getByLabel('Full name')).toHaveValue('E2E Buyer');
});

test('a payment that fails can be tried again on the same page', async ({page}) => {
  await addToCart(page, '/products/demo-amethyst-bracelet');
  await page.goto('/checkout');
  await orderAsGuest(page, {email: 'e2e-retry@example.test', name: 'E2E Retry', phone: '9876543211'});
  await page.getByRole('button', {name: 'Simulate failure'}).click();
  await expect(page.getByText(/That payment did not go through/)).toBeVisible();
  await page.getByRole('button', {name: 'Simulate success'}).click();
  await expect(page.getByRole('heading', {name: 'Thank you. Your order is confirmed.'})).toBeVisible();
});

test('the page stays still wherever scrolling stops', async ({page}) => {
  await page.goto('/crystals');
  for (const y of [55, 65, 75, 85]) {
    await page.evaluate((to) => window.scrollTo(0, to), y);
    await page.waitForTimeout(400);
    const heights = await page.evaluate(async () => { const seen = new Set<number>(); for (let i = 0; i < 30; i++) { seen.add(document.documentElement.scrollHeight); await new Promise(requestAnimationFrame); } return seen.size; });
    expect(heights, `at ${y}`).toBe(1);
  }
});
