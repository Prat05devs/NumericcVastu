import {expect, type Page} from '@playwright/test';

/** What a shopper does, shared by the shop and back-office tests. */
export type Buyer = {email: string; name: string; phone: string};

export async function addToCart(page: Page, product: string) {
  await page.goto(product);
  await page.getByRole('button', {name: /^Add to cart/}).first().click();
  await expect(page.getByRole('dialog', {name: 'Added to your cart'})).toBeVisible();
}

export async function fillAddress(page: Page) {
  await page.getByLabel('PIN code').fill('248001');
  await page.getByLabel('City').fill('Dehradun');
  await page.getByLabel('State').selectOption('Uttarakhand');
  await page.getByLabel('Flat, house number, building').fill('7 Test House');
  await page.getByLabel('Street, area, colony').fill('Test Lane');
}

/** From the checkout page to a placed order, on the page where it is paid. */
export async function orderAsGuest(page: Page, buyer: Buyer) {
  await page.getByLabel('Full name').fill(buyer.name);
  await page.getByLabel('WhatsApp number').fill(buyer.phone);
  await page.getByLabel('Email', {exact: true}).fill(buyer.email);
  await fillAddress(page);
  await page.getByRole('button', {name: /^Pay ₹/}).click();
  await expect(page).toHaveURL(/\/orders\//);
}

/** The same, paid. Returns its order number. */
export async function payAsGuest(page: Page, buyer: Buyer): Promise<string> {
  await orderAsGuest(page, buyer);
  await page.getByRole('button', {name: 'Simulate success'}).click();
  await expect(page.getByRole('heading', {name: 'Thank you. Your order is confirmed.'})).toBeVisible();
  return /NVC-[A-Z0-9]{8}/.exec((await page.locator('main').textContent())!)![0];
}
