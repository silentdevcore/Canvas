import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join } from 'node:path';
const { expect: baseExpect } = createRequire(new URL('../../pvad-designer/package.json', import.meta.url))('@playwright/test');
const expect = baseExpect.configure({ timeout: 30_000 });

/** Real UI actions, HTTP persistence and session-local history; no response mocks. */
export async function exerciseFocusHistory({ page, context, urls, template, company, output, mark }) {
  const retained = async () => {
    const response = await context.request.get(`${urls.designer}/api/pvad/v1/designer/templates/${template.id}`);
    assert.equal(response.status(), 200); return (await response.json()).designDocument;
  };
  const fontSizes = async () => (await retained()).template.pages[0].elements.map(element => element.style?.fontSize);
  const preference = () => page.evaluate(() => Object.fromEntries(Object.keys(localStorage).filter(key => key.startsWith('pvad.workspace-panels.v1:')).map(key => [key, localStorage.getItem(key)])));
  const shell = page.locator('.editor-shell--pdf-workspace'), history = page.locator('.editor-workspace-history');
  await expect(page.getByTitle('Undo (⌘Z)', { exact: true })).toBeDisabled();
  const before = await retained(), preferences = await preference();
  await page.getByRole('button', { name: 'Focus mode', exact: true }).click();
  await expect(shell).toHaveAttribute('data-focus-mode', 'true');
  await expect(page.locator('.hub-sidebar')).toBeHidden(); await expect(page.locator('.hub-layout > .pdf-nav')).toBeHidden();
  await expect(page.locator('.editor-tool-panel')).toBeHidden(); await expect(page.locator('.editor-inspector-panel')).toBeHidden();
  assert.deepEqual(await retained(), before); assert.deepEqual(await preference(), preferences);
  await page.keyboard.press('Escape'); await expect(shell).not.toHaveAttribute('data-focus-mode');
  await expect(page.locator('.editor-tool-panel')).toBeVisible(); await expect(page.locator('.editor-inspector-panel')).toBeVisible();
  assert.deepEqual(await preference(), preferences);

  const size = page.locator('.editor-multi-inspector').getByLabel('Font size', { exact: true });
  await size.fill('30'); await size.press('Tab'); await expect.poll(fontSizes).toEqual([30, 30]);
  await history.locator('summary').click();
  await expect(history.getByRole('button', { name: /^1\. Change common properties/ })).toHaveAttribute('aria-current', 'step');
  await history.getByRole('button', { name: /^0\. Start of retained history/ }).click();
  await expect.poll(fontSizes).toEqual([28, 28]);
  await page.getByTitle('Redo (⌘⇧Z)', { exact: true }).click(); await expect.poll(fontSizes).toEqual([30, 30]);
  await page.getByTitle('Undo (⌘Z)', { exact: true }).click(); await expect.poll(fontSizes).toEqual([28, 28]);
  await size.fill('31'); await size.press('Tab'); await expect.poll(fontSizes).toEqual([31, 31]);
  await expect(page.getByTitle('Redo (⌘⇧Z)', { exact: true })).toBeDisabled();
  await history.locator('summary').click(); await expect(history.getByRole('button')).toHaveCount(2);
  await page.screenshot({ path: join(output, `${company ? 'company' : 'private'}-focus-history.png`), fullPage: true });
  await expect(page.getByRole('status').filter({ hasText: /^Saved$/ })).toBeVisible();
  await page.reload(); await expect(shell).toBeVisible();
  await expect(page.getByTitle('Undo (⌘Z)', { exact: true })).toBeDisabled();
  await expect(page.getByTitle('Redo (⌘⇧Z)', { exact: true })).toBeDisabled();
  await expect.poll(fontSizes).toEqual([31, 31]);
  await expect(shell).not.toHaveAttribute('data-focus-mode');
  mark('workspace-focus-history-real-persistence');
}
