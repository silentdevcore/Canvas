import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
const permissions = [...readFileSync(path.resolve('src/auth/designerPermissions.ts'), 'utf8').matchAll(/\w+: '(designer\.[^']+)'/g)].map(row => row[1]);

const designer = process.env.PVAD_REVIEW_DESIGNER_URL ?? 'http://127.0.0.1:5186';
const account = process.env.PVAD_REVIEW_ACCOUNT_URL ?? 'http://127.0.0.1:5188';
const owner = '11111111-1111-1111-1111-111111111111', organization = '22222222-2222-2222-2222-222222222222';
const oldId = '33333333-3333-3333-3333-333333333333', newId = '44444444-4444-4444-4444-444444444444';
const sharedReleases: { version: string }[] = JSON.parse(readFileSync(path.resolve('../product-metadata/pvad-releases.json'), 'utf8')).releases;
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


/** Switches the interface language through the account menu (desktop dropdown or phone sheet). */
async function chooseLanguage(page: Page, language: string) {
  await page.locator('.designer-user-trigger:visible').first().click();
  await page.locator('[data-menu="language"]:visible').first().click();
  await page.locator(`button[lang="${language}"]:visible`).first().click();
  await page.keyboard.press('Escape');
  await expect(page.locator('html')).toHaveAttribute('lang', language);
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
    else if (path.endsWith('/migrations/catalog')) body = { providers: [{ providerKey: 'itext7', displayName: 'iText 7', domain: 'pdf', kind: 'code' }] };
    else if (path.endsWith('/account/profile')) body = { id: owner, displayName: 'Synthetic', legalPolicyAvailable: true,
      requiresTermsAcceptance: false, requiresPrivacyAcknowledgement: false };
    else if (path.endsWith('/preferences/element-favorites')) body = { elementTypes: [] };
    // A synchronized server returns the shared release entry; all versions read so no panel opens by itself.
    else if (path.endsWith('/releases')) body = { releases: sharedReleases, readVersions: sharedReleases.map(release => release.version) };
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

test('Migration overview: sidebar entry, areas and approval per framework', async ({ page }) => {
  await fixture(page, true);
  const requests: unknown[] = [];
  let approvals: Array<Record<string, unknown>> = [{ id: 'request-report', capability: 'migration.report.designer', provider: 'rdl',
    providerName: 'RDL / SSRS', status: 'declined', message: null, requestedAt: '2026-11-20T10:00:00Z',
    decidedAt: '2026-11-21T10:00:00Z', decisionNote: 'Not in contract', requestedByMe: true }];
  const pdfFrameworks = [['itext7', 'iText 7'], ['aspose-pdf', 'Aspose.PDF'], ['apryse', 'Apryse'], ['dspdf', 'DsPdf'],
    ['foxit-pdf', 'Foxit PDF SDK'], ['gembox-pdf', 'GemBox.Pdf'], ['iron-pdf', 'IronPDF']];
  await page.route('**/api/pvad/v1/migrations/catalog', route => route.fulfill({ json: { providers: [
    ...pdfFrameworks.map(([providerKey, displayName]) => ({ providerKey, displayName, domain: 'pdf', kind: 'code' })),
    { providerKey: 'auto', displayName: 'Automatic', domain: 'pdf', kind: 'code' },
    { providerKey: 'closedxml', displayName: 'ClosedXML', domain: 'spreadsheet', kind: 'code' },
    { providerKey: 'rdl', displayName: 'RDL / SSRS', domain: 'report', kind: 'designer' },
  ] } }));
  await page.route('**/api/pvad/v1/designer/migration-approvals**', route => {
    const request = route.request();
    if (request.method() === 'POST' && request.url().endsWith('/cancel')) {
      approvals = approvals.map(item => item.id === 'request-pdf' ? { ...item, status: 'cancelled' } : item);
      return route.fulfill({ json: approvals.find(item => item.id === 'request-pdf') });
    }
    if (request.method() === 'POST') {
      const body = request.postDataJSON();
      requests.push(body);
      const created = { id: 'request-pdf', ...body, providerName: pdfFrameworks.find(([key]) => key === body.provider)?.[1],
        status: 'pending', requestedAt: '2026-12-01T10:00:00Z', decidedAt: null, decisionNote: null, requestedByMe: true };
      approvals = [...approvals, created];
      return route.fulfill({ json: created });
    }
    return route.fulfill({ json: approvals });
  });

  await page.goto(`${designer}/pdf/import`);
  await expect(page.locator('.ah-areas').getByRole('link', { name: 'Migration' })).toHaveCount(0);
  // Phones open the area menu from the bar below the header first.
  if (test.info().project.use.isMobile) await page.getByRole('button', { name: 'Expand sidebar' }).click();
  await page.getByRole('link', { name: 'Migrations' }).click();
  await expect(page).toHaveURL(/\/pdf\/migrations$/);
  await expect(page.getByRole('heading', { name: 'Migrate to PVAD' })).toBeVisible();
  const card = (name: string) => page.locator('article.mig-area').filter({ has: page.getByRole('heading', { name, exact: true }) });
  await expect(page.locator('article.mig-area')).toHaveCount(4);
  await expect(card('PDF code').getByText('7 sources')).toBeVisible();
  await expect(card('Report designer').getByText('Declined', { exact: true })).toBeVisible();
  await expect(card('Report designer').getByText('Note: Not in contract')).toBeVisible();
  const viewerApi = card('Viewer integration (API/SDK)');
  await expect(viewerApi.getByText('Available through the API and SDK only – there is no Designer workspace.')).toBeVisible();
  await expect(viewerApi.getByRole('link', { name: 'Open guide' })).toHaveAttribute('href', /#nutrient-viewer-migration$/);
  await expect(viewerApi.getByRole('button', { name: 'Open' })).toHaveCount(0);

  const pdf = card('PDF code');
  await pdf.getByRole('button', { name: 'Request approval' }).click();
  const framework = pdf.getByLabel('Framework');
  await expect(framework.locator('option')).toHaveText(pdfFrameworks.map(([, name]) => name));
  await framework.selectOption({ label: 'Aspose.PDF' });
  await pdf.getByLabel('Message to PVAD (optional)').fill('40 Aspose generators');
  await pdf.getByRole('button', { name: 'Send request' }).click();
  await expect(pdf.getByText('Requested', { exact: true })).toBeVisible();
  await expect(pdf.getByRole('list', { name: 'Requests' }).getByText('Aspose.PDF')).toBeVisible();
  expect(requests).toEqual([{ capability: 'migration.pdf.code', provider: 'aspose-pdf', message: '40 Aspose generators' }]);

  // Another framework of the same area can still be requested; the pending one is no longer offered.
  await pdf.getByRole('button', { name: 'Request approval' }).click();
  await expect(pdf.getByLabel('Framework').locator('option', { hasText: 'Aspose.PDF' })).toHaveCount(0);
  await pdf.getByRole('button', { name: 'Cancel' }).click();
  await page.screenshot({ path: test.info().outputPath('migration-overview.png'), fullPage: true });

  await pdf.getByRole('button', { name: 'Withdraw request' }).click();
  await expect(pdf.getByText('Approval needed', { exact: true })).toBeVisible();
});

test('Migration workspace: framework dropdown, one-step convert with preview, summary and compare', async ({ page }) => {
  await fixture(page, true);
  const calls: string[] = [];
  await page.route('**/api/pvad/v1/auth/me', route => route.fulfill({ json: { id: owner, username: 'synthetic', email: 'synthetic@example.test',
    displayName: 'Synthetic account', roles: ['Organization Administrator'], permissions,
    accountCapabilities: [...capabilities(true), 'migration.pdf.code', 'migration.pdf.code.provider.itext7'],
    organizations: [{ id: organization, name: 'Synthetic', slug: 'synthetic' }], activeOrganizationId: organization, lastLoginAt: null } }));
  const input = { id: 'csharp', mediaType: 'text/x-csharp', fileExtensions: ['.cs'], supportsText: true, supportsBinary: false };
  await page.route('**/api/pvad/v1/migrations/catalog**', route => route.fulfill({ json: { providers: [
    { providerKey: 'itext7', providerFamily: 'itext7', displayName: 'iText 7', status: 'full', description: '', domain: 'pdf', kind: 'code',
      requiredPermission: 'designer.migration.pdf.execute', aliases: ['iText7'], hasExamples: true, inputs: [input] },
    { providerKey: 'aspose-pdf', providerFamily: 'aspose', displayName: 'Aspose.PDF', status: 'full', description: '', domain: 'pdf', kind: 'code',
      requiredPermission: 'designer.migration.pdf.execute', aliases: ['Aspose'], inputs: [input] },
  ] } }));
  await page.route('**/api/pvad/v1/migrations/pdf/code/itext7/**', route => {
    calls.push(new URL(route.request().url()).pathname.split('/').at(-1)!);
    if (route.request().url().endsWith('/preview'))
      return route.fulfill({ contentType: 'application/pdf', body: readFileSync(path.resolve('../tests/PVAD.Importer.Tests/Fixtures/PdfTrustExternal/libreoffice-pdfa2b.pdf')) });
    return route.fulfill({ json: {
      artifacts: [{ id: 'pvad-csharp', mediaType: 'text/x-csharp', fileExtension: '.cs', content: 'using PVAD.Pdf;\n// Rechnung' }],
      diagnostics: [{ code: 'CANMIGITEXT020', severity: 'Warning', message: 'Font Helvetica-Bold was mapped to Noto Sans Bold.', line: 2, endLine: 2 },
        { code: 'CANMIGITEXT031', severity: 'Error', message: 'PdfCanvas.ConcatMatrix is not supported and was skipped.', line: 3, endLine: 3 }],
      summary: { convertedCount: 42, warningCount: 1, errorCount: 1, totalDiagnostics: 2 } } });
  });

  await page.goto(`${designer}/pdf/migrations/code`);
  const framework = page.getByRole('combobox', { name: 'Source' });
  await expect(framework).toHaveValue('itext7');
  await expect(framework.locator('option')).toHaveText(['iText 7']);
  await expect(page.getByText('Paste code or drop a file here')).toBeVisible();
  await expect(page.locator('.mgr-step-item.is-current')).toHaveText(/Source/);

  await page.locator('#mgr-source-file').setInputFiles({ name: 'Rechnung.cs', mimeType: 'text/x-csharp',
    buffer: Buffer.from('using iText.Kernel.Pdf;\nvar document = new Document(pdf);\ndocument.Add(new Paragraph("Rechnung"));\n') });
  await expect(page.getByText('Rechnung.cs · 4 lines')).toBeVisible();
  await page.getByRole('button', { name: /^Convert/ }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Converted · preview up to date' })).toBeVisible();
  expect(calls).toEqual(['convert', 'preview']);
  await expect(page.locator('.mgr-pdf-frame')).toBeVisible();
  const summary = page.getByLabel('Summary');
  await expect(summary.getByText('42', { exact: true })).toBeVisible();
  await expect(summary.locator('.is-missing dd')).toHaveText('1');
  await expect(page.locator('.mgr-step-item.is-current')).toHaveText(/Review & use/);
  await expect(page.getByRole('button', { name: 'Generate Preview' })).toHaveCount(0);
  await page.screenshot({ path: test.info().outputPath('migration-workspace.png'), fullPage: true });

  await page.getByRole('tab', { name: /Diagnostics/ }).click();
  await expect(page.getByText('PdfCanvas.ConcatMatrix is not supported and was skipped.')).toBeVisible();
  await expect(page.getByText('Click a line reference to highlight the spot in the source.')).toBeVisible();
  const lineButton = page.getByRole('button', { name: 'Show line 3 in the source: PdfCanvas.ConcatMatrix is not supported and was skipped.' });
  await expect(lineButton).toHaveText('Line 3');
  await lineButton.click();
  await expect(page.locator('.mgr-diag-item.is-focused')).toContainText('PdfCanvas.ConcatMatrix');
  await page.getByRole('tab', { name: 'Compare' }).click();
  await expect(page.locator('.monaco-diff-editor')).toBeVisible();
});

test('Migration overview: drop a file, open it in the workspace and reopen it from the history', async ({ page }) => {
  await fixture(page, true);
  await page.route('**/api/pvad/v1/auth/me', route => route.fulfill({ json: { id: owner, username: 'synthetic', email: 'synthetic@example.test',
    displayName: 'Synthetic account', roles: ['Organization Administrator'], permissions,
    accountCapabilities: [...capabilities(true), 'migration.pdf.code', 'migration.pdf.code.provider.itext7'],
    organizations: [{ id: organization, name: 'Synthetic', slug: 'synthetic' }], activeOrganizationId: organization, lastLoginAt: null } }));
  const input = { id: 'csharp', mediaType: 'text/x-csharp', fileExtensions: ['.cs'], supportsText: true, supportsBinary: false };
  await page.route('**/api/pvad/v1/migrations/catalog**', route => route.fulfill({ json: { providers: [
    { providerKey: 'itext7', providerFamily: 'itext7', displayName: 'iText 7', status: 'full', description: '', domain: 'pdf', kind: 'code',
      requiredPermission: 'designer.migration.pdf.execute', inputs: [input] },
    { providerKey: 'aspose-pdf', providerFamily: 'aspose', displayName: 'Aspose.PDF', status: 'full', description: '', domain: 'pdf', kind: 'code',
      requiredPermission: 'designer.migration.pdf.execute', inputs: [input] },
  ] } }));
  await page.route('**/api/pvad/v1/designer/migration-approvals**', route => route.fulfill({ json: [] }));
  await page.route('**/api/pvad/v1/migrations/pdf/code/itext7/**', route => route.request().url().endsWith('/preview')
    ? route.fulfill({ contentType: 'application/pdf', body: readFileSync(path.resolve('../tests/PVAD.Importer.Tests/Fixtures/PdfTrustExternal/libreoffice-pdfa2b.pdf')) })
    : route.fulfill({ json: { artifacts: [{ id: 'pvad-csharp', mediaType: 'text/x-csharp', fileExtension: '.cs', content: 'using PVAD.Pdf;' }],
      diagnostics: [], summary: { convertedCount: 12, warningCount: 0, errorCount: 0, totalDiagnostics: 0 } } }));
  const mobile = test.info().project.name.includes('mobile');
  const source = 'using iText.Kernel.Pdf;\nusing iText.Layout;\nvar document = new Document(pdf);\n';

  await page.goto(`${designer}/pdf/migrations`);
  await expect(page.getByRole('heading', { name: 'Recent migrations' })).toBeVisible();
  await expect(page.getByText('No migrations in this browser yet.')).toBeVisible();
  await page.getByLabel('Choose file', { exact: true }).setInputFiles({ name: 'Invoice.cs', mimeType: 'text/x-csharp', buffer: Buffer.from(source) });
  await expect(page.getByText('Recognized: iText 7')).toBeVisible();
  await page.screenshot({ path: test.info().outputPath('migration-drop-detected.png'), fullPage: true });
  await page.getByRole('button', { name: 'Open in workspace' }).click();

  await expect(page).toHaveURL(/\/pdf\/migrations\/code\?provider=itext7$/);
  await expect(page.getByText('Invoice.cs · 4 lines')).toBeVisible();
  await page.getByRole('button', { name: /^Convert/ }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Converted · preview up to date' })).toBeVisible();

  await page.getByRole('button', { name: '← Migrations' }).click();
  const recent = page.locator('.mig-history-list li');
  await expect(recent).toHaveCount(1);
  await expect(recent).toContainText('Invoice.cs');
  await expect(recent).toContainText('12 transferred · 0 to review · 0 not transferred');
  await page.screenshot({ path: test.info().outputPath('migration-history.png'), fullPage: true });
  await recent.getByRole('button', { name: 'Open' }).click();
  await expect(page).toHaveURL(/provider=itext7/);
  await expect(page.getByText('Invoice.cs · 4 lines')).toBeVisible();
});

test('Migration workspace: report images are listed and an uploaded image is embedded', async ({ page }) => {
  await fixture(page, true);
  await page.route('**/api/pvad/v1/auth/me', route => route.fulfill({ json: { id: owner, username: 'synthetic', email: 'synthetic@example.test',
    displayName: 'Synthetic account', roles: ['Organization Administrator'], permissions,
    accountCapabilities: [...capabilities(true), 'migration.report.designer'],
    organizations: [{ id: organization, name: 'Synthetic', slug: 'synthetic' }], activeOrganizationId: organization, lastLoginAt: null } }));
  await page.route('**/api/pvad/v1/migrations/catalog**', route => {
    const url = route.request().url();
    return route.fulfill({ json: { providers: url.includes('domain=report') ? [
      { providerKey: 'rdl', providerFamily: 'rdl', displayName: 'RDL / SSRS', status: 'full', description: '', domain: 'report', kind: 'designer',
        requiredPermission: 'designer.migration.report.execute', aliases: ['RdlReport'], hasExamples: true,
        inputs: [{ id: 'report', mediaType: 'application/xml', fileExtensions: ['.rdl'], supportsText: true, supportsBinary: false }] },
    ] : [] } });
  });
  const uploads: unknown[] = [];
  await page.route('**/api/pvad/v1/migrations/report/designer/rdl/convert', route => {
    const resources = route.request().postDataJSON().resources ?? {};
    uploads.push(resources);
    const logo = typeof resources['logo'] === 'string';
    return route.fulfill({ json: {
      artifacts: [{ id: 'design', content: { name: 'Invoice', pages: [{ id: 'p1', elements: [] }] } }],
      diagnostics: [{ code: 'CANMIGRDL012', severity: 'Warning', message: "'footer' external image reference was preserved; verify fetch/security behaviour in PVAD.", line: 9, endLine: 9 }],
      summary: { convertedCount: 4, warningCount: 1, errorCount: 0, totalDiagnostics: 1 },
      metadata: { images: [
        { key: 'header', elementId: 'rdl-header', status: 'embedded' },
        { key: 'logo', elementId: 'rdl-logo', status: logo ? 'provided' : 'missing', providedBy: logo ? 'logo' : null },
        { key: 'footer', elementId: 'rdl-footer', status: 'external', reference: 'C:\\Reports\\footer.png' },
      ] } } });
  });
  await page.route('**/api/templates/render-design', route => route.fulfill({ contentType: 'application/pdf',
    body: readFileSync(path.resolve('../tests/PVAD.Importer.Tests/Fixtures/PdfTrustExternal/libreoffice-pdfa2b.pdf')) }));

  await page.goto(`${designer}/pdf/migrations/designer`);
  await expect(page.getByRole('combobox', { name: 'Source' })).toHaveValue('rdl');
  await page.locator('#mgr-source-file').setInputFiles({ name: 'Invoice.rdl', mimeType: 'application/xml', buffer: Buffer.from('<Report Name="Invoice"/>') });
  await page.getByRole('button', { name: /^Convert/ }).click();

  const images = page.getByRole('list', { name: 'Images in the report' }).getByRole('listitem');
  await expect(images).toHaveCount(3);
  await expect(images.nth(0)).toContainText('embedded in the report');
  await expect(images.nth(1)).toContainText('missing – upload the image');
  await expect(images.nth(2)).toContainText('path C:\\Reports\\footer.png – not fetched, upload the image');
  await expect(page.getByText('2 images missing')).toBeVisible();
  await page.screenshot({ path: test.info().outputPath('migration-report-images.png'), fullPage: true });

  await images.nth(1).getByLabel('Upload image for logo').setInputFiles({ name: 'logo.png', mimeType: 'image/png',
    buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]) });
  await expect(images.nth(1)).toContainText('embedded from logo.png');
  await expect(page.getByText('1 image missing')).toBeVisible();
  expect(uploads).toHaveLength(2);
  expect(uploads[1]).toEqual({ logo: 'iVBORw0KGgo=' });
});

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
  // Elements are compact tiles: several per row instead of one tall row each.
  expect(row!.height).toBeLessThan(80);
  expect(row!.width).toBeLessThan(90);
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
  // Word is an output mode of the same document and keeps the workspace (zoom, rails, toolbar).
  await page.getByRole('button', { name: 'Word', exact: true }).click();
  await expect(page.locator('.editor-shell--word-output')).toBeVisible();
  await expect(fit).toBeVisible();
  await expect(page.getByRole('button', { name: 'Download Word', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'PDF', exact: true }).click();
  await expect(element).toHaveCount(1);
  await assertFits();
  for (const [language, label] of [['de', 'Seite einpassen'], ['fr', 'Ajuster la page'], ['es', 'Ajustar página'], ['it', 'Adatta pagina'], ['ar', 'ملاءمة الصفحة']]) {
    await chooseLanguage(page, language);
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
  const advancedDocument = inspector.locator('details').filter({ has: page.locator('summary', { hasText: /^Document and export/ }) });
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
  const primary = inspector.locator('.editor-inspector-primary').first();
  const layout = inspector.locator('details').filter({ has: page.locator('summary', { hasText: /^Position and layout/ }) });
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
  // Selecting already shows the element inspector; clicking the active rail item would collapse it.
  await expect(inspector.getByRole('button', { name: 'Element', exact: true })).toHaveAttribute('aria-pressed', 'true');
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
    await chooseLanguage(page, language);
    await expect(inspector.locator('.editor-inspector-group > summary').first()).toBeVisible();
  }
  // Word keeps the workspace inspector (it is an output mode of the same document).
  await page.locator('.editor-doc-mode-toggle button').nth(1).click();
  await expect(page.locator('.editor-shell--word-output')).toBeVisible();
  await expect(inspector.locator('.editor-inspector-group').first()).toBeVisible();
  await expect(page.locator('.editor-canvas-element:not(.is-shared)')).toHaveCount(2);
  // Unexported page settings are marked on the "Page" rail item in the workspace.
  await expect(page.locator('.editor-inspector-panel [data-rail-item="page"] .editor-workspace-rail-badge')).toBeVisible();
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
  await chooseLanguage(page, 'ar');
  await checkAlignment(1);
  const bounds = await viewport.boundingBox();
  const side = await vertical.boundingBox();
  expect(side!.x + side!.width).toBeLessThanOrEqual(bounds!.x + 1);
  await page.screenshot({ path: test.info().outputPath('create-pdf-rulers-rtl.png'), fullPage: true });
  await page.setViewportSize({ width: 1000, height: 900 });
  await checkAlignment(1);
  expect((await page.locator('.editor-page-scale-frame').boundingBox())!.height).toBeGreaterThan(100);
  // Rulers stay in Word output mode as well.
  await page.locator('.editor-doc-mode-toggle button').nth(1).click();
  await expect(page.locator('.editor-shell--word-output')).toBeVisible();
  await expect(horizontal).toHaveCount(1);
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
  // "Code" shows the design read-only and stays in Create PDF (no redirect to "PDF with Code").
  await views.getByRole('button', { name: 'Code', exact: true }).click();
  await expect(views.getByRole('button', { name: 'Code', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page).not.toHaveURL(/mode=code/);
  await expect(page.getByRole('tab', { name: 'JSON', exact: true })).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('.editor-code-lines')).toContainText('Toolbar retained text');
  await expect(page.locator('.monaco-editor')).toHaveCount(0);
  // Editing is an explicit step into the code workspace, which keeps its draft across view changes.
  const editInCode = page.getByRole('button', { name: 'Edit in “PDF with Code”', exact: true });
  await editInCode.click();
  await expect(page).toHaveURL(new RegExp(`templateId=${id}.*mode=code`));
  await expect(page.locator('.monaco-editor').first()).toBeVisible();
  const editor = await page.locator('.monaco-editor').first().elementHandle();
  await page.locator('.monaco-editor').first().click({ position: { x: 120, y: 25 } });
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.insertText(JSON.stringify({ ...design.template, toolbarDraft: 'retained' }));
  // "PDF with Code" has no view switch; its back arrow returns to the same document in Design.
  await expect(page.locator('.lce-top').getByRole('group', { name: 'Workspace views' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Back to the design', exact: true }).click();
  await expect(page).not.toHaveURL(/mode=code/);
  await expect(content).toHaveValue('Toolbar retained text');
  await expect(page.locator('.editor-stage-zoom > span')).toHaveText(zoom);
  await views.getByRole('button', { name: 'Code', exact: true }).click();
  await editInCode.click();
  expect(await editor!.evaluate(element => element.isConnected)).toBe(true);
  await expect(page.locator('.monaco-editor').first()).toContainText('toolbarDraft');
  await page.getByRole('button', { name: 'Back to the design', exact: true }).click();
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
  await tabs.getByRole('button', { name: 'Content', exact: true }).click();
  await expect(page.locator('.editor-content-library')).toBeVisible();
  await tabs.getByRole('button', { name: 'Pages', exact: true }).click();
  // In Word mode the pages panel stays; the legacy page strip is not used in the workspace.
  await page.getByRole('button', { name: 'Word', exact: true }).click();
  await expect(panel).toBeVisible();
  await expect(page.locator('.editor-page-strip')).toHaveCount(0);
});

test('PDF status bar follows the active page and stays visible through layout changes', async ({ page }) => {
  test.skip(Boolean(test.info().project.use.isMobile), 'Visual editing remains desktop-only.');
  await fixture(page, true);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${designer}/pdf/create`);
  const status = page.locator('.editor-workspace-host .editor-pdf-statusbar');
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
  // The preview has its own status bar in the same place.
  await expect(page.locator('.editor-preview-workspace .editor-pdf-statusbar')).toContainText('Page 1 of 2');
  await expect(page.locator('.editor-preview-workspace .editor-pdf-statusbar')).toBeInViewport();
  await page.getByRole('group', { name: 'Workspace views', exact: true }).getByRole('button', { name: 'Design', exact: true }).click();
  await expect(status).toContainText('Page 1 of 2');
  for (const [language, label] of [['de', 'Seite 1 von 2'], ['fr', 'Page 1 sur 2'], ['es', 'Página 1 de 2'], ['it', 'Pagina 1 di 2'], ['ar', 'الصفحة 1 من 2']]) {
    await chooseLanguage(page, language);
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
  // The status bar stays in Word output mode and names the output.
  await page.locator('.editor-doc-mode-toggle button').nth(1).click();
  await expect(status.locator('.editor-output-status.is-word')).toContainText('Word (.docx)');
  await expect(status).toBeInViewport();
});

for (const company of [false, true]) {
  test(`${company ? 'company' : 'private'}: document creation and own code workspace remain accessible`, async ({ page }) => {
    await fixture(page, company);
    await page.goto(`${designer}/pdf/create`);
    if (test.info().project.use.isMobile) await expect(page.locator('.editor-mobile-overlay')).toBeVisible();
    else await expect(page.getByRole('button', { name: 'Preview', exact: true })).toBeVisible();
    await page.goto(`${designer}/pdf/create?mode=code`);
    await expect(page.locator('.lce-sources')).toBeVisible();
    await expect(page.locator('.lce-bar')).toBeVisible();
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
    await expect(page.getByRole('heading', { name: 'PDF code: approval needed' })).toBeVisible();
      await page.getByRole('button', { name: 'Request approval' }).click();
    await expect(page.getByLabel('Framework')).toHaveValue('itext7');
    await expect(page.getByRole('link', { name: 'Back to Migration overview' })).toHaveAttribute('href', '/pdf/migrations');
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
    await expect(page.locator('.sa-head')).not.toContainText('.xls,');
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
  await expect(inspector.getByRole('button', { name: 'Element', exact: true })).toHaveAttribute('aria-pressed', 'true');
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
  await expect(inspector.getByRole('button', { name: 'Element', exact: true })).toHaveAttribute('aria-pressed', 'true');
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
      await chooseLanguage(page, language);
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

test('Icon rails collapse and reopen both workspace panels and remember the choice', async ({ page }) => {
  test.skip(Boolean(test.info().project.use.isMobile), 'Visual editing remains desktop-only.');
  await fixture(page, true);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${designer}/pdf/create`);
  const left = page.getByRole('group', { name: 'Left panels', exact: true });
  const right = page.getByRole('group', { name: 'Properties view', exact: true });
  const leftBody = page.locator('.editor-tool-panel > .editor-panel-body');
  const rightBody = page.locator('.editor-inspector-panel > .editor-panel-body');
  const stageWidth = async () => (await page.locator('.editor-stage').boundingBox())!.width;
  const openWidth = await stageWidth();

  // Clicking the active rail item collapses the panel; the rail itself stays.
  await expect(left.getByRole('button', { name: 'Elements', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await left.getByRole('button', { name: 'Elements', exact: true }).click();
  await expect(leftBody).toBeHidden();
  await expect(left).toBeVisible();
  await expect(left.getByRole('button', { name: 'Elements', exact: true })).toHaveAttribute('aria-pressed', 'false');
  // Another item reopens the panel with that content.
  await left.getByRole('button', { name: 'Layers', exact: true }).click();
  await expect(leftBody).toBeVisible();
  await expect(page.locator('.editor-tool-panel .editor-panel-heading')).toContainText('Layers');
  // The collapse button closes it as well.
  await page.locator('.editor-tool-panel').getByRole('button', { name: 'Collapse panel', exact: true }).click();
  await expect(leftBody).toBeHidden();

  await expect(right.getByRole('button', { name: 'Page', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await right.getByRole('button', { name: 'Page', exact: true }).click();
  await expect(rightBody).toBeHidden();
  await expect(right.getByRole('button', { name: 'Page', exact: true })).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(stageWidth).toBeGreaterThan(openWidth + 400);
  const collapsedWidth = await stageWidth();
  await page.screenshot({ path: test.info().outputPath('create-pdf-rails-collapsed.png'), fullPage: true });

  // The choice survives a reload, and the rails reopen each side.
  await page.reload();
  await expect(leftBody).toBeHidden();
  await expect(rightBody).toBeHidden();
  await right.getByRole('button', { name: 'Page', exact: true }).click();
  await expect(rightBody).toBeVisible();
  await expect(page.getByRole('button', { name: 'Landscape', exact: true })).toBeVisible();
  await left.getByRole('button', { name: 'Content', exact: true }).click();
  await expect(page.locator('.editor-content-library')).toBeVisible();
  await expect(left.getByRole('button', { name: 'Content', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(stageWidth).toBeLessThan(collapsedWidth - 400);
});

test('Quick format bar edits the selection above the canvas and hides while dragging', async ({ page }) => {
  test.skip(Boolean(test.info().project.use.isMobile), 'Visual editing remains desktop-only.');
  await fixture(page, true);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${designer}/pdf/create`);
  await expect(page.locator('.editor-shell--pdf-workspace')).toBeVisible();
  await page.evaluate(async () => {
    const { useEditorStore } = await import('/src/store.ts'); const state = useEditorStore.getState();
    useEditorStore.setState({ undoStack: [], redoStack: [], currentPageIndex: 0, currentTemplate: { ...state.currentTemplate!, sharedElements: [], pages: [
      { id: 'quick-page', elements: [
        { id: 'qa', name: 'Title', type: 'text', content: 'Title', x: 80, y: 160, width: 200, height: 40, style: { fontSize: 18 } },
        { id: 'qb', name: 'Subtitle', type: 'text', content: 'Subtitle', x: 80, y: 220, width: 200, height: 30, style: { fontSize: 12, fontWeight: 'bold' } },
      ] }] } });
  });
  const read = () => page.evaluate(async () => { const s = (await import('/src/store.ts')).useEditorStore.getState(); return { elements: s.currentTemplate!.pages[0].elements, undo: s.undoStack.length }; });
  const bar = page.getByRole('toolbar', { name: 'Quick format', exact: true });
  const title = page.locator('.editor-canvas-element[data-element-id="qa"]');
  await expect(bar).toHaveCount(0);
  await title.click();
  await expect(bar).toBeVisible();
  // The bar sits above the selected element.
  const barBox = (await bar.boundingBox())!, titleBox = (await title.boundingBox())!;
  expect(barBox.y + barBox.height).toBeLessThanOrEqual(titleBox.y);

  await bar.getByRole('button', { name: 'Bold', exact: true }).click();
  expect((await read()).elements[0].style.fontWeight).toBe('bold');
  expect((await read()).undo).toBe(1);
  await expect(bar.getByRole('button', { name: 'Bold', exact: true })).toHaveAttribute('aria-pressed', 'true');
  const size = bar.getByRole('spinbutton', { name: 'Font size', exact: true });
  await size.fill('30'); await size.press('Escape');
  expect((await read()).elements[0].style.fontSize).toBe(18);
  await size.fill('24'); await size.press('Enter');
  expect((await read()).elements[0].style.fontSize).toBe(24);
  expect((await read()).undo).toBe(2);
  await bar.getByRole('button', { name: 'Center', exact: true }).click();
  expect((await read()).elements[0].style.textAlign).toBe('center');

  // "More properties" opens the collapsed element inspector.
  const rail = page.getByRole('group', { name: 'Properties view', exact: true });
  await rail.getByRole('button', { name: 'Element', exact: true }).click();
  await expect(page.locator('.editor-inspector-panel > .editor-panel-body')).toBeHidden();
  await bar.getByRole('button', { name: 'More properties', exact: true }).click();
  await expect(page.locator('.editor-inspector-panel > .editor-panel-body')).toBeVisible();
  await expect(rail.getByRole('button', { name: 'Element', exact: true })).toHaveAttribute('aria-pressed', 'true');

  // Mixed selection: bold shows "mixed"; grouping is available.
  await page.locator('.editor-canvas-element[data-element-id="qb"]').click({ modifiers: ['Shift'] });
  await expect(bar.getByRole('button', { name: 'Bold', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(bar.getByRole('spinbutton', { name: 'Font size', exact: true })).toHaveValue('');
  await page.screenshot({ path: test.info().outputPath('create-pdf-quick-format.png'), fullPage: true });

  // The bar disappears while an element is dragged and returns afterwards.
  const box = (await title.boundingBox())!;
  await page.mouse.move(box.x + 20, box.y + 20); await page.mouse.down();
  await page.mouse.move(box.x + 60, box.y + 40, { steps: 4 });
  await expect(bar).toHaveCount(0);
  await page.mouse.up();
  await expect(bar).toBeVisible();

  await bar.getByRole('button', { name: 'Group', exact: true }).click();
  await expect.poll(async () => (await page.evaluate(async () => (await import('/src/store.ts')).useEditorStore.getState().currentTemplate!.pages[0].layerTree?.[0]?.kind))).toBe('group');
});

test('Toolbar controls share one height and auto-save can be switched off per account', async ({ page }) => {
  test.skip(Boolean(test.info().project.use.isMobile), 'Visual editing remains desktop-only.');
  await fixture(page, true);
  let writes = 0;
  const saved = (revision: number) => ({ id: 'synthetic-draft', name: 'Untitled document', description: null, tags: [], status: 'Draft', revision,
    designDocument: {}, checksum: 'c', schemaVersion: '1.0', designerVersion: '1.0.0', publishedVersionId: null, updatedAt: new Date().toISOString() });
  await page.route('**/api/pvad/v1/designer/templates', route => route.request().method() === 'POST'
    ? (writes++, route.fulfill({ json: saved(1) })) : route.fallback());
  await page.route('**/api/pvad/v1/designer/templates/*/draft', route => { writes++; return route.fulfill({ json: saved(writes + 1) }); });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${designer}/pdf/create`);
  await expect(page.locator('.editor-shell--pdf-workspace')).toBeVisible();

  // Every interactive control in the toolbar row is 32 px high (measured after the entrance animation).
  const measure = () => page.locator('.editor-topbar').evaluate(bar => [...bar.querySelectorAll<HTMLElement>(
    '.editor-brand > button, .editor-topbar-actions > button, .editor-topbar-actions > details > summary, .editor-topbar-actions .editor-icon-button, .editor-topbar-actions .editor-primary-button, .editor-doc-mode-toggle, .editor-view-switch')]
    .filter(element => element.getBoundingClientRect().width > 0)
    .map(element => `${element.getAttribute('aria-label') || element.className || element.textContent?.trim()}=${Math.round(element.getBoundingClientRect().height)}`));
  await expect.poll(async () => (await measure()).filter(entry => !entry.endsWith('=32'))).toEqual([]);
  expect((await measure()).length).toBeGreaterThan(8);

  const toggle = page.getByRole('switch', { name: 'Auto-save', exact: true });
  await expect(toggle).toHaveAttribute('aria-checked', 'true');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-checked', 'false');
  await page.getByRole('button', { name: /single line text block/i }).first().click();
  await page.waitForTimeout(2600);
  expect(writes).toBe(0);
  await expect(page.getByRole('status').filter({ hasText: /^Unsaved changes$/ })).toBeVisible();
  const save = page.getByRole('button', { name: /^Save/ });
  await expect(save).toBeVisible();
  await expect(save).toHaveCSS('height', '32px');
  await page.locator('.editor-page-viewport').focus();
  await page.keyboard.press('Control+s');
  await expect.poll(() => writes).toBe(1);
  await expect(page.getByRole('status').filter({ hasText: /^Saved$/ })).toBeVisible();
  await expect(page.locator('.editor-save-time')).toBeVisible();
  await expect(save).toHaveCount(0);
  await page.screenshot({ path: test.info().outputPath('create-pdf-toolbar-autosave.png'), fullPage: false });

  // The preference belongs to the account and survives a reload.
  await page.reload();
  await expect(page.getByRole('switch', { name: 'Auto-save', exact: true })).toHaveAttribute('aria-checked', 'false');
  await page.getByRole('switch', { name: 'Auto-save', exact: true }).click();
  await expect(page.getByRole('switch', { name: 'Auto-save', exact: true })).toHaveAttribute('aria-checked', 'true');
});

test('Preview uses the workspace frame with page thumbnails, one export menu and a fitted page', async ({ page }) => {
  test.skip(Boolean(test.info().project.use.isMobile), 'Visual editing remains desktop-only.');
  await fixture(page, true);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${designer}/pdf/create`);
  await expect(page.locator('.editor-shell--pdf-workspace')).toBeVisible();
  await page.evaluate(async () => {
    const { useEditorStore } = await import('/src/store.ts'); const state = useEditorStore.getState();
    useEditorStore.setState({ currentPageIndex: 0, currentTemplate: { ...state.currentTemplate!, sharedElements: [], pages: [
      { id: 'pv-1', elements: [{ id: 'pv-a', name: 'A', type: 'text', content: 'First page', x: 60, y: 60, width: 200, height: 30 }] },
      { id: 'pv-2', elements: [{ id: 'pv-b', name: 'B', type: 'text', content: 'Second page', x: 60, y: 60, width: 200, height: 30 }] },
    ] } });
  });
  const views = page.getByRole('group', { name: 'Workspace views', exact: true });
  await views.getByRole('button', { name: 'Preview', exact: true }).click();
  const shell = page.locator('.editor-preview-workspace');
  await expect(shell).toBeVisible();
  await expect(views.getByRole('button', { name: 'Preview', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('heading', { name: /^Preview: / })).toBeAttached();
  // One toolbar, one export button, no extra back link.
  await expect(page.locator('.editor-topbar:visible')).toHaveCount(1);
  await expect(page.getByRole('button', { name: /Back to editor/ })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Download PDF', exact: true })).toHaveCount(0);
  const exportButton = page.getByRole('button', { name: 'Export', exact: true });
  await expect(exportButton).toHaveCSS('height', '32px');
  await exportButton.hover();
  await expect(exportButton).not.toHaveCSS('background-color', 'rgb(16, 86, 187)');
  await exportButton.click();
  await expect(page.getByRole('button', { name: /Export PDF/ })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.editor-preview-export-menu')).toHaveCount(0);
  await expect(exportButton).toBeFocused();

  // The first page fits into the stage.
  await expect(page.getByRole('button', { name: 'Fit page', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => page.locator('.editor-preview-stage').evaluate(stage => {
    const paper = stage.querySelector('[data-parity-page="1"]')!.getBoundingClientRect(), box = stage.getBoundingClientRect();
    return paper.top >= box.top && paper.bottom <= box.bottom + 1 && paper.left >= box.left && paper.right <= box.right + 1;
  })).toBe(true);

  // Thumbnails jump between pages; the status bar follows.
  const thumbs = page.locator('.editor-preview-thumbs button');
  await expect(thumbs).toHaveCount(2);
  await thumbs.nth(1).click();
  await expect(shell.locator('.editor-pdf-statusbar')).toContainText('Page 2 of 2');
  await expect(thumbs.nth(1)).toHaveAttribute('aria-current', 'page');

  // Document info opens from the right rail; the notice can be dismissed; both are remembered.
  const info = page.locator('.editor-preview-info > .editor-panel-body');
  await expect(info).toBeHidden();
  await page.getByRole('group', { name: 'Document panel', exact: true }).getByRole('button', { name: 'Document', exact: true }).click();
  await expect(info).toBeVisible();
  await expect(info).toContainText('2');
  await page.getByRole('button', { name: 'Hide notice', exact: true }).click();
  await expect(page.locator('.editor-preview-notice')).toHaveCount(0);
  await page.screenshot({ path: test.info().outputPath('create-pdf-preview-workspace.png'), fullPage: false });
  await views.getByRole('button', { name: 'Design', exact: true }).click();
  await views.getByRole('button', { name: 'Preview', exact: true }).click();
  await expect(page.locator('.editor-preview-info > .editor-panel-body')).toBeVisible();
  await expect(page.locator('.editor-preview-notice')).toHaveCount(0);
});

test('Code view shows the design read-only as JSON and C# without leaving Create PDF', async ({ page, context }) => {
  test.skip(Boolean(test.info().project.use.isMobile), 'Visual editing remains desktop-only.');
  await fixture(page, true);
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  // Keep the synthetic draft untouched by automatic saves.
  await page.addInitScript(([user, org]) => localStorage.setItem(`pvad.autosave.v1:${user}:${org}`, 'off'), [owner, organization]);
  const conversions: { target: string; source: string }[] = [];
  await page.route('**/code-workspace/convert', route => {
    const body = route.request().postDataJSON();
    conversions.push({ target: body.targetLanguage, source: body.source });
    const generated = ['// Generated by PVAD.', 'var document = new PvadPdfCodeBuilder();', 'var page1 = document.AddPage();', '// element cv-a', 'page1.Add(first);',
      '// element cv-b', 'page1.Add(second);', `// variant ${body.targetLanguage}`, 'return document.Build();'].join('\n');
    return route.fulfill({ json: { sourceLanguage: 'json', targetLanguage: body.targetLanguage, fidelity: 'exact', documentFidelity: 'exact', sourcePreservation: 'exact',
      generatedSource: generated, canonicalDesign: null, diagnostics: [], sourceChecksum: 'x', resultChecksum: 'y', canonicalChecksum: 'z',
      sourceMap: [{ elementId: 'cv-a', language: body.targetLanguage, startLine: 4, startColumn: 1, endLine: 5, endColumn: 20 },
        { elementId: 'cv-b', language: body.targetLanguage, startLine: 6, startColumn: 1, endLine: 7, endColumn: 20 }] } });
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${designer}/pdf/create`);
  await expect(page.locator('.editor-shell--pdf-workspace')).toBeVisible();
  await page.evaluate(async () => {
    const { useEditorStore } = await import('/src/store.ts'); const state = useEditorStore.getState();
    useEditorStore.setState({ currentPageIndex: 0, currentTemplate: { ...state.currentTemplate!, name: 'Code View Sample',
      persistence: { id: 'code-view-template', revision: 1, status: 'Draft' }, sharedElements: [], pages: [{ id: 'cv-page', elements: [
        { id: 'cv-a', name: 'First', type: 'text', content: 'First text', x: 40, y: 40, width: 200, height: 30 },
        { id: 'cv-b', name: 'Second', type: 'text', content: 'Second text', x: 40, y: 120, width: 200, height: 30 },
      ] }] } });
  });
  await page.locator('.editor-canvas-element[data-element-id="cv-b"]').click();
  const views = page.getByRole('group', { name: 'Workspace views', exact: true });
  await views.getByRole('button', { name: 'Code', exact: true }).click();

  await expect(page).not.toHaveURL(/mode=code/);
  await expect(page.locator('a[href="/pdf/create"]')).toHaveClass(/is-active/);
  const lines = page.locator('.editor-code-lines');
  await expect(lines).toContainText('"id": "cv-b"');
  // The element selected in the design is highlighted, and the status bar names it.
  await expect(page.locator('.editor-code-line.is-selected').filter({ hasText: '"cv-b"' })).toHaveCount(1);
  await expect(page.locator('.editor-code-statusbar')).toContainText('Selected: Second');
  // The outline jumps to an element.
  const outline = page.locator('.editor-code-outline-list');
  await outline.getByRole('button', { name: /^First/ }).click();
  await expect(page.locator('.editor-code-line.is-focus')).toHaveCount(1);
  await expect(page.locator('.editor-code-line.is-focus').locator('xpath=following-sibling::div[1]')).toContainText('"cv-a"');
  // Search reports matches and steps through them.
  const search = page.getByRole('searchbox', { name: 'Search in code', exact: true });
  await search.fill('Second');
  await expect(page.locator('.editor-code-search')).toContainText('1/2');
  await search.press('Enter');
  await expect(page.locator('.editor-code-search')).toContainText('2/2');
  // Copy and download the JSON.
  await page.getByRole('button', { name: 'Copy', exact: true }).click();
  await expect(page.locator('.pvad-toast')).toContainText('Code copied.');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('"cv-a"');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download .json', exact: true }).click();
  expect((await download).suggestedFilename()).toBe('Code-View-Sample.json');
  await page.screenshot({ path: test.info().outputPath('create-pdf-code-view-json.png'), fullPage: false });

  // C#: the PDF builder by default, other variants on request; nothing is editable.
  await page.getByRole('tab', { name: 'C#', exact: true }).click();
  await expect(lines).toContainText('PvadPdfCodeBuilder');
  expect(conversions.at(-1)!.target).toBe('csharpPdf');
  expect(conversions.at(-1)!.source).toContain('"cv-b"');
  // The outline chose "First" above, so its C# lines are highlighted.
  await expect(page.locator('.editor-code-line.is-selected')).toHaveCount(2);
  await expect(page.locator('.editor-code-line.is-selected').first()).toContainText('element cv-a');
  await page.getByRole('combobox', { name: 'C# variant', exact: true }).selectOption('csharpModel');
  await expect(lines).toContainText('variant csharpModel');
  await expect(page.getByRole('button', { name: 'Download .cs', exact: true })).toBeEnabled();
  await expect(page.locator('.editor-code-panel textarea, .editor-code-panel [contenteditable="true"], .monaco-editor')).toHaveCount(0);
  await page.screenshot({ path: test.info().outputPath('create-pdf-code-view-csharp.png'), fullPage: false });
});

test('Word output mode keeps the workspace and explains what changes in .docx and in PDF', async ({ page }) => {
  test.skip(Boolean(test.info().project.use.isMobile), 'Visual editing remains desktop-only.');
  await fixture(page, true);
  let wordExports = 0;
  await page.route('**/api/export?format=word', route => { wordExports++; return route.fulfill({
    contentType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    headers: { 'Content-Disposition': 'attachment; filename="offer.docx"' }, body: Buffer.from('PK synthetic docx') }); });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${designer}/pdf/create`);
  await expect(page.locator('.editor-shell--pdf-workspace')).toBeVisible();
  await page.evaluate(async () => {
    const { useEditorStore } = await import('/src/store.ts'); const state = useEditorStore.getState();
    useEditorStore.setState({ currentPageIndex: 0, currentTemplate: { ...state.currentTemplate!, sharedElements: [], pages: [{ id: 'word-page', elements: [
      { id: 'w-text', name: 'Title', type: 'text', content: 'Offer', x: 40, y: 40, width: 200, height: 30 },
      { id: 'w-sign', name: 'Signature', type: 'signature', signatureLabel: 'Signature', x: 40, y: 300, width: 240, height: 50 },
      { id: 'w-mark', name: 'Marker', type: 'highlight', x: 40, y: 100, width: 120, height: 20 },
      { id: 'w-note', name: 'Footnote', type: 'footnote', footnoteText: 'Prices excl. VAT', content: 'Prices excl. VAT', x: 40, y: 700, width: 240, height: 20 },
    ] }] } });
  });
  const rail = page.getByRole('group', { name: 'Properties view', exact: true });
  const status = page.locator('.editor-workspace-host .editor-pdf-statusbar');

  // PDF mode: only the Word-only footnote is reported.
  await expect(rail.getByRole('button', { name: 'PDF', exact: true })).toBeVisible();
  await expect(status).toContainText('1 PDF note');
  await expect(page.locator('.editor-canvas-element[data-element-id="w-note"]')).toHaveClass(/is-output-missing/);

  await page.getByRole('button', { name: 'Word', exact: true }).click();
  await expect(page.locator('.editor-shell--word-output')).toBeVisible();
  await expect(page.locator('.editor-tool-panel')).toBeVisible();
  await expect(status).toContainText('Output: Word (.docx)');
  await expect(status).toContainText('2 Word notes');
  await expect(page.locator('.editor-canvas-element[data-element-id="w-sign"]')).toHaveClass(/is-output-simplified/);
  await expect(page.locator('.editor-canvas-element[data-element-id="w-mark"]')).toHaveClass(/is-output-placeholder/);
  await expect(page.locator('.editor-canvas-element[data-element-id="w-note"]')).toHaveClass(/is-output-native/);
  await expect(page.locator('.editor-tool-output').first()).toBeVisible();

  // The compatibility panel lists the differences and selects elements without closing.
  await rail.getByRole('button', { name: 'Word', exact: true }).click();
  const panel = page.locator('.editor-output-panel');
  await expect(panel).toContainText('Simplified (1)');
  await expect(panel).toContainText('Placeholder only (1)');
  await panel.getByRole('button', { name: /^Signature/ }).click();
  await expect(page.locator('.editor-canvas-element[data-element-id="w-sign"]')).toHaveClass(/is-selected/);
  await expect(panel).toBeVisible();
  await expect(page.locator('.editor-canvas-element[data-element-id="w-sign"] .editor-output-badge')).toHaveText('≈ In Word as text line');
  await page.screenshot({ path: test.info().outputPath('create-pdf-word-mode.png'), fullPage: false });

  // Direct .docx download plus the arrow for other formats, which sits to the right of the button.
  const mainBox = (await page.getByRole('button', { name: 'Download Word', exact: true }).boundingBox())!;
  const arrowBox = (await page.getByRole('button', { name: 'More export formats', exact: true }).boundingBox())!;
  expect(arrowBox.x).toBeGreaterThanOrEqual(mainBox.x + mainBox.width - 1);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download Word', exact: true }).click();
  await download;
  expect(wordExports).toBe(1);
  await page.getByRole('button', { name: 'More export formats', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');

  // The preview tells that Word output may differ.
  await page.getByRole('group', { name: 'Workspace views', exact: true }).getByRole('button', { name: 'Preview', exact: true }).click();
  await expect(page.locator('.editor-preview-notice')).toContainText('The Word document may differ from this preview.');
});

test('Content panel filters, previews and inserts blocks at the next free spot', async ({ page }) => {
  test.skip(Boolean(test.info().project.use.isMobile), 'Visual editing remains desktop-only.');
  await fixture(page, true);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${designer}/pdf/create`);
  await expect(page.locator('.editor-shell--pdf-workspace')).toBeVisible();
  const setPage = (elements: unknown[]) => page.evaluate(async list => {
    const { useEditorStore } = await import('/src/store.ts'); const state = useEditorStore.getState();
    useEditorStore.setState({ currentPageIndex: 0, currentTemplate: { ...state.currentTemplate!, sharedElements: [], pages: [{ id: 'content-page', elements: list as never }] } });
  }, elements);
  const read = () => page.evaluate(async () => {
    const { useEditorStore } = await import('/src/store.ts'); const state = useEditorStore.getState();
    return { margins: state.pageSettings.margins, current: state.currentPageIndex, pages: state.currentTemplate!.pages.map(item => item.elements.map(element => ({ id: element.id, type: element.type, x: element.x, y: element.y }))) };
  });
  await setPage([{ id: 'c-title', name: 'Title', type: 'text', content: 'Offer', x: 48, y: 48, width: 300, height: 30 }]);
  await page.getByRole('group', { name: 'Left panels', exact: true }).getByRole('button', { name: 'Content', exact: true }).click();
  const panel = page.locator('.editor-content-panel');
  await expect(panel.locator('.editor-content-total')).toHaveText('26');
  await expect(panel.getByRole('button', { name: /Forms/ })).toHaveAttribute('aria-expanded', 'true');
  await expect(panel.locator('[data-content-open="form-address"]')).toContainText('5 fields');

  // Search marks the match and opens every group with results.
  await panel.getByRole('textbox', { name: 'Search content' }).fill('header');
  await expect(panel.locator('[data-content-open="invoice-header"] mark')).toHaveText('header');
  await expect(panel.locator('[data-content-open="invoice-header"]')).toContainText('3 texts · 2 data fields');
  await panel.getByRole('button', { name: 'Clear search' }).click();

  // Kind and category filters combine; counts never lead to an empty list; chips remove filters one by one.
  await panel.getByRole('radio', { name: 'Pages' }).click();
  await panel.getByRole('button', { name: 'Filter', exact: true }).click();
  const popover = panel.locator('.editor-content-filter-popover');
  await expect(popover.getByRole('checkbox', { name: /Reports/ })).toBeVisible();
  await expect(popover.locator('label', { hasText: 'Reports' }).locator('small')).toHaveText('2');
  await expect(popover.getByText('Complete in Word')).toHaveCount(0);
  await popover.getByRole('checkbox', { name: /Reports/ }).check();
  await popover.getByRole('button', { name: 'Show 2' }).click();
  await expect(popover).toBeHidden();
  await expect(panel.locator('.editor-content-count')).toHaveText('2 results');
  await expect(panel.locator('.editor-content-filter-badge')).toHaveText('1');
  await expect(panel.locator('[data-content-open="report-kit"]')).toContainText('3 pages');
  await panel.getByRole('button', { name: 'Remove filter “Reports”' }).click();
  await expect(panel.locator('.editor-content-filter-badge')).toHaveCount(0);
  await panel.getByRole('radio', { name: 'All' }).click();

  // A click opens the details beside the panel and shows where the block will land.
  await panel.getByRole('button', { name: /Invoices/ }).click();
  await panel.locator('[data-content-open="invoice-header"]').click();
  const card = page.getByRole('dialog', { name: 'Invoice header' });
  await expect(card).toBeVisible();
  await expect(card.getByRole('radio', { name: 'Automatic' })).toHaveAttribute('aria-checked', 'true');
  await expect(card.getByText('Below “Title” on page 1')).toBeVisible();
  await expect(card.locator('.editor-content-token').first()).toHaveText('invoice.number');
  const ghost = page.locator('.editor-content-ghost');
  await expect(ghost).toBeVisible();
  const cardBox = (await card.boundingBox())!;
  const panelBox = (await page.locator('.editor-tool-panel').boundingBox())!;
  expect(cardBox.x).toBeGreaterThanOrEqual(panelBox.x + panelBox.width - 1);
  // The page moves aside: the card does not cover the placement outline.
  await expect.poll(async () => (await ghost.boundingBox())!.x).toBeGreaterThan(cardBox.x + cardBox.width);
  await expect(ghost).toHaveCSS('top', '90px');
  await card.getByRole('radio', { name: 'Page center' }).click();
  await expect(card.getByText('In the center of page 1')).toBeVisible();
  await expect(ghost).toHaveCSS('top', `${(842 - 48) / 2}px`);
  await card.getByRole('radio', { name: 'Automatic' }).click();
  await expect(ghost).toHaveCSS('top', '90px');
  await page.screenshot({ path: test.info().outputPath('content-detail.png') });
  await card.getByRole('button', { name: 'Insert content' }).click();
  await expect(card).toBeHidden();
  await expect(ghost).toHaveCount(0);
  const afterInsert = await read();
  const inserted = afterInsert.pages[0].filter(element => element.id !== 'c-title');
  expect(inserted).toHaveLength(3);
  expect(Math.min(...inserted.map(element => element.x))).toBe(afterInsert.margins.left);
  expect(Math.min(...inserted.map(element => element.y))).toBe(48 + 30 + 12);
  await expect(panel.getByRole('region', { name: 'Recently used' }).locator('[data-content-open="invoice-header"]')).toBeVisible();

  // Keyboard: arrows move between tiles, Escape closes the card and returns focus.
  await panel.locator('[data-content-open="form-address"]').focus();
  await page.keyboard.press('ArrowRight');
  await expect(panel.locator('[data-content-open="form-contact"]')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: 'Contact block' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(panel.locator('[data-content-open="form-contact"]')).toBeFocused();

  // Collapsing the panel closes its card and removes the outline.
  await panel.locator('[data-content-open="form-contact"]').click();
  await expect(page.getByRole('dialog', { name: 'Contact block' })).toBeVisible();
  await page.locator('.editor-tool-panel').getByRole('button', { name: 'Collapse panel', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(ghost).toHaveCount(0);
  await page.getByRole('group', { name: 'Left panels', exact: true }).getByRole('button', { name: 'Content', exact: true }).click();

  // A full page offers a new page instead of overlapping existing content.
  await setPage([{ id: 'c-full', name: 'Body', type: 'text', content: 'Body', x: 48, y: 48, width: 499, height: 740 }]);
  await panel.locator('[data-content-open="invoice-items"]').click();
  const full = page.getByRole('dialog', { name: 'Invoice items' });
  await expect(full.getByText('No more room on page 1.')).toBeVisible();
  await expect(full.getByRole('button', { name: 'Insert content' })).toBeDisabled();
  await page.screenshot({ path: test.info().outputPath('content-full.png') });
  await full.getByRole('button', { name: 'On a new page' }).click();
  const afterNewPage = await read();
  expect(afterNewPage.pages).toHaveLength(2);
  expect(afterNewPage.current).toBe(1);
  expect(afterNewPage.pages[1]).toEqual([expect.objectContaining({ type: 'table', x: afterNewPage.margins.left, y: afterNewPage.margins.top })]);

  // Dragging places the block where it is dropped.
  await setPage([]);
  const target = page.locator('.editor-page');
  const targetBox = (await target.boundingBox())!;
  await panel.locator('[data-content-open="form-contact"]').dragTo(target, { targetPosition: { x: targetBox.width / 2, y: targetBox.height / 2 } });
  await expect.poll(async () => (await read()).pages[0].length).toBe(3);

  // The compact list is remembered across reloads; Word mode adds the Word filter and markers.
  await panel.getByRole('button', { name: 'List', exact: true }).click();
  await expect(panel.locator('.editor-content-row').first()).toBeVisible();
  await page.screenshot({ path: test.info().outputPath('content-list.png') });
  await page.reload();
  await expect(page.locator('.editor-shell--pdf-workspace')).toBeVisible();
  await page.getByRole('group', { name: 'Left panels', exact: true }).getByRole('button', { name: 'Content', exact: true }).click();
  await expect(page.locator('.editor-content-panel .editor-content-row').first()).toBeVisible();
  await page.evaluate(async () => { const { useEditorStore } = await import('/src/store.ts'); useEditorStore.getState().setDocumentMode('word'); });
  await page.locator('.editor-content-panel').getByRole('button', { name: 'Tiles', exact: true }).click();
  await expect(page.locator('.editor-content-panel [data-content-open="form-address"] .editor-content-word')).toBeVisible();
  await page.locator('.editor-content-panel').getByRole('button', { name: 'Filter', exact: true }).click();
  await expect(page.locator('.editor-content-filter-popover').getByRole('checkbox', { name: /Complete in Word/ })).toBeVisible();
  await page.screenshot({ path: test.info().outputPath('content-word-filter.png') });
});

test('Code view folds JSON and C# blocks, reveals targets and keeps the full code for copying', async ({ page, context }) => {
  test.skip(Boolean(test.info().project.use.isMobile), 'Visual editing remains desktop-only.');
  await fixture(page, true);
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.addInitScript(([user, org]) => localStorage.setItem(`pvad.autosave.v1:${user}:${org}`, 'off'), [owner, organization]);
  await page.route('**/code-workspace/convert', route => {
    const body = route.request().postDataJSON();
    const generated = ['// Generated by PVAD.', 'var document = new PvadPdfCodeBuilder();', 'var page1 = document.AddPage(new PageOptions', '{',
      '    Width = 595,', '    Title = "Offer {",', '});', 'page1.Add(new TextElement', '{', '    Content = "First text",', '});', 'return document.Build();'].join('\n');
    return route.fulfill({ json: { sourceLanguage: 'json', targetLanguage: body.targetLanguage, fidelity: 'exact', documentFidelity: 'exact', sourcePreservation: 'exact',
      generatedSource: generated, canonicalDesign: null, diagnostics: [], sourceChecksum: 'x', resultChecksum: 'y', canonicalChecksum: 'z', sourceMap: [] } });
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${designer}/pdf/create`);
  await expect(page.locator('.editor-shell--pdf-workspace')).toBeVisible();
  await page.evaluate(async () => {
    const { useEditorStore } = await import('/src/store.ts'); const state = useEditorStore.getState();
    useEditorStore.setState({ currentPageIndex: 0, currentTemplate: { ...state.currentTemplate!, name: 'Fold Sample',
      persistence: { id: 'fold-template', revision: 1, status: 'Draft' }, sharedElements: [], pages: [{ id: 'fold-page', elements: [
        { id: 'cv-a', name: 'First', type: 'text', content: 'First text', x: 40, y: 40, width: 200, height: 30 },
        { id: 'cv-b', name: 'Second', type: 'text', content: 'Second text', x: 40, y: 120, width: 200, height: 30 },
      ] }] } });
  });
  await page.getByRole('group', { name: 'Workspace views', exact: true }).getByRole('button', { name: 'Code', exact: true }).click();
  const lines = page.locator('.editor-code-lines');
  const status = page.locator('.editor-code-statusbar');
  await expect(lines).toContainText('"id": "cv-a"');
  const elementStart = (id: string) => page.locator(`.editor-code-line:has(+ .editor-code-line:has-text('"id": "${id}"'))`);

  // A chevron beside the line number collapses the element's block to one line with a preview and the hidden count.
  await lines.hover();
  await elementStart('cv-a').locator('.editor-code-fold button').click();
  const foldedA = page.locator('.editor-code-line.is-folded');
  await expect(foldedA).toHaveCount(1);
  await expect(foldedA).toContainText('"id": "cv-a"');
  await expect(foldedA.locator('.editor-code-folded-count')).toHaveText(/^\d+ lines$/);
  await expect(foldedA.locator('.editor-code-fold button')).toHaveAttribute('aria-expanded', 'false');
  await expect(lines).not.toContainText('First text');
  await expect(status).toContainText('1 block collapsed');
  // Copy still delivers the whole code.
  await page.getByRole('button', { name: 'Copy', exact: true }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('First text');
  await page.screenshot({ path: test.info().outputPath('code-fold-element.png') });
  await foldedA.locator('.editor-code-folded').click();
  await expect(page.locator('.editor-code-line.is-folded')).toHaveCount(0);
  await expect(lines).toContainText('First text');

  // Collapse all, expand all, and collapse to a level (level 4 = every element as one line).
  const tools = page.getByRole('group', { name: 'Code folding', exact: true });
  await tools.getByRole('button', { name: 'Collapse all', exact: true }).click();
  await expect(lines).not.toContainText('"cv-a"');
  expect(await page.locator('.editor-code-line').count()).toBeLessThan(20);
  await tools.getByRole('button', { name: 'Expand all', exact: true }).click();
  await expect(page.locator('.editor-code-line.is-folded')).toHaveCount(0);
  await tools.getByRole('combobox', { name: 'Collapse to level', exact: true }).selectOption('4');
  await expect(page.locator('.editor-code-line.is-folded').filter({ hasText: '"id": "cv-a"' })).toHaveCount(1);
  await expect(page.locator('.editor-code-line.is-folded').filter({ hasText: '"id": "cv-b"' })).toHaveCount(1);
  await page.screenshot({ path: test.info().outputPath('code-fold-level.png') });

  // The outline and the search open the block that hides their target.
  await page.locator('.editor-code-outline-list').getByRole('button', { name: /^Second/ }).click();
  await expect(lines).toContainText('Second text');
  await expect(page.locator('.editor-code-line.is-folded').filter({ hasText: '"id": "cv-b"' })).toHaveCount(0);
  const search = page.getByRole('searchbox', { name: 'Search in code', exact: true });
  await search.fill('First text');
  await expect(page.locator('.editor-code-line.is-folded.is-match')).toHaveCount(1);
  await search.press('Enter');
  await expect(lines).toContainText('First text');
  await search.fill('');

  // Keyboard: ⌘/Ctrl+Alt+[ collapses the block around the focused line, ⌘/Ctrl+Alt+] expands it;
  // the fold buttons share one tab stop and arrows move between them.
  await page.locator('.editor-code-line', { hasText: '"content": "First text"' }).click();
  await lines.focus();
  await page.keyboard.press('Control+Alt+BracketLeft');
  await expect(lines).not.toContainText('First text');
  await page.keyboard.press('Control+Alt+BracketRight');
  await expect(lines).toContainText('First text');
  const foldButtons = lines.locator('[data-fold-start]');
  await expect(lines.locator('[data-fold-start][tabindex="0"]')).toHaveCount(1);
  await foldButtons.first().focus();
  await page.keyboard.press('ArrowDown');
  await expect(foldButtons.nth(1)).toBeFocused();

  // Folding is kept per language while switching between JSON and C#; C# folds braces on their own lines from the statement.
  await tools.getByRole('button', { name: 'Collapse all', exact: true }).click();
  await page.getByRole('tab', { name: 'C#', exact: true }).click();
  await expect(lines).toContainText('PvadPdfCodeBuilder');
  const builderBlock = page.locator('.editor-code-line', { hasText: 'AddPage(new PageOptions' });
  await lines.hover();
  await builderBlock.locator('.editor-code-fold button').click();
  await expect(builderBlock).toHaveClass(/is-folded/);
  await expect(builderBlock).toContainText('Width = 595');
  await expect(builderBlock).toContainText('});');
  await expect(lines).not.toContainText('Title = "Offer {"');
  await expect(lines).toContainText('Content = "First text"');
  await page.screenshot({ path: test.info().outputPath('code-fold-csharp.png') });
  await page.getByRole('tab', { name: 'JSON', exact: true }).click();
  await expect(lines).not.toContainText('"cv-a"');
});

test('Code outline moves the highlighted block and selects the element; code zoom shows more lines', async ({ page }) => {
  test.skip(Boolean(test.info().project.use.isMobile), 'Visual editing remains desktop-only.');
  await fixture(page, true);
  await page.addInitScript(([user, org]) => localStorage.setItem(`pvad.autosave.v1:${user}:${org}`, 'off'), [owner, organization]);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${designer}/pdf/create`);
  await expect(page.locator('.editor-shell--pdf-workspace')).toBeVisible();
  await page.evaluate(async () => {
    const { useEditorStore } = await import('/src/store.ts'); const state = useEditorStore.getState();
    useEditorStore.setState({ currentPageIndex: 0, currentTemplate: { ...state.currentTemplate!, name: 'Outline Sample', sharedElements: [], pages: [
      { id: 'o-page-1', elements: [
        { id: 'o-a', name: 'First', type: 'text', content: 'First text', x: 40, y: 40, width: 200, height: 30 },
        { id: 'o-b', name: 'Second', type: 'text', content: 'Second text', x: 40, y: 120, width: 200, height: 30 },
      ] },
      { id: 'o-page-2', elements: [{ id: 'o-c', name: 'Third', type: 'text', content: 'Third text', x: 40, y: 40, width: 200, height: 30 }] },
    ] } });
  });
  await page.locator('.editor-canvas-element[data-element-id="o-a"]').click();
  const views = page.getByRole('group', { name: 'Workspace views', exact: true });
  await views.getByRole('button', { name: 'Code', exact: true }).click();
  const selected = page.locator('.editor-code-line.is-selected');
  await expect(selected.filter({ hasText: '"o-a"' })).toHaveCount(1);
  const outline = page.locator('.editor-code-outline-list');

  // Clicking another element in the outline moves the highlight, the status bar and aria-current with it.
  await outline.getByRole('button', { name: /^Second/ }).click();
  await expect(selected.filter({ hasText: '"o-b"' })).toHaveCount(1);
  await expect(selected.filter({ hasText: '"o-a"' })).toHaveCount(0);
  await expect(page.locator('.editor-code-statusbar')).toContainText('Selected: Second');
  await expect(outline.getByRole('button', { name: /^Second/ })).toHaveAttribute('aria-current', 'true');
  await expect(outline.getByRole('button', { name: /^First/ })).not.toHaveAttribute('aria-current', 'true');
  // An element on another page works too, and the design keeps the choice.
  await outline.getByRole('button', { name: /^Third/ }).click();
  await expect(selected.filter({ hasText: '"o-c"' })).toHaveCount(1);
  await views.getByRole('button', { name: 'Design', exact: true }).click();
  await expect(page.locator('.editor-canvas-element[data-element-id="o-c"]')).toHaveClass(/is-selected/);
  await views.getByRole('button', { name: 'Code', exact: true }).click();
  await expect(selected.filter({ hasText: '"o-c"' })).toHaveCount(1);

  // Zoom: buttons in the status bar, keyboard and ⌘/Ctrl + wheel; smaller code shows more lines; remembered.
  const lines = page.locator('.editor-code-lines');
  const zoomOut = page.getByRole('button', { name: 'Zoom out code (⌘/Ctrl −)', exact: true });
  const reset = page.getByRole('button', { name: /^Reset code zoom to 100 %/ });
  await expect(reset).toHaveText('100%');
  const lineHeight = () => page.locator('.editor-code-line').first().evaluate(element => element.getBoundingClientRect().height);
  const before = await lineHeight();
  await zoomOut.click();
  await zoomOut.click();
  await zoomOut.click();
  await expect(reset).toHaveText('70%');
  expect(await lineHeight()).toBeLessThan(before * 0.75);
  await page.screenshot({ path: test.info().outputPath('code-zoom-70.png') });
  await lines.focus();
  await page.keyboard.press('Control+=');
  await expect(reset).toHaveText('80%');
  await page.keyboard.press('Control+0');
  await expect(reset).toHaveText('100%');
  await lines.hover();
  await page.keyboard.down('Control');
  await page.mouse.wheel(0, 120);
  await page.keyboard.up('Control');
  await expect(reset).toHaveText('90%');
  expect(await page.evaluate(() => devicePixelRatio)).toBe(1);
  for (let index = 0; index < 3; index++) await zoomOut.click();
  await expect(reset).toHaveText('60%');
  await expect(zoomOut).toBeDisabled();
  await views.getByRole('button', { name: 'Design', exact: true }).click();
  await views.getByRole('button', { name: 'Code', exact: true }).click();
  await expect(page.getByRole('button', { name: /^Reset code zoom to 100 %/ })).toHaveText('60%');
  await page.getByRole('button', { name: /^Reset code zoom to 100 %/ }).click();
  await expect(page.getByRole('button', { name: /^Reset code zoom to 100 %/ })).toHaveText('100%');
});

test('Inspector has one head, Design/Data/Languages tabs, a ⋯ menu and keeps every field inside the panel', async ({ page }) => {
  test.skip(Boolean(test.info().project.use.isMobile), 'Visual editing remains desktop-only.');
  await fixture(page, true);
  await page.addInitScript(([user, org]) => localStorage.setItem(`pvad.autosave.v1:${user}:${org}`, 'off'), [owner, organization]);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${designer}/pdf/create`);
  await expect(page.locator('.editor-shell--pdf-workspace')).toBeVisible();
  await page.evaluate(async () => {
    const { useEditorStore } = await import('/src/store.ts'); const state = useEditorStore.getState();
    useEditorStore.setState({ currentPageIndex: 0, pageSettings: { ...state.pageSettings, activeLanguages: ['en', 'de'] },
      currentTemplate: { ...state.currentTemplate!, sharedElements: [], pages: [
        { id: 'insp-1', elements: [
          { id: 'n-title', name: 'Title', type: 'text', content: 'Invoice {{invoice.number}}', x: 48, y: 48, width: 300, height: 40, langOverrides: { de: { x: 60 } } },
          { id: 'n-table', name: 'Items', type: 'table', x: 48, y: 200, width: 499, height: 150, cellData: [['A', 'B', 'C'], ['1', '2', '3']] },
        ] },
        { id: 'insp-2', elements: [{ id: 'n-field', name: 'Customer', type: 'field', fieldLabel: 'Customer', fieldName: 'customer', x: 48, y: 48, width: 250, height: 44 }] },
      ] } });
  });
  const inspector = page.locator('.editor-inspector-panel');
  const body = inspector.locator('.editor-panel-body');
  const tabs = inspector.getByRole('tablist', { name: 'Inspector sections' });
  const read = () => page.evaluate(async () => {
    const { useEditorStore } = await import('/src/store.ts'); const state = useEditorStore.getState();
    return { pages: state.currentTemplate!.pages.map(item => item.elements.map(element => ({ id: element.id, binding: element.binding, visibleExpression: element.visibleExpression, content: element.content, textDirection: element.textDirection, langOverrides: element.langOverrides }))), page: state.currentPageIndex };
  });

  // Page head and tabs; the page's Data tab lists data fields and form fields across pages; a click selects.
  await expect(inspector.locator('.editor-inspector-identity')).toContainText('Page 1 of 2');
  await expect(tabs.getByRole('tab', { name: 'Design' })).toHaveAttribute('aria-selected', 'true');
  await tabs.getByRole('tab', { name: /Data/ }).click();
  await expect(inspector.locator('.editor-data-list').first()).toContainText('invoice.number');
  await expect(inspector.locator('.editor-data-list').nth(1)).toContainText('customer');
  await inspector.locator('.editor-data-list').nth(1).getByRole('button', { name: 'Customer' }).click();
  await expect.poll(async () => (await read()).page).toBe(1);
  await expect(inspector.locator('input.editor-inspector-identity-name')).toHaveValue('Customer');
  await expect(tabs.getByRole('tab', { name: /Data/ })).toHaveAttribute('aria-selected', 'true');
  await page.evaluate(async () => { const { useEditorStore } = await import('/src/store.ts'); useEditorStore.getState().setCurrentPage(0); });
  await page.locator('.editor-canvas-element[data-element-id="n-title"]').click({ force: true });

  // Element Data tab: placeholders, binding, repetition and condition are written to the element.
  await expect(inspector.locator('input.editor-inspector-identity-name')).toHaveValue('Title');
  await expect(inspector.getByRole('radio', { name: 'Placeholder' })).toHaveAttribute('aria-checked', 'true');
  await inspector.getByRole('combobox', { name: 'Insert data field …' }).fill('customer.name');
  await inspector.getByRole('button', { name: 'Insert data field', exact: true }).click();
  await inspector.getByLabel('Only show when').fill('invoice.total > 0');
  await expect.poll(async () => (await read()).pages[0][0]).toMatchObject({ content: 'Invoice {{invoice.number}} {{customer.name}}', visibleExpression: 'invoice.total > 0' });
  await expect(tabs.getByRole('tab', { name: /Data/ })).toContainText('3');

  // Languages have their own sidebar entry below Page; the selected element's settings appear there.
  await expect(tabs.getByRole('tab')).toHaveCount(2);
  const rail = page.getByRole('group', { name: 'Properties view', exact: true });
  const rails = await rail.locator('[data-rail-item]').evaluateAll(items => items.map(item => (item as HTMLElement).dataset.railItem));
  expect(rails.slice(0, 4)).toEqual(['page', 'languages', 'data', 'element']);
  await rail.getByRole('button', { name: /Languages/ }).click();
  await expect(inspector.locator('.editor-inspector-heading')).toContainText('Languages');
  await expect(inspector.getByText('Selected element: Title')).toBeVisible();
  await inspector.getByRole('radio', { name: 'RTL' }).click();
  await expect(inspector.locator('.editor-inspector-element-languages .editor-language-list li', { hasText: 'DE' })).toContainText('Position adjusted');
  await inspector.locator('.editor-inspector-element-languages .editor-language-list li', { hasText: 'DE' }).getByRole('button', { name: 'Reset' }).click();
  await expect.poll(async () => (await read()).pages[0][0]).toMatchObject({ textDirection: 'rtl', langOverrides: undefined });
  await page.screenshot({ path: test.info().outputPath('inspector-languages.png') });

  await expect(inspector.locator('.editor-selected-language-chip')).toHaveCount(2);
  // Design tab: head actions and ⋯ menu replace the old buttons; deleting goes through the menu.
  await rail.getByRole('button', { name: 'Element', exact: true }).click();
  await tabs.getByRole('tab', { name: 'Design' }).click();
  await expect(inspector.getByRole('button', { name: 'Delete element' })).toHaveCount(0);
  await inspector.getByRole('button', { name: 'Hide in output' }).click();
  await expect(inspector.getByRole('button', { name: 'Show in output' })).toHaveAttribute('aria-pressed', 'true');
  await inspector.getByRole('button', { name: 'Show in output' }).click();
  // Every field stays inside the panel (the position group used to overflow on the right).
  const panelBox = (await body.boundingBox())!;
  const overflow = await body.evaluate(element => {
    const right = element.getBoundingClientRect().right;
    return [...element.querySelectorAll('input, select, button, textarea')].filter(item => {
      const box = item.getBoundingClientRect();
      return box.width > 0 && box.right > right + 1;
    }).length;
  });
  expect(overflow).toBe(0);
  await page.screenshot({ path: test.info().outputPath('inspector-design.png') });

  // Table: check boxes sit left of their text on the same line.
  await page.locator('.editor-canvas-element[data-element-id="n-table"]').click({ force: true });
  const header = inspector.locator('label', { hasText: /^Header row$/ });
  await header.scrollIntoViewIfNeeded();
  const boxRect = (await header.locator('input[type="checkbox"]').boundingBox())!;
  const textRect = (await header.locator('span').boundingBox())!;
  expect(boxRect.x + boxRect.width).toBeLessThanOrEqual(textRect.x);
  expect(Math.abs((boxRect.y + boxRect.height / 2) - (textRect.y + textRect.height / 2))).toBeLessThan(6);
  expect(boxRect.x).toBeGreaterThanOrEqual(panelBox.x);
  await inspector.getByRole('button', { name: 'More actions' }).click();
  await expect(inspector.getByRole('menuitem', { name: /Duplicate/ })).toBeFocused();
  await inspector.getByRole('menuitem', { name: /Delete element/ }).click();
  await expect.poll(async () => (await read()).pages[0].map(element => element.id)).toEqual(['n-title']);

  // Page: sections collapse from their heading and stay collapsed; reset lives in the page ⋯ menu.
  await page.keyboard.press('Escape');
  await expect(inspector.locator('.editor-inspector-identity')).toContainText('Page 1 of 2');
  const background = inspector.locator('[data-section="pageSettings.background.heading"]');
  await background.locator('.editor-settings-heading').click();
  await expect(background).toHaveAttribute('data-collapsed', '');
  await expect(background.locator('.editor-settings-heading')).toHaveAttribute('aria-expanded', 'false');
  await background.locator('.editor-settings-heading').press('Enter');
  await expect(background).not.toHaveAttribute('data-collapsed', '');
  await expect(inspector.getByRole('button', { name: 'Reset to defaults' })).toHaveCount(0);
  await inspector.getByRole('button', { name: 'More actions' }).click();
  await expect(inspector.getByRole('menuitem', { name: 'Apply to all pages' })).toBeVisible();
  await expect(inspector.getByRole('menuitem', { name: 'Reset to defaults' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(inspector.getByRole('menu')).toHaveCount(0);
  // Without a selection the Languages entry shows the document languages and a hint.
  await rail.getByRole('button', { name: /Languages/ }).click();
  await expect(inspector.locator('.editor-selected-language-chip')).toHaveCount(2);
  await expect(inspector.getByText('Select an element to edit its language and adjustments.')).toBeVisible();
  await page.screenshot({ path: test.info().outputPath('inspector-page-languages.png') });
});

test('Data binding: sample data, field catalogue, drag to bind, formats, per-language binding and table rows', async ({ page }) => {
  test.skip(Boolean(test.info().project.use.isMobile), 'Visual editing remains desktop-only.');
  await fixture(page, true);
  await page.addInitScript(([user, org]) => localStorage.setItem(`pvad.autosave.v1:${user}:${org}`, 'off'), [owner, organization]);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${designer}/pdf/create`);
  await expect(page.locator('.editor-shell--pdf-workspace')).toBeVisible();
  await page.evaluate(async () => {
    const { useEditorStore } = await import('/src/store.ts'); const state = useEditorStore.getState();
    useEditorStore.setState({ currentPageIndex: 0, currentPreviewLanguage: 'en',
      pageSettings: { ...state.pageSettings, systemLanguage: 'de', activeLanguages: ['de', 'en'] },
      currentTemplate: { ...state.currentTemplate!, sharedElements: [], pages: [{ id: 'data-page', elements: [
        { id: 'd-vat', name: 'VAT', type: 'text', content: 'VAT {{customer.vatId}}', x: 48, y: 400, width: 200, height: 24 },
        { id: 'd-table', name: 'Items', type: 'table', x: 48, y: 200, width: 400, height: 60, headerRow: true, cellData: [['Item', 'Qty'], ['', '']] },
      ] }] } });
  });
  const inspector = page.locator('.editor-inspector-panel');
  const rail = page.getByRole('group', { name: 'Properties view', exact: true });
  const read = () => page.evaluate(async () => {
    const { useEditorStore } = await import('/src/store.ts'); const state = useEditorStore.getState();
    return { elements: state.currentTemplate!.pages[0].elements, dataSource: state.pageSettings.dataSource };
  });

  // The Data entry sits below Languages; without samples it opens the JSON editor.
  const order = await rail.locator('[data-rail-item]').evaluateAll(items => items.map(item => (item as HTMLElement).dataset.railItem));
  expect(order.slice(0, 4)).toEqual(['page', 'languages', 'data', 'element']);
  await rail.getByRole('button', { name: /^Data/ }).click();
  await expect(inspector.locator('.editor-inspector-heading')).toContainText('Data');
  await inspector.getByLabel('Sample data (JSON)').fill('{ "product": { "name": { "de": "Beratung", "en": "Consulting" }, "price": 1284.5 }, "items": [ { "label": { "de": "Lizenz", "en": "License" }, "qty": 2 } ] }');
  await inspector.getByRole('button', { name: 'Apply' }).click();
  const tree = inspector.locator('.editor-data-tree');
  await expect(tree.locator('[data-field="product.name"]').getByRole('button', { name: 'translatable' })).toHaveAttribute('aria-pressed', 'true');
  await expect(tree.locator('[data-field="items[]"]')).toContainText('List');
  await expect.poll(async () => (await read()).dataSource?.fields.map(field => field.path)).toContain('items[].qty');
  // The check names the value that is missing in the sample.
  await expect(inspector.locator('[data-language="en"]')).toContainText('customer.vatId: no value');
  await expect(inspector.getByText('Used in the document, not in the fields')).toBeVisible();
  await page.screenshot({ path: test.info().outputPath('data-panel.png') });

  // Dragging a field onto the page creates a text with the placeholder.
  const pageBox = (await page.locator('.editor-page').boundingBox())!;
  await tree.locator('[data-field="product.name"]').dragTo(page.locator('.editor-page'), { targetPosition: { x: pageBox.width / 2, y: 40 } });
  await expect.poll(async () => (await read()).elements.some(element => element.content === '{{product.name}}')).toBe(true);

  // Element → Data: placeholder with format, preview per language, then an EN-only binding.
  const created = (await read()).elements.find(element => element.content === '{{product.name}}')!;
  await page.locator(`.editor-canvas-element[data-element-id="${created.id}"]`).click({ force: true });
  await rail.getByRole('button', { name: 'Element', exact: true }).click();
  await inspector.getByRole('tab', { name: /Data/ }).click();
  await expect(inspector.getByRole('radio', { name: 'Placeholder' })).toHaveAttribute('aria-checked', 'true');
  await inspector.getByLabel('Format').selectOption('upper');
  await expect.poll(async () => (await read()).elements.find(element => element.id === created.id)!.content).toBe('{{product.name | upper}}');
  const preview = inspector.locator('.editor-data-preview');
  await expect(preview.locator('li', { hasText: 'DE' })).toContainText('BERATUNG');
  await expect(preview.locator('li', { hasText: 'EN' })).toContainText('CONSULTING');
  await inspector.getByRole('radio', { name: 'Only EN' }).click();
  await inspector.getByRole('tabpanel').getByRole('textbox', { name: 'Text', exact: true }).fill('Product: {{product.name}}');
  await expect.poll(async () => (await read()).elements.find(element => element.id === created.id)).toMatchObject({
    content: '{{product.name | upper}}', dataOverrides: { en: { content: 'Product: {{product.name}}' } } });
  await expect(preview.locator('li', { hasText: 'EN' })).toContainText('Product: Consulting');
  await expect(inspector.locator('.editor-language-list li', { hasText: 'EN' })).toContainText('Text');
  await page.screenshot({ path: test.info().outputPath('data-element.png') });

  // Table: rows from a list; the column binding becomes an entry placeholder.
  await page.locator('.editor-canvas-element[data-element-id="d-table"]').click({ force: true });
  await inspector.getByRole('checkbox', { name: 'One row per entry of a list' }).check();
  await inspector.getByRole('tabpanel').getByRole('combobox', { name: 'List', exact: true }).fill('items');
  await inspector.getByRole('group', { name: 'Columns of the repeated row' }).locator('input').first().fill('label');
  await expect.poll(async () => (await read()).elements.find(element => element.id === 'd-table')).toMatchObject({
    repeat: { dataPath: 'items', rowTemplateMode: true }, cellData: [['Item', 'Qty'], ['{{label}}', '']] });

  // The data source travels with the exported design.
  const payload = await page.evaluate(async () => {
    const { useEditorStore } = await import('/src/store.ts'); const { default: ExportService } = await import('/src/services/ExportService.ts');
    const state = useEditorStore.getState();
    return ExportService.buildDesignPayload(state.currentTemplate!, state.currentTemplate!.pages, [], state.pageSettings);
  });
  expect(payload.pageSettings.dataSource.samples[0].data.product.price).toBe(1284.5);
  expect(payload.pages[0].elements.find((element: { id: string }) => element.id === created.id).dataOverrides.en.content).toBe('Product: {{product.name}}');

  // Data panel: renaming a group renames its placeholders (also per language) and the samples; the type can change.
  await rail.getByRole('button', { name: /^Data/ }).click();
  await tree.locator('[data-field="product"]').getByRole('button', { name: 'Edit field product' }).click();
  const nameInput = tree.getByRole('group', { name: 'Edit field product' }).getByRole('textbox', { name: 'Name' });
  await nameInput.fill('1x');
  await expect(tree.getByRole('alert')).toContainText('Letters, digits and _ only');
  await nameInput.fill('offer');
  await nameInput.press('Enter');
  await expect.poll(async () => (await read()).elements.find(element => element.id === created.id)).toMatchObject({
    content: '{{offer.name | upper}}', dataOverrides: { en: { content: 'Product: {{offer.name}}' } } });
  await expect.poll(async () => (await read()).dataSource?.samples[0].data).toMatchObject({ offer: { price: 1284.5 } });
  await tree.locator('[data-field="offer.price"]').getByRole('button', { name: 'Edit field offer.price' }).click();
  await tree.getByRole('group', { name: 'Edit field offer.price' }).getByRole('combobox', { name: 'Type' }).selectOption('date');
  await expect.poll(async () => (await read()).dataSource?.fields.find(field => field.path === 'offer.price')?.type).toBe('date');
  await page.screenshot({ path: test.info().outputPath('data-field-edit.png') });

  // JSON Schema import replaces the fields and keeps the samples.
  await inspector.getByTestId('data-schema-file').setInputFiles({ name: 'order.schema.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({
    type: 'object', properties: { order: { type: 'object', properties: { total: { type: 'number' }, due: { type: 'string', format: 'date' } } } } })) });
  await expect(inspector.getByRole('status').filter({ hasText: 'fields imported from the schema' })).toBeVisible();
  await expect.poll(async () => (await read()).dataSource?.fields.map(field => `${field.path}:${field.type}`)).toEqual(['order:object', 'order.due:date', 'order.total:number']);
  await expect.poll(async () => (await read()).dataSource?.samples.length).toBe(1);
});

test('Data preview: the page shows sample values, tables grow from lists, the status bar switches views and the preview uses the server PDF', async ({ page }) => {
  test.skip(Boolean(test.info().project.use.isMobile), 'Visual editing remains desktop-only.');
  await fixture(page, true);
  await page.addInitScript(([user, org]) => localStorage.setItem(`pvad.autosave.v1:${user}:${org}`, 'off'), [owner, organization]);
  const renders: { applySample?: boolean; targetLanguage?: string }[] = [];
  await page.route('**/templates/render-design', route => {
    const body = route.request().postDataJSON();
    renders.push({ applySample: body.pageSettings?.dataSource?.applySample, targetLanguage: body.pageSettings?.targetLanguage });
    return route.fulfill({ contentType: 'application/pdf', body: Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF') });
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${designer}/pdf/create`);
  await expect(page.locator('.editor-shell--pdf-workspace')).toBeVisible();
  await page.evaluate(async () => {
    const { useEditorStore } = await import('/src/store.ts'); const state = useEditorStore.getState();
    useEditorStore.setState({ currentPageIndex: 0, currentPreviewLanguage: 'en', dataView: 'values',
      pageSettings: { ...state.pageSettings, systemLanguage: 'de', activeLanguages: ['de', 'en'], dataSource: { fields: [], activeSample: 0, samples: [{ name: 'Order 1', data: {
        customer: { name: 'Muster GmbH' }, total: 1284.5, vip: false,
        items: [{ label: { de: 'Lizenz', en: 'License' }, qty: 2 }, { label: 'Support', qty: 1 }],
      } }] } },
      currentTemplate: { ...state.currentTemplate!, sharedElements: [], pages: [{ id: 'dp', elements: [
        { id: 'p-name', name: 'Customer', type: 'text', content: 'Dear {{customer.name}}', x: 48, y: 48, width: 260, height: 24 },
        { id: 'p-total', name: 'Total', type: 'text', content: '{{total | currency:EUR}}', x: 48, y: 90, width: 200, height: 24 },
        { id: 'p-vip', name: 'VIP', type: 'text', content: 'VIP', visibleExpression: 'vip', x: 300, y: 90, width: 100, height: 24 },
        { id: 'p-missing', name: 'Missing', type: 'text', content: '{{customer.vatId}}', fallbackText: '–', x: 48, y: 130, width: 200, height: 24 },
        { id: 'p-table', name: 'Items', type: 'table', x: 48, y: 200, width: 400, height: 60, headerRow: true,
          repeat: { dataPath: 'items', templateId: 'p-table', rowTemplateMode: true }, cellData: [['Item', 'Qty'], ['{{label}}', '{{qty}}']] },
        { id: 'p-line', name: 'Line', type: 'text', content: '{{qty}} × {{label}}', repeat: { dataPath: 'items', templateId: 'p-line' }, x: 48, y: 400, width: 200, height: 20 },
      ] }] } });
  });
  const element = (id: string) => page.locator(`.editor-canvas-element[data-element-id="${id}"]`);
  await expect(element('p-name')).toContainText('Dear Muster GmbH');
  await expect(element('p-total')).toContainText('€1,284.50');
  await expect(element('p-vip')).toHaveClass(/is-data-hidden/);
  await expect(element('p-missing')).toContainText('–');
  await expect(element('p-table')).toContainText('License');
  await expect(element('p-table')).toContainText('Support');
  // Header + two entries: the table grows from 60 to 90 like in the export.
  await expect(element('p-table')).toHaveCSS('height', '90px');
  await expect(element('p-line')).toContainText('2 × License');
  await expect(page.locator('.editor-canvas-data-copy')).toHaveCount(1);
  await expect(page.locator('.editor-canvas-data-copy')).toContainText('1 × Support');
  // Status bar: sample name, switch to placeholders, data issues open the Data panel.
  const status = page.locator('.editor-data-status');
  await expect(status).toContainText('Data: Order 1');
  await status.getByRole('button', { name: 'Placeholders' }).click();
  await expect(element('p-name')).toContainText('Dear {{customer.name}}');
  await expect(page.locator('.editor-canvas-data-copy')).toHaveCount(0);
  await status.getByRole('button', { name: 'Values' }).click();
  await expect(element('p-name')).toContainText('Dear Muster GmbH');
  await status.getByRole('button', { name: /data issue/ }).click();
  await expect(page.locator('.editor-inspector-heading')).toContainText('Data');
  await page.screenshot({ path: test.info().outputPath('data-values-page.png') });

  // Preview: the server renders the PDF with the active sample; placeholders render in the browser.
  const views = page.getByRole('group', { name: 'Workspace views', exact: true });
  await views.getByRole('button', { name: 'Preview', exact: true }).click();
  await expect(page.locator('iframe.editor-preview-server-pdf')).toBeVisible();
  expect(renders.at(-1)).toEqual({ applySample: true, targetLanguage: 'en' });
  await page.evaluate(async () => { const { useEditorStore } = await import('/src/store.ts'); useEditorStore.getState().setDataView('placeholders'); });
  await expect(page.locator('iframe.editor-preview-server-pdf')).toHaveCount(0);
  await expect(page.locator('.editor-preview-stage')).toContainText('Dear {{customer.name}}');
  // Without the server the preview falls back to values in the browser.
  await page.unroute('**/templates/render-design');
  await page.route('**/templates/render-design', route => route.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"offline"}' }));
  await page.evaluate(async () => { const { useEditorStore } = await import('/src/store.ts'); useEditorStore.getState().setDataView('values'); });
  await expect(page.locator('.editor-preview-data-note.is-failed')).toContainText('offline');
  await expect(page.locator('.editor-preview-stage')).toContainText('Dear Muster GmbH');
  await expect(page.locator('.editor-preview-stage')).toContainText('1 × Support');
});

test('Templates: saved templates, catalog filters, detail, favorites and duplicate', async ({ page }) => {
  await fixture(page, true);
  const mobile = Boolean(test.info().project.use.isMobile);
  const savedId = '55555555-5555-5555-5555-555555555555';
  const summary = (id: string, name: string, extra: Record<string, unknown> = {}) => ({ id, name, description: null, tags: [],
    status: 'Draft', revision: 3, publishedVersionId: null, createdAt: '2026-11-01T10:00:00Z', updatedAt: new Date().toISOString(), archivedAt: null, ...extra });
  const items = [summary(savedId, 'Synthetic invoice'), summary('66666666-6666-6666-6666-666666666666', 'Synthetic offer', { publishedVersionId: 'v1' })];
  const created: Array<Record<string, unknown>> = [];
  await page.route('**/api/pvad/v1/designer/templates**', async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (request.method() === 'POST' && url.pathname.endsWith('/designer/templates')) {
      created.push(request.postDataJSON());
      const copy = summary('77777777-7777-7777-7777-777777777777', String(created.at(-1)?.name));
      items.unshift(copy);
      return route.fulfill({ json: { ...copy, designDocument: created.at(-1)?.designDocument } });
    }
    if (url.pathname.endsWith('/designer/templates')) {
      const list = url.searchParams.get('archived') === 'true' ? [] : items;
      return route.fulfill({ json: { items: list, page: 1, pageSize: 100, total: list.length } });
    }
    const id = url.pathname.split('/').at(-1);
    const item = items.find(value => value.id === id) ?? items[0];
    return route.fulfill({ json: { ...item, checksum: 'x', schemaVersion: '1.0', designerVersion: '1', designDocument: {
      template: { id, name: item.name, pages: [{ id: 'page-1', elements: [
        { id: 'title', type: 'text', x: 40, y: 40, width: 300, height: 40, content: item.name, style: { fontSize: 24 } }] }] },
      pageSettings: { width: 595, height: 842 }, jsonData: {}, documentMode: 'pdf', currentPageIndex: 0 } } });
  });

  const toggle = page.locator('.hub-sidebar-toggle');
  const open = async (path: string) => {
    await page.goto(`${designer}${path}`);
    await expect(page.getByRole('heading', { name: 'Templates', level: 1 })).toBeVisible();
    if (mobile && await toggle.getAttribute('aria-expanded') === 'true') await toggle.click();
  };
  const card = (name: string) => page.getByRole('button', { name: `Preview ${name}`, exact: true });
  // The whole catalog: both PDF Trust templates with their badge and ordinary templates without one.
  const expectFullCatalog = async () => {
    await expect(card('Archive report')).toBeVisible();
    await expect(card('Accessible short report')).toBeVisible();
    await expect(card('Agency Invoice')).toBeVisible();
    await expect(page.locator('.tv-card .tv-badge--profile')).toHaveCount(2);
    expect(await page.locator('.tv-card').count()).toBeGreaterThan(2);
  };
  const expectOnly = async (names: string[]) => {
    await expect(page.locator('.tv-card')).toHaveCount(names.length);
    for (const name of names) await expect(card(name)).toBeVisible();
  };
  const filterPanel = async () => {
    if (!mobile) return page.locator('.tv-filter-column');
    // The button shows the number of active filters, e.g. "Filters (1)".
    await page.getByRole('button', { name: /^Filters( \(\d+\))?$/ }).click();
    return page.getByRole('dialog', { name: 'Filters' });
  };
  const closeFilterPanel = async () => {
    if (mobile) await page.getByRole('dialog', { name: 'Filters' }).getByRole('button', { name: /^Show \d+ templates?$/ }).click();
  };
  const toggleProfile = async (label: string) => {
    await (await filterPanel()).getByRole('button', { name: label, exact: true }).click();
    await closeFilterPanel();
  };

  await open('/pdf/template');
  await expect(page.getByRole('heading', { name: 'Recently edited' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Open Synthetic invoice' })).toBeVisible();
  await expect(page.locator('.tv-recent .tv-status').first()).toHaveText('Draft');
  await expect(page.locator('.tv-recent .tv-status.is-published')).toHaveText('Published');
  await expectFullCatalog();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  await page.screenshot({ path: test.info().outputPath('templates-overview.png'), fullPage: false });

  // Arabic templates live in their document category; right-to-left is a property.
  if (mobile) {
    await page.locator('.tv-group-scroller').getByRole('button', { name: 'Invoices' }).click();
  } else {
    await page.locator('.tv-filter-column').getByRole('button', { name: /^Invoices/ }).click();
  }
  await expect(page).toHaveURL(/category=invoices/);
  await expect(page.locator('.tv-card')).toHaveCount(11);
  if (mobile) {
    await page.getByRole('button', { name: 'Filters', exact: true }).click();
    await page.getByRole('dialog', { name: 'Filters' }).getByLabel('Right-to-left (Arabic)').check();
    await page.getByRole('button', { name: 'Show 1 template' }).click();
  } else {
    await page.locator('.tv-filter-column').getByLabel('Right-to-left (Arabic)').check();
  }
  await expect(page.locator('.tv-card')).toHaveCount(1);
  await expect(page.locator('.tv-card').first().locator('.tv-badge--rtl')).toBeVisible();
  if (!mobile) await page.locator('.tv-filter-column').getByRole('button', { name: 'Reset filters' }).click();

  await page.getByRole('searchbox', { name: 'Search templates' }).fill('no-such-template-xyz');
  await expect(page.getByText('No template for “no-such-template-xyz”')).toBeVisible();
  await page.locator('.tv-empty').getByRole('button', { name: 'Reset filters' }).click();
  await expectFullCatalog();

  // Export profile filter: each profile alone, both together; the URL follows the filter.
  await toggleProfile('PDF/A-2b');
  await expectOnly(['Archive report']);
  await expect(page).toHaveURL(/[?&]profile=PdfA2B(&|$)/);
  await toggleProfile('PDF/A-2b');
  await toggleProfile('PDF/UA-1');
  await expectOnly(['Accessible short report']);
  await expect(page).toHaveURL(/[?&]profile=PdfUa1(&|$)/);
  await toggleProfile('PDF/A-2b');
  await expectOnly(['Archive report', 'Accessible short report']);
  await expect(page).toHaveURL(/[?&]profile=PdfA2B(%2C|,)PdfUa1(&|$)/);
  await page.reload();
  await expectOnly(['Archive report', 'Accessible short report']);

  // The documentation link, then reset: the profile leaves the URL and stays gone after reloading.
  await open('/pdf/template?view=catalog&profile=PdfA2B,PdfUa1');
  await expectOnly(['Archive report', 'Accessible short report']);
  await (await filterPanel()).getByRole('button', { name: 'Reset filters' }).click();
  if (mobile) await closeFilterPanel();
  await expectFullCatalog();
  await expect(page).not.toHaveURL(/profile=/);
  await expect(page).toHaveURL(/view=catalog/);
  await page.reload();
  await expectFullCatalog();

  // Unknown profile values are ignored and removed from the link; other parameters stay.
  await open('/pdf/template?view=catalog&profile=PdfUa1,PdfA3B');
  await expectOnly(['Accessible short report']);
  await expect(page).toHaveURL(/[?&]profile=PdfUa1(&|$)/);
  await expect(page).toHaveURL(/view=catalog/);
  await open('/pdf/template');
  await expectFullCatalog();

  // Detail: facts, form fields, favorite, keyboard close.
  await page.getByRole('button', { name: 'Preview Agency Invoice' }).click();
  const dialog = page.getByRole('dialog', { name: 'Agency Invoice' });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('.tv-facts')).toContainText('A4 Portrait');
  await expect(dialog.locator('.tv-facts')).toContainText('English');
  await expect(dialog.getByRole('button', { name: 'Use template' })).toBeFocused();
  await page.screenshot({ path: test.info().outputPath('templates-detail.png') });
  await dialog.getByRole('button', { name: 'Favorite', exact: true }).click();
  await expect(dialog.getByRole('button', { name: 'In favorites' })).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await page.getByRole('button', { name: /^Favorites/ }).click();
  await expect(page).toHaveURL(/view=favorites/);
  await expect(page.locator('.tv-card')).toHaveCount(1);
  await page.reload();
  await expect(page.locator('.tv-card')).toHaveCount(1);

  // My templates: list and duplicate.
  await page.getByRole('button', { name: /^My templates/ }).click();
  await expect(page.locator('.tv-table tbody tr')).toHaveCount(2);
  await page.screenshot({ path: test.info().outputPath('templates-mine.png') });
  await page.getByRole('button', { name: 'More actions for Synthetic invoice' }).click();
  await page.getByRole('menuitem', { name: 'Duplicate' }).click();
  await expect(page.getByRole('status')).toContainText('“Synthetic invoice (copy)” was created.');
  expect(created[0]).toMatchObject({ name: 'Synthetic invoice (copy)' });
  await expect(page.locator('.tv-table tbody tr')).toHaveCount(3);

  await page.getByRole('button', { name: 'Open Synthetic invoice', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/pdf/create\\?templateId=${savedId}`));
});

test('PDF viewer: one header, automatic check, annotations beside the page, search hits, guided signing', async ({ page }) => {
  await fixture(page, true);
  const mobile = Boolean(test.info().project.use.isMobile);
  let inspections = 0;
  await page.route('**/api/pvad/v1/pdf/trust/inspect/jobs', route => {
    inspections++;
    return route.fulfill({ status: 202, json: { jobId: 'j', status: 'accepted', statusUrl: '/api/pvad/v1/jobs/j' } });
  });
  await page.route('**/api/pvad/v1/jobs/j', route => route.fulfill({ json: { id: 'j', status: 'completed', downloadUrl: '/api/pvad/v1/jobs/j/result' } }));
  await page.route('**/api/pvad/v1/jobs/j/result', route => route.fulfill({ json: {
    status: 0, structureStatus: 0, sha256: 'a'.repeat(64), fileSizeBytes: 2307795, pdfVersion: '1.6', revisionCount: 1, objectCount: 900,
    encryption: { isEncrypted: false, status: 4 }, signatures: [],
    pdfA: { standard: 'PDF/A', isClaimed: false, status: 4, evidence: 'none' },
    pdfUa: { standard: 'PDF/UA', isClaimed: true, profile: 'PDF/UA-1', status: 2, evidence: 'tagged' },
    risk: { status: 0, javaScriptActionCount: 0, launchActionCount: 0, embeddedFileCount: 0, fileAttachmentCount: 0, richMediaCount: 0, xfaFormCount: 0, externalLinkCount: 4 },
    revisions: [], diagnostics: [] } }));
  if (!mobile) await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${designer}/pdf/viewer`);
  const toggle = page.locator('.hub-sidebar-toggle');
  if (await toggle.getAttribute('aria-expanded') === 'true') await toggle.click();
  await expect(page.locator('.pdfv-empty')).toBeVisible();
  await expect(page.getByText('Language', { exact: true })).toHaveCount(0);
  await page.locator('.pdfv-empty input[type=file]').setInputFiles(path.resolve('../test-assets/document-fidelity/real-world/ukgi-annual-report-2019.pdf'));
  await expect(page.locator('.pdfv-file-name')).toContainText('62 pages');
  await expect.poll(() => inspections).toBe(1);
  await expect(page.locator('.pdfv-rail-dot')).toHaveAttribute('data-state', 'warn');
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);

  // Fit page keeps the whole page inside the stage.
  const fits = await page.evaluate(() => {
    const stage = document.querySelector('.pdfv-stage')!.getBoundingClientRect();
    const pageBox = document.querySelector('.pdfv-page-frame .react-pdf__Page')!.getBoundingClientRect();
    return pageBox.height <= stage.height && pageBox.width <= stage.width;
  });
  expect(fits).toBe(true);

  await page.locator('.pdfv-rail').getByRole('button', { name: 'PDF Trust' }).click();
  await expect(page.locator('.pdfv-verdict')).toContainText('1 point to review');
  await expect(page.locator('.pdfv-verdict')).toContainText('Accessibility (PDF/UA)');

  await page.locator('.pdfv-rail').getByRole('button', { name: 'Review' }).click();
  await page.getByRole('toolbar', { name: 'Annotation tools' }).getByRole('button', { name: 'Note' }).click();
  await page.locator('.pdfv-page-stack').click({ position: { x: 120, y: 160 } });
  await page.getByRole('toolbar', { name: 'Annotation tools' }).getByRole('button', { name: 'View' }).click();
  await expect(page.locator('.pdfv-annotation-list')).toContainText('Note');
  await expect(page.locator('.pdfv-rail-count')).toHaveText('1');

  await page.locator('.pdfv-search-form input').fill('investments');
  await page.locator('.pdfv-search-form input').press('Enter');
  await expect(page.locator('.pdfv-hits li').first()).toContainText('p. 1');
  await page.locator('.pdfv-hits button').nth(1).click();
  await expect(page.locator('.pdfv-page-jump input')).toHaveValue('2');

  if (!mobile) {
    await page.locator('.pdfv-rail').getByRole('button', { name: 'Sign PDF' }).click();
    const dialog = page.getByRole('dialog', { name: 'Sign PDF' });
    await expect(dialog.locator('[aria-current="step"]')).toContainText('Certificate');
    await expect(dialog.getByRole('button', { name: 'Next' })).toBeDisabled();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await page.getByRole('button', { name: 'Print', exact: true }).click();
    await expect(page.getByRole('dialog', { name: 'Print' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Print' })).toBeHidden();
  }
});

test('PDF import: page choice, chart option, progress, notes before the editor, readable errors', async ({ page }) => {
  await fixture(page, true);
  const mobile = Boolean(test.info().project.use.isMobile);
  const requests: string[] = [];
  let failNext = true;
  await page.route('**/api/document/import-pdf-engine**', async route => {
    requests.push(new URL(route.request().url()).search);
    expect(route.request().headers()['x-pvad-csrf']).toBe('synthetic-ui-csrf');
    if (failNext) {
      failNext = false;
      return route.fulfill({ status: 400, json: { error: 'Could not parse PDF (Engine): Unexpected token at offset 1834.' } });
    }
    const pageOf = (n: number) => ({ id: `page-${n}`, elements: [
      { id: `t${n}`, type: 'text', x: 10, y: 10, width: 100, height: 20, content: `Page ${n}` },
      { id: `r${n}`, type: 'rect', x: 10, y: 40, width: 100, height: 20 },
    ] });
    return route.fulfill({ json: {
      id: 'imported', name: 'ukgi', pages: Array.from({ length: 62 }, (_, i) => pageOf(i + 1)), sharedElements: [],
      pageSettings: { width: 595, height: 842, orientation: 'portrait' },
      importDiagnostics: [
        { code: 'PVADCHART002', severity: 'warning', source: 'PDF page 2', message: 'A possible chart was reconstructed with 72% confidence and requires review.' },
        { code: 'PVADCHART002', severity: 'warning', source: 'PDF page 40', message: 'Outside the selection.' },
      ] } });
  });
  if (!mobile) await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${designer}/pdf/import`);
  const toggle = page.locator('.hub-sidebar-toggle');
  if (await toggle.getAttribute('aria-expanded') === 'true') await toggle.click();
  await expect(page.getByRole('heading', { name: 'Import a PDF', level: 1 })).toBeVisible();
  await expect(page.locator('.imp-steps [aria-current="step"]')).toContainText('Choose file');
  await page.locator('input[type=file]').setInputFiles(path.resolve('../test-assets/document-fidelity/real-world/ukgi-annual-report-2019.pdf'));

  await expect(page.locator('.imp-file')).toContainText('62 pages');
  await expect(page.locator('.imp-page')).toHaveCount(62);
  await expect(page.getByText('62 of 62 pages selected')).toBeVisible();
  await page.getByLabel('Range').fill('1-3');
  await page.getByLabel('Range').press('Enter');
  await expect(page.getByText('3 of 62 pages selected')).toBeVisible();
  await page.getByLabel('Page 3', { exact: true }).uncheck();
  await expect(page.getByLabel('Range')).toHaveValue('1-2');
  await page.getByRole('radio', { name: /With review/ }).check();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  await page.screenshot({ path: test.info().outputPath('pdf-import-pages.png') });

  // First attempt: the engine error is explained, the raw text stays in the details.
  await page.getByRole('button', { name: 'Import 2 pages' }).click();
  const failure = page.getByRole('alert');
  await expect(failure).toContainText('The PDF cannot be read');
  await expect(failure.locator('details')).toContainText('Unexpected token at offset 1834');
  await expect(failure.locator('details')).not.toHaveAttribute('open', '');

  await page.getByRole('button', { name: 'Import 2 pages' }).click();
  await expect(page.getByRole('heading', { name: 'Import finished – 1 note' })).toBeVisible();
  expect(requests.at(-1)).toBe('?chartRecognition=review');
  await expect(page.locator('.imp-kpis')).toContainText('2');
  await expect(page.locator('.imp-hints li')).toHaveCount(1);
  await page.screenshot({ path: test.info().outputPath('pdf-import-result.png') });
  await page.locator('.imp-hints').getByRole('button', { name: 'Show in the editor' }).click();
  await expect(page).toHaveURL(/\/pdf\/create/);
  const state = await page.evaluate(async () => {
    const { useEditorStore } = await import('/src/store.ts');
    const current = useEditorStore.getState();
    return { pages: current.currentTemplate?.pages.length, index: current.currentPageIndex };
  });
  expect(state).toEqual({ pages: 2, index: 1 });
});

test('Convert to PDF: several files, goal, direct PDF, per-file results and errors', async ({ page }) => {
  await fixture(page, true);
  const mobile = Boolean(test.info().project.use.isMobile);
  const pdfBytes = readFileSync(path.resolve('../tests/PVAD.Importer.Tests/Fixtures/PdfTrustExternal/libreoffice-pdfua1.pdf'));
  const design = (name: string) => ({ id: name, name, pages: [{ id: 'page-1', elements: [
    { id: 't', type: 'text', x: 40, y: 40, width: 200, height: 24, content: name }] }], sharedElements: [],
    pageSettings: { width: 595, height: 842, orientation: 'portrait' } });
  const renders: unknown[] = [];
  await page.route('**/api/document/import-docx', route => route.fulfill({ json: design('Offer') }));
  await page.route('**/api/document/import-pptx', route => route.fulfill({ json: { ...design('Pitch'),
    importDiagnostics: [{ code: 'PPTX001', severity: 'warning', message: 'One animation was not taken over.' }] } }));
  await page.route('**/api/templates/render-design', route => {
    renders.push(route.request().postDataJSON());
    return route.fulfill({ contentType: 'application/pdf', body: pdfBytes });
  });
  if (!mobile) await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${designer}/pdf/convert`);
  const toggle = page.locator('.hub-sidebar-toggle');
  if (await toggle.getAttribute('aria-expanded') === 'true') await toggle.click();
  await expect(page.getByRole('heading', { name: 'Convert to PDF', level: 1 })).toBeVisible();
  await expect(page.locator('#cvt-panel-documents .imp-steps [aria-current="step"]')).toContainText('Choose files');

  await page.locator('input[type=file][multiple][accept*=".docx"]').setInputFiles([
    { name: 'Offer.docx', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', buffer: Buffer.from('docx') },
    { name: 'Pitch.pptx', mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', buffer: Buffer.from('pptx') },
    { name: 'Scan.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('jpg') },
    { name: 'Report.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.7') },
    { name: 'Budget.xlsx', mimeType: 'application/vnd.ms-excel', buffer: Buffer.from('xlsx') },
  ]);
  // Images are split off into their own area.
  await expect(page.locator('.cvt-split')).toContainText('4 documents and 1 images');
  await expect(page.getByRole('heading', { name: '4 files' })).toBeVisible();
  const row = (name: string) => page.locator('.cvt-row').filter({ hasText: name });
  await expect(row('Report.pdf')).toContainText('already a PDF');
  await expect(row('Report.pdf').getByRole('link', { name: 'Make editable' })).toHaveAttribute('href', '/pdf/import');
  await expect(row('Budget.xlsx').getByRole('link', { name: 'Use the spreadsheet import' })).toBeVisible();
  // The editor is only offered for a single file; several files convert straight to PDF.
  await expect(page.getByRole('radio', { name: /Edit in the editor/ })).toBeDisabled();
  await page.getByRole('button', { name: 'Remove Budget.xlsx' }).click();
  await expect(page.getByRole('heading', { name: '3 files' })).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);

  await page.getByRole('button', { name: 'Convert 2 files' }).click();
  await expect(row('Offer.docx')).toContainText('done');
  await expect(row('Pitch.pptx')).toContainText('done with a note');
  await expect(row('Pitch.pptx')).toContainText('One animation was not taken over.');
  expect(renders).toHaveLength(2);
  await expect(page.getByRole('button', { name: 'Download all PDFs (2)' })).toBeVisible();
  const download = page.waitForEvent('download');
  await row('Offer.docx').getByRole('button', { name: 'Download Offer.pdf' }).click();
  expect((await download).suggestedFilename()).toBe('Offer.pdf');
  await page.screenshot({ path: test.info().outputPath('convert-list.png') });

  await page.getByRole('button', { name: 'Continue with 1 image' }).click();
  await expect(page.locator('.cvt-thumb')).toHaveCount(1);
  await page.getByRole('tab', { name: /Documents/ }).click();

  // One file: a result card with preview, then the viewer.
  await page.getByRole('button', { name: 'Start over' }).click();
  await page.locator('input[type=file][multiple][accept*=".docx"]').setInputFiles([
    { name: 'Offer.docx', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', buffer: Buffer.from('docx') }]);
  await page.getByRole('button', { name: 'Convert 1 file' }).click();
  await expect(page.getByRole('heading', { name: 'Offer.pdf is ready' })).toBeVisible();
  await expect(page.locator('.cvt-preview canvas')).toBeVisible();
  await expect(page.locator('.cvt-facts')).toContainText('Pages');
  await page.screenshot({ path: test.info().outputPath('convert-result.png') });
  await page.locator('.cvt-result').getByRole('button', { name: 'Open in the viewer' }).click();
  await expect(page).toHaveURL(/\/pdf\/viewer\?handoff=session/);
  await expect(page.locator('.pdfv-file-name')).toContainText('Offer.pdf');
});

test('Images to PDF: collect, reorder, rotate, text recognition, one merged PDF', async ({ page }) => {
  await fixture(page, true);
  const mobile = Boolean(test.info().project.use.isMobile);
  const photo = readFileSync(path.resolve('../test-assets/image-import/invoice-photo-01.jpg'));
  const scan = readFileSync(path.resolve('../test-assets/image-import/scanned-report-01.jpg'));
  const png = readFileSync(path.resolve('public/icons/project-192.png'));
  const ocrPdf = readFileSync(path.resolve('../tests/PVAD.Importer.Tests/Fixtures/PdfTrustExternal/libreoffice-pdfua1.pdf'));
  const ocrCalls: Array<{ name: string; languages: string }> = [];
  await page.route('**/api/document/convert-image-to-pdf', route => {
    const body = route.request().postDataBuffer()?.toString('latin1') ?? '';
    ocrCalls.push({ name: /filename="([^"]+)"/.exec(body)?.[1] ?? '', languages: /name="languages"\r\n\r\n([^\r]+)/.exec(body)?.[1] ?? '' });
    return route.fulfill({ contentType: 'application/pdf', body: ocrPdf });
  });
  if (!mobile) await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${designer}/pdf/convert`);
  const toggle = page.locator('.hub-sidebar-toggle');
  if (await toggle.getAttribute('aria-expanded') === 'true') await toggle.click();
  const imageTab = page.getByRole('tab', { name: /Images/ });
  await expect(imageTab.locator('.pvad-feature-badge')).toHaveText('Beta');
  await expect(page.getByRole('tab', { name: /Documents/ }).locator('.pvad-feature-badge')).toHaveCount(0);
  await imageTab.click();
  const betaNotice = page.getByRole('note', { name: 'Image conversion · Beta' });
  await expect(betaNotice).toBeVisible();
  await expect(betaNotice).toContainText('Text recognition and layout may be inaccurate.');
  await page.screenshot({ path: test.info().outputPath('images-beta.png'), fullPage: true });
  await expect(page.getByText('Drop images here')).toBeVisible();
  await page.locator('#cvt-panel-images input[type=file][multiple]').setInputFiles([
    { name: 'b-scan.jpg', mimeType: 'image/jpeg', buffer: scan },
    { name: 'a-photo.jpg', mimeType: 'image/jpeg', buffer: photo },
    { name: 'c-logo.png', mimeType: 'image/png', buffer: png },
  ]);
  await expect(page.locator('.cvt-thumb')).toHaveCount(3);
  await page.getByRole('button', { name: 'Sort by name' }).click();
  await expect(page.locator('.cvt-thumb-name').first()).toHaveText('a-photo.jpg');
  await page.getByRole('button', { name: 'Move a-photo.jpg later' }).click();
  await expect(page.locator('.cvt-thumb-name').first()).toHaveText('b-scan.jpg');
  await page.getByRole('button', { name: 'Rotate c-logo.png' }).click();
  await expect(page.getByRole('switch', { name: /Recognize text/ })).toBeChecked();
  await expect(page.getByRole('radio', { name: 'Narrow' })).toBeDisabled();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  await page.screenshot({ path: test.info().outputPath('images-collect.png') });

  await page.getByRole('button', { name: 'Create a PDF with 3 pages' }).click();
  await expect(page.getByRole('heading', { name: /is ready/ })).toBeVisible();
  await expect(betaNotice).toBeVisible();
  // One OCR request per image, in the chosen order; the rotated PNG is sent redrawn.
  expect(ocrCalls.map(call => call.name)).toEqual(['b-scan.jpg', 'a-photo.jpg', 'c-logo.png']);
  expect(ocrCalls[0].languages).toBe('deu+eng');
  await expect(page.locator('.cvt-image-result .cvt-facts')).toContainText('Pages3');
  await expect(page.locator('.cvt-image-result .cvt-facts')).toContainText('Searchable');
  await page.screenshot({ path: test.info().outputPath('images-result.png') });

  // Without text recognition the PDF is built in the browser, with margin and quality.
  await page.getByRole('button', { name: 'Change settings' }).click();
  await page.getByRole('switch', { name: /Recognize text/ }).uncheck();
  await page.getByRole('radio', { name: 'Wide' }).click();
  await page.getByRole('radio', { name: 'One PDF per image' }).check();
  await page.getByRole('button', { name: 'Create 3 PDFs' }).click();
  await expect(page.getByRole('heading', { name: '3 PDFs are ready' })).toBeVisible();
  await expect(betaNotice).toBeVisible();
  expect(ocrCalls).toHaveLength(3);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download b-scan.pdf' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe('b-scan.pdf');
  const bytes = readFileSync(await file.path());
  expect(bytes.subarray(0, 5).toString()).toBe('%PDF-');
});

test('PDF sidebar: new menu, groups, locked explanation, recent documents, shortcuts and phone menu', async ({ page }) => {
  await fixture(page, false);
  const mobile = Boolean(test.info().project.use.isMobile);
  await page.route('**/api/pvad/v1/designer/templates?*', route => route.fulfill({ json: { items: [
    { id: 'tpl-1', name: 'Quarterly offer', description: '', updatedAt: new Date().toISOString(), createdAt: new Date().toISOString() },
  ], total: 1 } }));
  await page.goto(`${designer}/pdf/convert`);
  const sidebar = page.locator('.hub-sidebar');
  const toggle = page.locator('.hub-sidebar-toggle');
  if (await toggle.getAttribute('aria-expanded') === 'false') await toggle.click();
  await expect(sidebar).not.toHaveClass(/is-collapsed/);

  // Groups and the "New" menu.
  await expect(sidebar.getByRole('group', { name: 'Create' })).toBeVisible();
  await sidebar.getByRole('button', { name: 'New PDF' }).click();
  const menu = sidebar.getByRole('menu');
  await expect(menu.getByRole('menuitem')).toHaveCount(4);
  await page.keyboard.press('Escape');
  await expect(menu).toHaveCount(0);

  // Recently edited documents.
  await expect(sidebar.locator('.hub-sidebar-recent')).toContainText('Quarterly offer');

  // A locked item explains itself instead of doing nothing.
  const locked = sidebar.locator('.hub-sidebar-link.is-disabled').first();
  if (await locked.count()) {
    // aria-disabled keeps it focusable and clickable; Playwright treats it as disabled.
    await locked.click({ force: true });
    await expect(sidebar.locator('.hub-sidebar-explain')).toBeVisible();
    if (process.env.PVAD_SIDEBAR_SHOTS) await page.screenshot({ path: `${process.env.PVAD_SIDEBAR_SHOTS}/sidebar-${mobile ? 'mobile' : 'desktop'}-locked.png` });
    await sidebar.locator('.hub-sidebar-explain').getByRole('button', { name: 'Close' }).click();
    await expect(sidebar.locator('.hub-sidebar-explain')).toHaveCount(0);
  }
  if (process.env.PVAD_SIDEBAR_SHOTS) await page.screenshot({ path: `${process.env.PVAD_SIDEBAR_SHOTS}/sidebar-${mobile ? 'mobile' : 'desktop'}-open.png` });

  if (mobile) {
    // The phone menu closes after choosing a page and reopens from a tab below the header.
    await sidebar.getByRole('link', { name: 'Templates', exact: true }).click();
    await expect(page).toHaveURL(/\/pdf\/template/);
    await expect(sidebar).toHaveClass(/is-collapsed/);
    await expect(toggle).toContainText('Templates');
    await page.waitForTimeout(300); // slide-out transition
    const nav = await page.locator('.pdf-nav').boundingBox();
    const tab = await toggle.boundingBox();
    const width = page.viewportSize()!.width;
    expect(tab!.y).toBeGreaterThanOrEqual(nav!.y + nav!.height);
    expect(tab!.x).toBeGreaterThanOrEqual(0);
    expect(tab!.x + tab!.width).toBeLessThanOrEqual(width);
    if (process.env.PVAD_SIDEBAR_SHOTS) await page.screenshot({ path: `${process.env.PVAD_SIDEBAR_SHOTS}/sidebar-mobile-closed.png` });
    await toggle.click();
    await expect(sidebar).not.toHaveClass(/is-collapsed/);
    await page.keyboard.press('Escape');
    await expect(sidebar).toHaveClass(/is-collapsed/);
  } else {
    // ⌘\ / Ctrl+\ collapses to an icon rail, ? lists the shortcuts, N opens "New PDF".
    await page.locator('body').click({ position: { x: 900, y: 600 } });
    await page.keyboard.press('Control+Backslash');
    await expect(sidebar).toHaveClass(/is-collapsed/);
    await expect.poll(async () => (await sidebar.boundingBox())?.width).toBe(64);
    if (process.env.PVAD_SIDEBAR_SHOTS) await page.screenshot({ path: `${process.env.PVAD_SIDEBAR_SHOTS}/sidebar-desktop-collapsed.png` });
    await page.keyboard.press('Control+Backslash');
    await expect(sidebar).not.toHaveClass(/is-collapsed/);
    await page.keyboard.press('Shift+?');
    const dialog = page.getByRole('dialog', { name: 'Keyboard shortcuts' });
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await page.keyboard.press('n');
    await expect(sidebar.getByRole('menu')).toBeVisible();
  }
});

test('Start page: greeting, drop a file and choose the way, continue, tools with locks, product overview', async ({ page }) => {
  await fixture(page, false);
  const mobile = Boolean(test.info().project.use.isMobile);
  const shots = process.env.PVAD_HOME_SHOTS;
  const now = new Date().toISOString();
  await page.route('**/api/pvad/v1/designer/templates?*', route => route.fulfill({ json: { items: [
    { id: 'tpl-1', name: 'Quarterly offer', description: '', tags: [], status: 'Draft', revision: 1, publishedVersionId: null, updatedAt: now, createdAt: now },
    { id: 'tpl-2', name: 'Delivery note north', description: '', tags: [], status: 'Draft', revision: 2, publishedVersionId: 'v1', updatedAt: now, createdAt: now },
  ], total: 2 } }));
  await page.goto(`${designer}/`);

  await expect(page.getByRole('heading', { level: 1 })).toContainText(/Good (morning|evening)|Hello/);
  await expect(page.getByRole('link', { name: 'Open Quarterly offer' })).toBeVisible();
  await expect(page.getByText('Discover PVADE')).toBeVisible();
  await expect(page.getByText(/no account required|Sign DOCX/i)).toHaveCount(0);
  if (shots) await page.screenshot({ path: `${shots}/home-${mobile ? 'mobile' : 'desktop'}.png` });

  // A locked tool explains itself; the account line names what is missing.
  const tools = page.getByRole('region', { name: 'PDF' });
  await tools.getByRole('button', { name: /Import PDF/ }).click({ force: true });
  await expect(tools.getByRole('note')).toContainText("not included in your account's rights");
  await expect(page.locator('.hs-account')).toContainText('Not included: Import PDF');

  // Search finds templates, own documents and tools.
  await page.getByRole('searchbox').fill('offer');
  await expect(page.locator('#hs-search-results')).toContainText('Quarterly offer');
  await page.getByRole('searchbox').fill('');

  // Dropped files: first ask what should happen.
  const pdfBytes = readFileSync(path.resolve('../tests/PVAD.Importer.Tests/Fixtures/PdfTrustExternal/libreoffice-pdfua1.pdf'));
  await page.getByTestId('home-file-input').setInputFiles([
    { name: 'contract.pdf', mimeType: 'application/pdf', buffer: pdfBytes },
    { name: 'offer.docx', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', buffer: Buffer.from('PK') },
  ]);
  const dialog = page.getByRole('dialog', { name: 'What would you like to do?' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('region', { name: 'PDF' })).toContainText('Edit as a design');
  await expect(dialog.getByRole('region', { name: 'PDF' })).toContainText("not included in your account's rights");
  if (shots) await page.screenshot({ path: `${shots}/home-${mobile ? 'mobile' : 'desktop'}-routes.png` });
  await dialog.getByRole('button', { name: 'Convert to PDF: offer.docx' }).click();
  await expect(page).toHaveURL(/\/pdf\/convert/);
  await expect(page.locator('#cvt-panel-documents')).toContainText('offer.docx');

  // A PDF opens in the viewer.
  await page.goto(`${designer}/`);
  await page.getByTestId('home-file-input').setInputFiles([{ name: 'contract.pdf', mimeType: 'application/pdf', buffer: pdfBytes }]);
  await page.getByRole('dialog').getByRole('button', { name: 'View and check: contract.pdf' }).click();
  await expect(page).toHaveURL(/\/pdf\/viewer\?handoff=session/);

  if (shots) {
    await page.goto(`${designer}/`);
    await expect(page.getByText('Discover PVADE')).toBeVisible();
    await page.screenshot({ path: `${shots}/home-${mobile ? 'mobile' : 'desktop'}-full.png`, fullPage: true });
  }
});

test('Main navigation: areas as links, search or command, help, translated account menu and phone area bar', async ({ page }) => {
  await fixture(page, true);
  const mobile = Boolean(test.info().project.use.isMobile);
  const shots = process.env.PVAD_NAV_SHOTS;
  const now = new Date().toISOString();
  await page.route('**/api/pvad/v1/designer/templates?*', route => route.fulfill({ json: { items: [
    { id: 'tpl-1', name: 'Invoice north', description: '', tags: [], status: 'Draft', revision: 1, publishedVersionId: null, updatedAt: now, createdAt: now },
  ], total: 1 } }));
  await page.goto(`${designer}/pdf/template`);

  // Phones start with the PDF sidebar closed; the header stays usable.
  if (mobile) await expect(page.locator('.hub-sidebar')).toHaveClass(/is-collapsed/);

  const areas = mobile ? page.getByRole('navigation', { name: 'Areas' }) : page.getByRole('navigation', { name: 'Primary navigation' });
  await expect(areas.getByRole('link', { name: /PDF/ })).toHaveAttribute('aria-current', 'page');
  await expect(areas.getByRole('link', { name: /Spreadsheets/ })).toHaveAttribute('href', '/spreadsheet');
  if (shots) await page.screenshot({ path: `${shots}/nav-${mobile ? 'mobile' : 'desktop'}.png` });

  // Search or command, by keyboard shortcut and by the header button.
  if (mobile) await page.getByRole('button', { name: /Search or run a command/ }).click();
  else await page.keyboard.press('Control+k');
  const palette = page.getByRole('dialog', { name: 'Search or run a command' });
  await expect(palette).toBeVisible();
  await palette.getByRole('combobox').fill('invoice');
  await expect(palette.getByRole('option', { name: /Invoice north/ })).toBeVisible();
  await expect(palette.getByRole('option').first()).toHaveAttribute('aria-selected', 'true');
  if (shots) await page.screenshot({ path: `${shots}/nav-${mobile ? 'mobile' : 'desktop'}-search.png` });
  await palette.getByRole('combobox').fill('data binding');
  await palette.getByRole('combobox').press('Enter');
  await expect(page).toHaveURL(/\/docs#data-binding$/);

  if (!mobile) {
    // Help menu.
    await page.getByRole('button', { name: 'Help', exact: true }).click();
    await page.getByRole('button', { name: /Keyboard shortcuts/ }).click();
    const shortcuts = page.getByRole('dialog', { name: 'Keyboard shortcuts' });
    await expect(shortcuts).toContainText('Search or run a command');
    await page.keyboard.press('Escape');

    // Account menu in the chosen language.
    await page.getByRole('button', { name: /Open the user menu/ }).click();
    await expect(page.getByRole('link', { name: /Subscription and rights/ })).toBeVisible();
    if (shots) await page.screenshot({ path: `${shots}/nav-desktop-user.png` });
    await page.getByRole('button', { name: /^Language/ }).click();
    await page.getByRole('button', { name: 'Deutsch' }).click();
    await expect(page.getByRole('link', { name: /Abo und Rechte/ })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Hauptnavigation' }).getByRole('link', { name: /Tabellen/ })).toBeVisible();
    await page.getByRole('button', { name: /^Sprache/ }).click();
    await page.getByRole('button', { name: 'English' }).click();
  } else {
    // The account opens as a sheet that also holds help.
    await page.getByRole('button', { name: /Open the user menu/ }).click();
    const sheet = page.getByRole('dialog', { name: 'Account' });
    await expect(sheet.getByRole('button', { name: /What’s new/ })).toBeVisible();
    if (shots) await page.screenshot({ path: `${shots}/nav-mobile-sheet.png` });
    await page.keyboard.press('Escape');
    await expect(sheet).toHaveCount(0);
    await page.getByRole('navigation', { name: 'Areas' }).getByRole('link', { name: /Start/ }).click();
    await expect(page).toHaveURL(`${designer}/`);
  }
});

test('Spreadsheets: from data, workbook name, ribbon tabs, sort, rules, sheet dialogs and all export formats', async ({ page }) => {
  await fixture(page, true);
  const mobile = Boolean(test.info().project.use.isMobile);
  const shots = process.env.PVAD_SHEET_SHOTS;
  const pdfBytes = readFileSync(path.resolve('../tests/PVAD.Importer.Tests/Fixtures/PdfTrustExternal/libreoffice-pdfua1.pdf'));
  const rendered: string[] = [];
  const cell = (row: number, col: number, value: unknown) => ({ row, col, type: typeof value === 'number' ? 'number' : 'text', value });
  const workbook = (rows: Array<[string, number]>) => ({ id: 'wb', name: 'Regions', schemaVersion: '1.0', definedNames: [], sheets: [{ id: 's1', name: 'Regions', rowCount: 100, colCount: 26,
    columns: [], rows: [], frozenRows: 0, frozenCols: 0, merges: [], images: [],
    cells: [cell(0, 0, 'region'), cell(0, 1, 'q1'), ...rows.flatMap(([region, q1], index) => [cell(index + 1, 0, region), cell(index + 1, 1, q1)])] }] });
  await page.route('**/api/spreadsheet/from-data**', route => route.fulfill({ json: workbook([['North', 12400], ['South', 9800]]) }));
  await page.route('**/api/spreadsheet/sort**', route => route.fulfill({ json: workbook([['South', 9800], ['North', 12400]]) }));
  await page.route('**/api/spreadsheet/render**', route => {
    rendered.push(new URL(route.request().url()).searchParams.get('format') ?? '');
    return route.fulfill({ contentType: 'application/pdf', body: pdfBytes });
  });

  // Create from data: preview, then a real workbook in the editor.
  await page.goto(`${designer}/spreadsheet/convert`);
  await expect(page.getByRole('heading', { name: 'Create from data' })).toBeVisible();
  await page.getByLabel('JSON rows').fill('[{ "region": "North", "q1": 12400 }, { "region": "South", "q1": 9800 }]');
  await expect(page.getByText('Preview · 2 rows, 2 columns')).toBeVisible();
  if (shots) await page.screenshot({ path: `${shots}/sheets-${mobile ? 'mobile' : 'desktop'}-data.png` });
  await page.getByRole('button', { name: 'Create spreadsheet' }).click();
  await expect(page).toHaveURL(/\/spreadsheet\/create$/);
  await expect(page.locator('.sx-status')).toContainText('Only in this browser');

  // The workbook name can be changed in place.
  await page.getByRole('button', { name: /Rename workbook/ }).click();
  await page.getByLabel('Workbook name').fill('Budget 2027');
  await page.getByLabel('Workbook name').press('Enter');
  await expect(page.getByRole('button', { name: /Rename workbook: Budget 2027/ })).toBeVisible();

  // Tools in tabs; sorting and rules live under "Data".
  await page.getByRole('tab', { name: 'Data' }).click();
  await page.getByRole('button', { name: 'Sort A → Z' }).click();
  await expect(page.getByText('Sorted A2:B3.')).toBeVisible();
  await page.getByRole('button', { name: 'Rules' }).click();
  const rules = page.getByRole('complementary');
  await rules.getByLabel('Value', { exact: true }).first().fill('10000');
  await rules.getByRole('button', { name: /^Add for/ }).first().click();
  await expect(rules.getByRole('listitem').first()).toContainText('greater than 10000');
  if (shots) await page.screenshot({ path: `${shots}/sheets-${mobile ? 'mobile' : 'desktop'}-editor.png` });
  await rules.getByRole('button', { name: 'Close' }).click();

  // Sheet rename happens in a dialog instead of a browser prompt.
  await page.getByRole('button', { name: /Options for Regions/ }).click();
  await page.getByRole('menuitem', { name: 'Rename' }).click();
  await page.getByLabel('Sheet name').fill('Sales');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.locator('.sx-sheet-name').first()).toHaveText('Sales');

  // Every export format is offered; PDF goes through the server renderer.
  await page.getByRole('button', { name: /^Export/ }).click();
  const menu = page.getByRole('menu', { name: 'Export' });
  for (const label of ['Excel', 'Excel 97–2003', 'CSV', 'TSV', 'Workbook JSON', 'PDF', 'HTML', 'PNG', 'Use in a PDF document'])
    await expect(menu.getByRole('menuitem', { name: new RegExp(`^${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`) }).first()).toBeVisible();
  if (shots) await page.screenshot({ path: `${shots}/sheets-${mobile ? 'mobile' : 'desktop'}-export.png` });
  const download = page.waitForEvent('download');
  await menu.getByRole('menuitem', { name: /^PDF/ }).click();
  expect((await download).suggestedFilename()).toBe('Budget-2027.pdf');
  expect(rendered).toEqual(['pdf']);

  // Starting over asks before replacing the browser-only workbook.
  await page.getByRole('button', { name: /^File/ }).click();
  await page.getByRole('menuitem', { name: 'New empty workbook' }).click();
  const guard = page.getByRole('alertdialog', { name: /Replace “Budget 2027”/ });
  await expect(guard).toBeVisible();
  await guard.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('button', { name: /Rename workbook: Budget 2027/ })).toBeVisible();
});

test('E-invoice: overview, create with sections, check and attach', async ({ page }) => {
  await fixture(page, true);
  const mobile = Boolean(test.info().project.use.isMobile);
  const shots = process.env.PVAD_EINV_SHOTS;
  const name = (shot: string) => `${shots}/einv-${shot}-${mobile ? 'mobile' : 'desktop'}.png`;
  await page.route('**/api/pvad/v1/pdf/e-invoices/validations?*', route => route.fulfill({ json: [
    { id: 'r1', operation: 'validate', documentSha256: 'a1b2c3d4e5f6a7b8', standard: 'XRechnung', standardVersion: '3.0.2',
      profile: 'XRECHNUNG', isStructurallyValid: true, isConformanceValidated: false, conformanceStatus: 'notEvaluated',
      createdAt: '2026-12-05T09:12:00Z', retainUntil: '2036-12-05T00:00:00Z' },
  ] }));
  await page.route('**/api/pvad/v1/pdf/e-invoices/inspect', route => route.fulfill({ json: [{
    fileName: 'xrechnung.xml', relationship: 'Alternative', sizeBytes: 2100, sizeMatches: true, checksumMatches: true,
    isXml: true, standard: 'XRechnung', profile: 'XRECHNUNG', syntax: 'CII', isStructurallyValid: true,
    conformanceStatus: 'notEvaluated', semanticData: { invoiceNumber: '2027-0458', seller: {}, buyer: {}, lines: [] },
    diagnostics: [{ code: 'BR-DE-15', severity: 'warning', message: 'The buyer reference (Leitweg-ID) is missing.' }],
    pdfConsistency: { status: 'consistent', findings: [] },
  }] }));
  await page.route('**/api/pvad/v1/pdf/e-invoices/attach/preflight', route => route.fulfill({ json: {
    attachment: { targetProfile: 'PDF/A-3b', capability: 'supported', strategy: 'IncrementalUpdate', pageCount: 2,
      signatureCount: 1, requiresArchiveConversion: false, requiresApproval: true, invalidatesSignatures: true,
      originalPreserved: true, conflictingAttachmentNames: [], estimatedOutputSizeBytes: 86000, findings: [] },
    invoice: { isStructurallyValid: true, isConformanceValidated: false, syntax: 'CII', diagnostics: [], conformanceStatus: 'notEvaluated' },
    consistency: { status: 'consistent', findings: [] }, mode: 'attach', attachmentFileName: 'factur-x.xml', isEditable: true,
  } }));

  // Overview: three tasks and the server's history, honest about conformance.
  await page.goto(`${designer}/pdf/e-invoice`);
  await expect(page.getByRole('heading', { level: 1, name: 'E-invoice' })).toBeVisible();
  for (const task of ['Create an invoice', 'Check an e-invoice', 'Attach XML to a PDF']) {
    await expect(page.getByRole('heading', { level: 2, name: task })).toBeVisible();
  }
  await expect(page.getByTestId('einvoice-history')).toContainText('Recognised – conformance not evaluated');
  if (shots) await page.screenshot({ path: name('hub'), fullPage: true });

  // Create: an empty form opens without errors; "Validate" shows them at the field.
  await page.getByRole('link', { name: 'New invoice' }).click();
  await expect(page).toHaveURL(/\/pdf\/e-invoice\/create$/);
  await page.getByRole('button', { name: 'Start an invoice' }).click();
  const invoiceNumber = page.getByLabel('Invoice number');
  await expect(invoiceNumber).not.toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByTestId('einvoice-sections')).toContainText('1 of 5 sections complete');
  await expect(page.getByTestId('einvoice-open')).toContainText('required entries are still missing');
  if (shots) await page.screenshot({ path: name('create') });
  await page.getByTestId('einvoice-validate').click();
  await expect(invoiceNumber).toHaveAttribute('aria-invalid', 'true');
  await expect(invoiceNumber).toBeFocused();
  await expect(page.locator('#einv-invoiceNumber-message')).toHaveText('An invoice number is required.');
  await invoiceNumber.fill('RE-2027-0142');
  await expect(page.getByTestId('einvoice-sections')).toContainText('2 of 5 sections complete');
  await page.getByText('XRechnung', { exact: false }).first().click();
  await expect(page.getByTestId('einvoice-version')).toHaveText('3.0.2');
  if (shots) await page.screenshot({ path: name('create-errors'), fullPage: !mobile });

  // Check: a PDF shows found, findings, comparison and conformance as separate levels.
  await page.goto(`${designer}/pdf/e-invoice/check`);
  await page.getByTestId('einvoice-check-file').locator('input[type=file]').setInputFiles({
    name: 'supplier-north.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.7\n%%EOF') });
  const result = page.getByTestId('einvoice-check-result');
  await expect(result).toContainText('Embedded invoice found and recognised');
  await expect(result).toContainText('The buyer reference (Leitweg-ID) is missing.');
  await expect(result).toContainText('No statement without an official artifact set.');
  if (shots) await page.screenshot({ path: name('check'), fullPage: true });

  // Attach: the preflight names the consequence and attaching waits for consent.
  await page.goto(`${designer}/pdf/e-invoice/attach`);
  await page.getByTestId('einvoice-attach-pdf').locator('input[type=file]').setInputFiles({
    name: 'offer-0142.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.7\n%%EOF') });
  await page.getByTestId('einvoice-attach-xml').locator('input[type=file]').setInputFiles({
    name: 'zugferd.xml', mimeType: 'application/xml',
    buffer: Buffer.from('<rsm:CrossIndustryInvoice><ram:ID>urn:cen.eu:en16931:2017#conformant#urn:zugferd.de:2p0:en16931</ram:ID>') });
  await expect(page.getByLabel('Standard')).toHaveValue('ZUGFeRD');
  await page.getByTestId('einvoice-attach-preflight').click();
  await expect(page.getByTestId('einvoice-attach-consequences')).toContainText('1 signature will no longer be valid');
  await expect(page.getByTestId('einvoice-attach-run')).toBeDisabled();
  await page.getByLabel('Approve removing existing signatures').check();
  await expect(page.getByTestId('einvoice-attach-run')).toBeEnabled();
  if (shots) await page.screenshot({ path: name('attach'), fullPage: true });
});

test('E-invoice: a private account sees what the area does and where to get it', async ({ page }) => {
  await fixture(page, false);
  await page.goto(`${designer}/pdf/e-invoice`);
  const locked = page.getByTestId('einvoice-locked');
  await expect(locked.getByRole('heading', { level: 1 })).toHaveText('E-invoices are not included in this account');
  await expect(locked.getByRole('link', { name: 'View account rights' })).toHaveAttribute('href', /subscription/);
  await expect(locked.getByRole('link', { name: 'View embedded invoices in the PDF viewer' })).toBeVisible();
  await expect(locked.locator('details code')).toBeHidden();
  if (process.env.PVAD_EINV_SHOTS) {
    await page.screenshot({ path: `${process.env.PVAD_EINV_SHOTS}/einv-locked-${test.info().project.use.isMobile ? 'mobile' : 'desktop'}.png` });
  }
});

test('PDF with Code: one header, readable sources, problems at the code, confirmations', async ({ page }) => {
  await fixture(page, true);
  const mobile = Boolean(test.info().project.use.isMobile);
  const shots = process.env.PVAD_CODE_SHOTS;
  const name = (shot: string) => `${shots}/code-${shot}-${mobile ? 'mobile' : 'desktop'}.png`;
  const id = '66666666-6666-6666-6666-666666666666';
  const template = { id, name: 'Invoice north', category: 'invoice', description: '',
    pages: [{ id: 'page-1', elements: [
      { id: 'title', type: 'text', x: 40, y: 40, width: 300, height: 40, content: 'Invoice' },
      { id: 'box', type: 'rect', x: 40, y: 100, width: 500, height: 120 },
    ] }], sharedElements: [], data: {} };
  const design = { template, pageSettings: { width: 595, height: 842 }, jsonData: {}, documentMode: 'pdf', currentPageIndex: 0 };
  const csharp = 'using PVAD.Pdf;\n\nvar document = PvadDocument.Create(page =>\n{\n    page.Text("Invoice").At(40, 40);\n    page.Rectangle().At(40, 100).Size(500, 120);\n});\n';
  await page.route(`**/api/pvad/v1/designer/templates/${id}**`, route => {
    const url = new URL(route.request().url()).pathname;
    if (url.endsWith('code-workspace')) return route.fulfill({ json: {
      id: 'w', templateId: id, revision: 1, baseTemplateRevision: 3, persisted: true,
      json: { source: JSON.stringify({ ...template, pageSettings: design.pageSettings }, null, 2), checksum: 'x' },
      cSharpModel: { source: '', checksum: '' }, cSharpPdf: { source: csharp, checksum: 'y' }, cSharpBase64: { source: '', checksum: '' },
      canonicalDesign: { ...template, pageSettings: design.pageSettings }, sourceMap: [], canonicalChecksum: 'x' } });
    if (url.includes('code-workspace/validate')) return route.fulfill({ json: { diagnostics: [
      { code: 'PVADCODE012', severity: 'error', message: 'The method Size does not exist for rectangles.', line: 6 },
      { code: 'PVADCODE020', severity: 'warning', message: 'The font is not embedded; a fallback is used.', line: 5 } ] } });
    return route.fulfill({ json: { id, name: template.name, description: '', status: 'Draft', revision: 3, designDocument: design,
      checksum: 's', schemaVersion: '1.0', designerVersion: '1.1.0', publishedVersionId: null, updatedAt: '2026-01-01T00:00:00Z', tags: [] } });
  });
  await page.goto(`${designer}/pdf/create?templateId=${id}&mode=code`);

  // One header with the document name and the view switch; no second "Code Editor / Back" bar.
  await expect(page.locator('.lce-top')).toContainText('Invoice north');
  await expect(page.getByText('Code Editor', { exact: true })).toHaveCount(0);
  const sources = page.getByRole('tablist', { name: 'Code sources' });
  for (const source of ['JSON design', 'C# data model', 'C# PDF program', 'C# embedding (Base64)']) {
    await expect(sources.getByRole('tab', { name: new RegExp(source.replace(/[()#]/g, '\\$&')) })).toBeVisible();
  }
  await expect(sources.getByRole('tab', { name: /C# data model/ })).toContainText('Outdated');
  // No Design | Preview | Code switch here: the preview sits beside the code, and the back arrow
  // leads to the design (which also avoids the phone's "Desktop required" dead end).
  await expect(page.getByRole('group', { name: 'Workspace views' }).filter({ visible: true })).toHaveCount(0);
  // On a phone the design view only shows "Desktop required", so the way back leads to the gallery there.
  await expect(page.locator('.lce-top').getByRole('button', { name: mobile ? 'Back to gallery' : 'Back to the design', exact: true })).toBeVisible();

  if (mobile) {
    await page.locator('.lce-top').getByRole('button', { name: 'Back to gallery', exact: true }).click();
    await expect(page).toHaveURL(/\/template/);
    await expect(page.locator('.editor-mobile-overlay')).toHaveCount(0);
    await page.goBack();
    await expect(page.locator('.lce-top')).toContainText('Invoice north');
    // Phones read code; editing stays on a computer.
    await expect(page.getByText('Code is edited on a computer.')).toBeVisible();
    await expect(page.locator('.lce-bar').getByRole('button', { name: /Run/ })).toHaveCount(0);
    await expect(page.locator('.lce-bar').getByRole('button', { name: 'Copy' })).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
    if (shots) await page.screenshot({ path: name('workspace') });
    return;
  }

  await sources.getByRole('tab', { name: /C# PDF program/ }).click();
  await page.getByRole('button', { name: 'Check', exact: true }).click();
  const problems = page.getByRole('region', { name: 'Problems' });
  await expect(problems).toContainText('1 error');
  await expect(problems).toContainText('1 warning');
  await expect(problems.getByRole('button', { name: /Line 6.*The method Size does not exist/ })).toBeVisible();
  await expect(sources.getByRole('tab', { name: /C# PDF program/ })).toContainText('Errors');
  await problems.getByRole('button', { name: /Line 6/ }).click();
  await expect(page.locator('.lce-status')).toContainText('Line 6');
  if (shots) await page.screenshot({ path: name('problems') });

  // Replacing code always asks first.
  await sources.getByRole('tab', { name: /JSON design/ }).click();
  // Problems belong to their source: the C# findings do not follow onto the JSON design.
  await expect(problems).toContainText('No problems found');
  await page.getByRole('button', { name: 'More actions' }).click();
  await expect(page.getByRole('menu')).toContainText('Download source');
  await page.getByRole('menuitem', { name: 'Insert example …' }).click();
  const example = page.getByRole('dialog', { name: 'Insert example' });
  await expect(example).toContainText('Undo (⌘Z or Ctrl+Z) brings your draft back.');
  if (shots) await page.screenshot({ path: name('example') });
  await example.getByRole('button', { name: 'Cancel' }).click();
  await expect(example).toHaveCount(0);
  const editorValue = () => page.evaluate(() => (window as any).monaco.editor.getEditors()[0].getValue() as string);
  const original = await editorValue();
  // The emulated desktop browser is not a Mac, so Monaco's undo/redo keys are Ctrl+Z / Ctrl+Y here (⌘Z / ⇧⌘Z on a Mac).
  // Cancelling changes neither the content nor the undo history.
  await page.locator('.monaco-editor').first().click({ position: { x: 200, y: 40 } });
  await page.keyboard.press('Control+z');
  expect(await editorValue()).toBe(original);

  // Inserting an example is one undoable edit in the open editor: ⌘Z brings the draft back, ⇧⌘Z redoes it.
  await page.getByRole('button', { name: 'More actions' }).click();
  await page.getByRole('menuitem', { name: 'Insert example …' }).click();
  await example.getByRole('radio', { name: /Hello world/ }).check();
  await example.getByRole('button', { name: 'Insert Hello world' }).click();
  await expect.poll(editorValue).not.toBe(original);
  const inserted = await editorValue();
  await expect(sources.getByRole('tab', { name: /JSON design/ })).toContainText('Changed');
  await page.keyboard.press('Control+z');
  await expect.poll(editorValue).toBe(original);
  await page.keyboard.press('Control+y');
  await expect.poll(editorValue).toBe(inserted);
  await page.keyboard.press('Control+z');
  await expect.poll(editorValue).toBe(original);

  await page.getByRole('button', { name: 'Convert to …' }).click();
  await expect(page.getByRole('menuitem', { name: 'C# data model' })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('tab', { name: /Changes to the design/ }).click();
  await expect(page.getByText('No changes compared with the design.')).toBeVisible();
  await expect(page.locator('.lce-status')).toContainText('Based on design version 3');

  await page.locator('.lce-top').getByRole('button', { name: 'Back to the design', exact: true }).click();
  await expect(page).not.toHaveURL(/mode=code/);
  await expect(page).toHaveURL(new RegExp(`templateId=${id}`));
  await expect(page.getByRole('group', { name: 'Workspace views' }).getByRole('button', { name: 'Design', exact: true }))
    .toHaveAttribute('aria-pressed', 'true');
});

test('PDF with Code: undo during a pending reset does not bring back the undone edit (real Monaco)', async ({ page }) => {
  test.skip(Boolean(test.info().project.use.isMobile), 'Editing code happens on a computer.');
  await fixture(page, true);
  const id = '77777777-7777-7777-7777-777777777777';
  const template = { id, name: 'Reset north', category: 'invoice', description: '',
    pages: [{ id: 'page-1', elements: [{ id: 'title', type: 'text', x: 40, y: 40, width: 300, height: 40, content: 'Invoice' }] }],
    sharedElements: [], data: {} };
  const design = { template, pageSettings: { width: 595, height: 842 }, jsonData: {}, documentMode: 'pdf', currentPageIndex: 0 };
  const canonical = { ...template, pageSettings: design.pageSettings };
  const canonicalSource = JSON.stringify(canonical, null, 2);
  const workspace = (revision: number) => ({
    id: 'w', templateId: id, revision, baseTemplateRevision: 3, persisted: true,
    json: { source: canonicalSource, checksum: 'x' },
    cSharpModel: { source: '', checksum: '' }, cSharpPdf: { source: '', checksum: '' }, cSharpBase64: { source: '', checksum: '' },
    canonicalDesign: canonical, sourceMap: [], canonicalChecksum: 'x' });
  let releaseRestore!: () => void;
  const restoreHeld = new Promise<void>(resolve => { releaseRestore = resolve; });
  const saves: string[] = [];
  await page.route(`**/api/pvad/v1/designer/templates/${id}**`, async route => {
    const url = new URL(route.request().url()).pathname;
    if (url.endsWith('code-workspace/restore')) { await restoreHeld; return route.fulfill({ json: workspace(2) }); }
    if (url.includes('code-workspace') && route.request().method() !== 'GET') { saves.push(url); return route.fulfill({ json: workspace(9) }); }
    if (url.endsWith('code-workspace')) return route.fulfill({ json: workspace(1) });
    return route.fulfill({ json: { id, name: template.name, description: '', status: 'Draft', revision: 3, designDocument: design,
      checksum: 's', schemaVersion: '1.0', designerVersion: '1.1.0', publishedVersionId: null, updatedAt: '2026-01-01T00:00:00Z', tags: [] } });
  });
  await page.goto(`${designer}/pdf/create?templateId=${id}&mode=code`);
  const sources = page.getByRole('tablist', { name: 'Code sources' });
  const jsonTab = sources.getByRole('tab', { name: /JSON design/ });
  await expect(jsonTab).toContainText('Up to date');
  const editorValue = () => page.evaluate(() => (window as any).monaco?.editor.getEditors()[0]?.getValue() as string | undefined);
  await expect.poll(editorValue, { timeout: 15000 }).toBe(canonicalSource);

  // An edit that is reported, then confirmed to be discarded.
  await page.locator('.monaco-editor').first().click({ position: { x: 200, y: 40 } });
  await page.keyboard.press('End');
  await page.keyboard.type(' ');
  await expect(jsonTab).toContainText('Changed');
  const confirmed = await editorValue();
  await page.getByRole('button', { name: 'More actions' }).click();
  await page.getByRole('menuitem', { name: 'Reset to the design …' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Reset', exact: true }).click();

  // While the server answers: a newer edit is reported, then undone back to the confirmed text.
  await page.locator('.monaco-editor').first().click({ position: { x: 200, y: 60 } });
  await page.keyboard.press('End');
  await page.keyboard.type('"intermediate"');
  await page.waitForTimeout(600); // the editor reports it (400 ms debounce)
  await page.keyboard.press('Control+z');
  expect(await editorValue()).toBe(confirmed);
  releaseRestore();

  // The reset completes on the canonical source; the undone intermediate never comes back.
  await expect.poll(editorValue).toBe(canonicalSource);
  await expect(jsonTab).toContainText('Up to date');
  await page.waitForTimeout(2500);
  expect(await editorValue()).toBe(canonicalSource);
  await expect(jsonTab).toContainText('Up to date');
  expect(saves).toEqual([]);
});

for (const variant of ['720 px', 'no design right'] as const) {
  test(`PDF with Code: back to the gallery stores unsaved code first (${variant})`, async ({ page }) => {
    test.skip(Boolean(test.info().project.use.isMobile), 'Code is read only on phones; this covers the editable widths.');
    await fixture(page, true);
    if (variant === '720 px') await page.setViewportSize({ width: 720, height: 900 });
    else await page.route('**/api/pvad/v1/auth/me', route => route.fulfill({ json: { id: owner, username: 'synthetic', email: 'synthetic@example.test',
      displayName: 'Synthetic', roles: ['Editor'], permissions: permissions.filter(value => value !== 'designer.pdf.create'),
      accountCapabilities: capabilities(true), organizations: [{ id: organization, name: 'Synthetic', slug: 'synthetic' }], activeOrganizationId: organization } }));
    const id = '88888888-8888-8888-8888-888888888888';
    const template = { id, name: 'Leave north', category: 'invoice', description: '',
      pages: [{ id: 'page-1', elements: [{ id: 'title', type: 'text', x: 40, y: 40, width: 300, height: 40, content: 'Invoice' }] }],
      sharedElements: [], data: {} };
    const design = { template, pageSettings: { width: 595, height: 842 }, jsonData: {}, documentMode: 'pdf', currentPageIndex: 0 };
    const canonical = { ...template, pageSettings: design.pageSettings };
    const workspace = (revision: number, json: string) => ({
      id: 'w', templateId: id, revision, baseTemplateRevision: 3, persisted: true, json: { source: json, checksum: 'x' },
      cSharpModel: { source: '', checksum: '' }, cSharpPdf: { source: '', checksum: '' }, cSharpBase64: { source: '', checksum: '' },
      canonicalDesign: canonical, sourceMap: [], canonicalChecksum: 'x' });
    const saves: { revision: number; source: string }[] = [];
    let failNext = false;
    await page.route(`**/api/pvad/v1/designer/templates/${id}**`, route => {
      const url = new URL(route.request().url()).pathname;
      if (url.endsWith('code-workspace') && route.request().method() === 'PUT') {
        const body = route.request().postDataJSON() as { revision: number; source: string };
        if (failNext) { failNext = false; return route.fulfill({ status: 409, json: { title: 'The code workspace changed elsewhere.' } }); }
        saves.push(body);
        return route.fulfill({ json: workspace(body.revision + 1, body.source) });
      }
      if (url.endsWith('code-workspace')) return route.fulfill({ json: workspace(1, JSON.stringify(canonical, null, 2)) });
      return route.fulfill({ json: { id, name: template.name, description: '', status: 'Draft', revision: 3, designDocument: design,
        checksum: 's', schemaVersion: '1.0', designerVersion: '1.1.0', publishedVersionId: null, updatedAt: '2026-01-01T00:00:00Z', tags: [] } });
    });
    const open = async () => {
      await page.goto(`${designer}/pdf/create?templateId=${id}&mode=code`);
      await expect.poll(() => page.evaluate(() => Boolean((window as any).monaco?.editor.getEditors()[0])), { timeout: 15000 }).toBe(true);
      await expect(page.getByText('Loading the code workspace …')).toHaveCount(0);
      await expect(page.getByRole('tablist', { name: 'Code sources' }).getByRole('tab', { name: /JSON design/ })).toContainText('Up to date');
    };
    const editorText = () => page.evaluate(() => (window as any).monaco.editor.getEditors()[0].getValue() as string);
    const typeMarker = async (marker: string) => {
      // The editor is rebuilt once the workspace has loaded; type only into the focused, current one.
      await expect(async () => {
        await page.locator('.monaco-editor').first().click({ position: { x: 200, y: 40 } });
        await expect(page.locator('.monaco-editor.focused')).toHaveCount(1, { timeout: 500 });
      }).toPass({ timeout: 10000 });
      await page.keyboard.press('End');
      await page.keyboard.type(` "${marker}"`);
      expect(await editorText()).toContain(marker);
    };
    const back = page.locator('.lce-top').getByRole('button', { name: 'Back to gallery', exact: true });
    await open();
    await expect(back).toBeVisible();

    // 1. Change reported ("Changed"), autosave still pending: saved before leaving.
    await typeMarker('Reported edit');
    await expect(page.getByRole('tab', { name: /JSON design/ })).toContainText('Changed');
    await back.click();
    await expect(page).toHaveURL(/\/template/);
    expect(saves).toHaveLength(1);
    expect(saves[0].source).toContain('Reported edit');

    // 2. Back straight after a keystroke, before the editor reports it.
    saves.length = 0;
    await open();
    await typeMarker('Just typed');
    await back.click();
    await expect(page).toHaveURL(/\/template/);
    expect(saves).toHaveLength(1);
    expect(saves[0].source).toContain('Just typed');

    // 3. Saving fails: stay, keep the draft, say so; the next try leaves.
    saves.length = 0;
    await open();
    await typeMarker('Kept on failure');
    failNext = true;
    await back.click();
    await expect(page.locator('.pvad-toast')).toContainText('The code could not be saved');
    await expect(page).toHaveURL(/mode=code/);
    expect(await editorText()).toContain('Kept on failure');
    expect(saves).toHaveLength(0);
    // The failed save left the workspace in conflict; a second click saves and leaves.
    await back.click();
    await expect(page).toHaveURL(/\/template/);
    expect(saves).toHaveLength(1);
    expect(saves[0].source).toContain('Kept on failure');
  });
}

test('PDF with Code: browser Back and closing the tab do not lose unsaved code, also after leaving the editor (real Monaco)', async ({ page }) => {
  test.skip(Boolean(test.info().project.use.isMobile), 'Code is read only on phones; this covers the editable widths.');
  await fixture(page, true);
  const id = '99999999-9999-9999-9999-999999999999';
  const template = { id, name: 'Leave south', category: 'invoice', description: '',
    pages: [{ id: 'page-1', elements: [{ id: 'title', type: 'text', x: 40, y: 40, width: 300, height: 40, content: 'Invoice' }] }],
    sharedElements: [], data: {} };
  const design = { template, pageSettings: { width: 595, height: 842 }, jsonData: {}, documentMode: 'pdf', currentPageIndex: 0 };
  const canonical = { ...template, pageSettings: design.pageSettings };
  const workspace = (revision: number, json: string) => ({
    id: 'w', templateId: id, revision, baseTemplateRevision: 3, persisted: true, json: { source: json, checksum: 'x' },
    cSharpModel: { source: '', checksum: '' }, cSharpPdf: { source: '', checksum: '' }, cSharpBase64: { source: '', checksum: '' },
    canonicalDesign: canonical, sourceMap: [], canonicalChecksum: 'x' });
  const saves: { revision: number; source: string }[] = [];
  let failNext = false;
  let stored = JSON.stringify(canonical, null, 2), revision = 1;
  await page.route(`**/api/pvad/v1/designer/templates/${id}**`, route => {
    const url = new URL(route.request().url()).pathname;
    if (url.endsWith('code-workspace') && route.request().method() === 'PUT') {
      const body = route.request().postDataJSON() as { revision: number; source: string };
      if (failNext) { failNext = false; return route.fulfill({ status: 503, json: { title: 'Service unavailable' } }); }
      saves.push(body);
      stored = body.source; revision = body.revision + 1;
      return route.fulfill({ json: workspace(revision, stored) });
    }
    if (url.endsWith('code-workspace')) return route.fulfill({ json: workspace(revision, stored) });
    return route.fulfill({ json: { id, name: template.name, description: '', status: 'Draft', revision: 3, designDocument: design,
      checksum: 's', schemaVersion: '1.0', designerVersion: '1.1.0', publishedVersionId: null, updatedAt: '2026-01-01T00:00:00Z', tags: [] } });
  });
  const editorText = () => page.evaluate(() => (window as any).monaco.editor.getEditors()[0].getValue() as string);
  const openInApp = async () => {
    // Arrive inside the app, so that browser Back stays inside it as well.
    await page.evaluate(path => { window.history.pushState({}, '', path); window.dispatchEvent(new PopStateEvent('popstate')); },
      `/pdf/create?templateId=${id}&mode=code`);
    await expect.poll(() => page.evaluate(() => Boolean((window as any).monaco?.editor.getEditors()[0])), { timeout: 15000 }).toBe(true);
    await expect(page.getByText('Loading the code workspace …')).toHaveCount(0);
  };
  const upToDate = () => expect(page.getByRole('tablist', { name: 'Code sources' }).getByRole('tab', { name: /JSON design/ })).toContainText('Up to date');
  const typeMarker = async (marker: string) => {
    await expect(async () => {
      await page.locator('.monaco-editor').first().click({ position: { x: 200, y: 40 } });
      await expect(page.locator('.monaco-editor.focused')).toHaveCount(1, { timeout: 500 });
    }).toPass({ timeout: 10000 });
    await page.keyboard.press('End');
    await page.keyboard.type(` "${marker}"`);
    expect(await editorText()).toContain(marker);
  };

  // Browser Back straight after a keystroke, long before the two-second autosave.
  await page.goto(`${designer}/pdf/template`);
  await openInApp();
  await upToDate();
  await typeMarker('Back right away');
  await page.goBack();
  await expect(page).toHaveURL(/\/pdf\/template/);
  await expect.poll(() => saves.length).toBe(1);
  expect(saves[0].source).toContain('Back right away');
  await expect(page.locator('.pvad-toast')).toHaveCount(0);

  // The background save fails: the draft is kept, comes back when the template is opened again and is stored then.
  await openInApp();
  await upToDate();
  await typeMarker('Kept after failure');
  failNext = true;
  await page.goBack();
  await expect(page).toHaveURL(/\/pdf\/template/);
  await expect(page.locator('.pvad-toast')).toContainText('could not be saved');
  expect(saves).toHaveLength(1);
  await openInApp();
  await expect.poll(editorText).toContain('Kept after failure');
  await expect.poll(() => saves.length).toBe(2);
  expect(saves[1].source).toContain('Kept after failure');
  await upToDate();

  // R-12: the save fails again and the editor is already gone (gallery open). Closing the tab still asks,
  // because the kept draft is unsaved. (Closing from inside the editor is covered by the unit tests.)
  await typeMarker('Kept on the gallery');
  failNext = true;
  await page.goBack();
  await expect(page).toHaveURL(/\/pdf\/template/);
  await expect(page.locator('.monaco-editor')).toHaveCount(0);
  await expect(page.locator('.pvad-toast').last()).toContainText('could not be saved');
  const asked = page.waitForEvent('dialog');
  await page.close({ runBeforeUnload: true });
  const dialog = await asked;
  expect(dialog.type()).toBe('beforeunload');
  await dialog.dismiss();
});

test('PDF with Code: without a saved template, back to the gallery keeps the code until the template is saved', async ({ page }) => {
  test.skip(Boolean(test.info().project.use.isMobile), 'Code is read only on phones; this covers the editable widths.');
  await fixture(page, true);
  await page.setViewportSize({ width: 720, height: 900 });
  const id = 'synthetic-code-draft';
  let allowCreate = false;
  const saved = { id, name: 'Untitled document', description: null, tags: [], status: 'Draft', revision: 1,
    designDocument: {}, checksum: 'c', schemaVersion: '1.0', designerVersion: '1.0.0', publishedVersionId: null, updatedAt: '2026-01-01T00:00:00Z' };
  await page.route('**/api/pvad/v1/designer/templates', route => route.request().method() !== 'POST' ? route.fallback()
    : allowCreate ? route.fulfill({ json: saved }) : route.fulfill({ status: 503, json: { title: 'Saving is unavailable.' } }));
  const saves: { revision: number; source: string }[] = [];
  await page.route(`**/api/pvad/v1/designer/templates/${id}/**`, route => {
    const url = new URL(route.request().url()).pathname;
    const workspace = (revision: number, json: string) => ({ id: 'w', templateId: id, revision, baseTemplateRevision: 1, persisted: false,
      json: { source: json, checksum: 'x' }, cSharpModel: { source: '', checksum: '' }, cSharpPdf: { source: '', checksum: '' },
      cSharpBase64: { source: '', checksum: '' }, canonicalDesign: { id, name: 'Untitled document', pages: [{ id: 'p', elements: [] }] },
      sourceMap: [], canonicalChecksum: 'x' });
    if (url.endsWith('code-workspace') && route.request().method() === 'PUT') {
      const body = route.request().postDataJSON() as { revision: number; source: string };
      saves.push(body);
      return route.fulfill({ json: workspace(body.revision + 1, body.source) });
    }
    if (url.endsWith('code-workspace')) return route.fulfill({ json: workspace(1, '{"server":true}') });
    return route.fallback();
  });
  await page.goto(`${designer}/pdf/create?mode=code`);
  await expect(page.getByText('Save first, then run.')).toBeVisible();
  await expect.poll(() => page.evaluate(() => Boolean((window as any).monaco?.editor.getEditors()[0])), { timeout: 15000 }).toBe(true);
  const editorText = () => page.evaluate(() => (window as any).monaco.editor.getEditors()[0].getValue() as string);
  await expect(async () => {
    await page.locator('.monaco-editor').first().click({ position: { x: 200, y: 40 } });
    await expect(page.locator('.monaco-editor.focused')).toHaveCount(1, { timeout: 500 });
  }).toPass({ timeout: 10000 });
  await page.keyboard.press('End');
  await page.keyboard.type(' "Before the template"');
  expect(await editorText()).toContain('Before the template');

  // No template yet: leaving is refused with a clear message; nothing is lost.
  const back = page.locator('.lce-top').getByRole('button', { name: 'Back to gallery', exact: true });
  await back.click();
  await expect(page.locator('.pvad-toast')).toContainText('Save the template first so your code can be stored.');
  await expect(page).toHaveURL(/mode=code/);
  expect(await editorText()).toContain('Before the template');
  expect(saves).toHaveLength(0);

  // After "Save template" the same draft stays and is stored before leaving.
  allowCreate = true;
  await page.getByRole('button', { name: 'Save template', exact: true }).click();
  await expect(page.getByText('Save first, then run.')).toHaveCount(0);
  await expect.poll(editorText).toContain('Before the template');
  await back.click();
  await expect(page).toHaveURL(/\/template/);
  expect(saves.length).toBeGreaterThanOrEqual(1);
  expect(saves.at(-1)!.source).toContain('Before the template');
});

test('Designer brand artwork loads without hiding navigation on PDF and spreadsheet routes', async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  await fixture(page, true);
  for (const area of ['pdf', 'spreadsheet']) {
    await page.goto(`${designer}/${area}`);
    const logo = page.locator('.pdf-logo');
    await expect(logo).toBeVisible();
    await expect(logo).toHaveAttribute('href', '/');
    await expect(logo).toHaveAccessibleName(/PVADE/);
    await expect.poll(() => logo.locator('img').evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
    const src = await logo.locator('img').evaluate((img: HTMLImageElement) => img.currentSrc);
    expect(src).toContain((page.viewportSize()?.width ?? 0) <= 1320 ? 'pvade-icon.svg' : 'pvade-farbe-transparent.svg');
    // One mark in the header: the area switches carry the product code as readable text, not as artwork.
    await expect(page.locator('.ah-bar img')).toHaveCount(1);
    await expect(page.locator('.ah-area img')).toHaveCount(0);
    if ((page.viewportSize()?.width ?? 0) > 1180) {
      await expect(page.locator('.ah-area small')).toHaveText(['PVADP', 'PVADS']);
      await expect(page.locator('.ah-area small').first()).toBeVisible();
    }
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
    await page.screenshot({ path: testInfo.outputPath(`brand-${area}.png`) });
  }
  for (const language of ['de', 'en', 'fr', 'es', 'it', 'ar']) {
    await chooseLanguage(page, language);
    // Close the phone account sheet before the next iteration; locale persists across navigation.
    await page.goto(`${designer}/pdf`);
    await expect(page.locator('html')).toHaveAttribute('lang', language);
    await expect(page.locator('html')).toHaveAttribute('dir', language === 'ar' ? 'rtl' : 'ltr');
    await expect(page.locator('.pdf-logo')).toBeVisible();
    await expect(page.locator('.pdf-logo img')).toHaveCSS('transform', 'none');
    await page.screenshot({ path: testInfo.outputPath(`brand-language-${language}.png`) });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  }
  if (!testInfo.project.use.isMobile) {
    for (const width of [680, 720, 768, 1024, 1200, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`${designer}/pdf`);
      await expect(page.locator('.pdf-logo')).toBeVisible();
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
      const image = page.locator('.pdf-logo img');
      await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
      expect(await image.evaluate((img: HTMLImageElement) => img.currentSrc)).toContain(width <= 1320 ? 'pvade-icon.svg' : 'pvade-farbe-transparent.svg');
      await page.screenshot({ path: testInfo.outputPath(`brand-pdf-${width}.png`) });
    }
  }
});

test('Create PDF: leaving with unsaved changes asks Save / Discard / Stay, and a failed save keeps the editor', async ({ page }) => {
  test.skip(Boolean(test.info().project.use.isMobile), 'Visual editing remains desktop-only.');
  await fixture(page, true);
  await page.addInitScript(([user, org]) => localStorage.setItem(`pvad.autosave.v1:${user}:${org}`, 'off'), [owner, organization]);
  const id = '77777777-7777-7777-7777-777777777777';
  let design = { template: { id, name: 'Leave guard sample', category: 'invoice', description: '',
    pages: [{ id: 'page-1', elements: [{ id: 'title', type: 'text', x: 40, y: 40, width: 300, height: 40, content: 'Original' }] }],
    sharedElements: [], data: {} }, pageSettings: { width: 595, height: 842 }, jsonData: {}, documentMode: 'pdf', currentPageIndex: 0 };
  let revision = 1, failNext = false;
  const saves: string[] = [];
  const document = () => ({ id, name: 'Leave guard sample', description: '', status: 'Draft', revision, designDocument: design,
    checksum: 's', schemaVersion: '1.0', designerVersion: '1.1.0', publishedVersionId: null, updatedAt: '2026-01-01T00:00:00Z', tags: [] });
  await page.route(`**/api/pvad/v1/designer/templates/${id}**`, route => {
    if (route.request().method() === 'PUT' && new URL(route.request().url()).pathname.endsWith('/draft')) {
      if (failNext) { failNext = false; return route.fulfill({ status: 422, json: { title: 'Draft rejected' } }); }
      const body = route.request().postDataJSON();
      design = body.designDocument; revision++; saves.push(JSON.stringify(body.designDocument));
      return route.fulfill({ json: document() });
    }
    return route.fulfill({ json: document() });
  });
  const open = async () => {
    await page.goto(`${designer}/pdf/create?templateId=${id}`);
    await expect(page.locator('.editor-canvas-element[data-element-id="title"]')).toBeVisible();
  };
  const edit = (content: string) => page.evaluate(async text => {
    const { useEditorStore } = await import('/src/store.ts');
    const state = useEditorStore.getState();
    const template = state.currentTemplate!;
    useEditorStore.setState({ currentTemplate: { ...template, pages: [{ ...template.pages[0],
      elements: template.pages[0].elements.map(element => ({ ...element, content: text })) }] } });
  }, content);
  const content = () => page.evaluate(async () => {
    const { useEditorStore } = await import('/src/store.ts');
    return useEditorStore.getState().currentTemplate?.pages[0].elements[0].content;
  });
  const back = page.getByRole('button', { name: 'Back to gallery', exact: true }).first();
  const dialog = page.getByRole('alertdialog', { name: 'Leave without saving?' });

  await page.setViewportSize({ width: 1440, height: 900 });
  await open();
  await edit('Unsaved edit');

  // Stay: nothing is lost and nothing is saved.
  await back.click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Stay' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page).toHaveURL(new RegExp(`templateId=${id}`));
  expect(await content()).toBe('Unsaved edit');
  expect(saves).toHaveLength(0);

  // Save fails: the editor stays open with the changes and says so; the next try saves and leaves.
  failNext = true;
  await back.click();
  await dialog.getByRole('button', { name: 'Save and leave' }).click();
  await expect(dialog.getByRole('alert')).toContainText('The changes could not be saved');
  await expect(page).toHaveURL(new RegExp(`templateId=${id}`));
  expect(await content()).toBe('Unsaved edit');
  await page.screenshot({ path: test.info().outputPath('create-pdf-leave-guard-failed.png'), fullPage: false });
  await dialog.getByRole('button', { name: 'Save and leave' }).click();
  await expect(page).toHaveURL(/\/template/);
  expect(saves).toHaveLength(1);
  expect(saves[0]).toContain('Unsaved edit');

  // A link in the app header is held as well; Discard leaves without saving.
  await open();
  expect(await content()).toBe('Unsaved edit');
  await edit('Thrown away');
  await page.locator('a[href="/pdf/viewer"]:visible').first().click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Discard changes' }).click();
  await expect(page).toHaveURL(/\/pdf\/viewer/);
  expect(saves).toHaveLength(1);
  await open();
  expect(await content()).toBe('Unsaved edit');
});

test('Create PDF: sign-out and organization switch ask before the session changes; Archive stays locked while unsaved', async ({ page }) => {
  test.skip(Boolean(test.info().project.use.isMobile), 'Visual editing remains desktop-only.');
  await fixture(page, true);
  await page.addInitScript(([user, org]) => localStorage.setItem(`pvad.autosave.v1:${user}:${org}`, 'off'), [owner, organization]);
  const id = '78787878-7878-7878-7878-787878787878';
  const otherOrganization = '55555555-5555-5555-5555-555555555555';
  let design = { template: { id, name: 'Session guard sample', category: 'invoice', description: '',
    pages: [{ id: 'page-1', elements: [{ id: 'title', type: 'text', x: 40, y: 40, width: 300, height: 40, content: 'Original' }] }],
    sharedElements: [], data: {} }, pageSettings: { width: 595, height: 842 }, jsonData: {}, documentMode: 'pdf', currentPageIndex: 0 };
  let revision = 1, failSave = false, failSignOut = true;
  const requests: string[] = [];
  const document = () => ({ id, name: 'Session guard sample', description: '', status: 'Draft', revision, designDocument: design,
    checksum: 's', schemaVersion: '1.0', designerVersion: '2.0.0', publishedVersionId: null, updatedAt: '2026-01-01T00:00:00Z', tags: [] });
  await page.route(`**/api/pvad/v1/designer/templates/${id}**`, route => {
    if (route.request().method() === 'PUT' && new URL(route.request().url()).pathname.endsWith('/draft')) {
      if (failSave) { failSave = false; return route.fulfill({ status: 422, json: { title: 'Draft rejected' } }); }
      design = route.request().postDataJSON().designDocument; revision++; requests.push('save');
      return route.fulfill({ json: document() });
    }
    return route.fulfill({ json: document() });
  });
  const me = { id: owner, username: 'synthetic', email: 'synthetic@example.test', displayName: 'Synthetic account',
    roles: ['Organization Administrator'], permissions: [...permissions, 'account.licenses.read'], accountCapabilities: capabilities(true),
    organizations: [{ id: organization, name: 'Synthetic', slug: 'synthetic' }, { id: otherOrganization, name: 'Synthetic Two', slug: 'synthetic-two' }],
    activeOrganizationId: organization, canReadPersonalNativeLicenses: false, lastLoginAt: null };
  await page.route('**/api/pvad/v1/auth/me', route => route.fulfill({ json: me }));
  await page.route('**/api/pvad/v1/auth/logout', route => {
    requests.push('logout');
    return failSignOut ? route.fulfill({ status: 503, json: { title: 'Service unavailable' } }) : route.fulfill({ json: {} });
  });
  await page.route('**/api/pvad/v1/auth/switch-organization', route => {
    requests.push('switch');
    return route.fulfill({ json: { user: { ...me, activeOrganizationId: otherOrganization } } });
  });
  const edit = (text: string) => page.evaluate(async value => {
    const { useEditorStore } = await import('/src/store.ts');
    const template = useEditorStore.getState().currentTemplate!;
    useEditorStore.setState({ currentTemplate: { ...template, pages: [{ ...template.pages[0],
      elements: template.pages[0].elements.map(element => ({ ...element, content: value })) }] } });
  }, text);
  const content = () => page.evaluate(async () => {
    const { useEditorStore } = await import('/src/store.ts');
    return useEditorStore.getState().currentTemplate?.pages[0].elements[0].content;
  });
  const dialog = page.getByRole('alertdialog', { name: 'Leave without saving?' });
  const accountMenu = () => page.locator('.designer-user-trigger:visible').first().click();
  const signOut = async () => { await accountMenu(); await page.getByRole('button', { name: 'Sign out' }).click(); };
  const switchToTwo = async () => {
    await accountMenu();
    await page.locator('.um-workspace').click();
    await page.getByRole('button', { name: /Synthetic Two/ }).click();
  };

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${designer}/pdf/create?templateId=${id}`);
  await expect(page.locator('.editor-canvas-element[data-element-id="title"]')).toBeVisible();
  await edit('Unsaved session edit');

  // The existing lock: archiving needs a saved state, so it cannot drop unsaved changes.
  await page.getByRole('button', { name: 'Design actions' }).click();
  await expect(page.getByRole('button', { name: 'Archive', exact: true })).toBeDisabled();
  await page.keyboard.press('Escape');

  // Stay: neither sign-out nor the switch reaches the server.
  await signOut();
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Stay' }).click();
  await expect(dialog).toHaveCount(0);
  await switchToTwo();
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Stay' }).click();
  expect(requests).toEqual([]);
  expect(await content()).toBe('Unsaved session edit');

  // A failed save keeps the session and the changes.
  failSave = true;
  await switchToTwo();
  await dialog.getByRole('button', { name: 'Save and leave' }).click();
  await expect(dialog.getByRole('alert')).toContainText('The changes could not be saved');
  await dialog.getByRole('button', { name: 'Stay' }).click();
  expect(requests).toEqual([]);

  // Discard, but sign-out fails: the document and its changes stay, the session too.
  await signOut();
  await dialog.getByRole('button', { name: 'Discard changes' }).click();
  await expect.poll(() => requests).toEqual(['logout']);
  await expect(page).toHaveURL(new RegExp(`templateId=${id}`));
  expect(await content()).toBe('Unsaved session edit');

  // Save and switch: the switch happens only after the server stored the changes.
  await switchToTwo();
  await dialog.getByRole('button', { name: 'Save and leave' }).click();
  await expect.poll(() => requests).toEqual(['logout', 'save', 'switch']);
  expect(JSON.stringify(design)).toContain('Unsaved session edit');
  await page.screenshot({ path: test.info().outputPath('create-pdf-session-guard.png'), fullPage: false });
});

test('PDF with Code: unsaved code, also hidden or kept from a left workspace, is asked about before sign-out or a switch', async ({ page }) => {
  test.skip(Boolean(test.info().project.use.isMobile), 'The code workspace is read-only on phones.');
  await fixture(page, true);
  const id = '79797979-7979-7979-7979-797979797979';
  const otherOrganization = '55555555-5555-5555-5555-555555555555';
  const template = { id, name: 'Code session sample', category: 'invoice', description: '',
    pages: [{ id: 'page-1', elements: [] }], sharedElements: [], data: {} };
  const pageSettings = { width: 595, height: 842 };
  const canonical = { ...template, pageSettings };
  let codeRevision = 1, codeConflict = false, failSwitch = true;
  let stored = JSON.stringify(canonical, null, 2);
  const requests: string[] = [];
  const workspace = () => ({ id: 'w', templateId: id, revision: codeRevision, baseTemplateRevision: 3, persisted: true,
    json: { source: stored, checksum: 'x' }, cSharpModel: { source: '', checksum: '' }, cSharpPdf: { source: '', checksum: '' },
    cSharpBase64: { source: '', checksum: '' }, canonicalDesign: canonical, sourceMap: [], canonicalChecksum: 'x' });
  await page.route(`**/api/pvad/v1/designer/templates/${id}**`, route => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('code-workspace') && route.request().method() === 'PUT') {
      if (codeConflict) { requests.push('code-409'); return route.fulfill({ status: 409, json: { title: 'Synthetic code conflict' } }); }
      stored = route.request().postDataJSON().source; codeRevision++; requests.push('code-save');
      return route.fulfill({ json: workspace() });
    }
    if (path.endsWith('code-workspace')) return route.fulfill({ json: workspace() });
    return route.fulfill({ json: { id, name: template.name, description: '', status: 'Draft', revision: 3,
      designDocument: { template, pageSettings, jsonData: {}, documentMode: 'pdf', currentPageIndex: 0 }, checksum: 's',
      schemaVersion: '1.0', designerVersion: '2.0.0', publishedVersionId: null, updatedAt: '2026-01-01T00:00:00Z', tags: [] } });
  });
  const me = { id: owner, username: 'synthetic', email: 'synthetic@example.test', displayName: 'Synthetic account',
    roles: ['Organization Administrator'], permissions: [...permissions, 'account.licenses.read'], accountCapabilities: capabilities(true),
    organizations: [{ id: organization, name: 'Synthetic', slug: 'synthetic' }, { id: otherOrganization, name: 'Synthetic Two', slug: 'synthetic-two' }],
    activeOrganizationId: organization, canReadPersonalNativeLicenses: false, lastLoginAt: null };
  await page.route('**/api/pvad/v1/auth/me', route => route.fulfill({ json: me }));
  // Both stay unavailable: a failed sign-out or switch must keep the session, the page and the code.
  await page.route('**/api/pvad/v1/auth/logout', route => {
    requests.push('logout');
    return route.fulfill({ status: 503, json: { title: 'Service unavailable' } });
  });
  await page.route('**/api/pvad/v1/auth/switch-organization', route => {
    requests.push('switch');
    if (failSwitch) return route.fulfill({ status: 503, json: { title: 'Service unavailable' } });
    return route.fulfill({ json: { user: { ...me, activeOrganizationId: otherOrganization } } });
  });
  const code = () => page.evaluate(() => (window as any).monaco.editor.getEditors()[0].getValue() as string);
  // Typed through the editor model, without waiting for the editor's debounce.
  const type = (suffix: string) => page.evaluate(value => {
    const editor = (window as any).monaco.editor.getEditors()[0];
    editor.setValue(editor.getValue() + value);
  }, suffix);
  const dialog = page.getByRole('alertdialog', { name: 'Leave without saving?' });
  const accountMenu = () => page.locator('.designer-user-trigger:visible').first().click();
  const signOut = async () => { await accountMenu(); await page.getByRole('button', { name: 'Sign out', exact: true }).click(); };
  const switchToTwo = async () => {
    await accountMenu();
    await page.locator('.um-workspace').click();
    await page.getByRole('button', { name: /Synthetic Two/ }).click();
  };

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${designer}/pdf/create?templateId=${id}&mode=code`);
  await expect.poll(() => page.evaluate(() => Boolean((window as any).monaco?.editor.getEditors()[0]))).toBe(true);
  await expect(page.getByText('Loading the code workspace …')).toHaveCount(0);

  // The reviewed reproduction: the question comes before any sign-out request, even for keystrokes not yet reported.
  await type('\n ');
  const outcome = Promise.race([
    dialog.waitFor({ state: 'visible' }).then(() => 'confirmation'),
    page.waitForRequest(request => new URL(request.url()).pathname.endsWith('/auth/logout')).then(() => 'logout request'),
  ]);
  await signOut();
  expect(await outcome).toBe('confirmation');
  await expect(dialog).toContainText('The code in “With code” has changes that are not saved yet.');
  await dialog.getByRole('button', { name: 'Stay' }).click();
  await expect(dialog).toHaveCount(0);
  expect(requests).toEqual([]);

  // A conflicting save (409) keeps the dialog, the session and the code.
  codeConflict = true;
  await signOut();
  await dialog.getByRole('button', { name: 'Save and leave' }).click();
  await expect(dialog.getByRole('alert')).toContainText('The code could not be saved');
  await dialog.getByRole('button', { name: 'Stay' }).click();
  expect(requests).toEqual(['code-409']);
  expect(await code()).toMatch(/\n $/);

  // Discard, but the switch fails: nothing was thrown away, the session and the code stay.
  await switchToTwo();
  await dialog.getByRole('button', { name: 'Discard changes' }).click();
  await expect.poll(() => requests).toEqual(['code-409', 'switch']);
  await expect(page).toHaveURL(new RegExp(`templateId=${id}.*mode=code`));
  expect(await code()).toMatch(/\n $/);

  // Hidden behind the Design view, the code workspace still asks; Save stores the code before the sign-out request.
  codeConflict = false;
  await page.getByRole('button', { name: 'Back to the design', exact: true }).click();
  await expect(page).not.toHaveURL(/mode=code/);
  await signOut();
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Save and leave' }).click();
  await expect.poll(() => requests).toEqual(['code-409', 'switch', 'code-save', 'logout']);
  expect(stored).toMatch(/\n $/);

  // Code kept from a workspace left for the gallery, whose background save hit a conflict, is asked about too.
  codeConflict = true;
  await type('\n  ');
  await page.getByRole('button', { name: 'Back to gallery', exact: true }).click();
  await expect(page).not.toHaveURL(new RegExp(`templateId=${id}`));
  await expect.poll(() => requests.filter(request => request === 'code-409').length).toBe(2);
  await signOut();
  await expect(dialog).toContainText('is not saved yet');
  await dialog.getByRole('button', { name: 'Stay' }).click();
  expect(requests.at(-1)).toBe('code-409');
  await switchToTwo();
  await dialog.getByRole('button', { name: 'Discard code and continue' }).click();
  await expect.poll(() => requests.at(-1)).toBe('switch');
  await page.screenshot({ path: test.info().outputPath('code-session-guard.png'), fullPage: false });
});

for (const language of ['en', 'de', 'ar']) {
  test(`Create PDF remaining UI (${language})`, async ({ page }) => {
    test.skip(Boolean(test.info().project.use.isMobile), 'Visual editing remains desktop-only.');
    await fixture(page, true);
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto(`${designer}/pdf/create`);
    await expect(page.locator('.editor-shell--pdf-workspace')).toBeVisible();
    await chooseLanguage(page, language);
    await page.evaluate(async () => {
      const { useEditorStore } = await import('/src/store.ts'); const state = useEditorStore.getState();
      useEditorStore.setState({ undoStack: [], redoStack: [], currentPageIndex: 0, currentTemplate: {
        ...state.currentTemplate!, sharedElements: [], pages: [
          { id: 'ui-first', elements: [{ id: 'ui-table', name: 'Review table', type: 'table', x: 60, y: 100, width: 400, height: 100,
            cellData: [['One', 'Two'], ['Three', 'Four']], columnWidths: [0, 0], columnAlignments: ['left', 'left'] }] },
          { id: 'ui-last', elements: [] },
        ],
      } });
    });
    const read = () => page.evaluate(async () => {
      const state = (await import('/src/store.ts')).useEditorStore.getState();
      return { pages: state.currentTemplate!.pages, undo: state.undoStack.length };
    });
    await page.locator('[data-rail-item="layers"]').click();
    const row = page.getByRole('treeitem', { name: 'Review table', exact: true });
    await row.click({ button: 'right' });
    const menu = page.getByRole('menu', { name: 'Review table', exact: true });
    await expect(menu).toBeVisible();
    const box = (await menu.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0); expect(box.x + box.width).toBeLessThanOrEqual(1440);
    await page.screenshot({ path: test.info().outputPath(`tree-menu-${language}.png`) });
    await menu.getByRole('menuitem').nth(1).click();
    await expect.poll(async () => (await read()).pages[0].elements.length).toBe(2);
    await page.evaluate(async () => (await import('/src/store.ts')).useEditorStore.getState().undo());
    await expect.poll(async () => (await read()).pages[0].elements.length).toBe(1);
    await row.focus(); await row.press('Shift+F10'); await expect(menu).toBeVisible();
    await page.keyboard.press('Escape'); await expect(row).toBeFocused();
    await row.click();
    const settings = page.locator('.editor-table-settings');
    if (!await settings.isVisible()) await page.locator('[data-section]').filter({ has: settings }).locator('.editor-settings-heading').click();
    await expect(settings).toBeVisible();
    const column = settings.locator('.editor-table-column-row').first();
    await column.locator('input').fill('120'); await column.locator('button').nth(2).click();
    await expect.poll(async () => (await read()).pages[0].elements[0].columnWidths[0]).toBe(120);
    await expect.poll(async () => (await read()).pages[0].elements[0].columnAlignments[0]).toBe('right');
    const positions = await column.evaluate(element => [...element.querySelectorAll('input, button')].map(node => {
      const r = node.getBoundingClientRect(); return { top: r.top, bottom: r.bottom };
    }));
    expect(Math.max(...positions.map(r => r.top))).toBeLessThan(Math.min(...positions.map(r => r.bottom)));
    expect(await settings.evaluate(element => element.scrollWidth <= element.clientWidth + 1)).toBe(true);
    await page.screenshot({ path: test.info().outputPath(`table-columns-${language}.png`) });
    await page.locator('[data-rail-item="content"]').click();
    const source = page.locator('[data-content-open="form-page"]');
    await source.scrollIntoViewIfNeeded(); const from = (await source.boundingBox())!;
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down(); await page.mouse.move(from.x + from.width / 2 + 15, from.y + from.height / 2, { steps: 5 });
    const slot = page.locator('[data-insertion-index="0"]'); await expect(slot).toBeVisible();
    const to = (await slot.boundingBox())!;
    await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 8 });
    await page.mouse.move(to.x + to.width / 2 + 1, to.y + to.height / 2);
    await expect(slot).toHaveClass(/is-over/);
    await page.screenshot({ path: test.info().outputPath(`template-boundary-${language}.png`) });
    await page.mouse.up();
    await expect.poll(async () => (await read()).pages.length).toBeGreaterThan(2);
    const inserted = await read();
    expect(inserted.pages[0].id).not.toBe('ui-first'); expect(inserted.pages.at(-1)!.id).toBe('ui-last');
    await expect(page.locator('.editor-page-template-targets')).toHaveCount(0);
    await page.evaluate(async () => (await import('/src/store.ts')).useEditorStore.getState().undo());
    await expect.poll(async () => (await read()).pages.map(item => item.id)).toEqual(['ui-first', 'ui-last']);
  });
}
