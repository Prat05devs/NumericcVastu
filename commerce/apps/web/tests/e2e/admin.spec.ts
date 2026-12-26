import {expect, test, type Browser, type BrowserContext, type Page} from '@playwright/test';
import {utils, write} from '@e965/xlsx';
import {addToCart, fillAddress, payAsGuest, type Buyer} from './shop';
import {totp} from './totp';

const EMAIL = 'owner-e2e@example.test';
const PASSWORD = 'e2e owner passphrase 2026';
let session: Awaited<ReturnType<BrowserContext['cookies']>> = [];

/** The first test signs in; the others carry on in the same session, as sign-ins are limited per minute. */
async function openBackOffice(page: Page) {
  await page.context().addCookies(session);
  await page.goto('/admin');
  await expect(page.getByRole('heading', {name: 'Overview'})).toBeVisible();
}

/** Buys one item in a browser of the buyer's own. */
async function buyAsGuest(browser: Browser, buyer: Buyer) {
  const shopper = await (await browser.newContext()).newPage();
  await addToCart(shopper, '/products/demo-shree-yantra-copper');
  await shopper.goto('/checkout');
  return {shopper, code: await payAsGuest(shopper, buyer)};
}

test.describe.configure({mode: 'serial'});

test('the owner signs in and sets up two-step sign-in, then signs in with a code', async ({page}) => {
  const enter = async () => {
    await page.goto('/admin');
    await page.getByLabel('Email').fill(EMAIL);
    await page.getByLabel('Password').fill(PASSWORD);
    await page.getByRole('button', {name: 'Sign in'}).click();
  };
  await enter();
  await expect(page.getByText('Set up two-step sign-in')).toBeVisible();
  await page.getByRole('button', {name: 'Start setup'}).click();
  const secret = (await page.getByLabel('Setup key').textContent())!.replace(/\s/g, '');
  await page.getByLabel('6-digit code').fill(totp(secret));
  await page.getByRole('button', {name: 'Confirm'}).click();
  await expect(page.getByRole('heading', {name: 'Overview'})).toBeVisible();
  await expect(page.getByText(/shop’s payments are in mock mode/)).toBeVisible();

  await page.context().clearCookies();
  await enter();
  await page.getByLabel('Authenticator code').fill(totp(secret));
  await page.getByRole('button', {name: /sign in/i}).first().click();
  await expect(page.getByRole('heading', {name: 'Overview'})).toBeVisible();
  session = await page.context().cookies();
});

