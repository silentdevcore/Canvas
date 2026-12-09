import { exerciseFocusHistory } from './designer-focus-history-scenario.mjs';
import { exerciseMultiSelection } from './designer-multi-selection-scenario.mjs';
import { exerciseGuides } from './designer-guide-scenario.mjs';
import { exerciseGroupTransforms } from './designer-group-transform-scenario.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';

const { expect: baseExpect } = createRequire(new URL('../../pvad-designer/package.json', import.meta.url))('@playwright/test');
const expect = baseExpect.configure({ timeout: 30_000 });

/** Exercises real authenticated UI/HTTP persistence; no API responses are replaced. */
export async function exerciseDesignerWorkspace({ page, context, urls, template, templateUrl, company, work, output, mark }) {
  const label = company ? 'company' : 'private';
  const marker = `Workspace verified ${label}`;
  const fontSize = company ? 24 : 22;
  const inspector = page.locator('.editor-inspector-panel');
  const canvas = page.locator('.editor-canvas-element:not(.is-shared)');
  const retained = async () => {
    const response = await context.request.get(`${urls.designer}/api/pvad/v1/designer/templates/${template.id}`);
    assert.equal(response.status(), 200);
    return (await response.json()).designDocument.template.pages[0].elements;
  };
  const saved = () => expect(page.getByRole('status').filter({ hasText: /^Saved$/ })).toBeVisible();
  await inspector.getByPlaceholder('Text content or {{KEY}}', { exact: true }).fill(marker);
  await inspector.getByLabel('Font size', { exact: true }).fill(String(fontSize));
  await inspector.getByLabel('X', { exact: true }).fill('130');
  await expect.poll(async () => {
    const element = (await retained())[0];
    return { content: element.content, fontSize: element.style.fontSize, x: element.x };
  }).toEqual({ content: marker, fontSize, x: 130 });
  await saved();
  mark('workspace-inspector-real-persistence');

  const original = (await retained())[0];
  const scale = await page.locator('.editor-page').evaluate(element => new DOMMatrix(getComputedStyle(element).transform).a);
  const elementBounds = await canvas.first().boundingBox();
  await page.mouse.move(elementBounds.x + elementBounds.width / 2, elementBounds.y + elementBounds.height / 2);
  await page.mouse.down();
  await page.mouse.move(elementBounds.x + elementBounds.width / 2 + 20, elementBounds.y + elementBounds.height / 2 + 10, { steps: 4 });
  await page.mouse.up();
  await expect.poll(async () => Math.abs((await retained())[0].x - original.x - 20 / scale)).toBeLessThan(2);
  const moved = (await retained())[0];
  const resize = canvas.first().locator('.editor-resize-handle[style*="se-resize"]');
  const handle = await resize.boundingBox();
  await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
  await page.mouse.down();
  await page.mouse.move(handle.x + handle.width / 2 + 20, handle.y + handle.height / 2 + 10, { steps: 4 });
  await page.mouse.up();
  await expect.poll(async () => Math.abs((await retained())[0].width - moved.width - 20 / scale)).toBeLessThan(2);
  await saved();
  mark('workspace-scaled-drag-resize-real-coordinates');

  const favoriteGroup = page.locator('.editor-tool-group--favorites');
  const textTool = page.getByRole('button', { name: /single line text block/i }).first();
  await textTool.locator('..').getByRole('button', { name: 'Add to Favorites', exact: true }).click();
  await expect.poll(async () => {
    const response = await context.request.get(`${urls.designer}/api/pvad/v1/designer/preferences/element-favorites`);
    assert.equal(response.status(), 200);
    return (await response.json()).elementTypes;
  }).toContain('text');
  await favoriteGroup.getByRole('button', { name: /single line text block/i }).dragTo(page.locator('.editor-page'));
  await expect(canvas).toHaveCount(2);
  await page.getByTitle('Undo (⌘Z)', { exact: true }).click();
  await expect(canvas).toHaveCount(1);
  await page.getByTitle('Redo (⌘⇧Z)', { exact: true }).click();
  await expect(canvas).toHaveCount(2);
  await expect.poll(async () => (await retained()).length).toBe(2);
  await saved();
  mark('workspace-favorites-drag-undo-redo-real-persistence');

  await page.goto(templateUrl);
  await expect(canvas).toHaveCount(2);
  await expect(favoriteGroup.getByRole('button', { name: /single line text block/i })).toBeVisible();
  await canvas.first().click();
  await expect(inspector.getByPlaceholder('Text content or {{KEY}}', { exact: true })).toHaveValue(marker);
  await expect(inspector.getByLabel('Font size', { exact: true })).toHaveValue(String(fontSize));
  mark('workspace-reopened-real-template-and-favorites');
  const status = page.locator('.editor-pdf-statusbar');
  await expect(status).toContainText('Page 1 of 1');
  await expect(status).toContainText('A4');
  await inspector.getByRole('button', { name: 'Page', exact: true }).click();
  await expect(inspector.getByRole('button', { name: 'Element', exact: true })).toBeEnabled();
  await inspector.getByRole('button', { name: 'Element', exact: true }).click();
  await expect(inspector.getByPlaceholder('Text content or {{KEY}}', { exact: true })).toHaveValue(marker);
  await expect.poll(() => page.locator('.editor-ruler-horizontal').evaluate(svg => {
    const tick = svg.querySelector('g[data-ruler-value]');
    if (!tick) return false;
    const page = document.querySelector('.editor-page-content').getBoundingClientRect();
    const scale = new DOMMatrix(getComputedStyle(document.querySelector('.editor-page')).transform).a;
    const position = svg.getBoundingClientRect().left + Number(tick.querySelector('line').getAttribute('x1'));
    return Math.abs(position - page.left - Number(tick.getAttribute('data-ruler-value')) * scale) < 1;
  })).toBe(true);
  mark('workspace-rulers-context-and-status-real-session');


  const fit = page.getByRole('button', { name: 'Fit page', exact: true });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.locator('.hub-sidebar-toggle').click();
  await expect.poll(() => page.locator('.editor-page-viewport').evaluate(viewport => {
    const frame = viewport.querySelector('.editor-page-scale-frame').getBoundingClientRect();
    const bounds = viewport.getBoundingClientRect();
    return frame.left >= bounds.left && frame.right <= bounds.right + 1 && frame.top >= bounds.top && frame.bottom <= bounds.bottom + 1;
  })).toBe(true);
  await page.getByTitle('Zoom in (⌘+)', { exact: true }).click();
  const zoom = await page.locator('.editor-stage-zoom > span').innerText();
  await page.setViewportSize({ width: 1440, height: 1100 });
  await expect(page.locator('.editor-stage-zoom > span')).toHaveText(zoom);
  await expect(fit).toHaveAttribute('aria-pressed', 'false');
  await fit.click();
  await expect(fit).toHaveAttribute('aria-pressed', 'true');
  mark('workspace-fit-and-manual-zoom-real-session');

  await page.getByRole('group', { name: 'Left panels', exact: true }).getByRole('button', { name: 'Pages', exact: true }).click();
  const thumbs = page.locator('.editor-pages-panel .editor-page-thumb');
  await page.getByTitle('Add page', { exact: true }).click();
  await expect(thumbs).toHaveCount(2);
  await expect(status).toContainText('Page 2 of 2');
  await thumbs.last().getByTitle('Duplicate page', { exact: true }).click();
  await expect(thumbs).toHaveCount(3);
  await expect(status).toContainText('Page 3 of 3');
  const movedId = await thumbs.last().getAttribute('data-page-id');
  await thumbs.last().getByTitle('Move page up', { exact: true }).click();
  await expect(thumbs.nth(1)).toHaveAttribute('data-page-id', movedId);
  await thumbs.nth(1).dragTo(thumbs.last());
  await expect(thumbs.last()).toHaveAttribute('data-page-id', movedId);

  for (const remaining of [2, 1]) {
    page.once('dialog', dialog => dialog.accept());
    await thumbs.last().getByTitle('Delete page', { exact: true }).click();
    await expect(thumbs).toHaveCount(remaining);
  }
  await thumbs.first().locator('.editor-page-thumb-btn').click();
  await page.getByRole('group', { name: 'Left panels', exact: true }).getByRole('button', { name: 'Elements', exact: true }).click();
  await expect(canvas).toHaveCount(2);
  await canvas.first().click();
  await saved();
  mark('workspace-page-add-duplicate-delete-preserves-document');

  if (company) {
    await page.getByRole('button', { name: 'Design actions', exact: true }).click();
    const pendingDownload = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Save PVADP project', exact: true }).click();
    const download = await pendingDownload;
    const project = join(work, 'company-workspace.pvadp');
    await download.saveAs(project);
    assert.equal(readFileSync(project).subarray(0, 2).toString(), 'PK');
    await inspector.getByPlaceholder('Text content or {{KEY}}', { exact: true }).fill('Temporary local edit');
    await expect.poll(async () => (await retained())[0].content).toBe('Temporary local edit');
    await saved();
    await page.getByRole('button', { name: 'Design actions', exact: true }).click();
    const pendingChooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: 'Open PVADP project', exact: true }).click();
    await (await pendingChooser).setFiles(project);
    await expect(page.getByText('PVADP project opened.', { exact: true })).toBeVisible();
    await expect.poll(async () => (await retained())[0].content).toBe(marker);
    await saved();
    await expect(canvas).toHaveCount(2);
    mark('workspace-native-project-download-reopen-real-backend');
  }

  const views = page.getByRole('group', { name: 'Workspace views', exact: true });
  await views.getByRole('button', { name: 'Preview', exact: true }).click();
  await views.getByRole('button', { name: 'Design', exact: true }).click();
  await expect(canvas).toHaveCount(2);
  // "Code" shows the saved design read-only as JSON without leaving Create PDF.
  await views.getByRole('button', { name: 'Code', exact: true }).click();
  await expect(page.locator('.editor-code-lines')).toBeVisible();
  await expect(page.locator('.editor-code-lines')).toContainText('"pages"');
  await views.getByRole('button', { name: 'Design', exact: true }).click();
  await expect(status).toContainText('Page 1 of 1');
  const directDownload = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download PDF', exact: true }).click();
  const directFile = join(work, `${label}-direct-workspace.pdf`);
  await (await directDownload).saveAs(directFile);
  const { PDFDocument } = createRequire(new URL('../../pvad-designer/package.json', import.meta.url))('pdf-lib');
  const document = await PDFDocument.load(readFileSync(directFile));
  assert.equal(document.getPageCount(), 1);
  assert.ok(Math.abs(document.getPages()[0].getWidth() - 595) < 1);
  mark('workspace-view-group-and-direct-pdf-real-backend');
  await page.screenshot({ path: join(output, `${label}-designer-workspace.png`), fullPage: true });
  await exerciseGroupTransforms({ page, context, urls, template, company, output, mark });
  await exerciseGuides({ page, context, urls, template, company, output, work, mark });
  await exerciseMultiSelection({ page, context, urls, template, company, output, mark });
  await exerciseFocusHistory({ page, context, urls, template, company, output, mark });
}
