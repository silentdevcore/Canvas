import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { spawnImageMagick } from '../visual-parity/image-tools.mjs';
const { expect: baseExpect } = createRequire(new URL('../../pvad-designer/package.json', import.meta.url))('@playwright/test');
const expect = baseExpect.configure({ timeout: 30_000 });

export async function exerciseGuides({ page, context, urls, template, company, output, work, mark }) {
  const label = company ? 'company' : 'private';
  const retained = async () => {
    const response = await context.request.get(`${urls.designer}/api/pvad/v1/designer/templates/${template.id}`);
    assert.equal(response.status(), 200); return (await response.json()).designDocument.template.pages[0].guides ?? [];
  };
  await expect.poll(() => page.locator('.editor-ruler-vertical').evaluate(element => {
    for (let parent = element.parentElement; parent; parent = parent.parentElement) {
      const matrix = new DOMMatrix(getComputedStyle(parent).transform);
      if ([matrix.a-1, matrix.b, matrix.c, matrix.d-1, matrix.e, matrix.f].some(value => Math.abs(value) > .0001)) return false;
    }
    return true;
  })).toBe(true);
  const paper = page.locator('.editor-page-content');
  const bounds = await paper.boundingBox();
  const horizontal = await page.locator('.editor-ruler-horizontal').boundingBox();
  await page.mouse.move(bounds.x+bounds.width*.35, horizontal.y+horizontal.height-3); await page.mouse.down();
  await page.mouse.move(bounds.x+bounds.width*.35, bounds.y+bounds.height*.25, { steps: 5 }); await page.mouse.up();
  const vertical = await page.locator('.editor-ruler-vertical').boundingBox();
  await page.mouse.move(vertical.x+vertical.width-3, bounds.y+bounds.height*.35); await page.mouse.down();
  await page.mouse.move(bounds.x+bounds.width*.45, bounds.y+bounds.height*.35, { steps: 5 }); await page.mouse.up();
  await expect.poll(async () => (await retained()).length).toBe(2);
  // Show the page inspector; clicking the already active rail item would collapse the panel.
  const pageInspector = page.locator('.editor-inspector-panel').getByRole('button', { name: 'Page', exact: true });
  if (await pageInspector.getAttribute('aria-pressed') !== 'true') await pageInspector.click();
  await expect(pageInspector).toHaveAttribute('aria-pressed', 'true');
  const controls = page.locator('.editor-guide-controls'); await controls.locator('summary').click();
  const position = controls.getByRole('spinbutton', { name: /^Vertical guide/ });
  await position.fill('123.5'); await position.press('Tab');
  await controls.getByRole('checkbox', { name: 'Lock guide 2', exact: true }).check();
  await expect.poll(async () => { const guide = (await retained()).find(item => item.axis === 'x'); return { position: guide?.position, locked: guide?.locked }; }).toEqual({ position: 123.5, locked: true });
  await page.reload();
  await expect(page.locator('.editor-guide-line')).toHaveCount(2);
  await expect(page.locator('.editor-guide-line--x')).toHaveAttribute('aria-disabled', 'true');
  const view = page.locator('.editor-view-menu'); await view.locator('summary').click();
  await view.getByLabel('Guides', { exact: true }).uncheck(); await expect(page.locator('.editor-guide-line')).toHaveCount(0);
  assert.equal((await retained()).length, 2);
  await view.getByLabel('Guides', { exact: true }).check(); await page.keyboard.press('Escape');
  mark('workspace-guides-drag-edit-reload-real-backend');
  await page.screenshot({ path: join(output, `${label}-guides.png`), fullPage: true });
  if (!company) return;

  await page.getByRole('button', { name: 'Design actions', exact: true }).click();
  const pending = page.waitForEvent('download'); await page.getByRole('button', { name: 'Save PVADP project', exact: true }).click();
  const project = join(work, 'guides.pvadp'); await (await pending).saveAs(project);
  await page.getByRole('button', { name: 'Design actions', exact: true }).click();
  const chooser = page.waitForEvent('filechooser'); await page.getByRole('button', { name: 'Open PVADP project', exact: true }).click();
  await (await chooser).setFiles(project);
  await expect(page.getByText('PVADP project opened.', { exact: true })).toBeVisible();
  await expect.poll(async () => (await retained()).filter(item => item.locked && item.position === 123.5).length).toBe(1);

  const fixture = JSON.parse(readFileSync(new URL('../../test-assets/visual-parity/group-transforms.json', import.meta.url)));
  fixture.pages[0].guides = [{ id: 'nonprinting-guide', axis: 'x', position: 100 }];
  const csrf = await context.request.get(urls.designer + '/api/pvad/v1/auth/csrf'); assert.equal(csrf.status(), 200);
  const exported = await context.request.post(urls.designer + '/api/export?format=pdf', { data: fixture, headers: { 'X-PVAD-CSRF': (await csrf.json()).token } });
  assert.equal(exported.status(), 200);
  const pdf = join(output, 'guides-nonprinting.pdf'); writeFileSync(pdf, await exported.body());
  const raster = spawnSync('pdftoppm', ['-r', '72', '-singlefile', '-png', pdf, join(output, 'guides-nonprinting')], { encoding: 'utf8' }); assert.equal(raster.status, 0, raster.stderr);
  const compared = spawnImageMagick(['compare', '-metric', 'RMSE', join(output, 'guides-nonprinting.png'), join(output, 'group-transform-pdf.png'), join(output, 'guides-nonprinting-diff.png')], { encoding: 'utf8' });
  assert.ok(compared.status === 0 || compared.status === 1, compared.stderr);
  const rmse = Number(/\(([^)]+)\)/.exec(compared.stderr)?.[1]); assert.equal(rmse, 0, 'Guides must add no printed pixels.');
  writeFileSync(join(output, 'guides-nonprinting.json'), JSON.stringify({ realAuthenticatedExport: true, normalizedRmse: rmse, guideCount: 1 }, null, 2));
  mark('workspace-guides-native-project-and-nonprinting-real-pdf');
}
