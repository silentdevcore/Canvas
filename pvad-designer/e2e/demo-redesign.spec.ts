import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// Try PVADE start page (checklists/Try-PVADE-Redesign.md, step 6) with the shared header and footer (decision M of
// checklists/Docs-Demo-Redesign.md) and only public demos without internal project status (decision L).
const demo = 'http://127.0.0.1:5295/';
const titles = ['Create an invoice', 'Multi-page report', 'Check and fill a PDF', 'Create an e-invoice', 'Convert to PDF', 'Redact a PDF',
  'Sign a PDF', 'Make and check PDF/A', 'Spreadsheet import/export', 'Provider migration examples'];

async function open(page: Page, hash = '') {
  await page.goto(`${demo}${hash}`);
  await expect(page.locator('.co-header')).toBeVisible();
  await page.locator('[data-pvad-storage-notice]').getByRole('button', { name: 'Understood' }).click();
}
const noOverflow = (page: Page) => expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
const cards = (page: Page) => page.locator('[data-example-gallery] > .ts-card:visible');
const search = (page: Page) => page.getByRole('searchbox', { name: 'Search examples' });

test('shared header and footer, "Demos" current, approved logo, all legal pages linked', async ({ page }) => {
  await open(page);
  await expect(page).toHaveTitle('PVADE | Try PVADE');
  await expect(page.getByRole('link', { name: 'PVADE Company home' }).locator('img')).toHaveAttribute('src', /pvade-farbe-transparent|aria-label='PVADe'/);
  await expect(page.locator('#co-nav a[aria-current="page"]')).toHaveText('Demos');
  await expect(page.locator('.pvad-brand__mark')).toHaveCount(0);
  const footer = page.locator('footer.co-footer');
  for (const label of ['Terms', 'Privacy', 'Cookie & storage', 'Imprint', 'Consumer withdrawal', 'Data processing agreement', 'License'])
    await expect(footer.locator(`a:text-is("${label}")`)).toHaveAttribute('href', /127\.0\.0\.1:5292\//);
  await expect(page.locator('link[rel="icon"][type="image/svg+xml"]')).toHaveAttribute('href', '/brand/favicon.svg');
  await noOverflow(page);
});

test('start page: promise, three ways in, ten examples, "Coming next" without links, no internal status', async ({ page, request }) => {
  await open(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Pick an example, change the data and check the result.');
  await expect(page.getByText('Sample file · made with PVADE when this page was built')).toBeVisible();
  await expect(page.locator('.ts-path strong')).toHaveText(['See the result', 'Edit it yourself', 'Integrate it']);
  await expect(cards(page).locator('h3')).toHaveText(titles);
  await expect(cards(page).locator('.ts-mode')).toHaveText([...Array(8).fill('Interactive'), 'View example', 'View example']);
  for (const image of await cards(page).locator('img').evaluateAll((items) => items.map((item) => (item as HTMLImageElement).src)))
    expect((await request.get(image)).status(), image).toBe(200);
  const next = page.getByRole('region', { name: 'Coming next' });
  await expect(next.getByRole('listitem')).toHaveCount(5);
  await expect(next.getByRole('link')).toHaveCount(0);
  for (const hidden of ['File importer flow', 'Rich text / table report', 'Check an e-invoice', 'Status model', 'Demo status'])
    await expect(page.getByText(hidden, { exact: true })).toHaveCount(0);
  await expect(page.getByText(/planned/i)).toHaveCount(0);
  await noOverflow(page);
});

test('task filter and search narrow the examples and explain an empty result', async ({ page }) => {
  await open(page);
  const chips = page.getByRole('group', { name: 'Filter by task' });
  await expect(chips.getByRole('button')).toHaveText(['All 10', 'Create a PDF 4', 'Check a PDF 2', 'Secure a PDF 2', 'Compare a migration 1', 'Spreadsheet 1']);
  await chips.getByRole('button', { name: /Create a PDF/ }).click();
  await expect(chips.getByRole('button', { name: /Create a PDF/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(cards(page).locator('h3')).toHaveText(['Create an invoice', 'Multi-page report', 'Create an e-invoice', 'Convert to PDF']);
  await search(page).fill('arabic');
  await expect(cards(page).locator('h3')).toHaveText(['Create an invoice']);
  await search(page).fill('nothing like this');
  await expect(cards(page)).toHaveCount(0);
  await expect(page.getByText('No example matches this search.')).toBeVisible();
  await page.getByRole('button', { name: 'Show all examples' }).click();
  await expect(cards(page)).toHaveCount(10);
  await expect(search(page)).toBeFocused();
  await expect(chips.getByRole('button', { name: /^All/ })).toHaveAttribute('aria-pressed', 'true');
});

test('"Browse all examples" and "Integrate it" scroll within the page; the code package downloads', async ({ page, request }) => {
  await open(page);
  await page.getByRole('link', { name: 'Browse all examples' }).click();
  await expect(page).toHaveURL(/#examples$/);
  await expect(page.locator('#examples')).toBeFocused();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.getByRole('link', { name: /Integrate it/ }).click();
  await expect(page.locator('#developers')).toBeFocused();
  const files = page.getByRole('list', { name: 'Contents of the code package' });
  await expect(files.locator('code')).toHaveText(['Program.cs', 'PVAD.DemoSamples.csproj', 'README.md', 'input/*.json']);
  const href = await page.getByRole('link', { name: 'Download the code package' }).getAttribute('href');
  const response = await request.get(new URL(href!, demo).href);
  expect(response.status()).toBe(200);
  expect((await response.body()).subarray(0, 2).toString()).toBe('PK');
  await expect(page.getByRole('link', { name: /Read the integration guide/ })).toHaveAttribute('href', 'http://127.0.0.1:5296/#code-path');
  await expect(page.getByRole('link', { name: 'Start free trial' }).last()).toHaveAttribute('href', /\/register/);
});

test('old gallery links open the demo that replaced them; back returns to the page before', async ({ page }) => {
  const moved = {
    'booking-receipt': /#try\/invoice$/,
    'master-detail-report': /#try\/report\?d=grouped&s=short$/,
    'chart-report': /#try\/report\?d=chart&s=short$/,
    'pdf-viewer-annotations-forms': /#try\/viewer$/,
  };
  for (const [id, target] of Object.entries(moved)) {
    await page.goto(`${demo}#demo/${id}`);
    await expect(page).toHaveURL(target);
    await expect(page.locator('#tw-title')).toBeVisible();
  }
  await open(page);
  await page.evaluate(() => { window.location.hash = '#demo/booking-receipt'; });
  await expect(page).toHaveURL(/#try\/invoice$/);
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Pick an example, change the data and check the result.');
});

test('a "View example" page: tabs with arrow keys, working files and links, focus on its title', async ({ page, request }) => {
  await open(page);
  await page.getByRole('link', { name: 'View example: Spreadsheet import/export' }).click();
  await expect(page).toHaveURL(/#demo\/spreadsheet-import-export$/);
  await expect(page).toHaveTitle('Spreadsheet import/export | Try PVADE');
  await expect(page.locator('#tw-title')).toBeFocused();
  await expect(page.getByText(/not connected to the live runtime/)).toBeVisible();
  const tabs = page.getByRole('tablist', { name: 'Demo detail views' });
  await expect(page.getByRole('tabpanel', { name: 'Preview' }).getByRole('columnheader', { name: 'Revenue' })).toBeVisible();
  await tabs.getByRole('tab', { name: 'Preview' }).focus();
  await page.keyboard.press('End');
  await expect(tabs.getByRole('tab', { name: 'Data' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('tabpanel', { name: 'Data' })).toContainText('Illustrative demo descriptor');
  for (const name of ['input.json', 'output.json', 'source.js']) {
    const href = await page.getByRole('link', { name, exact: true }).getAttribute('href');
    expect((await request.get(new URL(href!, demo).href)).status(), name).toBe(200);
  }
  await page.goto(`${demo}#demo/provider-migration-examples`);
  await expect(page.getByRole('link', { name: 'Read the guide' })).toHaveAttribute('href', 'http://127.0.0.1:5296/#migration');
  await page.getByRole('link', { name: 'All examples' }).click();
  await expect(page.locator('#examples')).toBeFocused();
});

test('a planned demo or an unknown demo ends on the not-found page', async ({ page }) => {
  for (const id of ['file-importer-flow', 'does-not-exist']) {
    await page.goto(`${demo}#demo/${id}`);
    await expect(page.getByRole('heading', { name: 'Example not found' })).toBeVisible();
  }
});

test('phone: menu covers the page with focus kept in it; task chips scroll sideways without page overflow', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.use.isMobile, 'phone layout');
  await open(page);
  await noOverflow(page);
  await page.getByRole('button', { name: 'Menu' }).click();
  await expect(page.locator('#co-main')).toHaveAttribute('inert', '');
  await expect(page.locator('#co-nav a[aria-current="page"]')).toHaveText('Demos');
  await page.keyboard.press('Escape');
  await expect(page.locator('[inert]')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Menu' })).toBeFocused();
  const row = page.locator('.ts-chips');
  expect(await row.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true);
  await row.getByRole('button', { name: /Spreadsheet/ }).click();
  await expect(cards(page)).toHaveCount(1);
});

test('no WCAG 2.1 A/AA violations on the start page, a "View example" page and every demo (step 7)', async ({ page }) => {
  await open(page);
  for (const hash of ['', '#demo/spreadsheet-import-export', '#try/invoice', '#try/report?d=chart&s=long', '#try/viewer', '#demo/missing']) {
    await page.goto(`${demo}${hash}`);
    await expect(page.locator('h1').first()).toBeVisible();
    if (/report|viewer/.test(hash)) await expect(page.locator('.pdfViewer .page canvas').first()).toBeVisible({ timeout: 20_000 });
    if (hash.includes('viewer')) await expect(page.locator('.annotationLayer input').first()).toBeVisible();
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    expect(results.violations, `${hash || 'start'}: ${results.violations.map((item) => `${item.id} (${item.nodes.length})`).join(', ')}`).toEqual([]);
  }
});

test('without the sample manifest the demos still work and say where the code is (step 7)', async ({ page }) => {
  await page.route('**/examples/try/manifest.json', (route) => route.fulfill({ status: 404, body: '' }));
  await open(page, '#try/report');
  await expect(page.locator('.pdfViewer .page canvas').first()).toBeVisible({ timeout: 20_000 });
  if ((page.viewportSize()?.width ?? 1440) < 900) await page.getByRole('group', { name: 'Show' }).getByRole('button', { name: 'Guide' }).click();
  await page.getByRole('tab', { name: 'Code' }).click();
  await expect(page.getByRole('tabpanel')).toContainText('The code could not be loaded here.');
  await expect(page.getByRole('tabpanel').getByRole('link', { name: 'code package' })).toHaveAttribute('href', '/examples/try/pvade-demo-samples-code.zip');
});
