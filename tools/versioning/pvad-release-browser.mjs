// Production bundle acceptance with synthetic authenticated API responses.
// Real API embedding and per-user persistence are covered by DesignerProductExperienceTests.
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root = fileURLToPath(new URL('../../', import.meta.url));
const require = createRequire(new URL('../../pvad-designer/package.json', import.meta.url));
const { chromium, expect } = require('@playwright/test');
const { preview } = await import(pathToFileURL(require.resolve('vite')).href);
const version = (await readFile(resolve(root, 'VERSION'), 'utf8')).trim();
const { releases } = JSON.parse(await readFile(resolve(root, 'product-metadata/pvad-releases.json'), 'utf8'));
const current = releases.find(release => release.version === version);
const output = resolve(root, 'artifacts/releases/acceptance');
await mkdir(output, { recursive: true });
const results = [];
const browser = await chromium.launch({ headless: true });
const servers = [];
async function start(directory) {
  const server = await preview({ root: resolve(root, directory), logLevel: 'error', preview: { host: '127.0.0.1', port: 0, strictPort: true } });
  servers.push(server);
  return new URL(server.resolvedUrls.local[0]).origin;
}
try {
  const docs = await start('websites/PVAD.Documentation');
  const designer = await start('pvad-designer');
  for (const [device, viewport] of Object.entries({ desktop: { width: 1440, height: 1000 }, mobile: { width: 390, height: 844 } })) {
    const page = await browser.newPage({ viewport });
    await page.goto(docs + current.documentationPath);
    const card = page.locator(`#release-notes-${version.replaceAll('.', '-')}`);
    await expect(card).toBeVisible();
    await expect(card.locator('[data-current-release]')).toHaveText('New');
    assert.equal(await card.locator('.pvad-doc-release-changes li').count(), Object.values(current.changes).flat().length);
    await expect(card).toContainText(current.summary);
    if (current.migrationPath) {
      await card.getByRole('link', { name: 'Upgrade guide', exact: true }).click();
      await expect(page.locator(current.migrationPath.slice(1))).toBeVisible();
    }
    await page.screenshot({ path: resolve(output, `documentation-${device}.png`) });
    await page.close();
    results.push({ device, scenario: 'shared concise notes, current marker and upgrade destination', passed: true });
    for (const scenario of ['missing', 'stale-text', 'unread']) {
      const context = await browser.newContext({ viewport, serviceWorkers: 'block' });
      const reads = new Set(releases.filter(release => release.version !== version).map(release => release.version));
      let rejectRead = true;
      const readRequests = [];
      const errors = [];
      await context.route('**/*', async route => {
        const url = new URL(route.request().url());
        if (url.origin !== designer) return route.fulfill({ status: 200, body: '' });
        if (!url.pathname.startsWith('/api/')) return route.continue();
        if (url.pathname.endsWith('/auth/me')) return route.fulfill({ json: {
          id: 'synthetic-release-user', email: 'synthetic@example.invalid', username: 'synthetic', displayName: 'Synthetic Reviewer',
          roles: ['System Administrator'], apiVersion: '1', permissions: ['designer.access', 'designer.pdf.access', 'designer.pdf.templates.read'],
          organizations: [{ id: 'synthetic-release-org', name: 'Synthetic Workspace', slug: 'synthetic' }], activeOrganizationId: 'synthetic-release-org', lastLoginAt: null,
        } });
        if (url.pathname.endsWith('/auth/csrf')) return route.fulfill({ json: { token: 'synthetic-csrf' } });
        if (url.pathname.endsWith('/designer/releases')) return route.fulfill({ json: {
          releases: scenario === 'missing' ? releases.filter(release => release.version !== version)
            : scenario === 'stale-text' ? releases.map(release => release.version === version ? { ...release, summary: 'Outdated notes.' } : release) : releases,
          readVersions: [...reads],
        } });
        if (url.pathname.endsWith(`/releases/${version}/read`)) {
          assert.equal(route.request().method(), 'PUT');
          readRequests.push(version);
          if (rejectRead) return route.fulfill({ status: 503, json: {} });
          reads.add(version);
          return route.fulfill({ status: 204 });
        }
        if (route.request().method() === 'GET' && url.pathname.endsWith('/designer/templates'))
          return route.fulfill({ json: {items: [], total: 0, page: 1, pageSize: 50} });
        if (url.pathname.endsWith('/designer/features')) return route.fulfill({ json: [] });
        if (url.pathname.endsWith('/unread-count')) return route.fulfill({ json: { unread: reads.has(version) ? 0 : 1, persistent: 0, releases: reads.has(version) ? 0 : 1 } });
        if (url.pathname.endsWith('/notifications')) return route.fulfill({ json: { items: [], total: 0, page: 1, pageSize: 50 } });
        if (url.pathname.endsWith('/telemetry/browser')) return route.fulfill({ status: 204 });
        errors.push(`Unexpected release acceptance API operation: ${route.request().method()} ${url.pathname}`);
        return route.fulfill({ status: 501, json: {} });
      });
      const page = await context.newPage();
      page.on('pageerror', error => errors.push(error.message));
      try {
        await page.goto(designer);
        await expect(page.locator('.pdf-home')).toBeVisible();
        if (scenario !== 'unread') {
          await expect(page.locator('.pvad-release-sync-warning')).toBeVisible();
          await expect(page.locator('.pvad-product-panel')).toHaveCount(0);
          assert.equal(readRequests.length, 0);
        } else {
          await expect(page.locator('.pvad-release-notes')).toContainText(current.title);
          await expect(page.locator('.pvad-release-notes')).toContainText(current.summary);
          assert.equal(await page.locator('.pvad-release-notes li').count(), Object.values(current.changes).flat().length);
          await page.screenshot({ path: resolve(output, `designer-${device}-current-notes.png`) });
          await page.locator('.pvad-product-panel > header button').click();
          await page.locator('.pvad-notification-trigger').click();
          await expect(page.locator('.pvad-release-new')).toHaveCount(1);
          rejectRead = false;
          await page.getByRole('button', { name: current.title, exact: true }).click();
          await expect.poll(() => reads.has(version)).toBe(true);
          await page.reload();
          await expect(page.locator('.pdf-home')).toBeVisible();
          await expect(page.locator('.pvad-product-panel')).toHaveCount(0);
          await page.locator('.pvad-notification-trigger').click();
          await expect(page.locator('.pvad-release-new')).toHaveCount(0);
        }
        await page.screenshot({ path: resolve(output, `designer-${device}-${scenario}.png`) });
        assert.deepEqual(errors, []);
        results.push({ device, scenario, passed: true });
      } finally { await context.close(); }
    }
  }
} finally {
  await browser.close();
  for (const server of servers) await new Promise((resolve, reject) => server.httpServer.close(error => error ? reject(error) : resolve()));
  await writeFile(resolve(output, 'report.json'), JSON.stringify({ version, status: results.length === 8 ? 'passed' : 'failed', scope: 'Production frontend bundles with synthetic API responses; real per-user persistence is tested separately in API tests.', results }, null, 2) + '\n');
}
console.log(`Release acceptance passed: ${results.length} desktop/mobile scenarios.`);
