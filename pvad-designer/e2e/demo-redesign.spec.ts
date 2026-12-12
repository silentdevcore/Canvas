import { expect, test, type Page } from '@playwright/test';

// Demo gallery redesign (checklists/Docs-Demo-Redesign.md, step 2): shared header and footer (decision M),
// only ready and preview demos without internal project status (decision L).
const demo = 'http://127.0.0.1:5295/';
const publicTitles = ['Invoice / Booking Receipt', 'Master-detail report', 'Chart report', 'PDF viewer annotations/forms',
  'Spreadsheet import/export', 'Provider migration examples'];

async function open(page: Page, hash = '') {
  await page.goto(`${demo}${hash}`);
  await expect(page.locator('.co-header')).toBeVisible();
  await page.locator('[data-pvad-storage-notice]').getByRole('button', { name: 'Understood' }).click();
}
const noOverflow = (page: Page) => expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
const cards = (page: Page) => page.locator('[data-demo-gallery] > .dm-card:visible');

test('shared header and footer, "Demos" current, approved logo, all legal pages linked', async ({ page }) => {
  await open(page);
  await expect(page.getByRole('link', { name: 'PVADE Company home' }).locator('img')).toHaveAttribute('src', /pvade-farbe-transparent|aria-label='PVADe'/);
  await expect(page.locator('#co-nav a[aria-current="page"]')).toHaveText('Demos');
  await expect(page.locator('.pvad-brand__mark')).toHaveCount(0);
  const footer = page.locator('footer.co-footer');
  for (const label of ['Terms', 'Privacy', 'Cookie & storage', 'Imprint', 'Consumer withdrawal', 'Data processing agreement', 'License'])
    await expect(footer.locator(`a:text-is("${label}")`)).toHaveAttribute('href', /127\.0\.0\.1:5292\//);
  await expect(page.locator('link[rel="icon"][type="image/svg+xml"]')).toHaveAttribute('href', '/brand/favicon.svg');
  await noOverflow(page);
});

test('gallery lists only public demos and no internal project status', async ({ page }) => {
  await open(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Explore document automation workflows in action.');
  await expect(cards(page).locator('h3')).toHaveText(publicTitles);
  for (const hidden of ['File importer flow', 'Rich text / table report', 'Status model', 'Source context', 'Demo status'])
    await expect(page.getByText(hidden, { exact: true })).toHaveCount(0);
  await expect(page.getByText(/planned/i)).toHaveCount(0);
  await expect(page.getByText('Ready', { exact: true })).toHaveCount(2); // card and selected demo
  await noOverflow(page);
});

test('filters and search narrow the gallery and explain an empty result', async ({ page }) => {
  await open(page);
  const filters = page.getByRole('group', { name: 'Filter by product' });
  await expect(filters.getByRole('button')).toHaveText(['All', 'PDF documents', 'Spreadsheets', 'PDF Viewer', 'Designer', 'Migration']);
  await filters.getByRole('button', { name: 'Migration' }).click();
  await expect(filters.getByRole('button', { name: 'Migration' })).toHaveAttribute('aria-pressed', 'true');
  await expect(cards(page).locator('h3')).toHaveText(['Master-detail report', 'Provider migration examples']);
  await filters.getByRole('button', { name: 'All' }).click();
  await page.getByRole('searchbox', { name: 'Search demos' }).fill('spreadsheet');
  await expect(cards(page).locator('h3')).toHaveText(['Spreadsheet import/export']);
  await page.getByRole('searchbox', { name: 'Search demos' }).fill('nothing like this');
  await expect(cards(page)).toHaveCount(0);
  await expect(page.getByText('No demo matches this filter.')).toBeVisible();
});

test('choosing a demo keeps the filter, shows it as selected demo and moves focus to its title', async ({ page }) => {
  await open(page);
  await page.getByRole('group', { name: 'Filter by product' }).getByRole('button', { name: 'Spreadsheets' }).click();
  await page.getByRole('link', { name: 'Open demo: Spreadsheet import/export' }).click();
  await expect(page).toHaveURL(/#demo\/spreadsheet-import-export$/);
  const title = page.locator('#dm-detail-title');
  await expect(title).toHaveText('Spreadsheet import/export');
  await expect(title).toBeFocused();
  await expect(page.locator('.dm-card.is-active h3')).toHaveText('Spreadsheet import/export');
  await expect(page.getByRole('group', { name: 'Filter by product' }).getByRole('button', { name: 'Spreadsheets' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#demo-detail').getByRole('columnheader', { name: 'Revenue' })).toBeVisible();
});

test('detail tabs work with mouse and arrow keys; the receipt preview follows the input', async ({ page }) => {
  await open(page, '#demo/booking-receipt');
  const tabs = page.getByRole('tablist', { name: 'Demo detail views' });
  await tabs.getByRole('tab', { name: 'Input' }).click();
  await expect(tabs.getByRole('tab', { name: 'Input' })).toHaveAttribute('aria-selected', 'true');
  await page.getByLabel('Customer').fill('Synthetic Customer Ltd');
  await tabs.getByRole('tab', { name: 'Input' }).focus();
  await page.keyboard.press('ArrowLeft');
  await expect(tabs.getByRole('tab', { name: 'Preview' })).toBeFocused();
  await expect(page.getByRole('tabpanel', { name: 'Preview' })).toContainText('Synthetic Customer Ltd');
  await page.keyboard.press('End');
  await expect(tabs.getByRole('tab', { name: 'Data' })).toHaveAttribute('aria-selected', 'true');
  await expect(tabs.getByRole('tab', { name: 'Code' })).toHaveCount(0);
  const dataPanel = page.getByRole('tabpanel', { name: 'Data' });
  await expect(dataPanel).toContainText('Illustrative demo descriptor');
  await expect(dataPanel).toContainText('not integration code');
  await expect(dataPanel).toContainText('"customer": "Synthetic Customer Ltd"');
  await expect(dataPanel).not.toContainText('checklist');
});

test('every link of the selected demo resolves: files, documentation and source', async ({ page, request }) => {
  await open(page, '#demo/pdf-viewer-annotations-forms');
  const detail = page.locator('#demo-detail');
  for (const name of ['input.json', 'output.json', 'source.js']) {
    const href = await detail.getByRole('link', { name, exact: true }).getAttribute('href');
    expect((await request.get(new URL(href!, demo).href)).status(), name).toBe(200);
  }
  await expect(detail.getByRole('link', { name: 'Read the guide' })).toHaveAttribute('href', 'http://127.0.0.1:5296/#pdf-viewer-details');
});

test('a planned demo or an unknown demo ends on the not-found page', async ({ page }) => {
  for (const id of ['file-importer-flow', 'does-not-exist']) {
    await page.goto(`${demo}#demo/${id}`);
    await expect(page.getByRole('heading', { name: 'Demo not found' })).toBeVisible();
  }
});

test('phone: menu covers the page with focus kept in it; filters scroll sideways without page overflow', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.use.isMobile, 'phone layout');
  await open(page);
  await noOverflow(page);
  await page.getByRole('button', { name: 'Menu' }).click();
  await expect(page.locator('#co-main')).toHaveAttribute('inert', '');
  await expect(page.locator('#co-nav a[aria-current="page"]')).toHaveText('Demos');
  await page.keyboard.press('Escape');
  await expect(page.locator('[inert]')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Menu' })).toBeFocused();
  const row = page.locator('.dm-filters');
  expect(await row.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true);
  await row.getByRole('button', { name: 'Migration' }).click();
  await expect(cards(page)).toHaveCount(2);
});