test('imported products are published when complete, and kept as drafts when not', async ({page}) => {
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
  const bracelet = (slug: string, title: string, attributes: Record<string, string>) => ({
    category: 'crystals', slug, title, shortDescription: 'Imported by a test.', body: 'A bracelet imported by a test, with a long enough description.',
    attributes: {crystal_mineral: 'Amethyst', product_form: 'Bracelet', ...attributes},
    variants: [8, 10].map((mm) => ({sku: `${slug}-${mm}-MM`.toUpperCase(), title: `${mm} mm`, options: {size: `${mm} mm`}, pricePaise: mm === 8 ? '79900' : '129900', weightGrams: 30, attributes: {bead_size_mm: mm}})),
    photos: [{file: `${slug}.png`, alt: `${title}, 8 mm`, sku: `${slug}-8-MM`.toUpperCase()}],
  });
  const products = [bracelet('e2e-imported-bracelet', 'E2E Imported Bracelet', {natural_status: 'Natural'}), bracelet('e2e-unfinished-bracelet', 'E2E Unfinished Bracelet', {})];
  await openBackOffice(page);
  const runImport = async () => {
    await page.goto('/admin/products/import');
    await page.getByLabel('Products file').setInputFiles({name: 'products.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({products}))});
    await expect(page.getByText('Products: 2. Sizes: 4. Photos still to choose: 2.')).toBeVisible();
    await page.getByLabel('Photos (select them all)').setInputFiles(products.map((p) => ({name: `${p.slug}.png`, mimeType: 'image/png', buffer: png})));
    const publish = page.getByLabel(/Publish every product that is complete/);
    await expect(publish).toBeDisabled(); // until stock and returns are decided
    await page.getByLabel('Pieces to sell, for each size').fill('5');
    await page.getByLabel('Can buyers return these?').selectOption({label: 'No'});
    await publish.check();
    const add = page.getByRole('button', {name: 'Add and publish'});
    await expect(add).toBeDisabled(); // until the photos are confirmed as ours or the supplier's
    await page.getByLabel(/These photos are ours/).check();
    await add.click();
  };

  await runImport();
  await expect(page.getByText('Published: 1. To look at: 1.')).toBeVisible();
  await expect(page.getByRole('cell', {name: /Kept as a draft: Required details missing: Natural \/ treated/})).toBeVisible();
  await runImport();
  await expect(page.getByRole('cell', {name: 'Already in the shop, left as it is'})).toHaveCount(2);

  await page.goto('/admin/products?');
  await page.getByLabel('Search').fill('e2e-imported');
  await page.getByRole('link', {name: 'E2E Imported Bracelet'}).click();
  await expect(page.locator('.badge').first()).toHaveText('Published');
  await expect(page.getByRole('img', {name: 'E2E Imported Bracelet, 8 mm'})).toBeVisible();
  await page.goto('/products/e2e-imported-bracelet');
  await expect(page.getByRole('heading', {name: 'E2E Imported Bracelet'})).toBeVisible();
});

test('a publish is blocked until the product is complete', async ({page}) => {
  await openBackOffice(page);
  await page.getByRole('link', {name: 'Products'}).click();
  await page.getByRole('link', {name: 'New product'}).click();
  await page.getByLabel('Category').selectOption({label: 'Yantras'});
  await page.getByLabel('Title').fill('E2E Kuber Yantra');
  await page.getByRole('button', {name: 'Create draft'}).click();
  await expect(page.getByRole('heading', {name: 'Publish checklist'})).toBeVisible();
  await expect(page.getByRole('button', {name: 'Publish'})).toBeDisabled();
  await expect(page.getByText('✗ At least one original photo confirmed as authorised, with alt text')).toBeVisible();
});

test('delivery options and couriers are set on the settings page', async ({page}) => {
  await openBackOffice(page);
  await page.getByRole('link', {name: 'Settings'}).click();
  const delivery = page.locator('details').filter({has: page.locator('summary', {hasText: /^Delivery/})});
  await delivery.evaluate((el) => { (el as HTMLDetailsElement).open = true; });
  // The shop starts with one option, delivery included in the price; this adds a paid one beside it.
  await expect(delivery.getByLabel('Id (e.g. standard)')).toHaveValue('standard');
  await delivery.getByRole('button', {name: 'Add option'}).click();
  await delivery.getByLabel('Id (e.g. standard)').last().fill('express');
  await delivery.getByLabel('Label', {exact: true}).last().fill('Express delivery');
  await delivery.getByLabel('Fee (₹)').last().fill('99');
  await delivery.getByLabel('Fee (₹)').last().blur();
  await delivery.getByLabel('Active').last().check();
  await delivery.getByRole('button', {name: 'Add courier'}).click();
  await delivery.getByLabel('Id', {exact: true}).fill('e2e-courier');
  await delivery.getByLabel('Name', {exact: true}).fill('E2E Courier');
  await delivery.getByLabel('Tracking URL').fill('https://track.example.test/{tracking}');
  await delivery.getByRole('button', {name: 'Save'}).click();
  await expect(delivery.getByText('Saved.')).toBeVisible();
});

test('the order desk ships a paid order and the customer sees the scans', async ({page, browser}) => {
  const {shopper, code} = await buyAsGuest(browser, {email: 'e2e-desk@example.test', name: 'Desk Buyer', phone: '9876543211'});

  await openBackOffice(page);
  await page.getByRole('navigation', {name: 'Back office'}).getByRole('link', {name: /^Shop orders/}).first().click();
  await page.getByRole('link', {name: code}).click();
  await page.getByLabel('Courier').fill('e2e-courier');
  await page.getByLabel('Tracking number').fill('E2ETRACK001');
  await page.getByRole('button', {name: 'Mark shipped'}).click();
  await expect(page.getByText('e2e-courier · E2ETRACK001')).toBeVisible();
  await page.getByRole('button', {name: 'Out for delivery'}).click();
  await page.getByRole('button', {name: 'Delivered'}).click();
  await expect(page.locator('.badge').first()).toHaveText('Delivered');

  await shopper.reload();
  await expect(shopper.getByRole('link', {name: 'Track on e2e-courier'})).toHaveAttribute('href', 'https://track.example.test/E2ETRACK001');
  await expect(shopper.getByRole('heading', {name: 'How was the delivery?'})).toBeVisible();
  await shopper.getByRole('button', {name: '5 out of 5'}).click();
  await shopper.getByRole('button', {name: 'Send feedback'}).click();
  await expect(shopper.getByText(/Your feedback helps us/)).toBeVisible();

  await page.getByRole('link', {name: 'Delivery feedback'}).click();
  await expect(page.getByText(/5★/).first()).toBeVisible();
});

test('the supplier’s Excel sheet sends every buyer a tracking ID', async ({page, browser}) => {
  const {shopper, code} = await buyAsGuest(browser, {email: 'e2e-sheet@example.test', name: 'Sheet Buyer', phone: '9876543212'});
  const sheet = utils.book_new();
  utils.book_append_sheet(sheet, utils.aoa_to_sheet([['Dispatch list, 25 December'], ['Customer Name', 'Mobile No.', 'AWB / Tracking ID'], ['Sheet Buyer', 9876543212, 12345678901234], ['A Stranger', 9000000001, 999]]));

  await openBackOffice(page);
  await page.getByRole('navigation', {name: 'Back office'}).getByRole('link', {name: /^Shop orders/}).first().click();
  await page.getByRole('link', {name: 'Send tracking IDs'}).click();
  await page.getByLabel('Tracking sheet').setInputFiles({name: 'tracking.xls', mimeType: 'application/vnd.ms-excel', buffer: write(sheet, {type: 'buffer', bookType: 'biff8'}) as Buffer});
  const mine = page.getByRole('row').filter({hasText: 'Sheet Buyer'});
  await expect(mine).toContainText(code);
  await expect(mine).toContainText('12345678901234'); // Excel keeps it as a number; no digit may change
  await expect(page.getByRole('row').filter({hasText: 'A Stranger'})).toContainText('No paid order is waiting for this phone number');
  const send = page.getByRole('button', {name: 'Email 1 buyer'});
  await expect(send).toBeDisabled(); // the sheet names no courier
  await page.getByLabel(/^Courier, for rows/).selectOption('Delhivery');
  await send.click();
  await expect(mine).toContainText('Sent');

  await shopper.reload();
  await expect(shopper.getByText('12345678901234').first()).toBeVisible();
  await expect(shopper.getByRole('link', {name: 'Track on Delhivery'})).toHaveAttribute('href', 'https://www.delhivery.com/track-v2/package/12345678901234');
});

test('a watch request becomes a quotation the customer accepts, with an address, and pays', async ({page, browser}) => {
  const shopper = await (await browser.newContext()).newPage();
  await shopper.goto('/custom-wristwatch');
  await shopper.getByLabel('Full name').fill('Watch Buyer');
  await shopper.getByLabel('Date of birth').fill('1990-05-14');
  await shopper.getByLabel('WhatsApp number').fill('+91 98765 43213');
  await shopper.getByLabel('Email').fill('e2e-watch@example.test');
  await shopper.getByLabel('Look you like').fill('Green dial');
  await shopper.getByLabel(/Who is it for/).fill('A gift for my father.');
  await shopper.getByRole('checkbox', {name: /prepare my quotation/}).check();
  await shopper.getByRole('button', {name: 'Ask for my quotation'}).click();
  await expect(shopper.getByRole('heading', {name: 'We have your request'})).toBeVisible();
  const reference = /NVW-[A-Z0-9]{8}/.exec((await shopper.locator('main').textContent())!)![0];
  await shopper.getByRole('link', {name: 'See my request'}).click();
  await expect(shopper.getByText('We have your request and will read it soon.')).toBeVisible();

  await openBackOffice(page);
  await page.goto('/admin/requests');
  await page.getByRole('link', {name: reference}).click();
  await page.getByRole('button', {name: 'Reviewing'}).click();
  await page.getByLabel('Description').fill('Green dial watch');
  await page.getByLabel('Unit price (₹)').fill('14500');
  await page.getByRole('button', {name: 'Send quotation'}).click();
  await expect(page.getByText(/Quotation v1/)).toBeVisible();

  await shopper.reload();
  await fillAddress(shopper);
  await shopper.getByRole('button', {name: 'Accept and pay ₹14,500'}).click();
  await expect(shopper).toHaveURL(/\/orders\//);
  await shopper.getByRole('button', {name: 'Simulate success'}).click();
  await expect(shopper.getByRole('heading', {name: 'Thank you. Your order is confirmed.'})).toBeVisible();
  await expect(shopper.getByText('Being made')).toBeVisible();
  await expect(shopper.getByText(/7 Test House, Test Lane/)).toBeVisible();
});
