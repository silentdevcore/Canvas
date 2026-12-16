import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// PDF task demos of wave 2 (checklists/Try-PVADE-Alle-Produktbereiche.md, E3): e-invoice, redaction, signing,
// PDF/A and conversion show the real sample PDFs and PVADE check reports from the build. Synthetic data only;
// nothing is uploaded or sent anywhere.
const demo = 'http://127.0.0.1:5295/';
const pages = ['#try/einvoice', '#try/redact', '#try/sign', '#try/pdfa', '#try/convert'];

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
const report = (page: Page) => page.locator('[data-task-report]');
const noOverflow = (page: Page) => expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);

test('the start page links every PDF task demo and each one shows its PDF and report', async ({ page }) => {
  await open(page, '');
  for (const hash of pages) await expect(page.locator(`a[href="${hash}"]`).first()).toBeAttached();
  for (const hash of pages) {
    await page.goto(`${demo}${hash}`);
    await show(page, 'Result');
    await pdfReady(page);
    await expect(report(page).locator('li').first()).toBeVisible();
    await noOverflow(page);
  }
});

test('e-invoice: the label says the structure is checked and conformance is not evaluated', async ({ page }) => {
  await open(page, '#try/einvoice');
  await show(page, 'Result');
  await expect(page.getByText('Structure checked – conformance not evaluated').first()).toBeVisible();
  await expect(page.locator('.tw-pdf-file').first()).toHaveText('einvoice.facturx.pdf');
});

test('redact: the redacted PDF has no match for the customer name, the original has one', async ({ page }) => {
  await open(page, '#try/redact');
  await show(page, 'Result');
  await pdfReady(page);
  const matches = page.locator('[data-redact-matches]');
  await expect(matches).toContainText('Original: 1 match', { timeout: 20_000 });
  await expect(matches).toContainText('Redacted: 0 matches');
  await show(page, 'Input');
  await page.getByRole('radio', { name: /^Amounts/ }).check();
  await expect(page).toHaveURL(/#try\/redact\?o=amounts/);
});

test('sign: the changed copy is reported as invalid; the demo certificate is not trusted', async ({ page }) => {
  await open(page, '#try/sign');
  await show(page, 'Result');
  await expect(page.getByText('Signed with a demo certificate – not trusted').first()).toBeVisible();
  await page.goto(`${demo}#try/sign?o=changed`);
  await show(page, 'Result');
  await expect(report(page)).toContainText(/Invalid/);
});

test('PDF/A: the supplied file without output intent fails with PVADPDFTRUST313', async ({ page }) => {
  await open(page, '#try/pdfa?o=broken');
  await show(page, 'Result');
  await expect(report(page)).toContainText('Invalid');
  await expect(report(page)).toContainText('PVADPDFTRUST313');
});

test('convert: Markdown, Word and an image; the image is placed on a page without text recognition', async ({ page, request }) => {
  await open(page, '#try/convert');
  await show(page, 'Input');
  await page.getByRole('radio', { name: /project-brief\.docx/ }).check();
  await expect(page).toHaveURL(/#try\/convert\?o=docx/);
  await show(page, 'Result');
  await expect(page.locator('.tw-pdf-file').first()).toHaveText('project-brief.pdf');
  await show(page, 'Input');
  await page.getByRole('radio', { name: /quarterly-chart\.png/ }).check();
  await show(page, 'Result');
  await expect(report(page)).toContainText('No text in this PDF');
  for (const name of [/Download PDF/, /Source file/]) {
    const href = await page.getByRole('link', { name }).first().getAttribute('href');
    const response = await request.get(new URL(href!, demo).href);
    expect(response.status(), href!).toBe(200);
  }
});

test('no WCAG 2.1 A/AA violations on the PDF task demos', async ({ page }) => {
  await open(page, '');
  for (const hash of [...pages, '#try/convert?o=image', '#try/sign?o=changed']) {
    await page.goto(`${demo}${hash}`);
    await expect(page.locator('h1').first()).toBeVisible();
    await show(page, 'Result');
    await pdfReady(page);
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    expect(results.violations, `${hash}: ${results.violations.map((item) => `${item.id} (${item.nodes.length})`).join(', ')}`).toEqual([]);
  }
});
