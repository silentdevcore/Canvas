import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join } from 'node:path';
const { expect: baseExpect } = createRequire(new URL('../../pvad-designer/package.json', import.meta.url))('@playwright/test');
const expect = baseExpect.configure({ timeout: 30_000 });

/** Authenticated browser edits verified against persisted API data, without response mocks. */
export async function exerciseMultiSelection({ page, context, urls, template, company, output, mark }) {
  const retained = async () => {
    const response = await context.request.get(`${urls.designer}/api/pvad/v1/designer/templates/${template.id}`);
    assert.equal(response.status(), 200);
    return (await response.json()).designDocument.template.pages[0];
  };
  const savedState = () => expect(page.getByRole('status').filter({ hasText: /^Saved$/ })).toBeVisible();
  await savedState();
  const rows = page.locator('.editor-tool-panel .editor-layer-row');
  // The rail button toggles its panel; open the Layers panel only when its rows are not already shown.
  const layersTab = page.getByRole('group', { name: 'Left panels', exact: true }).getByRole('button', { name: 'Layers', exact: true });
  for (let attempt = 0; attempt < 2 && !(await rows.first().isVisible()); attempt++) await layersTab.click();
  await expect(rows.first()).toBeVisible();
  // Project imports may replace IDs before their debounced autosave completes.
  // Begin the comparison only once the real API contains the visible leaves.
  const visibleIds = await page.locator('.editor-canvas-element:not(.is-shared)').evaluateAll(elements => elements.map(element => element.getAttribute('data-element-id')).sort());
  await expect.poll(async () => (await retained()).elements.map(element => element.id).sort()).toEqual(visibleIds);

  const before = await retained(); assert.equal(before.elements.length, 2);
  assert.equal(new Set(before.elements.map(element => element.content)).size, 2, 'Synthetic texts must have distinct content.');
  const first = rows.nth(0), second = rows.nth(1);
  await expect(rows).toHaveCount(2);
  await first.getByTitle('Lock', { exact: true }).click();
  await expect.poll(async () => (await retained()).elements.filter(element => element.locked).length).toBe(1);
  await savedState();
  const lockedContent = (await retained()).elements.find(element => element.locked).content;
  await first.click(); await second.click({ modifiers: ['Shift'] });
  const inspector = page.locator('.editor-inspector-panel');
  // Selecting already shows the element inspector; clicking the active rail item would collapse it.
  await expect(inspector.getByRole('button', { name: 'Element', exact: true })).toHaveAttribute('aria-pressed', 'true');
  const size = inspector.getByLabel('Font size', { exact: true });
  await size.fill('28'); await size.press('Tab');
  await expect.poll(async () => (await retained()).elements.filter(element => element.style?.fontSize === 28).length).toBe(1);
  let saved = await retained();
  assert.equal(saved.elements.find(element => element.content === lockedContent).style?.fontSize, before.elements.find(element => element.content === lockedContent).style?.fontSize);
  assert.equal(saved.elements.find(element => element.content !== lockedContent).style?.fontSize, 28);
  await first.getByTitle('Unlock', { exact: true }).click();
  await first.click(); await second.click({ modifiers: ['Shift'] });
  await expect(size).toHaveAttribute('placeholder', 'Mixed values');
  await size.fill('28'); await size.press('Tab');
  await expect.poll(async () => (await retained()).elements.every(element => element.style?.fontSize === 28)).toBe(true);
  saved = await retained();
  assert.deepEqual(saved.elements.map(element => element.content), before.elements.map(element => element.content));
  assert.deepEqual(saved.elements.map(element => element.style?.color), before.elements.map(element => element.style?.color));
  assert.deepEqual(saved.elements.map(element => element.layoutTransform), before.elements.map(element => element.layoutTransform));
  assert.deepEqual(saved.guides, before.guides);
  await savedState();
  await page.reload();
  await expect(rows).toHaveCount(2);
  await first.click(); await second.click({ modifiers: ['Shift'] });
  // Selecting already shows the element inspector; clicking the active rail item would collapse it.
  await expect(inspector.getByRole('button', { name: 'Element', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(size).toHaveValue('28');
  await page.screenshot({ path: join(output, `${company ? 'company' : 'private'}-multi-properties.png`), fullPage: true });
  mark('workspace-multi-properties-real-persistence');
}
