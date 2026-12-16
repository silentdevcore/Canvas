import { expect, test, type Page } from '@playwright/test';

// Company website step 1: header with product menu, phone menu, homepage, footer, storage notice.
const legalPages = ['Terms', 'Privacy', 'Cookie & storage', 'Imprint', 'Consumer withdrawal', 'Data processing agreement', 'License'];

async function open(page: Page, path = '/') {
  await page.route('**/api/**', route => route.fulfill({ status: 401, contentType: 'application/problem+json', body: '{"status":401}' }));
  await page.goto(path);
  await expect(page.locator('.co-header')).toBeVisible();
}
const noOverflow = (page: Page) => expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
const imagesLoaded = (page: Page) => expect.poll(() => page.evaluate(async () => {
  for (const image of [...document.images]) { image.loading = 'eager'; await image.decode().catch(() => undefined); }
  return [...document.images].every(image => image.complete && image.naturalWidth > 0);
})).toBe(true);

test('homepage shows the approved brand, both products and no internal project content', async ({ page }) => {
  await open(page);
  // Vite may inline the small SVG as a data URL; either way it is the approved PVADe wordmark.
  await expect(page.getByRole('link', { name: 'PVADE Company home' }).locator('img')).toHaveAttribute('src', /pvade-farbe-transparent|aria-label='PVADe'/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Design, generate and review PDFs and spreadsheets – on one platform.');
  await expect(page.getByRole('img', { name: 'PVADP' })).toBeVisible();
  await expect(page.getByRole('img', { name: 'PVADS' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Runnable examples, not slideware.' })).toBeVisible();
  for (const retired of ['Platform snapshot', 'Roadmap', 'A product website connected to docs and demos'])
    await expect(page.getByText(retired, { exact: true })).toHaveCount(0);
  await imagesLoaded(page);
  await noOverflow(page);
  // Customer entry points go to PVADE Account; the operator console is never linked.
  const hrefs = await page.locator('a[href]').evaluateAll(links => links.map(link => (link as HTMLAnchorElement).href));
  expect(hrefs.some(href => /\/register/.test(href))).toBe(true);
  expect(hrefs.filter(href => /operator|admin/i.test(href))).toEqual([]);
});

test('footer keeps every legal page and the storage settings reachable', async ({ page }) => {
  await open(page);
  const footer = page.locator('footer.co-footer');
  // On a phone the groups start collapsed; the links are still part of the page.
  for (const name of legalPages) await expect(footer.locator(`a:text-is("${name}")`)).toHaveAttribute('href', /\w/);
  await page.locator('[data-pvad-storage-notice]').getByRole('button', { name: 'Understood' }).click();
  await expect(page.locator('[data-pvad-storage-notice]')).toHaveCount(0);
  await footer.getByRole('button', { name: 'Storage settings' }).click();
  await expect(page.locator('[data-pvad-storage-notice]')).toBeVisible();
});

test('storage notice is a bar along the bottom edge, not a card over the content', async ({ page }) => {
  await open(page);
  const box = await page.locator('[data-pvad-storage-notice]').boundingBox();
  const viewport = page.viewportSize()!;
  expect(box).not.toBeNull();
  expect(Math.round(box!.x)).toBe(0);
  expect(Math.round(box!.width)).toBe(viewport.width);
  expect(Math.round(box!.y + box!.height)).toBe(viewport.height);
  // Scrolled to the very end, the footer's last line stays above the bar.
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  const last = await page.locator('.co-footer__bottom').boundingBox();
  const bar = await page.locator('[data-pvad-storage-notice]').boundingBox();
  expect(last!.y + last!.height).toBeLessThanOrEqual(bar!.y + 1);
});

test('desktop product menu works with mouse and keyboard', async ({ page }, testInfo) => {
  test.skip(Boolean(testInfo.project.use.isMobile), 'the phone uses the menu panel');
  await open(page);
  const toggle = page.getByRole('button', { name: 'Products' });
  const menu = page.locator('#co-product-menu');
  await expect(menu).toBeHidden();
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(menu.getByRole('link', { name: /PDF documents/ })).toHaveAttribute('href', /products\/generator/);
  await expect(menu.getByRole('link', { name: /Spreadsheets/ })).toHaveAttribute('href', /products\/spreadsheet/);
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(toggle).toBeFocused();
  // Opened again: tabbing out of the menu closes it.
  await page.keyboard.press('Enter');
  await expect(menu).toBeVisible();
  await page.locator('body').click({ position: { x: 5, y: 600 } });
  await expect(menu).toBeHidden();
  await expect(page.getByRole('button', { name: 'Menu' })).toBeHidden();
});

test('phone menu opens, shows products and account actions, and closes with Escape', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.use.isMobile, 'phone layout');
  await open(page);
  const menuButton = page.getByRole('button', { name: 'Menu' });
  await expect(menuButton).toBeVisible();
  const box = await menuButton.boundingBox();
  expect(box!.x + box!.width).toBeGreaterThan(page.viewportSize()!.width - 40); // at the right edge
  await menuButton.click();
  const nav = page.getByRole('navigation', { name: 'Primary navigation' });
  await expect(nav).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Sign in' })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Start free trial' })).toBeVisible();
  await nav.getByRole('button', { name: 'Products' }).click();
  await expect(nav.getByRole('link', { name: /Spreadsheets/ })).toBeVisible();
  await page.keyboard.press('Escape'); // closes the product list first
  await page.keyboard.press('Escape'); // then the menu
  await expect(nav).toBeHidden();
  await expect(page.getByRole('button', { name: 'Menu' })).toBeFocused();
  // Footer groups collapse on the phone and open on demand.
  await page.locator('[data-pvad-storage-notice]').getByRole('button', { name: 'Understood' }).click();
  const legal = page.locator('details.co-footer__group', { hasText: 'Legal' });
  await expect(legal).not.toHaveAttribute('open', '');
  await legal.locator('summary').click();
  await expect(legal.getByRole('link', { name: 'Imprint' })).toBeVisible();
});

