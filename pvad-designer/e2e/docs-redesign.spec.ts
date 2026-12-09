import { expect, test, type Page } from '@playwright/test';

// Documentation redesign (checklists/Docs-Demo-Redesign.md, step 3): shared header and footer (decision M) and the
// chapter view on the same page (decision K1). Every existing target keeps working and opens its chapter.
const docs = 'http://127.0.0.1:5296/';
const chapters = ['Start', 'Editor guide', 'Element reference', 'Code & SDKs', 'Migration', 'API & reference', 'Release notes'];
// Targets used by the Designer, Company and Account (checklists/Docs-Demo-Redesign.md, "Befunde heute"), plus
// handbook targets mounted at runtime.
const externalTargets: Array<[string, string]> = [
  ['migration', 'Migration'], ['code-path', 'Code & SDKs'], ['pdf-viewer-details', 'Editor guide'], ['history', 'API & reference'],
  ['editor-path', 'Editor guide'], ['api-reference', 'API & reference'], ['release-notes', 'Release notes'],
  ['element-reference', 'Element reference'], ['quickstarts', 'Start'], ['handbook-quick-start--guide-3', 'Editor guide'],
];

async function open(page: Page, hash = '') {
  await page.goto(`${docs}${hash}`);
  await expect(page.locator('.co-header')).toBeVisible();
  await page.locator('[data-pvad-storage-notice]').getByRole('button', { name: 'Understood' }).click();
}
const currentChapter = (page: Page) => page.getByRole('navigation', { name: 'Documentation chapters' }).locator('a[aria-current]');
const noOverflow = (page: Page) => expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
const inViewport = (page: Page, id: string) => page.evaluate((target) => {
  const box = document.getElementById(target)!.getBoundingClientRect();
  return box.height > 0 && box.top >= 0 && box.top < window.innerHeight;
}, id);

test('start chapter: shared header with Documentation current, chapters, entry points, short page', async ({ page }) => {
  await open(page);
  await expect(page.locator('#co-nav a[aria-current="page"]')).toHaveText('Documentation');
  await expect(page.getByRole('navigation', { name: 'Documentation chapters' }).getByRole('link')).toHaveText(chapters);
  await expect(currentChapter(page)).toHaveText('Start');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Build with PVADE from the editor, from code, or from a migration path.');
  await expect(page.locator('.pvad-doc-entry')).toHaveCount(4);
  await expect(page.locator('#editor-path')).toBeHidden();
  await expect(page.locator('#release-notes')).toBeHidden();
  await expect(page.locator('.pvad-brand__mark, .pvad-site-header')).toHaveCount(0);
  // The whole documentation used to be one page of about 170,000 px; the start chapter is a normal page now.
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThan(6000);
  const footer = page.locator('footer.co-footer');
  await expect(footer.locator('a:text-is("Release notes")')).toHaveAttribute('href', `${docs}#release-notes`);
  await expect(footer.locator('a:text-is("Imprint")')).toHaveAttribute('href', /127\.0\.0\.1:5292\/imprint/);
  await noOverflow(page);
});

for (const [target, chapter] of externalTargets) {
  test(`existing target #${target} opens "${chapter}" and shows the target`, async ({ page }) => {
    await open(page, `#${target}`);
    await expect(currentChapter(page)).toHaveText(chapter);
    await expect(page.locator(`#${target}`)).toBeVisible();
    await expect.poll(() => inViewport(page, target)).toBe(true);
    await expect(page).toHaveTitle(chapter === 'Start' ? 'PVADE Documentation | PVADE' : `${chapter} | PVADE Documentation`);
  });
}

test('chapters switch by tab and by previous/next; the back button returns to the previous chapter', async ({ page }) => {
  await open(page);
  await page.getByRole('navigation', { name: 'Documentation chapters' }).getByRole('link', { name: 'Migration' }).click();
  await expect(currentChapter(page)).toHaveText('Migration');
  await expect(page.locator('#migration')).toBeVisible();
  await expect(page.locator('#code-path')).toBeHidden();
  const pager = page.getByRole('navigation', { name: 'Chapters' });
  await pager.getByRole('link', { name: /Next\s*API & reference/ }).click();
  await expect(currentChapter(page)).toHaveText('API & reference');
  await expect(page.locator('#api-reference')).toBeVisible();
  await pager.getByRole('link', { name: /Previous\s*Migration/ }).click();
  await expect(currentChapter(page)).toHaveText('Migration');
  await page.goBack();
  await expect(currentChapter(page)).toHaveText('API & reference');
});

