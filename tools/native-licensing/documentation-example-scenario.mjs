import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const { expect: baseExpect } = createRequire(new URL('../../pvad-designer/package.json', import.meta.url))('@playwright/test');
const expect = baseExpect.configure({ timeout: 30_000 });

/** Real authenticated UI and API checks; never substitutes API responses or signing material. */
export async function exerciseDocumentationExample({ page, urls, mark, templateUrl, output, label }) {
  const snapshot = () => page.evaluate(async () => {
    const { useEditorStore } = await import('/src/store.ts');
    const state = useEditorStore.getState();
    return JSON.stringify({ template: state.currentTemplate, settings: state.pageSettings, data: state.jsonData });
  });
  const initial = await snapshot();
  // In-app navigation retains the live document. A hard reload intentionally does not.
  await page.getByRole('button', { name: 'Help', exact: true }).click();
  await page.getByRole('link', { name: 'Documentation', exact: true }).click();
  await page.locator('.dw-left a[href="/docs#elements"]').click();
  await page.locator('.dw-element-links a[href="/docs#element-text"]').click();
  const example = page.locator('#element-text');
  await expect(example.getByRole('tab', { name: 'Designer', exact: true })).toBeVisible();
  const before = await snapshot();
  assert.equal(before, initial, 'In-app documentation navigation changed the live document.');
  const response = page.waitForResponse(response => new URL(response.url()).pathname === '/api/templates/render-design');
  await example.getByRole('button', { name: 'Render preview', exact: true }).click();
  const pdf = await response;
  assert.equal(pdf.status(), 200);
  assert.match(pdf.headers()['content-type'], /^application\/pdf/);
  const headers = pdf.request().headers();
  assert.equal(headers['x-pvad-application'], 'designer');
  assert.ok(headers['x-pvad-csrf']);
  await expect(example.locator('iframe')).toBeVisible();
  // Inspect the blob actually displayed by the UI, rather than Chromium's PDF response cache.
  const artifact = await example.locator('iframe').evaluate(async frame => {
    const response = await fetch(frame.src);
    const bytes = new Uint8Array(await response.arrayBuffer());
    return { length: bytes.length, prefix: new TextDecoder().decode(bytes.slice(0, 5)), type: response.headers.get('content-type') };
  });
  assert.equal(artifact.prefix, '%PDF-'); assert.ok(artifact.length > 100);
  assert.equal(await snapshot(), before, 'Reading and rendering documentation changed the active document.');
  mark('documentation-real-pdf-preview');

  await example.getByRole('button', { name: 'Open in Designer', exact: true }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Cancel', exact: true }).click();
  assert.equal(await snapshot(), before, 'Cancelling documentation replacement changed the active document.');
  mark('documentation-cancel-preserves-work');

  await example.getByRole('button', { name: 'Open in Designer', exact: true }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Open example', exact: true }).click();
  await expect(page).toHaveURL(/\/pdf\/create(?:\?|$)/);
  const opened = JSON.parse(await snapshot());
  assert.equal(opened.template.pages[0].elements[0].type, 'text');
  assert.deepEqual(opened.data, {});
  assert.equal(opened.settings.unit, 'pt');
  await expect(page.getByRole('status').filter({ hasText: /^Saved$/ })).toBeVisible();
  mark('documentation-opened-in-designer');
  writeFileSync(join(output, label + '-documentation.json'), JSON.stringify({ schemaVersion: 1, syntheticOnly: true,
    realApiPreview: true, noApiResponseMocks: true, sameOriginDesignerRequest: true, csrfHeaderPresent: true,
    artifact, previewPreservedDocument: true, cancelPreservedDocument: true, openedElementType: 'text',
    openedDocumentSavedByExistingAutosave: true }, null, 2) + '\n');
  await page.goto(templateUrl);
  await expect(page.getByRole('status').filter({ hasText: /^Saved$/ })).toBeVisible();
}
