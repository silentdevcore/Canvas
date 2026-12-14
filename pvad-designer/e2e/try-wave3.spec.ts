import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// Wave 3 of Try PVADE (checklists/Try-PVADE-Alle-Produktbereiche.md, E5-2): spreadsheet results, code and report
// migration, PDF import and the Designer handoff. Every file was made when the site was built; synthetic data only,
// nothing is uploaded or sent anywhere.
const demo = 'http://127.0.0.1:5295/';
const pages = ['#try/spreadsheet', '#try/migrate-code', '#try/migrate-report', '#try/import', '#try/designer'];

async function open(page: Page, hash: string) {
  await page.goto(`${demo}${hash}`);
  await expect(page.locator('.co-header')).toBeVisible();
  await page.locator('[data-pvad-storage-notice]').getByRole('button', { name: 'Understood' }).click();
}
const isPhone = (page: Page) => (page.viewportSize()?.width ?? 1440) < 900;
async function show(page: Page, view: 'Input' | 'Result' | 'Guide') {
  if (isPhone(page)) await page.locator('.tw-mobile-switch, [role="group"][aria-label="Show"]').getByRole('button', { name: view, exact: true }).first().click();
}
const view = (page: Page, name: string) => page.locator('.tw-task-view').getByRole('button', { name, exact: true }).click();
const pdfReady = (page: Page) => expect(page.locator('.pdfViewer .page canvas').first()).toBeVisible({ timeout: 20_000 });
const report = (page: Page) => page.locator('[data-task-report]');
const noOverflow = (page: Page) => expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
async function fileOk(page: Page, request: import('@playwright/test').APIRequestContext, name: RegExp) {
  const href = await page.getByRole('link', { name }).first().getAttribute('href');
  expect((await request.get(new URL(href!, demo).href)).status(), String(name)).toBe(200);
}

test('the start page links every wave 3 demo and each one shows its label and report without overflow', async ({ page }) => {
  await open(page, '');
  for (const hash of pages) await expect(page.locator(`a[href="${hash}"]`).first()).toBeAttached();
  for (const hash of pages) {
    await page.goto(`${demo}${hash}`);
    await expect(page.locator('#tw-title')).toBeVisible();
    await show(page, 'Result');
    await expect(report(page).locator('li').first()).toBeVisible();
    await noOverflow(page);
  }
});

test('spreadsheet: the sheet shows formulas or values, the PDF and image open, the XLSX downloads (E5-2-2, E5-2-3)', async ({ page, request }) => {
  await open(page, '#try/spreadsheet');
  await show(page, 'Result');
  const sheet = page.getByRole('region', { name: /^Sheet / });
  await expect(sheet.locator('td.tw-sheet__formula code').first()).toContainText('=SUM(');
  await show(page, 'Input');
  await page.getByRole('checkbox', { name: 'Show formulas' }).uncheck();
  await show(page, 'Result');
  await expect(sheet.locator('td.tw-sheet__formula code')).toHaveCount(0);
  await expect(sheet.locator('td.tw-sheet__formula').first()).not.toHaveText('');
  await view(page, 'PDF');
  await pdfReady(page);
  await view(page, 'Image');
  await expect(page.locator('img.tw-stage-image')).toBeVisible();
  await fileOk(page, request, /Download XLSX/);
  await noOverflow(page);
});

test('spreadsheet: the price list shows two decimals and thousands separators (W18)', async ({ page }) => {
  await open(page, '#try/spreadsheet');
  await show(page, 'Input');
  await page.getByRole('radio', { name: /Price list with VAT/ }).check();
  await page.getByRole('checkbox', { name: 'Show formulas' }).uncheck();
  await show(page, 'Result');
  const sheet = page.getByRole('region', { name: 'Sheet Prices' });
  await expect(sheet.getByRole('cell', { name: '2,068.22' })).toBeVisible();
  await expect(report(page)).toContainText('Gross 2,068.22');
  await expect(page).toHaveURL(/o=price-list/);
  await noOverflow(page);
});

test('spreadsheet: the long order list runs over four PDF pages with the header on each (W19)', async ({ page }) => {
  await open(page, '#try/spreadsheet?o=order-lines');
  await show(page, 'Result');
  await expect(page.getByText('Rows 1–30 of 122. The PDF shows every row.')).toBeVisible();
  await expect(report(page)).toContainText('122 rows on 4 PDF pages');
  await expect(report(page)).toContainText('Amount 6,327.00');
  await view(page, 'PDF');
  await pdfReady(page);
  await expect.poll(() => page.locator('.pdfViewer .page').count()).toBe(4);
  await noOverflow(page);
});

