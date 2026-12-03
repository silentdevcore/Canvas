import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
const permissions = [...readFileSync(path.resolve('src/auth/designerPermissions.ts'), 'utf8').matchAll(/\w+: '(designer\.[^']+)'/g)].map(row => row[1]);

const designer = 'http://127.0.0.1:5186', account = 'http://127.0.0.1:5188';
const owner = '11111111-1111-1111-1111-111111111111', organization = '22222222-2222-2222-2222-222222222222';
const oldId = '33333333-3333-3333-3333-333333333333', newId = '44444444-4444-4444-4444-444444444444';
const policy = readFileSync(path.resolve('../src/Licensing/PVAD.Licensing/PvadAccountLicensePolicy.cs'), 'utf8');

test('notifications leave controls reachable and preserve pointer and keyboard actions', async ({ page }) => {
  await fixture(page, true);
  const mobile = test.info().project.use.isMobile;
  await page.goto(`${designer}${mobile ? '/' : '/pdf/create'}`);
  if (!mobile) await page.getByRole('button', { name: 'Preview', exact: true }).click();
  await page.evaluate(async () => {
    const { notify } = await import('/src/notifications/toast.tsx');
    notify.success('Template published', { id: 'nonblocking-notice', duration: 60_000 });
  });
  const notice = page.locator('.pvad-toast').filter({ hasText: 'Template published' });
  await expect(notice).toBeVisible();
  await expect(notice).toHaveCSS('pointer-events', 'none');
  await expect.poll(async () => {
    const box = await notice.boundingBox();
    return !!box && box.y + box.height <= page.viewportSize()!.height - 8;
  }).toBe(true);
  const bounds = await notice.boundingBox();
  expect(bounds).not.toBeNull();
  expect(bounds!.y).toBeGreaterThan(page.viewportSize()!.height / 2);
  if (!mobile) {
    await page.getByRole('button', { name: 'Export', exact: true }).click();
    await expect(page.getByRole('button', { name: /Export PDF/ })).toBeVisible();
    await expect(notice).toBeVisible();
  }
  // Exercise actual browser hit testing underneath the still-visible notice.
  await page.evaluate(({ x, y }) => {
    const button = document.createElement('button');
    button.id = 'under-notice'; button.textContent = 'Underlying test control';
    Object.assign(button.style, { position: 'fixed', left: `${x}px`, top: `${y}px`, width: '160px', height: '24px', zIndex: '9998' });
    button.onclick = () => button.textContent = 'Underlying control activated';
    document.body.append(button);
  }, { x: bounds!.x + 4, y: bounds!.y + 4 });
  await page.locator('#under-notice').click();
  await expect(page.locator('#under-notice')).toHaveText('Underlying control activated');
  await expect(notice).toBeVisible();
  await page.screenshot({ path: test.info().outputPath('nonblocking-notice.png'), fullPage: true });
  await page.evaluate(async () => {
    document.getElementById('under-notice')?.remove();
    const { notify } = await import('/src/notifications/toast.tsx');
    notify.dismiss();
  });
  await expect(page.locator('.pvad-toast')).toHaveCount(0);
  await page.evaluate(async () => {
    const { notify } = await import('/src/notifications/toast.tsx');
    notify.info('Short passive notice', { duration: 2000 });
  });
  const timed = page.locator('.pvad-toast').filter({ hasText: 'Short passive notice' });
  await expect(timed).toBeVisible();
  await expect.poll(async () => {
    const box = await timed.boundingBox();
    return !!box && box.y + box.height <= page.viewportSize()!.height - 8;
  }).toBe(true);
  const timedBounds = await timed.boundingBox();
  await page.mouse.move(timedBounds!.x + 8, timedBounds!.y + 8);
  await expect(timed).toHaveCount(0, { timeout: 5000 });
  for (const keyboard of [false, true]) {
    await page.evaluate(async () => {
      const { notify } = await import('/src/notifications/toast.tsx');
      notify.info('Action remains available', { id: 'action-notice', duration: 60_000,
        action: { label: 'Confirm notice action', onClick: () => document.body.dataset.noticeAction = 'activated' } });
      delete document.body.dataset.noticeAction;
    });
    const action = page.getByRole('button', { name: 'Confirm notice action' });
    await expect(action).toHaveCSS('pointer-events', 'auto');
    if (keyboard) { await action.focus(); await action.press('Enter'); }
    else await action.click();
    await expect(page.locator('body')).toHaveAttribute('data-notice-action', 'activated');
    await expect(action).toHaveCount(0);
  }
});

function capabilities(company: boolean) {
  return [...policy.matchAll(/new\("([a-z0-9.-]+)", (Allow|Deny|Approval|Undecided|Deferred)(?:, (Allow|Deny|Approval|Undecided|Deferred))?\)/g)]
    .filter(row => (company ? row[3] ?? 'Allow' : row[2]) === 'Allow').map(row => row[1]);
}

async function fixture(page: Page, company: boolean) {
  let renewals = 0, imports = 0;
  const license = (id: string) => ({ id, organizationId: company ? organization : null, ownerUserId: company ? null : owner,
    previousLicenseId: id === oldId ? null : oldId, model: 'Subscription', issuedAt: '2026-01-01T00:00:00Z',
    validFrom: '2026-01-01T00:00:00Z', validUntil: id === oldId ? '2026-04-01T00:00:00Z' : '2099-04-01T00:00:00Z',
    updatesUntil: null, artifactSha256: 'a'.repeat(64) });
  await page.addInitScript(() => { localStorage.setItem('i18nextLng', 'en'); });
  await page.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname;
    let body: unknown = [];
    if (path.endsWith('/auth/me')) body = { id: owner, username: 'synthetic', email: 'synthetic@example.test', displayName: 'Synthetic account',
      roles: ['Organization Administrator'], permissions: [...permissions, 'account.licenses.read'],
      accountCapabilities: capabilities(company), organizations: [{ id: organization, name: 'Synthetic', slug: 'synthetic' }],
      activeOrganizationId: organization, canReadPersonalNativeLicenses: !company, lastLoginAt: null };
    else if (path.endsWith('/auth/csrf')) body = { token: 'synthetic-ui-csrf' };
    else if (path.endsWith('/account/profile')) body = { id: owner, displayName: 'Synthetic', legalPolicyAvailable: true,
      requiresTermsAcceptance: false, requiresPrivacyAcknowledgement: false };
    else if (path.endsWith('/preferences/element-favorites')) body = { elementTypes: [] };
    else if (path.endsWith('/releases')) body = { releases: [], readVersions: [] };
    else if (path.endsWith('/notifications/unread-count')) body = { unread: 0 };
    else if (path.endsWith('/notifications')) body = { items: [], total: 0 };
    else if (path.endsWith('/renew-free')) {
      expect(route.request().method()).toBe('POST');
      expect(route.request().headers()['x-pvad-csrf']).toBe('synthetic-ui-csrf');
      expect(route.request().postDataJSON()).toEqual({}); renewals++;
      body = license(newId);
    } else if (path.endsWith('/native-licenses')) body = { items: renewals ? [license(newId), license(oldId)] : [license(oldId)], total: renewals ? 2 : 1 };
    else if (path.includes('/native-licenses/') && path.endsWith('/download')) {
      return route.fulfill({ contentType: 'application/json', headers: { 'Content-Disposition': 'attachment; filename="synthetic-license.json"' },
        body: JSON.stringify({ syntheticUiDownload: true }) });
    } else if (path.includes('/native-licenses/')) {
      const id = path.split('/').at(-1)!;
      body = { license: license(id), grants: [{ product: 'pdf', providers: [] }], redistributionAllowed: false,
        gracePeriodDays: 0, renewedByLicenseId: id === oldId && renewals ? newId : null,
        freeRenewal: { availableAt: license(id).validUntil, canRenew: id === oldId && renewals === 0 } };
    } else if (path.endsWith('/spreadsheet/import')) {
      imports++;
      return route.fulfill({ status: 403, contentType: 'application/problem+json',
        body: JSON.stringify({ title: 'Account capability denied', detail: 'This operation is not included in this account\'s rights.', code: 'PVAD_ACCOUNT_CAPABILITY_DENIED' }) });
    }
    return route.fulfill({ contentType: 'application/json', body: JSON.stringify(body) });
  });
  return { renewals: () => renewals, imports: () => imports };
}