test('search finds entries in every chapter, by keyboard, and says when nothing matches', async ({ page }) => {
  await open(page);
  await page.locator('body').press('/');
  const search = page.locator('.dd-search--bar input');
  await expect(search).toBeFocused();
  await search.fill('pdf viewer');
  const results = page.locator('#dd-results-bar');
  await expect(results.getByRole('option').first()).toContainText('PDF Viewer');
  await expect(results.getByRole('option').first()).toContainText('Editor guide');
  await search.press('Enter');
  await expect(currentChapter(page)).toHaveText('Editor guide');
  await expect(page).toHaveURL(/#pdf-viewer-details$/);
  await expect(page.locator('#pdf-viewer-details')).toBeVisible();
  await search.fill('table');
  await search.press('ArrowDown');
  await expect(search).toHaveAttribute('aria-activedescendant', 'dd-result-0-1');
  await search.press('Escape');
  await expect(results).toBeHidden();
  await search.fill('zzzz-nothing');
  await expect(results).toContainText('No documentation entries found.');
});

test('the start page search opens element entries in the element chapter', async ({ page }, testInfo) => {
  test.skip(Boolean(testInfo.project.use.isMobile), 'on phones the search in the documentation bar is used');
  await open(page);
  const hero = page.locator('.dd-search--hero input');
  await hero.fill('barcode');
  await page.locator('#dd-results-hero').getByRole('option').first().click();
  await expect(currentChapter(page)).toHaveText('Element reference');
  await expect(page).toHaveURL(/#.*barcode.*-element$/);
});

test('phone: chapter tabs and search on top, section list folded, menu keeps focus, no sideways scrolling', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.use.isMobile, 'phone layout');
  await open(page, '#code-path');
  await noOverflow(page);
  const sectionList = page.locator('details.dd-side');
  await expect(sectionList).not.toHaveAttribute('open', '');
  await sectionList.locator('> summary').click();
  await expect(page.locator('[data-chapter-nav="code"]')).toBeVisible();
  await expect(page.locator('[data-chapter-nav="migration"]')).toBeHidden();
  await page.getByRole('button', { name: 'Menu' }).click();
  await expect(page.locator('#co-main')).toHaveAttribute('inert', '');
  await expect(page.locator('.dd-bar')).toHaveAttribute('inert', '');
  await page.keyboard.press('Escape');
  await expect(page.locator('[inert]')).toHaveCount(0);
});

// Review handoff (checklists/Websites-Review-AI-Handoff.md) F-05: exact title first, then titles starting with the
// query, then words starting with it, then other matches; Enter opens the result shown first.
test('F-05: search ranks exact and prefix matches before matches inside other words', async ({ page }) => {
  await open(page);
  const search = page.locator('.dd-search--bar input');
  await search.fill('text');
  const options = page.locator('#dd-results-bar [role="option"] > span');
  await expect(options.first()).toBeVisible();
  const labels = (await options.allTextContents()).map((label) => label.trim().toLowerCase());
  const rank = (label: string) => (label === 'text' ? 0 : label.startsWith('text') ? 1 : label.split(/[^a-z0-9]+/).some((word) => word.startsWith('text')) ? 2 : 3);
  const ranks = labels.map(rank);
  expect(ranks, labels.join(' | ')).toEqual([...ranks].sort((a, b) => a - b));
  expect(ranks[0], labels.join(' | ')).toBeLessThanOrEqual(1);
  expect(labels.indexOf('rich text')).not.toBe(0);
  const firstHref = await page.locator('#dd-results-bar [role="option"]').first().getAttribute('data-href');
  await search.press('Enter');
  await expect(page).toHaveURL(new RegExp(`${firstHref!.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`));
});