for (const width of [1440, 1024, 768, 390]) {
  test(`homepage fits ${width} px without horizontal scrolling`, async ({ page }, testInfo) => {
    test.skip(Boolean(testInfo.project.use.isMobile), 'widths are set explicitly on desktop');
    await page.setViewportSize({ width, height: 900 });
    await open(page);
    await imagesLoaded(page);
    await noOverflow(page);
    await expect(page.getByRole('button', { name: 'Menu' })).toBeVisible({ visible: width < 1100 });
  });
}

test('other pages share the new header and footer', async ({ page }) => {
  for (const path of ['/products.html', '/products/designer.html', '/pricing.html', '/terms.html']) {
    await open(page, path);
    await expect(page.getByRole('link', { name: 'PVADE Company home' })).toBeVisible();
    await expect(page.locator('footer.co-footer')).toBeVisible();
    await noOverflow(page);
  }
});

// Step 2: products overview and the shared product page template.
const productPages = [
  { slug: 'generator', name: 'PDF documents', logo: 'PVADP' },
  { slug: 'spreadsheet', name: 'Spreadsheets', logo: 'PVADS' },
  { slug: 'designer', name: 'Designer' },
  // The importer demo is planned and not public (decision L, checklists/Docs-Demo-Redesign.md).
  { slug: 'importer', name: 'Import', noDemo: true },
  { slug: 'pdf-viewer', name: 'PDF Viewer' },
  { slug: 'migration', name: 'Migration' },
];

