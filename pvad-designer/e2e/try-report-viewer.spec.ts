import { expect, test, type Page } from '@playwright/test';

// Report and viewer demos (checklists/Try-PVADE-Redesign.md, step 5): real sample PDFs shown with pdf.js,
// search, page navigation and form filling in the browser. Synthetic data only; nothing is sent anywhere.
const demo = 'http://127.0.0.1:5295/';

async function open(page: Page, hash: string) {
  await page.goto(`${demo}${hash}`);
  await expect(page.locator('.co-header')).toBeVisible();
  await page.locator('[data-pvad-storage-notice]').getByRole('button', { name: 'Understood' }).click();
}
const isPhone = (page: Page) => (page.viewportSize()?.width ?? 1440) < 900;
async function show(page: Page, view: 'Input' | 'Result' | 'Guide') {
  if (isPhone(page)) await page.getByRole('group', { name: 'Show' }).getByRole('button', { name: view }).click();
}
const pdfReady = (page: Page) => expect(page.locator('.pdfViewer .page canvas').first()).toBeVisible({ timeout: 20_000 });
const noOverflow = (page: Page) => expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);

test('the old master-detail link opens the report demo with the grouped dataset', async ({ page }) => {
  await open(page, '#demo/master-detail-report');
  await expect(page).toHaveURL(/#try\/report\?d=grouped&s=short$/);
  await expect(page).toHaveTitle('Multi-page report | Try PVADE');
  await pdfReady(page);
  await expect(page.locator('.tw-pdf-file')).toHaveText('report.grouped.short.pdf');
  await expect(page.getByText('Sample file', { exact: true })).toBeVisible();
  await noOverflow(page);
});

test('report: size and dataset change the PDF and the address; paging and search work', async ({ page }) => {
  await open(page, '#try/report');
  await pdfReady(page);
  await show(page, 'Input');
  await page.getByRole('radio', { name: /^Long/ }).check();
  await expect(page).toHaveURL(/#try\/report\?d=orders&s=long$/);
  await show(page, 'Result');
  await expect(page.locator('.tw-pdf-file')).toHaveText('report.orders.long.pdf');
  await pdfReady(page);
  await expect(page.locator('[data-pdf-pages]')).toHaveText(/^of (\d{2,})$/);
  await page.getByRole('button', { name: 'Next page' }).click();
  await expect(page.locator('[data-pdf-page-input]')).toHaveValue('2');
  await expect(page.getByRole('button', { name: 'Previous page' })).toBeEnabled();
  await page.getByRole('searchbox', { name: 'Search in the PDF' }).fill('SO-10250');
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-pdf-matches]')).toHaveText(/^1 of \d+$/);
  await show(page, 'Input');
  await page.getByRole('radio', { name: /^Chart and summary/ }).check();
  await expect(page).toHaveURL(/#try\/report\?d=chart&s=long$/);
  await expect(page.locator('[data-report-checks]')).toContainText('Bar lengths follow the totals');
  await show(page, 'Guide');
  await page.getByRole('tab', { name: 'Code' }).click();
  await expect(page.locator('.tw-code')).toContainText('public static PdfDocument Report(');
});

test('viewer: filling the form updates the data and the saved PDF carries the values', async ({ page }) => {
  await open(page, '#try/viewer');
  await pdfReady(page);
  // The labels come from the PDF (/TU), so screen readers announce the same text as the page shows.
  const name = page.getByRole('textbox', { name: 'Your name' });
  await expect(name).toBeVisible();
  await name.fill('Ada Example');
  await page.getByRole('checkbox', { name: 'Urgent (needed within 5 working days)' }).check();
  await show(page, 'Input');
  const fields = page.locator('[data-viewer-fields]');
  await expect(fields).toContainText('Ada Example');
  await expect(fields.locator('div', { hasText: 'urgent' })).toContainText('Ticked');
  const download = page.waitForEvent('download');
  await fields.getByRole('button', { name: 'Download filled PDF' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe('equipment-request-filled.pdf');
  const path = await file.path();
  const bytes = (await import('node:fs')).readFileSync(path!);
  expect(bytes.subarray(0, 5).toString('latin1')).toBe('%PDF-');
  expect(bytes.toString('latin1')).toContain('Ada Example');
  await expect(page.locator('[data-tw-status]')).toHaveText('Filled PDF saved by your browser.');
});

test('viewer: search highlights a match; other files have no form fields', async ({ page }) => {
  await open(page, '#try/viewer');
  await pdfReady(page);
  await show(page, 'Result');
  await page.getByRole('searchbox', { name: 'Search in the PDF' }).fill('request');
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-pdf-matches]')).toHaveText(/^\d+ of \d+$/);
  await show(page, 'Input');
  await page.getByRole('radio', { name: /^Invoice \(German\)/ }).check();
  await expect(page).toHaveURL(/#try\/viewer\?f=invoice$/);
  await expect(page.locator('[data-viewer-fields]')).toContainText('This file has no form fields');
  await show(page, 'Result');
  await expect(page.locator('.tw-pdf-file')).toHaveText('invoice.de.pdf');
  await pdfReady(page);
});

test('a PDF that cannot be loaded shows a download instead of an empty viewer', async ({ page }) => {
  await page.route('**/examples/try/form.pdf', (route) => route.fulfill({ status: 404, body: 'missing' }));
  await open(page, '#try/viewer');
  await show(page, 'Result');
  await expect(page.locator('[data-pdf-fallback]')).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('[data-pdf-fallback]').getByRole('link', { name: 'Download the PDF' })).toHaveAttribute('href', '/examples/try/form.pdf');
});

test('phone: the viewer fits the screen and the view buttons switch panes', async ({ page }) => {
  test.skip(!isPhone(page), 'phone layout only');
  await open(page, '#try/report');
  await pdfReady(page);
  await expect(page.getByRole('group', { name: 'Show' }).getByRole('button', { name: 'Result' })).toHaveAttribute('aria-pressed', 'true');
  await show(page, 'Input');
  await expect(page.getByRole('radio', { name: /^Grouped by region/ })).toBeVisible();
  await noOverflow(page);
  // A PDF that loads while its pane is hidden still fits the width once the pane is shown (was "-5%" in WebKit).
  await page.getByRole('radio', { name: /^Long/ }).check();
  await show(page, 'Result');
  await pdfReady(page);
  await expect(page.locator('[data-pdf-scale]')).toHaveText(/^[1-9]\d{1,2}%$/);
});