test('code migration: label, before/after views, warnings first and the Aspose.Cells example (E5-2-4)', async ({ page, request }) => {
  await open(page, '#try/migrate-code');
  await show(page, 'Result');
  await expect(page.getByText('PVADE migration report – review the code before use').first()).toBeVisible();
  await expect(page.locator('.tw-compare figure')).toHaveCount(2);
  await view(page, 'After');
  await expect(page.locator('.tw-compare figure')).toHaveCount(1);
  await expect(page.locator('.tw-compare figcaption')).toContainText('After');
  await expect(report(page).locator('li').first()).toContainText(/messages/);
  await show(page, 'Input');
  await page.getByRole('radio', { name: /Aspose\.Cells/ }).check();
  await show(page, 'Result');
  await expect(page.locator('.tw-compare figcaption')).toContainText('Spreadsheet');
  await fileOk(page, request, /Download converted code/);
});

test('report migration: label, the PDF with placeholders and the source file (E5-2-5)', async ({ page, request }) => {
  await open(page, '#try/migrate-report');
  await show(page, 'Result');
  await expect(page.getByText('Layout migrated – data fields become placeholders').first()).toBeVisible();
  await pdfReady(page);
  await view(page, 'Source');
  await expect(page.locator('.tw-custom-stage')).toContainText('jasperReport');
  await fileOk(page, request, /Download design/);
});

test('PDF import: label, detected boxes on the original, re-rendered page and side by side (E5-2-6)', async ({ page, request }) => {
  await open(page, '#try/import');
  await show(page, 'Result');
  await expect(page.getByText('Recognition preview – text boxes can be too narrow').first()).toBeVisible();
  await pdfReady(page);
  await expect.poll(() => page.locator('.tw-pdf-outline--text').count()).toBeGreaterThan(10);
  await view(page, 'Re-rendered');
  await pdfReady(page);
  await expect(page.locator('.tw-pdf-outline')).toHaveCount(0);
  await view(page, 'Side by side');
  await expect(page.locator('.tw-side img')).toHaveCount(2);
  await expect(page.locator('.tw-side .tw-box').first()).toBeAttached();
  await fileOk(page, request, /Download design/);
  await noOverflow(page);
});

test('Designer: the template downloads, the Designer opens in a new tab and the trial link is there (E5-2-7)', async ({ page, request }) => {
  await open(page, '#try/designer');
  await show(page, 'Input');
  await expect(page.getByRole('heading', { name: 'From here to the Designer' })).toBeVisible();
  const designer = page.getByRole('link', { name: 'Open the Designer' });
  await expect(designer).toHaveAttribute('target', '_blank');
  await expect(designer).toHaveAttribute('rel', /noopener/);
  await expect(page.getByRole('link', { name: /free trial/i }).first()).toHaveAttribute('href', /\/register/);
  await show(page, 'Result');
  const href = await page.getByRole('link', { name: /Download template/ }).first().getAttribute('href');
  const body = await (await request.get(new URL(href!, demo).href)).body();
  expect(body.subarray(0, 2).toString()).toBe('PK');
});

test('no WCAG 2.1 A/AA violations on the wave 3 demos', async ({ page }) => {
  await open(page, '');
  for (const hash of pages) {
    await page.goto(`${demo}${hash}`);
    await expect(page.locator('#tw-title')).toBeVisible();
    await expect(report(page).locator('li').first()).toBeAttached();
    if (/migrate-report|import|designer/.test(hash)) await pdfReady(page);
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    expect(results.violations, `${hash}: ${results.violations.map((item) => `${item.id} (${item.nodes.length})`).join(', ')}`).toEqual([]);
  }
});

test('dark mode: the PDF search and other fields stay light with dark text', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await open(page, '#try/import');
  await show(page, 'Result');
  await pdfReady(page);
  const colours = await page.locator('#tw-pdf-query').evaluate((element) => {
    const style = getComputedStyle(element);
    return [style.colorScheme, style.backgroundColor, style.color];
  });
  expect(colours).toEqual(['light', 'rgb(255, 255, 255)', 'rgb(15, 23, 42)']);
});