test('products overview: two products, the tools, and a guide to the right one', async ({ page }) => {
  await open(page, '/products.html');
  await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toContainText('Products');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Two products. One document model.');
  await expect(page.getByRole('heading', { level: 2, name: 'PDF documents' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Spreadsheets' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Explore PVADP' })).toHaveAttribute('href', /products\/generator/);
  await expect(page.getByRole('link', { name: 'Explore PVADS' })).toHaveAttribute('href', /products\/spreadsheet/);
  const tools = page.locator('.co-tool-card');
  await expect(tools).toHaveCount(6);
  for (const name of ['Designer', 'Import', 'PDF Viewer', 'Migration'])
    await expect(tools.getByRole('link', { name, exact: true })).toHaveAttribute('href', /products\//);
  await expect(page.getByRole('table')).toContainText('Check PDFs before they go out');
  await imagesLoaded(page);
  await noOverflow(page);
});

for (const product of productPages) {
  test(`product page "${product.name}" uses the shared template with working links`, async ({ page }) => {
    await open(page, `/products/${product.slug}.html`);
    await expect(page).toHaveTitle(`${product.name} | PVADE`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(product.name);
    await expect(page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link', { name: 'Products' })).toHaveAttribute('href', /products/);
    if (product.logo) await expect(page.getByRole('img', { name: product.logo }).first()).toBeVisible();
    const head = page.locator('.co-detail-head');
    await expect(head.getByRole('link', { name: 'Start free trial' })).toHaveAttribute('href', /\/register/);
    if (product.noDemo) {
      await expect(page.getByRole('link', { name: /Open demo/ })).toHaveCount(0);
      await expect(page.getByText('See it working')).toHaveCount(0);
    } else {
      await expect(head.getByRole('link', { name: /Open demo/ })).toHaveAttribute('href', /#(?:try\/[a-z-]+(?:\?[a-z=&]+)?|demo\/[a-z-]+)$/);
    }
    const docs = await head.getByRole('link', { name: 'Read docs' }).getAttribute('href');
    expect(docs).not.toMatch(/#(?:spreadsheet|pdf-viewer)$/);
    await expect(page.locator('.co-fit-bar li')).toHaveCount(3);
    await expect(page.locator('.co-numbered li')).toHaveCount(3);
    await expect(page.locator('.co-works li')).toHaveCount(3);
    await imagesLoaded(page);
    await noOverflow(page);
  });
}

// Step 3: pricing and contact.
test('pricing: free trial first, placeholders instead of invented prices, every plan leads somewhere', async ({ page }) => {
  await open(page, '/pricing.html');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Start free. Grow into a team or enterprise rollout.');
  const plans = page.locator('.co-plan');
  await expect(plans).toHaveCount(3);
  const trial = plans.filter({ hasText: 'Trial' });
  await expect(trial).toContainText('Free');
  await expect(trial).toContainText('30 days');
  await expect(trial.getByRole('link', { name: 'Start free trial' })).toHaveAttribute('href', /\/register/);
  for (const name of ['Team', 'Enterprise']) {
    const plan = plans.filter({ has: page.getByRole('heading', { name, exact: true }) });
    await expect(plan).toContainText('Price to be announced');
    await expect(plan.getByRole('link')).toHaveAttribute('href', /contact/);
  }
  await expect(page.getByRole('note')).toContainText('Prices are being finalized');
  const question = page.locator('.co-faq details').first();
  await question.locator('summary').click();
  await expect(question).toContainText('30 days with full product access.');
  await noOverflow(page);
});

test('contact: three requests open an e-mail to support@pvade.com, plus other ways forward', async ({ page }) => {
  await open(page, '/contact.html');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Talk to the PVADE team.');
  const paths = page.locator('.co-contact-path');
  await expect(paths).toHaveCount(3);
  const hrefs = await paths.getByRole('link').evaluateAll(links => links.map(link => link.getAttribute('href')));
  expect(hrefs).toEqual([
    'mailto:support@pvade.com?subject=PVADE%20sales%20conversation',
    'mailto:support@pvade.com?subject=PVADE%20migration%20assessment',
    'mailto:support@pvade.com?subject=PVADE%20technical%20evaluation',
  ]);
  const side = page.getByRole('complementary', { name: 'More ways forward' });
  await expect(side.getByRole('link', { name: 'Support' })).toHaveAttribute('href', /support/);
  await expect(side.getByRole('link', { name: 'Start free trial' })).toHaveAttribute('href', /\/register/);
  await expect(page.getByText('CRM integration')).toHaveCount(0);
  await noOverflow(page);
});

// Step 4: about and support.
test('about: principles, audience, the Imprint for company details, and a way to talk to the team', async ({ page }) => {
  await open(page, '/about.html');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Built for teams modernizing document-heavy software.');
  // The quote is white on navy (it was once overridden to dark text by a broader rule).
  await expect(page.locator('.co-quote p')).toHaveCSS('color', 'rgb(255, 255, 255)');
  await expect(page.locator('.co-quote')).toHaveCSS('background-color', 'rgb(6, 45, 85)');
  await expect(page.locator('.co-principles li')).toHaveCount(3);
  await expect(page.getByRole('link', { name: 'Imprint', exact: true }).first()).toHaveAttribute('href', /imprint/);
  await expect(page.locator('.co-cta').getByRole('link', { name: 'Contact sales' })).toHaveAttribute('href', /contact/);
  await expect(page.getByText('COMPANY FACTS')).toHaveCount(0);
  await expect(page.locator('#co-nav a[aria-current="page"]')).toHaveText('Company'); // also when the phone menu is closed
  await noOverflow(page);
});

test('support: four ways to get help, support e-mail, guides per topic, and sign-in for customers', async ({ page }) => {
  await open(page, '/support.html');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('How can we help?');
  const paths = page.locator('.co-support-path');
  await expect(paths).toHaveCount(4);
  await expect(paths.getByRole('link', { name: /support@pvade\.com/ })).toHaveAttribute('href', 'mailto:support@pvade.com?subject=PVADE%20support%20request');
  const topics = page.locator('.co-topics a');
  await expect(topics).toHaveCount(6);
  await expect(topics.filter({ hasText: 'Viewer and forms workflows' })).toHaveAttribute('href', /#pdf-viewer-details$/);
  const side = page.getByRole('complementary', { name: 'Customers and preparation' });
  await expect(side.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', /login\?returnUrl=/);
  await expect(side.getByRole('link', { name: 'Security and hosting' })).toHaveAttribute('href', /\/security\.html$/);
  await noOverflow(page);
});

test('security and hosting: one page instead of the raw notes, report by e-mail, open points marked', async ({ page }) => {
  await open(page, '/security.html');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('How PVADE handles your documents and accounts');
  await expect(page.locator('.co-security-facts__list li')).toHaveCount(4);
  const toc = page.getByRole('navigation', { name: 'On this page' });
  await expect(toc.getByRole('link')).toHaveCount(7);
  await page.getByRole('link', { name: 'Report a security problem' }).click();
  await expect(page).toHaveURL(/#report$/);
  await expect(page.locator('#report').getByRole('link', { name: /support@pvade\.com/ }))
    .toHaveAttribute('href', 'mailto:support@pvade.com?subject=PVADE%20security%20report');
  await expect(page.locator('.co-pending:not(.co-pending--planned)')).toHaveCount(4);
  // The hosted service is not available yet (owner decision 2026-12-16).
  await expect(page.locator('#hosting .co-pending--planned')).toHaveText('Planned');
  // Footer groups are collapsed on phones, so the link is checked by its target, not its visibility.
  await expect(page.locator('footer a[href$="/security.html"]')).toHaveText('Security and hosting');
  await expect(page.locator('a[href*="SECURITY_AND_HOSTING"]')).toHaveCount(0);
  await noOverflow(page);
});

test('clean aliases with a trailing slash open the page; unknown paths stay a 404', async ({ page }) => {
  // Hosting accepts /security/ (deploy/websites/route-patterns.env.example); the app must render the same page.
  for (const path of ['/security', '/security/', '/pricing/']) {
    await open(page, path);
    await expect(page).not.toHaveTitle('Page not found | PVADE');
    await expect(page).toHaveURL(new RegExp(`${path.replace(/\/$/, '')}$`));
  }
  await expect(page).toHaveTitle(/Pricing/);
  await open(page, '/security/unknown');
  await expect(page).toHaveTitle('Page not found | PVADE');
});

// Step 5: legal pages, frame only. Texts come from the Legal API (synthetic here); the cases of
// legal-company-fallback.spec.ts are repeated against this worktree because that file targets port 5173.
const legalHash = 'a'.repeat(64);
const legalSection = (title: string) => `<h2>${title}</h2><p>Published legal content.</p>`;
const legalDoc = {
  key: 'terms', version: '2026-08', locale: 'en', contentHash: legalHash,
  renderedHtml: `<h1>Synthetic deployed terms</h1>${['1. Scope', '2. Contract', '3. Liability'].map(legalSection).join('')}`,
  effectiveAt: '2026-07-01T00:00:00Z', isAuthoritative: false,
  changeSummary: 'Clarified the synthetic publication with a deliberately long summary that must wrap instead of leaving the screen on a phone.',
};
const legalVersions = { key: 'terms', currentVersion: '2026-08', versions: [
  { version: '2026-08', locale: 'en', contentHash: legalHash, effectiveAt: '2026-07-01T00:00:00Z', changeSummary: 'Clarified the synthetic publication.' },
  { version: '2026-07', locale: 'en', contentHash: legalHash, effectiveAt: '2026-06-01T00:00:00Z', changeSummary: 'Initial synthetic publication.' },
] };
const legalSnapshot = (generatedAt: string, documents = [legalDoc]) => ({ schemaVersion: 1, generatedAt, locale: 'en', audience: 'All', documents });

async function openLegal(page: Page, path: string, setup: (page: Page) => Promise<void>) {
  await page.route('**/api/**', route => route.fulfill({ status: 401, contentType: 'application/problem+json', body: '{"status":401}' }));
  await setup(page);
  await page.goto(path);
  await expect(page.locator('.co-legal')).toBeVisible();
}
const liveLegal = async (page: Page, doc = legalDoc, key = 'terms') => {
  await page.route(`**/api/pvad/v1/legal/documents/${key}/current?*`, route => route.fulfill({ json: { ...doc, key } }));
  await page.route(`**/api/pvad/v1/legal/documents/${key}/versions?*`, route => route.fulfill({ json: { ...legalVersions, key } }));
};
const failingLegal = async (page: Page) => {
  await page.route('**/api/pvad/v1/legal/documents/terms/current?*', route => route.fulfill({ status: 503, contentType: 'application/problem+json', body: '{}' }));
  await page.route('**/api/pvad/v1/legal/documents/terms/versions?*', route => route.fulfill({ status: 503, contentType: 'application/problem+json', body: '{}' }));
};

test('legal page: current publication in the new frame, with contents, print and technical details', async ({ page }, testInfo) => {
  test.skip(Boolean(testInfo.project.use.isMobile), 'the contents list is a desktop aid; the phone case is covered below');
  await openLegal(page, '/terms.html', page => liveLegal(page));
  const content = page.locator('[data-legal-content]');
  await expect(content).toHaveAttribute('data-legal-source', 'live');
  await expect(page.getByText('Current publication')).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toContainText('Terms and Conditions');
  // "On this page" lists the published section headings and jumps to them.
  const toc = page.getByRole('navigation', { name: 'On this page' });
  await expect(toc.getByRole('link')).toHaveText(['1. Scope', '2. Contract', '3. Liability']);
  const target = await toc.getByRole('link', { name: '2. Contract' }).getAttribute('href');
  await expect(content.locator(target!)).toHaveText('2. Contract');
  // The hash is kept for verification, one click away.
  await expect(page.getByText(legalHash)).toBeHidden();
  await page.getByText('Technical details').click();
  await expect(page.getByText(legalHash)).toBeVisible();
  // Print or save as PDF opens the browser's print dialog.
  await page.evaluate(() => { (window as any).__printed = 0; window.print = () => { (window as any).__printed += 1; }; });
  await page.getByRole('button', { name: 'Print or save as PDF' }).click();
  expect(await page.evaluate(() => (window as any).__printed)).toBe(1);
  await expect(page.getByRole('link', { name: 'Version 2026-07' })).toBeVisible();
  await noOverflow(page);
});

test('legal page: without section headings there is no contents list', async ({ page }) => {
  await openLegal(page, '/terms.html', page => liveLegal(page, { ...legalDoc, renderedHtml: '<h1>Synthetic</h1><p>Published legal content.</p>' }));
  await expect(page.locator('[data-legal-content]')).toHaveAttribute('data-legal-source', 'live');
  await expect(page.locator('[data-legal-toc]')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Print or save as PDF' })).toBeVisible();
});

test('legal page: an archived publication keeps the current navigation', async ({ page }) => {
  await openLegal(page, '/terms.html?version=2026-07', async page => {
    await page.route('**/api/pvad/v1/legal/documents/terms/versions/2026-07?*', route => route.fulfill({ json: {
      ...legalDoc, version: '2026-07', renderedHtml: '<h1>Archived synthetic terms</h1><p>Prior publication.</p>', changeSummary: 'Initial synthetic publication.' } }));
    await page.route('**/api/pvad/v1/legal/documents/terms/versions?*', route => route.fulfill({ json: legalVersions }));
  });
  await expect(page.getByText('Archived publication')).toBeVisible();
  await expect(page.getByText('Prior publication.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Version 2026-08' })).toHaveAttribute('href', '/terms.html');
  await expect(page.getByRole('link', { name: 'Version 2026-07' })).toHaveAttribute('aria-current', 'page');
  await noOverflow(page);
});

test('legal page: a valid snapshot stays readable, a stale one says so, a corrupt one is rejected', async ({ page }) => {
  await openLegal(page, '/terms.html', async page => {
    await failingLegal(page);
    await page.route('**/legal-snapshots/en.json', route => route.fulfill({ json: legalSnapshot(new Date().toISOString()) }));
  });
  const content = page.locator('[data-legal-content]');
  await expect(content).toHaveAttribute('data-legal-source', 'snapshot');
  await expect(page.getByText('Verified snapshot', { exact: true })).toBeVisible();
  await expect(page.getByText(/transactions requiring current-version verification remain disabled/i)).toBeVisible();
  await noOverflow(page);

  await page.unroute('**/legal-snapshots/en.json');
  await page.route('**/legal-snapshots/en.json', route => route.fulfill({ json: legalSnapshot('2025-01-01T00:00:00Z') }));
  await page.reload();
  await expect(content).toHaveAttribute('data-legal-source', 'snapshot');
  await expect(page.getByText(/older than 30 days/)).toBeVisible();

  await page.unroute('**/legal-snapshots/en.json');
  await page.route('**/legal-snapshots/en.json', route => route.fulfill({ json: legalSnapshot(new Date().toISOString(), []) }));
  await page.reload();
  await expect(content).toHaveAttribute('data-legal-source', 'unavailable');
  await expect(content.getByRole('heading', { name: 'Verified legal content is temporarily unavailable' })).toBeVisible();
  await expect(page.getByText(/Registration and other transactions.*remain disabled/)).toBeVisible();
  await expect(page.locator('[data-legal-toc]')).toBeHidden();
});

test('legal pages: all seven use the frame; on a phone the document list is a collapsed picker', async ({ page }, testInfo) => {
  for (const [key, label] of [['terms', 'Terms and Conditions'], ['privacy', 'Privacy Notice'], ['cookie-storage', 'Cookie and Storage'],
    ['imprint', 'Imprint'], ['withdrawal', 'Consumer Withdrawal'], ['dpa', 'Data Processing Agreement'], ['license', 'License Agreement']]) {
    await openLegal(page, `/${key}.html`, page => liveLegal(page, legalDoc, key));
    const picker = page.locator('.co-legal__picker');
    if (testInfo.project.use.isMobile) {
      await expect(picker).not.toHaveAttribute('open', '');
      await expect(picker.locator('summary')).toHaveText(label);
      await expect(page.locator('[data-legal-toc]')).toBeHidden();
      await expect(page.getByRole('button', { name: 'Print or save as PDF' })).toBeVisible();
    } else {
      await expect(picker.getByRole('link', { name: label })).toHaveAttribute('aria-current', 'page');
    }
    await expect(page.locator('[data-legal-content]')).toHaveAttribute('data-legal-source', 'live');
    await noOverflow(page);
    await page.unrouteAll({ behavior: 'ignoreErrors' });
  }
});

// F-01 (checklists/Company-Redesign-Review-AI-Handoff.md): keyboard focus stays on visible targets while the
// phone menu covers the page, and nothing is left blocked after closing it.
const focusState = (page: Page) => page.evaluate(() => {
  const active = document.activeElement as HTMLElement | null;
  const box = active?.getBoundingClientRect();
  return {
    inNav: Boolean(active?.closest('#co-nav')),
    behind: Boolean(active?.closest('#co-main, .co-footer, .co-skip-link')),
    visible: Boolean(box && box.width > 0 && box.height > 0),
    label: active?.getAttribute('aria-label') || active?.textContent?.trim().slice(0, 40) || active?.tagName,
  };
});

test('F-01: Tab and Shift+Tab stay on visible menu targets while the phone menu is open', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.use.isMobile, 'phone layout');
  await open(page);
  await page.locator('[data-pvad-storage-notice]').getByRole('button', { name: 'Understood' }).click();
  const menuButton = page.getByRole('button', { name: 'Menu' });
  await menuButton.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Close menu' })).toHaveAttribute('aria-expanded', 'true');
  // Opening moves focus to the first visible menu item.
  expect(await focusState(page)).toMatchObject({ inNav: true, visible: true, behind: false });
  for (const key of ['Tab', 'Shift+Tab']) {
    const seen = new Set<string>();
    for (let step = 0; step < 14; step += 1) {
      await page.keyboard.press(key);
      const state = await focusState(page);
      // Leaving the page for the browser's own controls is fine; landing behind the overlay is not.
      if (state.label === 'BODY') continue;
      expect(state, `${key} #${step} on ${state.label}`).toMatchObject({ behind: false, visible: true });
      seen.add(state.label!);
    }
    expect(seen.has('Close menu'), `${key} reaches the close button`).toBe(true);
  }
});

test('F-01: products sub-menu by keyboard, Escape twice, then the page is usable again', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.use.isMobile, 'phone layout');
  await open(page);
  await page.locator('[data-pvad-storage-notice]').getByRole('button', { name: 'Understood' }).click();
  await page.getByRole('button', { name: 'Menu' }).focus();
  await page.keyboard.press('Enter');
  const toggle = page.locator('#co-nav').getByRole('button', { name: 'Products' });
  await expect(toggle).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#co-product-menu')).toBeVisible();
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => Boolean(document.activeElement?.closest('#co-product-menu')))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(page.locator('#co-product-menu')).toBeHidden();
  await expect(toggle).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('#co-nav')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Menu' })).toBeFocused();
  // Nothing stays blocked: no inert content, no scroll lock, page links reachable by Tab again.
  await expect(page.locator('[inert]')).toHaveCount(0);
  await expect(page.locator('body')).not.toHaveClass(/co-nav-open/);
  let reachedMain = false;
  for (let step = 0; step < 6 && !reachedMain; step += 1) {
    await page.keyboard.press('Tab');
    reachedMain = (await focusState(page)).behind;
  }
  expect(reachedMain).toBe(true);
  await page.mouse.wheel(0, 600);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
});

test('F-01: widening the window past the phone layout leaves no blocked focus or scroll lock', async ({ page }, testInfo) => {
  test.skip(Boolean(testInfo.project.use.isMobile), 'resizes a desktop window');
  await page.setViewportSize({ width: 900, height: 900 });
  await open(page);
  await page.getByRole('button', { name: 'Menu' }).click();
  await expect(page.locator('[inert]')).not.toHaveCount(0);
  await page.setViewportSize({ width: 1300, height: 900 });
  await expect(page.locator('[inert]')).toHaveCount(0);
  await expect(page.locator('body')).not.toHaveClass(/co-nav-open/);
  await expect(page.locator('#co-nav')).not.toHaveClass(/is-open/);
  await expect(page.getByRole('button', { name: 'Products' })).toBeVisible();
});
