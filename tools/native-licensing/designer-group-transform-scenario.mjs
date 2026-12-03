import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { spawnImageMagick } from '../visual-parity/image-tools.mjs';
const { expect: baseExpect } = createRequire(new URL('../../pvad-designer/package.json', import.meta.url))('@playwright/test');
const expect = baseExpect.configure({ timeout: 30_000 });

/** Real HTTP/database roundtrip, followed by a real PDF/raster comparison. No response mocks. */
export async function exerciseGroupTransforms({ page, context, urls, template, company, output, mark }) {
  const label = company ? 'company' : 'private';
  const retained = async () => {
    const response = await context.request.get(`${urls.designer}/api/pvad/v1/designer/templates/${template.id}`);
    assert.equal(response.status(), 200); return (await response.json()).designDocument.template;
  };
  await page.getByRole('group', { name: 'Left panels', exact: true }).getByRole('button', { name: 'Layers', exact: true }).click();
  const tree = page.getByRole('tree', { name: 'Layers', exact: true });
  const leaves = tree.locator('.editor-layer-row');
  await expect(leaves).toHaveCount(2);
  await leaves.first().click(); await leaves.last().click({ modifiers: ['Shift'] });
  const actions = page.getByRole('group', { name: 'Group actions', exact: true });
  const name = `Connected group ${label}`;
  await actions.getByRole('textbox', { name: 'Group name', exact: true }).fill(name);
  await actions.getByRole('button', { name: 'Group', exact: true }).click();
  // Wrap the same two leaves inside the outer group to verify actual nesting.
  await leaves.first().click(); await leaves.last().click({ modifiers: ['Shift'] });
  const nestedName = `Nested content ${label}`;
  await actions.getByRole('textbox', { name: 'Group name', exact: true }).fill(nestedName);
  await actions.getByRole('button', { name: 'Group', exact: true }).click();

  await actions.getByRole('spinbutton', { name: 'Scale (%)', exact: true }).fill('110');
  await actions.getByRole('spinbutton', { name: 'Rotate (°)', exact: true }).fill('12');
  await actions.getByRole('button', { name: 'Apply transform', exact: true }).click();
  await expect.poll(async () => (await retained()).pages[0].elements.every(element => element.layoutTransform?.length === 6)).toBe(true);
  const before = await retained();
  await page.reload();
  await expect(tree.getByRole('treeitem', { name, exact: true })).toBeVisible();
  await expect(tree.getByRole('treeitem', { name: nestedName, exact: true })).toHaveAttribute('aria-level', '4');
  const retainedTree = (await retained()).pages[0].layerTree;
  assert.equal(retainedTree[0].children[0].kind, 'group');
  assert.equal(retainedTree[0].children[0].children.length, 2);
  assert.deepEqual(retainedTree, before.pages[0].layerTree);
  mark('workspace-nested-group-real-persistence');

  assert.deepEqual((await retained()).pages[0].elements.map(element => element.layoutTransform), before.pages[0].elements.map(element => element.layoutTransform));
  await expect(page.locator('.editor-canvas-element:not(.is-shared)').first()).toHaveCSS('transform', /^matrix\(/);
  mark('workspace-group-transform-real-persistence');
  await page.screenshot({ path: join(output, `${label}-group-transform.png`), fullPage: true });

  if (!company) return;
  for (const [fixtureName, prefix, marker] of [['group-transforms', 'group-transform', 'workspace-group-transform-mixed-visual-real-pdf'], ['nested-area-circles', 'nested-area', 'workspace-nested-area-visual-real-pdf']]) {
    const fixture = JSON.parse(readFileSync(new URL(`../../test-assets/visual-parity/${fixtureName}.json`, import.meta.url)));
    const csrf = await context.request.get(urls.designer + '/api/pvad/v1/auth/csrf');
    assert.equal(csrf.status(), 200);
    const exported = await context.request.post(urls.designer + '/api/export?format=pdf', { data: fixture, headers: { 'X-PVAD-CSRF': (await csrf.json()).token } });
    assert.equal(exported.status(), 200, 'Mixed transformed fixture must render through the authenticated API.');
    const pdf = join(output, `${prefix}-mixed.pdf`); writeFileSync(pdf, await exported.body());
    const raster = spawnSync('pdftoppm', ['-r', '72', '-singlefile', '-png', pdf, join(output, `${prefix}-pdf`)], { encoding: 'utf8' });
    assert.equal(raster.status, 0, raster.stderr);
    const visual = await context.newPage();
    const comparisons = [];
    try {
      for (const surface of ['canvas', 'preview']) {
        await visual.goto(`${urls.designer}/__visual-parity?surface=${surface}&fixture=${fixtureName}`, { waitUntil: 'networkidle' });
        const paper = visual.locator(`[data-parity-surface="${surface}"] [data-parity-page="1"]`);
        await expect(paper).toBeVisible();
        await visual.evaluate(() => document.fonts.ready);
        const capture = join(output, `${prefix}-${surface}.png`); await paper.screenshot({ path: capture });
        const diff = join(output, `${prefix}-${surface}-diff.png`);
        const compare = spawnImageMagick(['compare', '-metric', 'RMSE', capture, join(output, `${prefix}-pdf.png`), diff], { encoding: 'utf8' });
        assert.ok(compare.status === 0 || compare.status === 1, compare.stderr);
        const normalized = Number(/\(([^)]+)\)/.exec(compare.stderr)?.[1]);
        assert.ok(Number.isFinite(normalized) && normalized < 0.08, `${surface}/PDF raster RMSE ${normalized} exceeds the explicit antialias tolerance.`);
        comparisons.push({ surface, normalizedRmse: normalized, maximumRmse: 0.08 });
      }
      writeFileSync(join(output, `${prefix}-visual.json`), JSON.stringify({ fixture: fixtureName, synthetic: true, realAuthenticatedExport: true, comparisons }, null, 2));
      mark(marker);
    } finally { await visual.close(); }
  }
}