test('Create PDF workspace keeps navigation, favorites and primary actions usable', async ({ page }) => {
  await fixture(page, true);
  let favorites = ['text'];
  await page.route('**/api/pvad/v1/designer/preferences/element-favorites', route => {
    if (route.request().method() === 'PUT') favorites = route.request().postDataJSON().elementTypes;
    return route.fulfill({ json: { elementTypes: favorites } });
  });
  await page.goto(`${designer}/pdf/create`);
  await expect(page.locator('.hub-layout--pdf-workspace')).toBeVisible();
  await expect(page.locator('.hub-sidebar')).toHaveClass(/is-collapsed/);
  if (test.info().project.use.isMobile) {
    await expect(page.locator('.editor-mobile-overlay')).toBeVisible();
    return;
  }
  const storageNotice = page.locator('[data-pvad-storage-notice]');
  if (await storageNotice.isVisible()) await storageNotice.getByRole('button', { name: 'Understood' }).click();
  const preview = page.getByRole('button', { name: 'Preview', exact: true });
  const stage = page.locator('.editor-stage');
  for (const width of [1280, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(preview).toBeInViewport();
    await preview.click({ trial: true });
    const canvas = await stage.boundingBox();
    expect(canvas!.width).toBeGreaterThan(width - 750);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  const favoriteGroup = page.locator('.editor-tool-group').filter({ has: page.getByRole('button', { name: /^Favorites/ }) });
  await expect(favoriteGroup).toBeVisible();
  await expect(page.locator('.editor-canvas-element:not(.is-shared)')).toHaveCount(0);
  await favoriteGroup.getByRole('button', { name: 'Remove from Favorites', exact: true }).click();
  await expect(favoriteGroup).toContainText('Use the star beside an element');
  await expect(page.locator('.editor-canvas-element:not(.is-shared)')).toHaveCount(0);
  const textTool = page.getByRole('button', { name: /single line text block/i }).first();
  await textTool.locator('..').getByRole('button', { name: 'Add to Favorites', exact: true }).click();
  await expect(favoriteGroup).toBeVisible();
  await favoriteGroup.getByRole('button', { name: /single line text block/i }).click();
  await expect(page.locator('.editor-canvas-element:not(.is-shared)')).toHaveCount(1);
  await page.locator('.hub-sidebar-toggle').click();
  await expect(page.locator('.hub-sidebar')).not.toHaveClass(/is-collapsed/);
  await expect(preview).toBeInViewport();
  await preview.click({ trial: true });
  await page.locator('.hub-sidebar-toggle').click();
  await page.screenshot({ path: test.info().outputPath('create-pdf-workspace.png'), fullPage: true });
  await page.reload();
  await expect(page.locator('.hub-sidebar')).toHaveClass(/is-collapsed/);
  await expect(favoriteGroup).toBeVisible();
});

test('Compact PDF elements preserve search, keyboard favorites, drag and save rollback', async ({ page }) => {
  test.skip(Boolean(test.info().project.use.isMobile), 'Visual editing remains desktop-only.');
  await fixture(page, true);
  let favorites = ['text'];
  let failSave = false;
  await page.route('**/api/pvad/v1/designer/preferences/element-favorites', route => {
    if (route.request().method() === 'PUT') {
      if (failSave) return route.fulfill({ status: 503, json: { message: 'Unavailable' } });
      favorites = route.request().postDataJSON().elementTypes;
    }
    return route.fulfill({ json: { elementTypes: favorites } });
  });
  await page.goto(`${designer}/pdf/create`);
  const group = page.locator('.editor-tool-group--favorites');
  const search = page.getByRole('textbox', { name: 'Search elements', exact: true });
  const canvasElements = page.locator('.editor-canvas-element:not(.is-shared)');
  await expect(group.locator('.editor-tool-row')).toHaveCount(1);
  const row = await group.locator('.editor-tool-row').boundingBox();
  expect(row!.height).toBeLessThan(55);
  await search.fill('zz-no-element');
  await expect(group).toContainText('No Favorites match this search or document mode.');
  await expect(page.locator('.editor-tool-list')).toContainText('No matching elements');
  await search.fill('single line text block');
  await expect(group.locator('.editor-tool-row')).toHaveCount(1);
  await search.clear();
  await group.getByRole('button', { name: 'Remove from Favorites', exact: true }).focus();
  await page.keyboard.press('Space');
  await expect(group).toContainText('Use the star beside an element');
  await expect(canvasElements).toHaveCount(0);
  const text = page.getByRole('button', { name: /single line text block/i }).first();
  await text.locator('..').getByRole('button', { name: 'Add to Favorites', exact: true }).focus();
  await page.keyboard.press('Space');
  await expect(group.locator('.editor-tool-row')).toHaveCount(1);
  await expect(canvasElements).toHaveCount(0);
  await group.getByRole('button', { name: /single line text block/i }).dragTo(page.locator('.editor-page'));
  await expect(canvasElements).toHaveCount(1);
  failSave = true;
  await group.getByRole('button', { name: 'Remove from Favorites', exact: true }).click();
  await expect(group.getByRole('button', { name: 'Remove from Favorites', exact: true })).toBeVisible();
  await expect(page.locator('.pvad-toast')).toContainText('Favorites');
  await expect(canvasElements).toHaveCount(1);
  await page.screenshot({ path: test.info().outputPath('create-pdf-compact-favorites.png'), fullPage: true });
  await page.reload();
  await expect(group.locator('.editor-tool-row')).toHaveCount(1);
});

test('Create PDF fits the page and keeps manual zoom across layout changes', async ({ page }) => {
  test.skip(Boolean(test.info().project.use.isMobile), 'Visual editing remains desktop-only.');
  await fixture(page, true);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${designer}/pdf/create`);
  const fit = page.getByRole('button', { name: 'Fit page', exact: true });
  await expect(fit).toHaveAttribute('aria-pressed', 'true');
  const zoom = page.locator('.editor-stage-zoom > span');
  const assertFits = async () => {
    await expect.poll(async () => page.locator('.editor-page-viewport').evaluate(viewport => {
      const frame = viewport.querySelector('.editor-page-scale-frame')!.getBoundingClientRect();
      const box = viewport.getBoundingClientRect();
      return frame.left >= box.left && frame.right <= box.right + 1 && frame.top >= box.top && frame.bottom <= box.bottom + 1 && box.bottom <= innerHeight;
    })).toBe(true);
  };
  await assertFits();
  for (const width of [1280, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await page.locator('.hub-sidebar-toggle').click();
    await assertFits();
    await expect(page.getByRole('button', { name: 'Preview', exact: true })).toBeInViewport();
  }
  await page.getByRole('button', { name: 'Zoom in (⌘+)', exact: true }).click();
  await expect(fit).toHaveAttribute('aria-pressed', 'false');
  const manualZoom = await zoom.innerText();
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.locator('.hub-sidebar-toggle').click();
  await expect(zoom).toHaveText(manualZoom);
  await page.keyboard.press('Control+0');
  await expect(zoom).toHaveText('100%');
  await expect(fit).toHaveAttribute('aria-pressed', 'false');
  await fit.click();
  await expect(fit).toHaveAttribute('aria-pressed', 'true');
  await assertFits();
  await page.getByRole('button', { name: 'Landscape', exact: true }).click();
  await assertFits();
  await page.getByRole('button', { name: 'Portrait', exact: true }).click();
  await assertFits();
  const actions = page.getByRole('button', { name: 'Design actions', exact: true });
  await actions.click();
  const menu = page.locator('.editor-brand-menu');
  for (const action of ['Open PVADP project', 'Save PVADP project', 'Find & Replace', 'Export code (JSON / C#)', 'Help (F1)']) {
    await expect(menu.getByRole('button', { name: action, exact: true })).toBeVisible();
  }
  await menu.getByRole('button', { name: 'Help (F1)', exact: true }).focus();
  await page.keyboard.press('Escape');
  await expect(menu).toHaveCount(0);
  await expect(actions).toBeFocused();
  await page.getByRole('button', { name: /single line text block/i }).first().click();
  const element = page.locator('.editor-canvas-element:not(.is-shared)');
  await expect(element).toHaveCount(1);
  const before = await element.evaluate(el => ({ left: (el as HTMLElement).style.left, top: (el as HTMLElement).style.top, width: (el as HTMLElement).style.width }));
  await page.getByRole('button', { name: 'Zoom in (⌘+)', exact: true }).click();
  await expect.poll(() => element.evaluate(el => ({ left: (el as HTMLElement).style.left, top: (el as HTMLElement).style.top, width: (el as HTMLElement).style.width }))).toEqual(before);
  await fit.click();
  await assertFits();
  await page.screenshot({ path: test.info().outputPath('create-pdf-fit-page.png'), fullPage: true });
  await page.getByRole('button', { name: 'Word', exact: true }).click();
  await expect(fit).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Open PVADP project', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'PDF', exact: true }).click();
  await expect(element).toHaveCount(1);
  await assertFits();
  for (const [language, label] of [['de', 'Seite einpassen'], ['fr', 'Ajuster la page'], ['es', 'Ajustar página'], ['it', 'Adatta pagina'], ['ar', 'ملاءمة الصفحة']]) {
    await page.locator('.pdf-language-switcher:visible').first().selectOption(language);
    await expect(page.getByRole('button', { name: label, exact: true })).toBeVisible();
    await assertFits();
    await expect(page.locator('.editor-topbar-actions .editor-primary-button')).toBeInViewport();
    await page.locator('.editor-brand-menu-wrap > button').click();
    const bounds = await menu.boundingBox();
    expect(bounds!.x).toBeGreaterThanOrEqual(0);
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(1280);
    await page.keyboard.press('Escape');
    await expect(menu).toHaveCount(0);
  }
});

test('Contextual PDF inspector keeps editing, disclosures and multiple selection usable', async ({ page }) => {
  test.skip(Boolean(test.info().project.use.isMobile), 'Visual editing remains desktop-only.');
  await fixture(page, true);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${designer}/pdf/create`);
  const inspector = page.locator('.editor-inspector-panel');
  await expect(inspector.getByRole('button', { name: 'Page', exact: true })).toBeVisible();
  await expect(inspector.getByRole('button', { name: 'Page', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(inspector.getByRole('button', { name: 'Element', exact: true })).toBeDisabled();
  await expect(page.locator('.editor-topbar-actions').getByTitle('Page Settings', { exact: true })).toHaveCount(0);
  const advancedDocument = inspector.locator('details').filter({ has: page.locator('summary', { hasText: /^Advanced document settings$/ }) });
  await expect(advancedDocument).not.toHaveAttribute('open', '');
  await advancedDocument.locator(':scope > summary').focus();
  await page.keyboard.press('Enter');
  await expect(advancedDocument).toHaveAttribute('open', '');
  await advancedDocument.locator(':scope > summary').click();
  await page.getByRole('button', { name: /single line text block/i }).first().click();
  await expect(inspector.getByRole('button', { name: 'Element', exact: true })).toBeVisible();
  const text = page.locator('.editor-canvas-element:not(.is-shared)').first();
  await inspector.getByPlaceholder('Text content or {{KEY}}', { exact: true }).fill('Inspector review');
  await inspector.getByLabel('Font size', { exact: true }).fill('22');
  await expect(text).toContainText('Inspector review');
  await inspector.getByRole('button', { name: 'Page', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(inspector.getByRole('button', { name: 'Page', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(inspector.getByRole('combobox', { name: 'Unit', exact: true })).toBeVisible();
  await expect(inspector.getByRole('button', { name: 'Element', exact: true })).toBeEnabled();
  await inspector.getByRole('button', { name: 'Landscape', exact: true }).click();
  await inspector.getByRole('button', { name: 'Element', exact: true }).focus();
  await page.keyboard.press('Space');
  await expect(inspector.getByRole('button', { name: 'Element', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(inspector.getByPlaceholder('Text content or {{KEY}}', { exact: true })).toHaveValue('Inspector review');
  await expect(inspector.getByLabel('Font size', { exact: true })).toHaveValue('22');
  await inspector.getByRole('button', { name: 'Page', exact: true }).click();
  await text.click();
  await expect(inspector.getByRole('button', { name: 'Element', exact: true })).toHaveAttribute('aria-pressed', 'true');

  await inspector.getByLabel('X', { exact: true }).fill('120');
  await expect(text).toHaveCSS('left', '120px');
  const primary = inspector.locator('.editor-inspector-primary');
  const layout = inspector.locator('details').filter({ has: page.locator('summary', { hasText: /^Position and layout$/ }) });
  const primaryBounds = await primary.boundingBox();
  await layout.scrollIntoViewIfNeeded();
  const layoutBounds = await layout.boundingBox();
  expect(primaryBounds!.y).toBeLessThan(layoutBounds!.y);
  const structure = inspector.locator('details').filter({ has: page.locator('summary', { hasText: /^Structure and validation$/ }) });
  await expect(structure).not.toHaveAttribute('open', '');
  await structure.locator(':scope > summary').click();
  await expect(inspector.getByTestId('accessibility-inspector')).toBeVisible();
  await structure.getByRole('combobox').first().selectOption('1');
  await structure.locator(':scope > summary').click();
  await page.locator('.editor-tool-button').filter({ has: page.locator('strong', { hasText: /^Image$/ }) }).first().click();
  await expect(inspector.getByRole('combobox', { name: 'Fit Mode', exact: true })).toBeInViewport();
  await inspector.getByRole('combobox', { name: 'Fit Mode', exact: true }).selectOption('cover');
  await expect(inspector.getByLabel('Font size', { exact: true })).toHaveCount(0);
  await expect(structure).not.toHaveAttribute('open', '');
  await page.getByRole('group', { name: 'Left panels', exact: true }).getByRole('button', { name: 'Layers', exact: true }).click();
  const rows = page.locator('.editor-tool-panel .editor-layer-row');
  await expect(rows).toHaveCount(2);
  await rows.first().click();
  await rows.last().click({ modifiers: ['Shift'] });
  await inspector.getByRole('button', { name: 'Element', exact: true }).click();
  await expect(inspector.getByRole('status')).toHaveText('2 elements selected');
  await expect(inspector.getByLabel('Font size', { exact: true })).toHaveValue('22');
  await expect(inspector.getByPlaceholder('Text content or {{KEY}}', { exact: true })).toHaveCount(0);
  await page.screenshot({ path: test.info().outputPath('create-pdf-contextual-inspector.png'), fullPage: true });
  await inspector.getByRole('button', { name: 'Page', exact: true }).click();
  await expect(inspector.getByRole('button', { name: 'Page', exact: true })).toBeVisible();
  await expect(inspector.locator('.editor-selection-summary')).toHaveCount(0);
  await inspector.getByRole('button', { name: 'Element', exact: true }).click();
  await expect(inspector.getByRole('status')).toHaveText('2 elements selected');
  await expect(inspector.getByLabel('Font size', { exact: true })).toHaveValue('22');
  await inspector.getByRole('button', { name: 'Page', exact: true }).click();
  await expect(page.locator('.editor-canvas-element:not(.is-shared)')).toHaveCount(2);
  await page.keyboard.press('Escape');
  await expect(inspector.getByRole('button', { name: 'Page', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(inspector.getByRole('button', { name: 'Element', exact: true })).toBeDisabled();
  for (const language of ['de', 'fr', 'es', 'it', 'ar']) {
    await page.locator('.pdf-language-switcher:visible').first().selectOption(language);
    await expect(inspector.locator('.editor-inspector-group > summary').first()).toBeVisible();
  }
  await page.locator('.editor-doc-mode-toggle button').nth(1).click();
  await expect(inspector.locator('.editor-inspector-group')).toHaveCount(0);
  await expect(page.locator('.editor-canvas-element:not(.is-shared)')).toHaveCount(2);
  await expect(page.locator('.editor-topbar-actions .editor-icon-button--pending')).toBeVisible();
});

test('PDF rulers follow document units, orientation, zoom, scrolling and RTL', async ({ page }) => {
  test.skip(Boolean(test.info().project.use.isMobile), 'Visual editing remains desktop-only.');
  await fixture(page, true);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`${designer}/pdf/create`);
  const horizontal = page.locator('.editor-ruler-horizontal');
  const vertical = page.locator('.editor-ruler-vertical');
  const viewport = page.locator('.editor-page-viewport');
  const checkAlignment = async (factor: number) => {
    await expect.poll(() => page.evaluate(factor => {
      const page = document.querySelector('.editor-page-content')!.getBoundingClientRect();
      const zoom = new DOMMatrix(getComputedStyle(document.querySelector('.editor-page')!).transform).a;
      return ['horizontal', 'vertical'].every(axis => {
        const svg = document.querySelector(`.editor-ruler-${axis}`)! as SVGSVGElement;
        const tick = svg.querySelector('g[data-ruler-value]');
        if (!tick) return false;
        const value = Number(tick.getAttribute('data-ruler-value'));
        const line = tick.querySelector('line')!;
        const bounds = svg.getBoundingClientRect();
        const location = axis === 'horizontal'
          ? bounds.left + Number(line.getAttribute('x1')) * bounds.width / svg.clientWidth
          : bounds.top + Number(line.getAttribute('y1')) * bounds.height / svg.clientHeight;
        const expected = (axis === 'horizontal' ? page.left : page.top) + value * factor * zoom;
        return Math.abs(location - expected) < 1;
      });
    }, factor)).toBe(true);
  };
  await expect(horizontal).toBeVisible();
  await expect(vertical).toBeVisible();
  for (const [unit, factor] of [['mm', 2.8346], ['cm', 28.346], ['in', 72], ['pt', 1], ['px', 1]] as const) {
    await page.locator('.editor-inspector-panel').getByRole('combobox', { name: 'Unit', exact: true }).selectOption(unit);
    await expect(page.locator('.editor-ruler-unit')).toHaveText(unit);
    await checkAlignment(factor);
  }
  await page.getByRole('button', { name: 'Landscape', exact: true }).click();
  await checkAlignment(1);
  await page.locator('.hub-sidebar-toggle').click();
  await page.setViewportSize({ width: 1280, height: 700 });
  await page.keyboard.press('Control+0');
  await expect(page.locator('.editor-stage-zoom > span')).toHaveText('100%');
  await viewport.evaluate(element => { element.scrollLeft = 120; element.scrollTop = 120; });
  await expect.poll(() => viewport.evaluate(element => element.scrollLeft)).toBeGreaterThan(0);
  await expect.poll(() => viewport.evaluate(element => element.scrollTop)).toBeGreaterThan(0);
  await checkAlignment(1);
  await page.getByRole('button', { name: 'Fit page', exact: true }).click();
  await checkAlignment(1);
  await page.setViewportSize({ width: 1440, height: 900 });
  await checkAlignment(1);
  await page.getByRole('button', { name: /single line text block/i }).first().click();
  await expect(page.locator('.editor-canvas-element:not(.is-shared)')).toHaveCount(1);
  await page.locator('.pdf-language-switcher:visible').first().selectOption('ar');
  await checkAlignment(1);
  const bounds = await viewport.boundingBox();
  const side = await vertical.boundingBox();
  expect(side!.x + side!.width).toBeLessThanOrEqual(bounds!.x + 1);
  await page.screenshot({ path: test.info().outputPath('create-pdf-rulers-rtl.png'), fullPage: true });
  await page.setViewportSize({ width: 1000, height: 900 });
  await checkAlignment(1);
  expect((await page.locator('.editor-page-scale-frame').boundingBox())!.height).toBeGreaterThan(100);
  await page.locator('.editor-doc-mode-toggle button').nth(1).click();
  await expect(horizontal).toHaveCount(0);
});

test('Workspace toolbar preserves design state across views and exports the current PDF', async ({ page }) => {
  test.skip(Boolean(test.info().project.use.isMobile), 'Visual editing remains desktop-only.');
  await fixture(page, true);
  const id = '55555555-5555-5555-5555-555555555555';
  let revision = 1;
  let design: any = { template: { id, name: 'Toolbar document', category: 'test', description: '',
    pages: [{ id: 'page-1', elements: [] }], sharedElements: [], data: {} },
    pageSettings: { width: 595, height: 842 }, jsonData: {}, documentMode: 'pdf', currentPageIndex: 0 };
  const server = () => ({ id, name: design.template.name, description: '', status: 'Draft', revision,
    designDocument: design, checksum: 'synthetic', schemaVersion: '1.0', designerVersion: '1.1.0',
    publishedVersionId: null, updatedAt: '2026-01-01T00:00:00Z', tags: [] });
  await page.route(`**/api/pvad/v1/designer/templates/${id}**`, route => {
    if (new URL(route.request().url()).pathname.includes('code-workspace')) return route.fulfill({ json: {
      id: 'workspace', templateId: id, revision: 1, baseTemplateRevision: revision, persisted: true,
      json: { source: JSON.stringify(design.template), checksum: 'x' },
      cSharpModel: { source: '', checksum: '' }, cSharpPdf: { source: '', checksum: '' }, cSharpBase64: { source: '', checksum: '' },
      canonicalDesign: { ...design.template, pageSettings: design.pageSettings }, sourceMap: [], canonicalChecksum: 'x' } });
    if (route.request().method() === 'PUT') { design = route.request().postDataJSON().designDocument; revision++; }
    return route.fulfill({ json: server() });
  });
  const { PDFDocument } = await import('pdf-lib');
  const pdf = await PDFDocument.create(); pdf.addPage([595, 842]);
  const bytes = Buffer.from(await pdf.save());
  let exports = 0;
  let payload: any;
  let fail = false;
  await page.route('**/api/templates/render-design', route => {
    exports++; payload = route.request().postDataJSON();
    return fail ? route.fulfill({ status: 503, json: { error: 'Synthetic PDF failure' } })
      : route.fulfill({ contentType: 'application/pdf', headers: { 'Content-Disposition': 'attachment; filename="toolbar.pdf"' }, body: bytes });
  });
  await page.goto(`${designer}/pdf/create?templateId=${id}`);
  await page.getByRole('button', { name: /single line text block/i }).first().click();
  const content = page.getByPlaceholder('Text content or {{KEY}}', { exact: true });
  await content.fill('Toolbar retained text');
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.locator('.hub-sidebar-toggle').click();
  expect((await page.locator('.editor-document-title span').boundingBox())!.width).toBeGreaterThan(100);
  await page.setViewportSize({ width: 1440, height: 900 });

  await page.getByTitle('Zoom in (⌘+)', { exact: true }).click();
  const zoom = await page.locator('.editor-stage-zoom > span').innerText();
  const views = page.getByRole('group', { name: 'Workspace views', exact: true });
  await views.getByRole('button', { name: 'Preview', exact: true }).click();
  await expect(views.getByRole('button', { name: 'Preview', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await views.getByRole('button', { name: 'Design', exact: true }).click();
  await expect(content).toHaveValue('Toolbar retained text');
  await expect(page.locator('.editor-stage-zoom > span')).toHaveText(zoom);
  await views.getByRole('button', { name: 'Code', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`templateId=${id}.*mode=code`));
  await expect(views.getByRole('button', { name: 'Code', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('tab', { name: /JSON/ })).toBeVisible();
  await expect(page.locator('.monaco-editor').first()).toBeVisible();
  const editor = await page.locator('.monaco-editor').first().elementHandle();
  await page.locator('.monaco-editor').first().click({ position: { x: 120, y: 25 } });
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.insertText(JSON.stringify({ ...design.template, toolbarDraft: 'retained' }));
  await views.getByRole('button', { name: 'Design', exact: true }).click();
  await expect(content).toHaveValue('Toolbar retained text');
  await expect(page.locator('.editor-stage-zoom > span')).toHaveText(zoom);
  await views.getByRole('button', { name: 'Code', exact: true }).click();
  expect(await editor!.evaluate(element => element.isConnected)).toBe(true);
  await expect(page.locator('.monaco-editor').first()).toContainText('toolbarDraft');
  await views.getByRole('button', { name: 'Design', exact: true }).click();
  const downloaded = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download PDF', exact: true }).click();
  expect((await downloaded).suggestedFilename()).toBe('toolbar.pdf');
  expect(exports).toBe(1);
  expect(JSON.stringify(payload)).toContain('Toolbar retained text');
  fail = true;
  await page.getByRole('button', { name: 'Download PDF', exact: true }).click();
  await expect(page.locator('.pvad-toast')).toContainText('Synthetic PDF failure');
  await expect(page.getByRole('button', { name: 'Download PDF', exact: true })).toBeEnabled();
  await expect(content).toHaveValue('Toolbar retained text');
  await page.screenshot({ path: test.info().outputPath('create-pdf-toolbar.png'), fullPage: true });
});

test('Workspace toolbar hides code and PDF actions without their permissions', async ({ page }) => {
  test.skip(Boolean(test.info().project.use.isMobile), 'Visual editing remains desktop-only.');
  await fixture(page, false);
  await page.route('**/api/pvad/v1/auth/me', route => route.fulfill({ json: { id: owner, username: 'synthetic', email: 'synthetic@example.test', displayName: 'Synthetic',
    roles: ['Editor'], permissions: permissions.filter(value => !['designer.code.read', 'designer.pdf.edit', 'designer.pdf.export'].includes(value)),
    accountCapabilities: capabilities(false), organizations: [{ id: organization, name: 'Synthetic', slug: 'synthetic' }], activeOrganizationId: organization } }));
  await page.goto(`${designer}/pdf/create`);
  const views = page.getByRole('group', { name: 'Workspace views', exact: true });
  await expect(views.getByRole('button', { name: 'Design', exact: true })).toBeVisible();
  await expect(views.getByRole('button', { name: 'Code', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Download PDF', exact: true })).toHaveCount(0);
  await views.getByRole('button', { name: 'Preview', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Download PDF', exact: true })).toHaveCount(0);
  await page.route('**/api/pvad/v1/auth/me', route => route.fulfill({ json: { id: owner, username: 'synthetic', email: 'synthetic@example.test', displayName: 'Synthetic',
    roles: ['Editor'], permissions, accountCapabilities: capabilities(false).filter(value => value !== 'export.pdf'),
    organizations: [{ id: organization, name: 'Synthetic', slug: 'synthetic' }], activeOrganizationId: organization } }));
  await page.goto(`${designer}/pdf/create`);
  await expect(views.getByRole('button', { name: 'Code', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Download PDF', exact: true })).toHaveCount(0);
  await page.getByRole('group', { name: 'Left panels', exact: true }).getByRole('button', { name: 'Pages', exact: true }).click();
  await expect(page.getByTitle('Extract page to JSON', { exact: true })).toHaveCount(0);
});

test('Left page navigation preserves thumbnails, page operations and element tools', async ({ page }) => {
  test.skip(Boolean(test.info().project.use.isMobile), 'Visual editing remains desktop-only.');
  await fixture(page, true);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${designer}/pdf/create`);
  await page.getByRole('button', { name: /single line text block/i }).first().click();
  const text = page.getByPlaceholder('Text content or {{KEY}}', { exact: true });
  await text.fill('First page marker');
  const tabs = page.getByRole('group', { name: 'Left panels', exact: true });
  await tabs.getByRole('button', { name: 'Pages', exact: true }).click();
  const panel = page.locator('.editor-pages-panel');
  const pages = panel.locator('.editor-sidebar-page');
  await expect(page.locator('.editor-page-strip')).toHaveCount(0);
  await expect(pages).toHaveCount(1);
  await expect(pages.first().locator('.editor-page-miniature-content')).toContainText('First page marker');
  await expect(pages.first().getByTitle('Delete page', { exact: true })).toBeDisabled();
  const originalId = await pages.first().getAttribute('data-page-id');
  await panel.getByRole('button', { name: 'Add page', exact: true }).click();
  await expect(pages).toHaveCount(2);
  const secondId = await pages.last().getAttribute('data-page-id');
  await tabs.getByRole('button', { name: 'Elements', exact: true }).click();
  await page.getByRole('button', { name: /single line text block/i }).first().click();
  await text.fill('Second page marker');
  await tabs.getByRole('button', { name: 'Pages', exact: true }).click();
  await expect(pages.last().locator('.editor-page-miniature-content')).toContainText('Second page marker');
  await page.locator('.editor-inspector-panel').getByRole('button', { name: 'Page', exact: true }).click();
  await page.getByRole('button', { name: 'Landscape', exact: true }).click();
  const portrait = await pages.first().locator('.editor-page-miniature').boundingBox();
  const landscape = await pages.last().locator('.editor-page-miniature').boundingBox();
  expect(portrait!.height).toBeGreaterThan(portrait!.width);
  expect(landscape!.width).toBeGreaterThan(landscape!.height);

  await pages.last().getByTitle('Move page up', { exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(pages.first()).toHaveAttribute('data-page-id', secondId!);
  await expect(pages.first().locator('.editor-page-thumb-btn')).toHaveAttribute('aria-current', 'page');
  await pages.first().dragTo(pages.last());
  await expect(pages.first()).toHaveAttribute('data-page-id', originalId!);
  await expect(pages.last().locator('.editor-page-thumb-btn')).toHaveAttribute('aria-current', 'page');
  await pages.last().getByTitle('Duplicate page', { exact: true }).click();
  await expect(pages).toHaveCount(3);
  await expect(pages.last().locator('.editor-page-miniature-content')).toContainText('Second page marker');
  page.once('dialog', dialog => dialog.dismiss());
  await pages.last().getByTitle('Delete page', { exact: true }).click();
  await expect(pages).toHaveCount(3);
  page.once('dialog', dialog => dialog.accept());
  await pages.last().getByTitle('Delete page', { exact: true }).click();
  await expect(pages).toHaveCount(2);
  await pages.first().locator('.editor-page-thumb-btn').click();
  await expect(page.locator('.editor-canvas-element:not(.is-shared)')).toContainText('First page marker');
  await expect(page.locator('.editor-inspector-panel').getByRole('button', { name: 'Element', exact: true })).toBeDisabled();
  await page.screenshot({ path: test.info().outputPath('create-pdf-pages-left.png'), fullPage: true });
  await tabs.getByRole('button', { name: 'Elements', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'Search elements', exact: true })).toBeVisible();
  await expect(page.locator('.editor-tool-group--favorites')).toBeVisible();
  await page.locator('.editor-tool-mode').getByRole('button', { name: 'Content', exact: true }).click();
  await expect(page.locator('.editor-content-library')).toBeVisible();
  await tabs.getByRole('button', { name: 'Pages', exact: true }).click();
  await page.getByRole('button', { name: 'Word', exact: true }).click();
  await expect(panel).toHaveCount(0);
  await expect(page.locator('.editor-page-strip')).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Search elements', exact: true })).toBeVisible();
});

test('PDF status bar follows the active page and stays visible through layout changes', async ({ page }) => {
  test.skip(Boolean(test.info().project.use.isMobile), 'Visual editing remains desktop-only.');
  await fixture(page, true);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${designer}/pdf/create`);
  const status = page.locator('.editor-pdf-statusbar');
  const inspector = page.locator('.editor-inspector-panel');
  const tabs = page.getByRole('group', { name: 'Left panels', exact: true });
  await expect(status).toContainText('Page 1 of 1');
  await expect(status).toContainText('A4');
  await expect(status).toContainText('Portrait');
  await expect(status).toBeInViewport();
  await tabs.getByRole('button', { name: 'Pages', exact: true }).click();
  await page.getByRole('button', { name: 'Add page', exact: true }).click();
  await expect(status).toContainText('Page 2 of 2');
  await inspector.getByRole('button', { name: 'Landscape', exact: true }).click();
  await expect(status).toContainText('A4');
  await expect(status).toContainText('Landscape');
  await page.locator('.editor-pages-panel .editor-page-thumb-btn').first().click();
  await expect(status).toContainText('Page 1 of 2');
  await expect(status).toContainText('Portrait');
  await inspector.getByRole('spinbutton', { name: 'Width (px)', exact: true }).fill('500');
  await inspector.getByRole('spinbutton', { name: 'Height (px)', exact: true }).fill('700');
  await expect(status).toContainText('Custom');
  await expect(status).toContainText('500 × 700 px');
  await inspector.getByRole('combobox', { name: 'Unit', exact: true }).selectOption('mm');
  await expect(status).toContainText('mm');
  await inspector.getByRole('combobox', { name: 'Unit', exact: true }).selectOption('px');
  await inspector.getByRole('spinbutton', { name: 'Width (px)', exact: true }).fill('700');
  await expect(status).toContainText('Square');
  await inspector.getByRole('combobox', { name: 'Size', exact: true }).selectOption('Letter');
  await expect(status).toContainText('Letter');
  await page.keyboard.press('Control+0');
  await page.locator('.editor-page-viewport').evaluate(element => { element.scrollTop = 150; });
  await expect(status).toBeInViewport();
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.locator('.hub-sidebar-toggle').click();
  await expect(status).toBeInViewport();
  const bounds = await status.boundingBox();
  expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(801);
  await page.getByRole('group', { name: 'Workspace views', exact: true }).getByRole('button', { name: 'Preview', exact: true }).click();
  await expect(status).toBeHidden();
  await page.getByRole('group', { name: 'Workspace views', exact: true }).getByRole('button', { name: 'Design', exact: true }).click();
  await expect(status).toContainText('Page 1 of 2');
  for (const [language, label] of [['de', 'Seite 1 von 2'], ['fr', 'Page 1 sur 2'], ['es', 'Página 1 de 2'], ['it', 'Pagina 1 di 2'], ['ar', 'الصفحة 1 من 2']]) {
    await page.locator('.pdf-language-switcher:visible').first().selectOption(language);
    await expect(status).toContainText(label);
    await expect(status).toBeInViewport();
  }

  await page.evaluate(async () => {
    const { notify } = await import('/src/notifications/toast.tsx');
    notify.success('Status visibility check', { id: 'status-visibility', duration: 60_000 });
  });
  const notice = page.locator('.pvad-toast').filter({ hasText: 'Status visibility check' });
  await expect(notice).toBeVisible();
  await expect.poll(async () => {
    const toast = await notice.boundingBox();
    const footer = await status.boundingBox();
    return toast!.y + toast!.height <= footer!.y;
  }).toBe(true);
  await page.screenshot({ path: test.info().outputPath('create-pdf-statusbar.png'), fullPage: true });
  await page.setViewportSize({ width: 1000, height: 900 });
  await expect(status).toBeInViewport();
  await page.locator('.editor-doc-mode-toggle button').nth(1).click();
  await expect(status).toHaveCount(0);
});

for (const company of [false, true]) {
  test(`${company ? 'company' : 'private'}: document creation and own code workspace remain accessible`, async ({ page }) => {
    await fixture(page, company);
    await page.goto(`${designer}/pdf/create`);
    if (test.info().project.use.isMobile) await expect(page.locator('.editor-mobile-overlay')).toBeVisible();
    else await expect(page.getByRole('button', { name: 'Preview', exact: true })).toBeVisible();
    await page.goto(`${designer}/pdf/create?mode=code`);
    await expect(page.locator('.live-code-lang-toggle')).toBeVisible();
    await expect(page.locator('.live-code-topbar-right')).toBeVisible();
  });

  test(`${company ? 'company' : 'private'}: PDF import follows the account policy; unapproved migration is inaccessible`, async ({ page }) => {
    await fixture(page, company);
    await page.goto(`${designer}/pdf/import`);
    const choose = page.getByRole('button', { name: 'Choose PDF file' });
    if (company) await expect(choose).toBeEnabled();
    else {
      await expect(page.getByRole('heading', { name: 'Account restriction' })).toBeVisible();
      await expect(page.getByText('This operation is not included in your account rights.')).toBeVisible();
      await expect(choose).toHaveCount(0);
    }
    await page.screenshot({ path: test.info().outputPath('pdf-import-policy.png'), fullPage: true });
    await page.goto(`${designer}/pdf/migrations/code`);
    await expect(page.getByRole('heading', { name: 'Admin approval required' })).toBeVisible();
  });

  test(`${company ? 'company' : 'private'}: Account renewal offers the successor download`, async ({ page }) => {
    const state = await fixture(page, company);
    await page.goto(`${account}/licenses`);
    await expect(page.getByRole('heading', { name: 'Native library licenses' })).toBeVisible();
    await page.locator(`.account-native-detail[data-license-id="${oldId}"]`).click();
    await expect(page.getByRole('button', { name: 'Renew free license' })).toBeEnabled();
    await page.getByRole('button', { name: 'Renew free license' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Your free license has been renewed' })).toBeVisible();
    expect(state.renewals()).toBe(1);
    const download = page.locator(`a[href$="/${newId}/download"]`).first();
    const pending = page.waitForEvent('download'); await download.click();
    expect((await pending).suggestedFilename()).toBe('synthetic-license.json');
    await expect(page.getByRole('button', { name: 'Renew free license' })).toBeDisabled();
  });
}

for (const company of [false, true]) {
  test(`${company ? 'company' : 'private'}: preview quick exports enforce format capabilities`, async ({ page }) => {
    expect(capabilities(false)).not.toContain('export.json');
    await fixture(page, company);
    await page.goto(`${designer}/pdf/create`);
    if (test.info().project.use.isMobile) {
      await expect(page.locator('.editor-mobile-overlay')).toBeVisible();
      return;
    }
    await page.getByRole('button', { name: 'Preview', exact: true }).click();
    await page.getByRole('button', { name: 'Export', exact: true }).click();
    await page.screenshot({ path: test.info().outputPath('preview-format-rights.png'), fullPage: true });
    await expect(page.getByRole('button', { name: /Export PDF/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /Print.*generated PDF/ })).toBeVisible();
    if (company) {
      await expect(page.getByRole('button', { name: /Export Image/ })).toBeVisible();
      const pending = page.waitForEvent('download');
      await page.getByRole('button', { name: /Export JSON/ }).click();
      expect((await pending).suggestedFilename()).toMatch(/\.json$/);
    } else {
      await expect(page.getByRole('button', { name: /Export JSON/ })).toHaveCount(0);
      await expect(page.getByRole('button', { name: /Export Image/ })).toHaveCount(0);
    }
  });

  test(`${company ? 'company' : 'private'}: deferred XLS is neither advertised nor uploaded and account errors are explained`, async ({ page }) => {
    const state = await fixture(page, company);
    await page.goto(`${designer}/spreadsheet/import`);
    const input = page.locator('input[type=file]');
    await expect(input).toHaveAttribute('accept', '.xlsx,.csv,.tsv,.json');
    await expect(page.locator('.mgr-heading')).not.toContainText('.xls,');
    await input.setInputFiles({ name: 'synthetic.xls', mimeType: 'application/vnd.ms-excel', buffer: Buffer.from('synthetic') });
    await expect(page.getByRole('alert')).toHaveText('XLS import is not available yet. Choose one of the listed formats.');
    expect(state.imports()).toBe(0);
    await input.setInputFiles({ name: 'synthetic.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: Buffer.from('synthetic') });
    await expect(page.getByRole('alert')).toHaveText('This operation is not included in your account rights.');
    expect(state.imports()).toBe(1);
    await page.screenshot({ path: test.info().outputPath('spreadsheet-format-rights.png'), fullPage: true });
  });
}


test('Workspace panels hide, restore and persist without changing the document', async ({ page }) => {
  test.skip(Boolean(test.info().project.use.isMobile), 'Visual editing remains desktop-only.');
  await fixture(page, true);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${designer}/pdf/create`);
  await page.getByRole('button', { name: /single line text block/i }).first().click();
  const canvas = page.locator('.editor-canvas-element:not(.is-shared)');
  const before = await canvas.first().evaluate(element => { const style = (element as HTMLElement).style; return [style.left, style.top, style.width, style.height]; });
  const view = page.locator('.editor-view-menu');
  const nav = page.getByRole('group', { name: 'Left panels', exact: true });
  await nav.getByRole('button', { name: 'Layers', exact: true }).click();
  await expect(page.locator('.editor-tool-panel .editor-layer-row')).toHaveCount(1);
  await view.locator('summary').click();
  await view.getByLabel('Layers', { exact: true }).uncheck();
  await expect(nav.getByRole('button', { name: 'Elements', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await view.getByLabel('Elements', { exact: true }).uncheck();
  await view.getByLabel('Pages', { exact: true }).uncheck();
  await view.getByLabel('Properties', { exact: true }).uncheck();
  await expect(page.locator('.editor-tool-panel')).toBeHidden();
  await expect(page.locator('.editor-inspector-panel')).toBeHidden();
  await expect(canvas).toHaveCount(1);
  expect(await canvas.first().evaluate(element => { const style = (element as HTMLElement).style; return [style.left, style.top, style.width, style.height]; })).toEqual(before);
  await expect(page.getByRole('button', { name: 'Download PDF', exact: true })).toBeInViewport();
  await page.reload();
  await expect(page.locator('.editor-tool-panel')).toBeHidden();
  await expect(page.locator('.editor-inspector-panel')).toBeHidden();
  await view.locator('summary').click();
  await view.getByRole('button', { name: 'Restore default view', exact: true }).click();
  await expect(page.locator('.editor-tool-panel')).toBeVisible();
  await expect(page.locator('.editor-inspector-panel')).toBeVisible();
  await view.getByLabel('Properties', { exact: true }).focus();
  await page.keyboard.press('Escape');
  await expect(view).not.toHaveAttribute('open', '');
  await expect(view.locator('summary')).toBeFocused();
  await page.screenshot({ path: test.info().outputPath('workspace-panels.png'), fullPage: true });
});

test('Layer tree expands groups, selects across pages and keeps keyboard navigation off the canvas', async ({ page }) => {
  test.skip(Boolean(test.info().project.use.isMobile), 'Visual editing remains desktop-only.');
  await fixture(page, true);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${designer}/pdf/create`);
  await expect(page.locator('.editor-shell--pdf-workspace')).toBeVisible();
  await page.evaluate(async () => {
    const { useEditorStore } = await import('/src/store.ts');
    const state = useEditorStore.getState();
    const element = (id: string) => ({ id, name: id, type: 'text', content: id, x: 80, y: 100, width: 180, height: 40 });
    useEditorStore.setState({ currentPageIndex: 0, currentTemplate: { ...state.currentTemplate, name: 'Layer test', pages: [
      { id: 'tree-page-one', elements: [element('Title'), element('Amount')], layerTree: [
        { kind: 'group', id: 'offer', name: 'Offer', children: [{ kind: 'element', elementId: 'Title' },
          { kind: 'group', id: 'totals', name: 'Totals', children: [{ kind: 'element', elementId: 'Amount' }] }] },
      ] }, { id: 'tree-page-two', elements: [element('Second')] },
    ], sharedElements: [] } });
  });
  await page.getByRole('group', { name: 'Left panels', exact: true }).getByRole('button', { name: 'Layers', exact: true }).click();
  const tree = page.getByRole('tree', { name: 'Layers', exact: true });
  const title = tree.getByRole('treeitem', { name: 'Title', exact: true });
  await expect(tree.getByRole('treeitem', { name: 'Amount', exact: true })).toHaveAttribute('aria-level', '5');
  await tree.getByRole('treeitem', { name: 'Offer', exact: true }).click();
  await expect(title).toHaveCount(0);
  await tree.getByRole('treeitem', { name: 'Offer', exact: true }).click();
  await title.click();
  await title.press('ArrowUp');
  await expect(tree.getByRole('treeitem', { name: 'Amount', exact: true })).toBeFocused();
  expect(await page.evaluate(async () => (await import('/src/store.ts')).useEditorStore.getState().currentTemplate.pages[0].elements.map((element: any) => [element.x, element.y]))).toEqual([[80, 100], [80, 100]]);
  await title.focus();
  await title.press('End');
  await expect(tree.getByRole('treeitem', { name: 'Page 2', exact: true })).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowDown');
  const second = tree.getByRole('treeitem', { name: 'Second', exact: true });
  await expect(second).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('.editor-pdf-statusbar')).toContainText('Page 2 of 2');
  await expect(second).toHaveAttribute('aria-selected', 'true');
  await second.press('F2');
  await tree.getByRole('textbox', { name: 'Rename element', exact: true }).fill('Renamed');
  await page.keyboard.press('Enter');
  await expect(tree.getByRole('treeitem', { name: 'Renamed', exact: true })).toBeVisible();
  await title.getByTitle('Lock', { exact: true }).click();
  await expect(page.locator('.editor-pdf-statusbar')).toContainText('Page 1 of 2');
  await expect(title.getByTitle('Unlock', { exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('textbox', { name: 'Search layers', exact: true }).fill('Amount');
  await expect(tree.getByRole('treeitem', { name: 'Totals', exact: true })).toBeVisible();
  await expect(title).toHaveCount(0);
  await page.getByRole('textbox', { name: 'Search layers', exact: true }).fill('');
  await page.screenshot({ path: test.info().outputPath('layer-tree.png'), fullPage: true });
});

test('Group actions preserve hierarchy, flags and atomic undo across move, copy, nesting and ungroup', async ({ page }) => {
  test.skip(Boolean(test.info().project.use.isMobile), 'Visual editing remains desktop-only.');
  await fixture(page, true);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(`${designer}/pdf/create`);
  await expect(page.locator('.editor-shell--pdf-workspace')).toBeVisible();
  await page.evaluate(async () => {
    const { useEditorStore } = await import('/src/store.ts'); const state = useEditorStore.getState();
    useEditorStore.setState({ undoStack: [], redoStack: [], currentTemplate: { ...state.currentTemplate, pages: [
      { id: 'group-page', elements: ['A', 'B'].map((id, index) => ({ id, name: id, type: 'text', content: id, x: 60, y: 70 + index * 80, width: 180, height: 40 })) },
    ], sharedElements: [] }, currentPageIndex: 0 });
  });
  await page.getByRole('group', { name: 'Left panels', exact: true }).getByRole('button', { name: 'Layers', exact: true }).click();
  const tree = page.getByRole('tree', { name: 'Layers', exact: true });
  await tree.getByRole('treeitem', { name: 'A', exact: true }).click();
  await tree.getByRole('treeitem', { name: 'B', exact: true }).click({ modifiers: ['Shift'] });
  const actions = page.getByRole('group', { name: 'Group actions', exact: true });
  await actions.getByRole('textbox', { name: 'Group name', exact: true }).fill('Offer');
  await actions.getByRole('button', { name: 'Group', exact: true }).click();
  const offer = tree.getByRole('treeitem', { name: 'Offer', exact: true });
  await expect(offer).toHaveAttribute('aria-selected', 'true');
  const read = () => page.evaluate(async () => { const state = (await import('/src/store.ts')).useEditorStore.getState(); return { page: state.currentTemplate.pages[0], undo: state.undoStack.length }; });
  expect((await read()).undo).toBe(1);
  await actions.getByRole('spinbutton', { name: 'Move horizontally', exact: true }).fill('15');
  await actions.getByRole('button', { name: 'Move group', exact: true }).click();
  expect((await read()).page.elements.map((element: any) => element.x)).toEqual([75, 75]);
  expect((await read()).undo).toBe(2);
  await page.getByTitle('Undo (⌘Z)', { exact: true }).click();
  expect((await read()).page.elements.map((element: any) => element.x)).toEqual([60, 60]);
  await actions.getByRole('button', { name: 'Hide', exact: true }).click();
  expect((await read()).page.elements.every((element: any) => !element.hidden)).toBe(true);
  await expect(page.locator('.editor-canvas-element.is-hidden')).toHaveCount(2);
  await actions.getByRole('button', { name: 'Show', exact: true }).click();
  await actions.getByRole('button', { name: 'Lock', exact: true }).click();
  await expect(page.locator('.editor-canvas-element.is-locked')).toHaveCount(2);
  await actions.getByRole('button', { name: 'Unlock', exact: true }).click();
  await actions.getByRole('button', { name: 'Duplicate', exact: true }).click();
  expect((await read()).page.elements).toHaveLength(4);
  await actions.getByRole('textbox', { name: 'Group name', exact: true }).fill('Copy');
  await actions.getByRole('button', { name: 'Rename group', exact: true }).click();
  await expect(tree.getByRole('treeitem', { name: 'Copy', exact: true })).toBeVisible();
  await actions.getByRole('combobox', { name: 'Move to', exact: true }).selectOption({ label: 'Offer' });
  page.once('dialog', dialog => dialog.accept());
  await actions.getByRole('button', { name: 'Move into', exact: true }).click();
  await expect(tree.getByRole('treeitem', { name: 'Copy', exact: true })).toHaveAttribute('aria-level', '4');
  await actions.getByRole('button', { name: 'Ungroup', exact: true }).click();
  await expect(tree.getByRole('treeitem', { name: 'Copy', exact: true })).toHaveCount(0);
  await offer.click();
  await actions.getByRole('button', { name: 'Delete group', exact: true }).click();
  expect((await read()).page.elements).toHaveLength(0);
  await page.getByTitle('Undo (⌘Z)', { exact: true }).click();
  expect((await read()).page.elements).toHaveLength(4);
  await offer.click();
  const original = page.locator('.editor-canvas-element[data-element-id="A"]');
  const bounds = await original.boundingBox();
  await page.mouse.move(bounds!.x + 10, bounds!.y + 10); await page.mouse.down();
  await page.mouse.move(bounds!.x + 34, bounds!.y + 25, { steps: 4 }); await page.mouse.up();
  const moved = (await read()).page.elements;
  expect(moved[0].x).toBeCloseTo(moved[1].x, 5);
  expect(moved[1].y - moved[0].y).toBeCloseTo(80, 5);
  await page.getByTitle('Undo (⌘Z)', { exact: true }).click();
  await page.keyboard.press('Control+c'); await page.keyboard.press('Control+v');
  expect((await read()).page.elements).toHaveLength(8);
  await actions.getByRole('textbox', { name: 'Group name', exact: true }).fill('Pasted');
  await actions.getByRole('button', { name: 'Rename group', exact: true }).click();
  const pasted = tree.getByRole('treeitem', { name: 'Pasted', exact: true });
  // Collapse the source so both group rows fit in the scrolled dock before native dragging.
  if (await pasted.getAttribute('aria-expanded') === 'true') await pasted.click();
  await offer.scrollIntoViewIfNeeded();
  await expect(pasted).toBeInViewport();
  page.once('dialog', dialog => dialog.accept());
  await pasted.dragTo(offer, { sourcePosition: { x: 65, y: 16 }, targetPosition: { x: 65, y: 16 } });
  await expect(pasted).toHaveAttribute('aria-level', '4');
  await actions.getByRole('spinbutton', { name: 'Scale (%)', exact: true }).fill('150');
  await actions.getByRole('spinbutton', { name: 'Rotate (°)', exact: true }).fill('90');
  await actions.getByRole('button', { name: 'Apply transform', exact: true }).click();
  const transformed = (await read()).page.elements.filter((element: any) => element.layoutTransform);
  expect(transformed).toHaveLength(4);
  for (const element of transformed) {
    expect(element.layoutTransform[0]).toBeCloseTo(0); expect(element.layoutTransform[1]).toBeCloseTo(1.5);
    const rendered = page.locator(`.editor-canvas-element[data-element-id="${element.id}"]`);
    await expect(rendered).toHaveCSS('transform', /^matrix\(/);
  }
  await page.getByTitle('Undo (⌘Z)', { exact: true }).click();
  expect((await read()).page.elements.filter((element: any) => element.layoutTransform)).toHaveLength(0);
  await page.screenshot({ path: test.info().outputPath('layer-group-actions.png'), fullPage: true });
});

test('Page guides drag from rulers, edit, lock, hide and undo without changing their document coordinates on zoom', async ({ page }) => {
  test.skip(Boolean(test.info().project.use.isMobile), 'Visual editing remains desktop-only.');
  await fixture(page, true); await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(`${designer}/pdf/create`); await expect(page.locator('.editor-ruler-vertical')).toBeVisible();
  const read = () => page.evaluate(async () => (await import('/src/store.ts')).useEditorStore.getState().currentTemplate.pages[0].guides ?? []);
  await expect.poll(() => page.locator('.editor-ruler-vertical').evaluate(element => {
    for (let parent: Element | null = element.parentElement; parent; parent = parent.parentElement) {
      const matrix = new DOMMatrix(getComputedStyle(parent).transform);
      if ([matrix.a-1, matrix.b, matrix.c, matrix.d-1, matrix.e, matrix.f].some(value => Math.abs(value) > .0001)) return false;
    }
    return true;
  })).toBe(true);
  const paper = await page.locator('.editor-page-content').boundingBox();
  const ruler = await page.locator('.editor-ruler-vertical').boundingBox();
  await page.mouse.move(ruler!.x+ruler!.width-2, paper!.y+paper!.height*.4); await page.mouse.down();
  await page.mouse.move(paper!.x+paper!.width*200/595, paper!.y+paper!.height*.4, { steps: 5 }); await page.mouse.up();
  await expect(page.locator('.editor-guide-line--x')).toHaveCount(1);
  expect((await read())[0].position).toBeCloseTo(200, 3);
  await page.getByRole('button', { name: 'Zoom in (⌘+)', exact: true }).click();
  expect((await read())[0].position).toBeCloseTo(200, 3);
  const controls = page.locator('.editor-guide-controls'); await controls.locator('summary').click();
  const position = controls.getByRole('spinbutton', { name: /^Vertical guide/ }); await position.fill('125.25'); await position.press('Tab');
  expect((await read())[0].position).toBe(125.25);
  await controls.getByRole('checkbox', { name: 'Lock guide 1', exact: true }).check();
  await expect(position).toBeDisabled(); await expect(controls.getByRole('button', { name: 'Delete guide 1', exact: true })).toBeDisabled();
  await expect(page.locator('.editor-guide-line--x')).toHaveAttribute('aria-disabled', 'true');
  const view = page.locator('.editor-view-menu'); await view.locator('summary').click();
  await view.getByLabel('Guides', { exact: true }).uncheck(); await expect(page.locator('.editor-guide-line')).toHaveCount(0);
  expect((await read()).length).toBe(1);
  await view.getByLabel('Guides', { exact: true }).check(); await page.keyboard.press('Escape');
  await controls.getByRole('checkbox', { name: 'Lock guide 1', exact: true }).uncheck();
  await controls.getByRole('button', { name: 'Delete guide 1', exact: true }).click(); await expect(page.locator('.editor-guide-line')).toHaveCount(0);
  await page.getByTitle('Undo (⌘Z)', { exact: true }).click(); await expect(page.locator('.editor-guide-line')).toHaveCount(1);
  expect((await read())[0].position).toBe(125.25);
  await page.screenshot({ path: test.info().outputPath('page-guides.png'), fullPage: true });
});

test('Smart snapping attracts to a locked guide, shows equal spacing and can be bypassed with Alt', async ({ page }) => {
  test.skip(Boolean(test.info().project.use.isMobile), 'Visual editing remains desktop-only.');
  await fixture(page, true); await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(`${designer}/pdf/create`); await expect(page.locator('.editor-shell--pdf-workspace')).toBeVisible();
  await page.evaluate(async () => {
    const { useEditorStore } = await import('/src/store.ts'); const state = useEditorStore.getState();
    useEditorStore.setState({ currentPageIndex: 0, currentTemplate: { ...state.currentTemplate, pages: [{ id: 'snap-page', guides: [{ id: 'locked-guide', axis: 'x', position: 300, locked: true }], elements: [
      { id: 'moving', name: 'Moving', type: 'rect', x: 200, y: 100, width: 30, height: 30, style: { backgroundColor: '#fa7900' } },
    ] }] } });
  });
  const moving = page.locator('.editor-canvas-element[data-element-id="moving"]');
  const read = () => page.evaluate(async () => (await import('/src/store.ts')).useEditorStore.getState().currentTemplate.pages[0].elements[0]);
  const zoom = await page.locator('.editor-page').evaluate(element => new DOMMatrix(getComputedStyle(element).transform).a);
  const box = await moving.boundingBox();
  await page.mouse.move(box!.x+box!.width/2, box!.y+box!.height/2); await page.mouse.down();
  await page.mouse.move(box!.x+box!.width/2+98*zoom, box!.y+box!.height/2, { steps: 5 });
  await expect(page.locator('.editor-snap-overlay line')).not.toHaveCount(0);
  await page.mouse.up(); expect((await read()).x).toBeCloseTo(300, 3);
  await page.getByTitle('Undo (⌘Z)', { exact: true }).click();
  const reset = await moving.boundingBox();
  await page.keyboard.down('Alt'); await page.mouse.move(reset!.x+reset!.width/2, reset!.y+reset!.height/2); await page.mouse.down();
  await page.mouse.move(reset!.x+reset!.width/2+98*zoom, reset!.y+reset!.height/2, { steps: 5 }); await page.mouse.up(); await page.keyboard.up('Alt');
  expect((await read()).x).toBeCloseTo(298, 3);
  await page.screenshot({ path: test.info().outputPath('smart-snap-guide.png'), fullPage: true });
  await page.evaluate(async () => {
    const { useEditorStore } = await import('/src/store.ts'); const state = useEditorStore.getState();
    useEditorStore.setState({ currentTemplate: { ...state.currentTemplate, pages: [{ id: 'snap-page', guides: [], elements: [
      { id: 'left', name: 'Left', type: 'rect', x: 20, y: 20, width: 40, height: 20, style: { backgroundColor: '#64748b' } },
      { id: 'between', name: 'Between', type: 'rect', x: 71, y: 20, width: 20, height: 20, style: { backgroundColor: '#fa7900' } },
      { id: 'right', name: 'Right', type: 'rect', x: 100, y: 20, width: 40, height: 20, style: { backgroundColor: '#64748b' } },
    ] }] } });
  });
  const between = page.locator('.editor-canvas-element[data-element-id="between"]'); await expect(between).toHaveCSS('opacity', '1');
  const centre = await between.boundingBox();
  await page.mouse.move(centre!.x+centre!.width/2, centre!.y+centre!.height/2); await page.mouse.down();
  // Move to x=70 exactly; +1 would enter the higher-priority object-edge
  // radius at the smaller fit zoom caused by the wrapped toolbar.
  await page.mouse.move(centre!.x+centre!.width/2-zoom, centre!.y+centre!.height/2, { steps: 2 });
  await expect(page.locator('.editor-snap-overlay text').first()).toContainText('10 px');
  await page.screenshot({ path: test.info().outputPath('smart-snap-equal-spacing.png'), fullPage: true });
  await page.mouse.up();
  expect(await page.evaluate(async () => (await import('/src/store.ts')).useEditorStore.getState().currentTemplate!.pages[0].elements[1].x)).toBeCloseTo(70, 3);

});

test('Common PDF properties preserve individual styles, locks and a single undo transaction', async ({ page }) => {
  test.skip(Boolean(test.info().project.use.isMobile), 'Visual editing remains desktop-only.');
  await fixture(page, true);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(`${designer}/pdf/create`);
  await expect(page.locator('.editor-shell--pdf-workspace')).toBeVisible();
  await page.evaluate(async () => {
    const { useEditorStore } = await import('/src/store.ts');
    const state = useEditorStore.getState();
    useEditorStore.setState({ currentTemplate: { ...state.currentTemplate!, sharedElements: [], pages: [{ id: 'multi-page', elements: [
      { id: 'multi-a', name: 'First', type: 'text', content: 'First content', x: 20, y: 40, width: 100, height: 30, style: { fontSize: 14, color: '#112233' } },
      { id: 'multi-b', name: 'Second', type: 'text', content: 'Second content', x: 180, y: 100, width: 100, height: 30, style: { fontSize: 18, color: '#445566' } },
      { id: 'multi-c', name: 'Locked', type: 'text', content: 'Locked content', x: 300, y: 180, width: 100, height: 30, locked: true, style: { fontSize: 22 } },
    ] }] }, currentPageIndex: 0, undoStack: [], redoStack: [] });
  });
  await page.getByRole('group', { name: 'Left panels', exact: true }).getByRole('button', { name: 'Layers', exact: true }).click();
  const rows = page.locator('.editor-tool-panel .editor-layer-row');
  await rows.nth(0).click(); await rows.nth(1).click({ modifiers: ['Shift'] }); await rows.nth(2).click({ modifiers: ['Shift'] });
  const inspector = page.locator('.editor-inspector-panel');
  await inspector.getByRole('button', { name: 'Element', exact: true }).click();
  const size = inspector.getByLabel('Font size', { exact: true });
  await expect(size).toHaveAttribute('placeholder', 'Mixed values');
  await expect(inspector.getByRole('status')).toHaveText('3 elements selected');
  await expect(inspector.getByRole('button', { name: 'Distribute horizontally', exact: true })).toBeDisabled();
  const read = () => page.evaluate(async () => { const { useEditorStore } = await import('/src/store.ts'); const s = useEditorStore.getState(); return { elements: s.currentTemplate!.pages[0].elements, undo: s.undoStack.length }; });
  await size.fill('28'); await size.press('Tab');
  await expect(size).toHaveValue('28');
  const changed = await read(); expect(changed.undo).toBe(1);
  expect(changed.elements.map((e: any) => e.style.fontSize)).toEqual([28, 28, 22]);
  expect(changed.elements.map((e: any) => e.style.color)).toEqual(['#112233', '#445566', undefined]);
  expect(changed.elements.map((e: any) => e.content)).toEqual(['First content', 'Second content', 'Locked content']);
  await page.getByTitle('Undo (⌘Z)', { exact: true }).click();
  expect((await read()).elements.map((e: any) => e.style.fontSize)).toEqual([14, 18, 22]);
  await page.getByTitle('Redo (⌘⇧Z)', { exact: true }).click();
  await inspector.getByLabel('Align relative to', { exact: true }).selectOption('page');
  await inspector.getByRole('button', { name: 'Align left', exact: true }).click();
  expect((await read()).elements.map((e: any) => e.x)).toEqual([0, 0, 300]);
  expect((await read()).undo).toBe(2);
  await page.screenshot({ path: test.info().outputPath('create-pdf-common-properties.png'), fullPage: true });
  // A completed entrance transition can move the paper without a resize event.
  await page.locator('.editor-page-content').evaluate(paper => {
    paper.style.transform = 'translateX(8px)';
    (paper.closest('.editor-shell') as HTMLElement).style.transform = 'translateY(0px)';
  });
  await expect.poll(() => page.locator('.editor-ruler-horizontal').evaluate(svg => {
    const tick = svg.querySelector('g[data-ruler-value="0"] line')!;
    const paper = document.querySelector('.editor-page-content')!.getBoundingClientRect();
    return Math.abs(svg.getBoundingClientRect().left + Number(tick.getAttribute('x1')) - paper.left);
  })).toBeLessThan(1);

});

test('Focus restores personal panels and named history supports jumps and new branches', async ({ page }) => {
  test.skip(Boolean(test.info().project.use.isMobile), 'Visual editing remains desktop-only.');
  await fixture(page, true); await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(`${designer}/pdf/create`);
  const shell = page.locator('.editor-shell--pdf-workspace'); await expect(shell).toBeVisible();
  const view = page.locator('.editor-view-menu'); const history = page.locator('.editor-workspace-history');
  const left = page.locator('.editor-tool-panel'), inspector = page.locator('.editor-inspector-panel');
  await view.locator('summary').click(); await view.getByLabel('Pages', { exact: true }).uncheck();
  await view.getByLabel('Properties', { exact: true }).uncheck(); await page.keyboard.press('Escape');
  await page.getByRole('group', { name: 'Left panels', exact: true }).getByRole('button', { name: 'Layers', exact: true }).click();
  const preference = () => page.evaluate(() => Object.fromEntries(Object.keys(localStorage).filter(key => key.startsWith('pvad.workspace-panels.v1:')).map(key => [key, localStorage.getItem(key)])));
  const beforePreference = await preference();
  const read = () => page.evaluate(async () => { const { useEditorStore } = await import('/src/store.ts'); const s = useEditorStore.getState(); return { template: s.currentTemplate, undo:s.undoStack.length, redo:s.redoStack.length }; });
  const before = await read();
  await page.getByRole('button', { name: 'Focus mode', exact: true }).click();
  await expect(shell).toHaveAttribute('data-focus-mode', 'true');
  await expect(page.locator('.hub-layout > .pdf-nav')).toBeHidden(); await expect(page.locator('.hub-sidebar')).toBeHidden();
  await expect(left).toBeHidden(); await expect(inspector).toBeHidden();
  await expect(page.getByRole('button', { name: 'Exit focus', exact: true })).toBeFocused();
  expect(await preference()).toEqual(beforePreference); expect(await read()).toEqual(before);
  await expect.poll(() => page.locator('.editor-ruler-horizontal').evaluate(svg => {
    const tick = svg.querySelector('g[data-ruler-value="0"] line')!;
    return Math.abs(svg.getBoundingClientRect().left + Number(tick.getAttribute('x1')) - document.querySelector('.editor-page-content')!.getBoundingClientRect().left);
  })).toBeLessThan(1);

  await page.screenshot({ path: test.info().outputPath('create-pdf-focus-mode.png'), fullPage: true });
  await view.locator('summary').click(); await expect(view.getByLabel('Properties', { exact: true })).toBeDisabled();
  await page.keyboard.press('Escape'); await expect(shell).toHaveAttribute('data-focus-mode', 'true');
  await page.keyboard.press('Escape'); await expect(shell).not.toHaveAttribute('data-focus-mode');
  await expect(left).toBeVisible(); await expect(inspector).toBeHidden();
  await expect(page.getByRole('group', { name: 'Left panels', exact: true }).getByRole('button', { name: 'Layers', exact: true })).toHaveAttribute('aria-pressed', 'true');
  expect(await preference()).toEqual(beforePreference);
  await page.locator('.editor-focus-button').focus(); await page.keyboard.press('Control+Shift+F');
  await expect(shell).toHaveAttribute('data-focus-mode', 'true');
  await page.getByRole('button', { name: 'Exit focus', exact: true }).click();
  await left.getByPlaceholder('Search layers').focus(); await page.keyboard.press('Control+Shift+F');
  await expect(shell).not.toHaveAttribute('data-focus-mode');
  await view.locator('summary').click(); await view.getByRole('button', { name: 'Restore default view', exact: true }).click();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: /single line text block/i }).first().click();
  await inspector.getByPlaceholder('Text content or {{KEY}}', { exact: true }).fill('History edit');
  await page.getByRole('group', { name: 'Left panels', exact: true }).getByRole('button', { name: 'Pages', exact: true }).click();
  await page.getByTitle('Add page', { exact: true }).click();
  await history.locator('summary').click();
  await expect(history.getByRole('button', { name: /^3\. Add page/ })).toHaveAttribute('aria-current','step');
  await history.getByRole('button', { name: /^0\. Start of retained history/ }).click();
  expect((await read()).template!.pages).toHaveLength(1); expect((await read()).template!.pages[0].elements).toHaveLength(0);
  await history.getByRole('button', { name: /^3\. Add page/ }).click();
  expect((await read()).template!.pages).toHaveLength(2);
  await history.getByRole('button', { name: /^1\. Add element/ }).click();
  await page.getByRole('group', { name: 'Left panels', exact: true }).getByRole('button', { name: 'Layers', exact: true }).click();
  await page.locator('.editor-tool-panel .editor-layer-row').first().click();
  await inspector.getByRole('button', { name: 'Element', exact: true }).click();
  await inspector.getByPlaceholder('Text content or {{KEY}}', { exact: true }).fill('New history branch');
  expect((await read()).redo).toBe(0);
  await expect(page.getByTitle('Redo (⌘⇧Z)', { exact: true })).toBeDisabled();
  await history.locator('summary').click(); await expect(history.getByRole('button')).toHaveCount(3);
  await page.screenshot({ path: test.info().outputPath('create-pdf-named-history.png'), fullPage: true });
  await page.reload(); await expect(shell).toBeVisible();
  expect((await read()).undo).toBe(0); expect((await read()).redo).toBe(0);
  await expect(shell).not.toHaveAttribute('data-focus-mode');
});

for (const language of ['en', 'de', 'fr', 'es', 'it', 'ar']) {
  for (const width of [1280, 1440]) {
    test(`Precision acceptance: nested Area, ${language}, ${width}px`, async ({ page }) => {
      test.skip(Boolean(test.info().project.use.isMobile), 'Visual editing remains desktop-only.');
      await fixture(page, true); await page.setViewportSize({ width, height: 1000 });
      await page.goto(`${designer}/pdf/create`);
      await expect(page.locator('.editor-shell--pdf-workspace')).toBeVisible();
      await page.locator('.pdf-language-switcher:visible').first().selectOption(language);
      await expect(page.locator('html')).toHaveAttribute('lang', language);
      await expect(page.locator('html')).toHaveAttribute('dir', language === 'ar' ? 'rtl' : 'ltr');
      const labels = JSON.parse(readFileSync(path.resolve(`src/locales/${language}/editor.json`), 'utf8'));
      const design = JSON.parse(readFileSync(path.resolve('../test-assets/visual-parity/nested-area-circles.json'), 'utf8'));
      await page.evaluate(async design => {
        const { useEditorStore } = await import('/src/store.ts'); const s = useEditorStore.getState();
        useEditorStore.setState({currentTemplate:{...s.currentTemplate!,id:design.id,name:'Area – verschachtelte Kreise mit Textfeldern und einem sehr langen Dokumentnamen für die Layoutprüfung',pages:design.pages,sharedElements:[]},pageSettings:{...s.pageSettings,...design.pageSettings},currentPageIndex:0,undoStack:[],redoStack:[]});
      }, design);
      await page.getByRole('group',{name:labels.workspacePanels.navigation,exact:true}).getByRole('button',{name:labels.workspacePanels.layers,exact:true}).click();
      const tree = page.getByRole('tree',{name:labels.workspacePanels.layers,exact:true});
      const area = tree.getByRole('treeitem',{name:'Area',exact:true});
      const circle = tree.getByRole('treeitem',{name:'Circle 1',exact:true});
      const text = tree.getByRole('treeitem',{name:'Text field 1',exact:true});
      await expect(area).toHaveAttribute('aria-level','3'); await expect(circle).toHaveAttribute('aria-level','4');
      await expect(text).toHaveAttribute('aria-level','5');
      const before = () => page.evaluate(async () => { const s=(await import('/src/store.ts')).useEditorStore.getState();return {template:s.currentTemplate,settings:s.pageSettings,undo:s.undoStack.length}; });
      const original = await before();
      await circle.click(); await expect(text).toHaveCount(0); await circle.click(); await expect(text).toBeVisible();
      await text.click(); await expect(text).toHaveAttribute('aria-selected','true');
      await area.click(); await expect(circle).toHaveCount(0); await area.click(); await expect(circle).toBeVisible();
      expect(await before()).toEqual(original);
      await expect(page.locator('.editor-focus-button')).toHaveText(labels.workspaceFocus.enter);
      await page.locator('.editor-focus-button').click(); await expect(page.locator('.editor-tool-panel')).toBeHidden();
      await expect(page.locator('.editor-focus-button')).toHaveText(labels.workspaceFocus.exit);
      await page.keyboard.press('Escape'); await expect(page.locator('.editor-tool-panel')).toBeVisible();
      expect(await before()).toEqual(original);
      await expect.poll(() => page.locator('.editor-page-viewport').evaluate(viewport => {
        const frame = viewport.querySelector('.editor-page-scale-frame')!.getBoundingClientRect(), bounds = viewport.getBoundingClientRect();
        const paper = viewport.querySelector('.editor-page')!.getBoundingClientRect();
        return Math.max(bounds.left-frame.left, frame.right-bounds.right, bounds.top-frame.top, frame.bottom-bounds.bottom,
          bounds.left-paper.left, paper.right-bounds.right, bounds.top-paper.top, paper.bottom-bounds.bottom);
      })).toBeLessThanOrEqual(1);
      await page.locator('.editor-workspace-history > summary').click();
      await expect(page.locator('.editor-workspace-history-list')).toContainText(labels.workspaceHistory.localOnly);
      await page.keyboard.press('Escape');
      const toolbar = page.locator('.editor-topbar');
      const toolbarBounds = await toolbar.boundingBox();expect(toolbarBounds!.x).toBeGreaterThanOrEqual(-1);
      expect(toolbarBounds!.x+toolbarBounds!.width).toBeLessThanOrEqual(width+1);
      await expect(page.locator('.editor-pdf-statusbar')).toBeInViewport();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1)).toBe(true);
      await expect(page.getByRole('group',{name:labels.workspacePanels.navigation,exact:true})).toBeInViewport();
      await page.screenshot({path:test.info().outputPath(`nested-area-${language}-${width}.png`),fullPage:true});
    });
  }
}
