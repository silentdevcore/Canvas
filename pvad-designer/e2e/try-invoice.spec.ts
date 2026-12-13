import { expect, test, type Page } from '@playwright/test';

// Invoice workspace (checklists/Try-PVADE-Redesign.md, step 4): live preview, sample file from the engine,
// language switch with RTL, stress tests, share link, code and data. Synthetic data only; nothing is sent anywhere.
const demo = 'http://127.0.0.1:5295/';
// Clipboard permissions exist only in Chromium; other engines record what the page copies instead.
test.use({ permissions: async ({ browserName }, use) => use(browserName === 'chromium' ? ['clipboard-read', 'clipboard-write'] : []) });
test.beforeEach(async ({ page, browserName }) => {
  if (browserName === 'chromium') return;
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
      writeText: async (text: string) => { sessionStorage.setItem('pw-copied', text); },
      readText: async () => sessionStorage.getItem('pw-copied') ?? '',
    } });
  });
});

async function open(page: Page, hash = '#try/invoice') {
  await page.goto(`${demo}${hash}`);
  await expect(page.locator('.co-header')).toBeVisible();
  await page.locator('[data-pvad-storage-notice]').getByRole('button', { name: 'Understood' }).click();
}
const isPhone = (page: Page) => (page.viewportSize()?.width ?? 1440) < 900;
async function show(page: Page, view: 'Input' | 'Result' | 'Guide') {
  if (isPhone(page)) await page.getByRole('group', { name: 'Show' }).getByRole('button', { name: view }).click();
}
const preview = (page: Page) => page.getByRole('region', { name: /Live preview/ });
const noOverflow = (page: Page) => expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);

test('start page leads to the workspace; preview and sample file are labelled', async ({ page }) => {
  await open(page, '');
  await page.getByRole('link', { name: 'Try it: Create an invoice' }).click();
  await expect(page).toHaveURL(/#try\/invoice$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Create an invoice');
  await expect(page.locator('#tw-title')).toBeFocused();
  await expect(page).toHaveTitle('Create an invoice | Try PVADE');
  await show(page, 'Result');
  await expect(page.getByText('Live preview', { exact: true })).toBeVisible();
  await expect(page.getByText('Sample file', { exact: true })).toBeVisible();
  await expect(preview(page).getByRole('article')).toHaveCount(1);
  await expect(preview(page)).toContainText('Northwind Travel Desk');
  await expect(preview(page)).toContainText('1,756.44 EUR');
  await noOverflow(page);
});

test('sample PDF and code package are the real files from the build', async ({ page, request }) => {
  await open(page);
  await show(page, 'Result');
  for (const name of [/Download sample PDF/, /Code package/]) {
    const href = await page.getByRole('link', { name }).first().getAttribute('href');
    const response = await request.get(new URL(href!, demo).href);
    expect(response.status(), href!).toBe(200);
    const body = await response.body();
    expect(body.subarray(0, 4).toString('latin1'), href!).toBe(href!.endsWith('.pdf') ? '%PDF' : 'PK\u0003\u0004');
  }
});

test('typing updates the preview, totals and the code; the customer is required', async ({ page }) => {
  await open(page);
  await show(page, 'Input');
  await page.getByLabel('Customer').fill('Contoso Events');
  await page.getByLabel('Item 2 quantity').fill('10');
  await page.getByRole('button', { name: 'Add line item' }).click();
  await expect(page.getByLabel('Item 4 description')).toBeFocused();
  await page.getByLabel('Item 4 description').fill('Parking');
  await page.getByLabel('Item 4 unit price').fill('12.5');
  await show(page, 'Result');
  await expect(preview(page)).toContainText('Contoso Events');
  await expect(preview(page)).toContainText('Parking');
  // 840 + 10 × 19 + 180 + 12.50 = 1,222.50; VAT 19 % = 232.28; total 1,454.78
  await expect(preview(page)).toContainText('1,454.78 EUR');
  await show(page, 'Guide');
  await expect(page.locator('.tw-code')).toContainText('Name = "Contoso Events"');
  await expect(page.locator('[data-tw-progress] .is-done')).toHaveCount(2);
  await show(page, 'Input');
  await page.getByLabel('Customer').fill('');
  await expect(page.getByText('Enter a customer name.')).toBeVisible();
  await expect(page.getByLabel('Customer')).toHaveAttribute('aria-invalid', 'true');
});

test('Arabic switches the document to right to left; the sample file follows the language', async ({ page }) => {
  await open(page);
  await show(page, 'Input');
  await page.getByRole('group', { name: 'Document language' }).getByRole('button', { name: 'العربية' }).click();
  await expect(page.getByRole('button', { name: 'العربية' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'العربية' })).toBeFocused();
  await show(page, 'Result');
  const doc = preview(page).getByRole('article').first();
  await expect(doc).toHaveAttribute('dir', 'rtl');
  await expect(doc).toHaveAttribute('lang', 'ar');
  await expect(doc).toContainText('فاتورة');
  await expect(page.getByRole('link', { name: /Download sample PDF/ })).toHaveAttribute('href', '/examples/try/invoice.ar.pdf');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test('the date field explains the date format of the document language', async ({ page }) => {
  await open(page);
  await show(page, 'Input');
  const date = page.getByLabel('Date', { exact: true });
  await expect(date).toHaveAccessibleDescription('On the invoice: 13/07/2026');
  await page.getByRole('group', { name: 'Document language' }).getByRole('button', { name: 'Deutsch' }).click();
  await expect(date).toHaveAccessibleDescription('On the invoice: 13.07.2026');
  await date.fill('2026-12-24');
  await expect(date).toHaveAccessibleDescription('On the invoice: 24.12.2026');
  await date.fill('');
  await expect(date).toHaveAccessibleDescription('No date on the invoice');
});

test('stress tests: 150 items paginate with repeated headers; empty optional fields disappear', async ({ page }) => {
  await open(page);
  await show(page, 'Input');
  await page.getByLabel(/150 line items/).check();
  await page.getByLabel(/Empty optional fields/).check();
  await show(page, 'Result');
  const pages = preview(page).getByRole('article');
  await expect.poll(() => pages.count()).toBeGreaterThan(3);
  const count = await pages.count();
  await expect(pages.last()).toHaveAttribute('aria-label', `Page ${count} of ${count}`);
  await expect(pages.nth(1).locator('thead')).toHaveCount(1);
  await expect(page.locator('[data-page-count]')).toHaveText(`${count} pages`);
  await expect(preview(page)).not.toContainText('Due date');
  await noOverflow(page);
});

test('share link copies the inputs and restores them; a damaged link falls back with a notice', async ({ page }) => {
  await open(page);
  await show(page, 'Input');
  await page.getByLabel('Customer').fill('Shared Customer <b>');
  await page.getByRole('button', { name: 'Teal' }).click();
  await page.getByRole('button', { name: 'Copy share link' }).click();
  await expect(page.locator('[data-tw-status]')).toHaveText(/Share link copied/);
  const link = await page.evaluate(() => navigator.clipboard.readText());
  expect(link).toMatch(/#try\/invoice\?s=[\w-]+$/);
  await page.goto('about:blank');
  await page.goto(link);
  await show(page, 'Input');
  await expect(page.getByLabel('Customer')).toHaveValue('Shared Customer <b>');
  await expect(page.getByRole('button', { name: 'Teal' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('b:text-is("Shared Customer")')).toHaveCount(0);
  await page.goto(`${demo}#try/invoice?s=broken`);
  await expect(page.locator('[data-tw-status]')).toHaveText('This share link could not be read. You see the default example.');
  await show(page, 'Input');
  await expect(page.getByLabel('Customer')).toHaveValue('Northwind Travel Desk');
});

test('details tabs work with arrow keys; code languages, data download and limits', async ({ page }) => {
  await open(page);
  await show(page, 'Guide');
  const tabs = page.getByRole('tablist', { name: 'Details' });
  await tabs.getByRole('tab', { name: 'Code' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(tabs.getByRole('tab', { name: 'Data' })).toBeFocused();
  await expect(tabs.getByRole('tab', { name: 'Data' })).toHaveAttribute('aria-selected', 'true');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download invoice.en.json' }).click();
  expect((await download).suggestedFilename()).toBe('invoice.en.json');
  await tabs.getByRole('tab', { name: 'Data' }).focus();
  await page.keyboard.press('End');
  await expect(tabs.getByRole('tab', { name: 'Limits' })).toBeFocused();
  await expect(page.getByRole('tabpanel')).toContainText('are copied as a single character');
  await expect(page.getByRole('tabpanel')).toContainText(/SHA-256 [0-9a-f]{64}/);
  await tabs.getByRole('tab', { name: 'Code' }).click();
  await page.getByRole('button', { name: 'curl' }).click();
  await expect(page.locator('.tw-code')).toContainText('[API ENDPOINT]');
  await page.getByRole('button', { name: 'Copy code' }).click();
  await expect(page.locator('[data-tw-status]')).toHaveText('Code copied.');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('curl -X POST');
});

test('zoom and reset', async ({ page }) => {
  await open(page);
  await show(page, 'Input');
  await page.getByLabel('Customer').fill('Changed');
  await show(page, 'Result');
  const width = () => preview(page).getByRole('article').first().evaluate((element) => element.getBoundingClientRect().width);
  const before = await width();
  await page.getByRole('button', { name: 'Zoom in' }).click();
  await expect(page.locator('.tw-zoom')).toHaveText('125%');
  expect(await width()).toBeGreaterThan(before);
  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(page.locator('[data-tw-status]')).toHaveText('The example is back to its default data.');
  await show(page, 'Input');
  await expect(page.getByLabel('Customer')).toHaveValue('Northwind Travel Desk');
});

test('phone: one pane at a time, switched with the view buttons', async ({ page }) => {
  test.skip(!isPhone(page), 'phone layout only');
  await open(page);
  await expect(page.getByLabel('Customer')).toBeVisible();
  await expect(preview(page)).toBeHidden();
  await show(page, 'Result');
  await expect(preview(page)).toBeVisible();
  await expect(page.getByLabel('Customer')).toBeHidden();
  await noOverflow(page);
});
