import { expect, test, type Page } from '@playwright/test';

// Account redesign (checklists/Account-Redesign.md): frame N1, overview O1, sign-in P, readable values Q.
// Every API call is answered here with synthetic data (Alex Example, Example GmbH).
const account = process.env.PVAD_ACCOUNT_URL ?? 'http://127.0.0.1:5298';
const day = 86_400_000;
const iso = (offsetDays: number) => new Date(Date.now() + offsetDays * day).toISOString();
const allPermissions = ['account.profile.manage', 'account.organization.read', 'account.organization.manage', 'account.members.read',
  'account.members.invite', 'account.members.remove', 'account.subscription.read', 'account.licenses.read',
  'account.serviceaccounts.read', 'account.serviceaccounts.manage', 'account.sessions.manage', 'account.closure.request'];

function data(permissions: string[], status = 'Trialing') {
  return {
    'auth/me': { id: 'u1', username: 'alex', email: 'alex@example.com', displayName: 'Alex Example', roles: ['Owner'], permissions,
      organizations: [{ id: 'o1', name: 'Example GmbH', slug: 'example-gmbh' }], activeOrganizationId: 'o1', lastLoginAt: null },
    'auth/csrf': { token: 't' },
    'auth/registration-policy': { available: true, databaseBacked: true, terms: { id: 't1', version: '2026-08', locale: 'en', contentHash: null, effectiveAt: iso(-30) }, privacy: { id: 'p1', version: '2026-08', locale: 'en', contentHash: null, effectiveAt: iso(-30) } },
    'account/profile': { id: 'u1', displayName: 'Alex Example', email: 'alex@example.com', pendingEmail: null, locale: 'en', country: 'DE', roles: ['Owner'],
      termsAcceptedVersion: '2026-08', currentTermsVersionId: 't1', currentTermsVersion: '2026-08', currentTermsChangeSummary: null, previousTermsVersion: null, requiresTermsAcceptance: false,
      privacyAcknowledgedVersion: '2026-08', currentPrivacyVersionId: 'p1', currentPrivacyVersion: '2026-08', currentPrivacyChangeSummary: null, previousPrivacyVersion: null,
      requiresPrivacyAcknowledgement: false, legalPolicyAvailable: true, marketingConsent: false },
    'account/organization': { id: 'o1', name: 'Example GmbH', slug: 'example-gmbh', status: 'Active' },
    'account/organization/members': [
      { userId: 'u1', membershipId: 'm1', displayName: 'Alex Example', email: 'alex@example.com', isActive: true, membershipStatus: 'Active', roles: ['Owner'], createdAt: iso(-20) },
      { userId: 'u2', membershipId: 'm2', displayName: 'Sam Sample', email: 'sam@example.com', isActive: true, membershipStatus: 'Invited', roles: ['Member'], createdAt: iso(-2) }],
    'account/subscription': { id: 's1', organizationName: 'Example GmbH', edition: status === 'Trialing' ? 'Trial' : 'Premium', accountType: 'Company', status,
      billingPeriod: status === 'Trialing' ? 'None' : 'Annual', deploymentMode: 'OnPremise', seatLimit: 5, assignedSeats: 2, startsAt: iso(-18), currentPeriodStartsAt: iso(-18),
      trialEndsAt: status === 'Trialing' ? iso(11.5) : null, currentPeriodEndsAt: iso(200), cancellationEffectiveAt: null, gracePeriodEndsAt: null,
      entitlements: [{ capability: 'migration.pdf.code', enabled: true, limit: null, unit: null, expiresAt: null }, { capability: 'spreadsheet.conditional-formatting', enabled: false, limit: null, unit: null, expiresAt: null }] },
    'account/subscription/seats': [{ membershipId: 'm1', userId: 'u1', displayName: 'Alex Example', email: 'alex@example.com', membershipStatus: 'Active', assigned: true }],
    'account/subscription/usage': { periodStartsAt: iso(-18), periodEndsAt: iso(12), totalQuantity: 312,
      items: [{ capability: 'pdf.designer', operation: 'render', quantity: 288, eventCount: 288, lastOccurredAt: iso(0) }, { capability: 'spreadsheet.formulas', operation: 'calculate', quantity: 24, eventCount: 24, lastOccurredAt: iso(0) }] },
    'account/service-accounts': [{ id: 'sa1', name: 'Build server', isActive: true, createdAt: iso(-10), revokedAt: null, keys: [] }],
    'account/security/sessions': [{ id: 'se1', userAgent: 'Chrome', createdAt: iso(0), lastSeenAt: iso(0), expiresAt: iso(14), revokedAt: null, isCurrent: true, isActive: true }],
    'account/licenses': [], 'account/native-licenses': { items: [], total: 0, page: 1, pageSize: 20 }, 'account/closure': [],
  } as Record<string, unknown>;
}

async function open(page: Page, path: string, { permissions = allPermissions, signedIn = true, status = 'Trialing' } = {}) {
  const answers = data(permissions, status);
  const requested: string[] = [];
  await page.route('**/api/**', (route) => {
    const path = new URL(route.request().url()).pathname.replace(/^\/api\/pvad\/v1\//, '');
    requested.push(path);
    if (!signedIn && path === 'auth/me') return route.fulfill({ status: 401, contentType: 'application/problem+json', body: '{"status":401}' });
    const key = Object.keys(answers).sort((a, b) => b.length - a.length).find((candidate) => path === candidate);
    return key ? route.fulfill({ json: answers[key] })
      : route.fulfill({ status: 404, contentType: 'application/problem+json', body: '{"status":404}' });
  });
  await page.goto(`${account}${path}`);
  // The storage notice appears once per browser context; later visits no longer show it.
  const understood = page.locator('[data-pvad-storage-notice]').getByRole('button', { name: 'Understood' });
  if (await understood.isVisible()) await understood.click();
  return requested;
}
const noOverflow = (page: Page) => expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);

test('sign-in: one heading in the form, forgot-password beside "keep me signed in", create account as a link, legal links', async ({ page }, testInfo) => {
  await open(page, '/login', { signedIn: false });
  const form = page.locator('.account-form-panel');
  await expect(form.getByRole('heading', { level: 2, name: 'Sign in' })).toBeVisible();
  // On wide screens the panel shows kicker and description; the form does not repeat them.
  if (!testInfo.project.use.isMobile) {
    await expect(form.locator('header .pvad-kicker')).toBeHidden();
    await expect(form.locator('header h2 + p')).toBeHidden();
  }
  await expect(form.getByRole('link', { name: 'Forgot password?' })).toHaveAttribute('href', '/forgot-password');
  await expect(form.getByRole('link', { name: 'Create account' })).toHaveAttribute('href', /^\/register/);
  await expect(form.getByRole('button', { name: 'Create account' })).toHaveCount(0);
  const legal = form.locator('.account-auth-legal');
  await expect(legal.getByRole('link', { name: 'Terms' })).toHaveAttribute('href', /127\.0\.0\.1:5292\/terms/);
  await expect(legal.getByRole('link', { name: 'Imprint' })).toHaveAttribute('href', /imprint/);
  await legal.getByRole('button', { name: 'Storage settings' }).click();
  await expect(page.locator('[data-pvad-storage-notice]')).toBeVisible();
  if (testInfo.project.use.isMobile) {
    // On a phone the navy panel is a slim bar and the form starts on the first screen.
    expect((await page.locator('.account-brand-panel').boundingBox())!.height).toBeLessThan(80);
    await expect(page.getByLabel('Email')).toBeInViewport();
  }
  await noOverflow(page);
});

// The same keyboard check as account-accessibility.spec.ts, with the registration policy answered here instead of
// by a running API (that spec needs one and is not part of this configuration).
test('registration: keyboard submission and native focus validation still work in the new layout', async ({ page }) => {
  await open(page, '/register', { signedIn: false });
  const submit = page.locator('#register-form button[type="submit"]');
  await expect(submit).toBeEnabled();
  await submit.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('[name="displayName"]')).toBeFocused();
  await page.locator('[name="displayName"]').fill('Keyboard User');
  await page.locator('[name="email"]').fill('not-an-email');
  await submit.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('[name="email"]')).toBeFocused();
});

test('the legal links follow the chosen language', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pvad_locale', 'de'));
  await open(page, '/login', { signedIn: false });
  const legal = page.locator('.account-auth-legal');
  await expect(legal.getByRole('link')).toHaveText(['AGB', 'Datenschutz', 'Impressum']);
  await expect(legal.getByRole('button')).toHaveText('Speichereinstellungen');
});

test('overview: real subscription status, dates, seats, usage and permitted shortcuts', async ({ page }) => {
  await open(page, '/dashboard');
  await expect(page.getByRole('heading', { level: 1, name: 'Example GmbH' })).toBeVisible();
  await expect(page.locator('.account-page-header .account-status')).toHaveText('Trial · 12 days left');
  await expect(page.getByText('Trial workspace')).toHaveCount(0);
  const summary = page.getByRole('region', { name: 'Subscription summary' });
  await expect(summary).toContainText('Trial ends');
  await expect(summary).toContainText('2 / 5');
  await expect(summary).toContainText('312');
  await expect(summary).toContainText('PDF · Designer 288');
  const shortcuts = page.getByRole('region', { name: 'Your workspace' });
  await expect(shortcuts.getByRole('link')).toHaveText([/Invite team members.*2 members/, /Create an API key.*1 service account/, /Review active sessions.*1 active session/, /Continue after your Trial/]);
  await expect(page.getByText('Application access remains separate from product entitlements')).toHaveCount(0);
});

test('overview: a paid subscription shows its real status, and without permissions nothing is requested or shown', async ({ page }) => {
  await open(page, '/dashboard', { status: 'Active' });
  await expect(page.locator('.account-page-header .account-status')).toHaveText('Active');
  await page.unrouteAll({ behavior: 'ignoreErrors' });
  const requested = await open(page, '/dashboard', { permissions: [] });
  await expect(page.getByRole('heading', { level: 1, name: 'Example GmbH' })).toBeVisible();
  await expect(page.locator('.account-page-header .account-status')).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'Subscription summary' })).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'Your workspace' })).toHaveCount(0);
  expect(requested.filter((path) => /subscription|members|service-accounts|sessions|account\/organization$/.test(path))).toEqual([]);
});

test('frame: grouped navigation with the current page, organization, person, and product links on every page', async ({ page }, testInfo) => {
  await open(page, '/subscription');
  const navigation = page.getByRole('navigation', { name: 'Account' });
  if (testInfo.project.use.isMobile) await page.getByRole('button', { name: 'Menu' }).click();
  await expect(navigation.locator('.account-nav-group__title')).toHaveText(['Your account', 'Organization', 'Help']);
  await expect(navigation.locator('a[aria-current="page"]')).toHaveText('Subscription');
  await expect(page.locator('.account-organization-current')).toContainText('Example GmbH');
  await expect(page.locator('.account-user')).toContainText('Alex Example');
  await expect(page.getByRole('link', { name: 'Open Designer' }).filter({ visible: true })).toHaveCount(1);
  await expect(page.getByRole('link', { name: 'Documentation' }).filter({ visible: true })).toHaveCount(1);
  await expect(page.getByText('Customer workspace')).toHaveCount(0);
});

test('subscription and members: readable values instead of enum names', async ({ page }) => {
  await open(page, '/subscription');
  const main = page.locator('#account-content');
  await expect(main.locator('.account-page-header .account-status')).toHaveText('Trial');
  await expect(main).toContainText('Company account');
  await expect(main).toContainText('On-Premise');
  await expect(main).toContainText('No billing period');
  await expect(main).toContainText('Migration · PDF · Code');
  await expect(main).toContainText('Spreadsheet · Conditional formatting');
  await expect(main.getByText('Disabled', { exact: true })).toBeVisible();
  for (const raw of ['Trialing', 'None billing', 'OnPremise', 'IndividualDeveloper']) await expect(main).not.toContainText(raw);
  await page.goto(`${account}/organization`);
  await expect(page.locator('#account-content').getByText('Invited', { exact: true })).toBeVisible();
});

test('destructive actions look destructive; closure is reachable from the profile', async ({ page }) => {
  await open(page, '/profile');
  const closure = page.getByRole('region', { name: 'Account or organization closure' });
  await expect(closure.getByRole('link', { name: 'Manage closure requests' })).toHaveAttribute('href', '/closure');
  await expect(closure.getByRole('link', { name: 'Manage closure requests' })).toHaveClass(/account-button--danger/);
  await page.goto(`${account}/developer-access`);
  await expect(page.getByRole('button', { name: 'Revoke service account' })).toHaveClass(/account-button--danger/);
});

test('desktop: sidebar and top bar stay in place while the page scrolls', async ({ page }, testInfo) => {
  test.skip(Boolean(testInfo.project.use.isMobile), 'desktop layout');
  await page.setViewportSize({ width: 1440, height: 600 });
  await open(page, '/profile');
  await page.mouse.wheel(0, 900);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(300);
  expect((await page.locator('.account-sidebar').boundingBox())!.y).toBe(0);
  expect((await page.locator('.account-topbar').boundingBox())!.y).toBe(0);
});

test('phone: the menu covers the page, keeps focus inside, closes with Escape, and leaves nothing blocked', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.use.isMobile, 'phone layout');
  await open(page, '/dashboard');
  await noOverflow(page);
  await page.getByRole('button', { name: 'Menu' }).click();
  await expect(page.getByRole('button', { name: 'Close menu' })).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByRole('navigation', { name: 'Account' }).getByRole('link', { name: 'Overview' })).toBeFocused();
  await expect(page.locator('#account-content')).toHaveAttribute('inert', '');
  for (let step = 0; step < 20; step += 1) {
    await page.keyboard.press('Tab');
    const behind = await page.evaluate(() => Boolean(document.activeElement?.closest('#account-content, .account-skip-link')));
    expect(behind, `Tab #${step}`).toBe(false);
  }
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Menu' })).toBeFocused();
  await expect(page.locator('[inert]')).toHaveCount(0);
  await expect(page.locator('body')).not.toHaveClass(/account-nav-open/);
});

// Review handoff (checklists/Websites-Review-AI-Handoff.md) F-02 and F-03: organization switch with answers in a
// different order, and an asynchronous render while the phone menu is open. Held answers are released by the test.
async function switchRouter(page: Page, holdFirstSubscriptionOf: 'o1' | 'o2' | null) {
  const answers = data(allPermissions);
  const organizations = [{ id: 'o1', name: 'Alpha GmbH', slug: 'alpha' }, { id: 'o2', name: 'Beta AG', slug: 'beta' }];
  const session = { organization: 'o1' };
  let release = () => {};
  const released = new Promise<void>((resolve) => { release = resolve; });
  let held = false;
  await page.route('**/api/**', async (route) => {
    const path = new URL(route.request().url()).pathname.replace(/^\/api\/pvad\/v1\//, '');
    const organization = session.organization; // the context this request was made in
    const user = { ...(answers['auth/me'] as object), organizations, activeOrganizationId: organization };
    if (path === 'auth/me') return route.fulfill({ json: user });
    if (path === 'auth/switch-organization') {
      session.organization = route.request().postDataJSON().organizationId;
      return route.fulfill({ json: { user: { ...user, activeOrganizationId: session.organization } } });
    }
    if (path === 'account/organization') return route.fulfill({ json: { ...organizations.find((item) => item.id === organization), status: 'Active' } });
    if (path === 'account/subscription') {
      if (organization === holdFirstSubscriptionOf && !held) { held = true; await released; }
      return route.fulfill({ json: { ...(answers['account/subscription'] as object), organizationName: organization,
        seatLimit: 100, assignedSeats: organization === 'o1' ? 77 : 2 } });
    }
    const key = Object.keys(answers).find((candidate) => path === candidate);
    return key ? route.fulfill({ json: answers[key] }) : route.fulfill({ status: 404, contentType: 'application/problem+json', body: '{"status":404}' });
  });
  return { release };
}

async function switchTo(page: Page, name: string, isMobile: boolean | undefined) {
  if (isMobile) await page.getByRole('button', { name: 'Menu' }).click();
  await page.locator('#account-organization-switcher').selectOption({ label: name });
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
}

test('F-02: a late answer from the previous organization does not replace the new organization\'s figures', async ({ page }, testInfo) => {
  const { release } = await switchRouter(page, 'o1');
  await page.goto(`${account}/dashboard`);
  await expect(page.getByRole('heading', { level: 1, name: 'Alpha GmbH' })).toBeVisible();
  await switchTo(page, 'Beta AG', testInfo.project.use.isMobile);
  const summary = page.getByRole('region', { name: 'Subscription summary' });
  await expect(summary).toContainText('2 / 100');
  const oldAnswer = page.waitForResponse((response) => response.url().endsWith('/account/subscription'));
  release();
  await oldAnswer;
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0))));
  await expect(page.getByRole('heading', { level: 1, name: 'Beta AG' })).toBeVisible();
  await expect(summary).toContainText('2 / 100');
  await expect(summary).not.toContainText('77');
});

test('F-02: the reverse order (new organization answers first, then the old one) keeps the new figures too', async ({ page }, testInfo) => {
  const { release } = await switchRouter(page, 'o2');
  await page.goto(`${account}/dashboard`);
  await expect(page.getByRole('region', { name: 'Subscription summary' })).toContainText('77 / 100');
  await switchTo(page, 'Beta AG', testInfo.project.use.isMobile);
  await expect(page.getByRole('region', { name: 'Subscription summary' })).toHaveCount(0); // Beta still loading
  const answer = page.waitForResponse((response) => response.url().endsWith('/account/subscription'));
  release();
  await answer;
  await expect(page.getByRole('region', { name: 'Subscription summary' })).toContainText('2 / 100');
  await expect(page.getByRole('region', { name: 'Subscription summary' })).not.toContainText('77');
});

test('F-03: an asynchronous render while the phone menu is open keeps menu, ARIA, inert and scroll lock consistent', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.use.isMobile, 'phone layout');
  const { release } = await switchRouter(page, 'o1');
  await page.goto(`${account}/dashboard`);
  await expect(page.getByRole('heading', { level: 1, name: 'Alpha GmbH' })).toBeVisible();
  await page.getByRole('button', { name: 'Menu' }).click();
  await expect(page.locator('#account-sidebar')).toHaveClass(/account-sidebar--open/);
  const answer = page.waitForResponse((response) => response.url().endsWith('/account/subscription'));
  release();
  await answer;
  await expect(page.getByRole('region', { name: 'Subscription summary' })).toBeAttached();
  await expect(page.locator('#account-sidebar')).toHaveClass(/account-sidebar--open/);
  await expect(page.locator('#account-menu-button')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#account-content')).toHaveAttribute('inert', '');
  await expect(page.locator('body')).toHaveClass(/account-nav-open/);
  await page.keyboard.press('Escape');
  await expect(page.locator('#account-menu-button')).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('[inert]')).toHaveCount(0);
  await expect(page.locator('body')).not.toHaveClass(/account-nav-open/);
});

// V-02 (checklists/Websites-Review-AI-Handoff.md): a technical failure is named with a retry; missing rights or a
// missing record stay silent. Retry keeps the F-02 context guard. Held answers are released by the test.
async function failureRouter(page: Page, options: { fail: (path: string, organization: string) => boolean; forbid?: string[]; hold?: (path: string, organization: string) => boolean }) {
  const answers = data(allPermissions);
  const organizations = [{ id: 'o1', name: 'Alpha GmbH', slug: 'alpha' }, { id: 'o2', name: 'Beta AG', slug: 'beta' }];
  const session = { organization: 'o1' };
  let release = () => {};
  const released = new Promise<void>((resolve) => { release = resolve; });
  await page.route('**/api/**', async (route) => {
    const path = new URL(route.request().url()).pathname.replace(/^\/api\/pvad\/v1\//, '');
    const organization = session.organization;
    const user = { ...(answers['auth/me'] as object), organizations, activeOrganizationId: organization };
    if (path === 'auth/me') return route.fulfill({ json: user });
    if (path === 'auth/switch-organization') {
      session.organization = route.request().postDataJSON().organizationId;
      return route.fulfill({ json: { user: { ...user, activeOrganizationId: session.organization } } });
    }
    if (options.hold?.(path, organization)) await released;
    if (options.fail(path, organization)) return route.fulfill({ status: 503, contentType: 'application/problem+json', body: '{"status":503,"title":"Service unavailable"}' });
    // R-01: the real permission problem of the API (PvadApiProblems.PermissionDenied).
    if (options.forbid?.includes(path)) return route.fulfill({ status: 403, contentType: 'application/problem+json', body: '{"status":403,"code":"PVADAPI002","title":"Permission denied"}' });
    if (path === 'account/organization') return route.fulfill({ json: { ...organizations.find((item) => item.id === organization), status: 'Active' } });
    if (path === 'account/subscription')
      return route.fulfill({ json: { ...(answers['account/subscription'] as object), seatLimit: 100, assignedSeats: organization === 'o1' ? 77 : 2 } });
    const key = Object.keys(answers).find((candidate) => path === candidate);
    return key ? route.fulfill({ json: answers[key] }) : route.fulfill({ status: 404, contentType: 'application/problem+json', body: '{"status":404}' });
  });
  return { release };
}

test('V-02: details that fail for technical reasons are named with Retry, and Retry loads them', async ({ page }) => {
  let failing = true;
  await failureRouter(page, { fail: (path) => failing && path === 'account/subscription' });
  await page.goto(`${account}/dashboard`);
  const notice = page.getByRole('status').filter({ hasText: 'could not be loaded' });
  await expect(notice).toContainText('Some details could not be loaded: Subscription.');
  await expect(page.getByRole('region', { name: 'Subscription summary' })).toHaveCount(0);
  failing = false;
  const retried = page.waitForResponse((response) => response.url().endsWith('/account/subscription'));
  await notice.getByRole('button', { name: 'Retry' }).click();
  await retried;
  await expect(page.getByRole('region', { name: 'Subscription summary' })).toContainText('77 / 100');
  await expect(page.getByText(/could not be loaded/)).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1, name: 'Alpha GmbH' })).toBeFocused();
});

test('V-02: Retry while reads keep failing keeps the notice and the keyboard on Retry', async ({ page }) => {
  await failureRouter(page, { fail: (path) => path === 'account/subscription/usage' });
  await page.goto(`${account}/dashboard`);
  const retry = page.getByRole('button', { name: 'Retry' });
  await expect(retry).toBeVisible();
  const retried = page.waitForResponse((response) => response.url().endsWith('/account/subscription/usage'));
  await retry.click();
  await retried;
  await expect(page.getByRole('button', { name: 'Retry' })).toBeFocused();
  await expect(page.getByText('Some details could not be loaded: Usage.')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Subscription summary' })).toContainText('77 / 100');
});

test('V-02/R-01: a denied optional read (PVADAPI002) leaves out only that figure, silently, and keeps the dashboard', async ({ page }) => {
  await failureRouter(page, { fail: () => false, forbid: ['account/subscription/usage'] });
  await page.goto(`${account}/dashboard`);
  await expect(page.getByRole('region', { name: 'Subscription summary' })).toContainText('77 / 100');
  await expect(page.getByRole('region', { name: 'Subscription summary' })).not.toContainText('Usage this period');
  await expect(page.getByText(/could not be loaded/)).toHaveCount(0);
  await expect(page.getByText(/do not have access/i)).toHaveCount(0);
});

test('R-01: another denied optional read (members) is left out too, without turning the page into "access denied"', async ({ page }) => {
  await failureRouter(page, { fail: () => false, forbid: ['account/organization/members'] });
  await page.goto(`${account}/dashboard`);
  await expect(page.getByRole('region', { name: 'Subscription summary' })).toContainText('77 / 100');
  await expect(page.getByRole('link', { name: /Invite team members/ })).toContainText('Organization');
  await expect(page.getByRole('link', { name: /Invite team members/ })).not.toContainText(/\d+ members?/);
  await expect(page.getByText(/do not have access/i)).toHaveCount(0);
  await expect(page.getByText(/could not be loaded/)).toHaveCount(0);
});

test('R-01: a protected page that is not optional still shows "access denied" for PVADAPI002', async ({ page }) => {
  await failureRouter(page, { fail: () => false, forbid: ['account/subscription'] });
  await page.goto(`${account}/subscription`);
  await expect(page.getByText(/do not have access/i).first()).toBeVisible();
});

test('V-02: a retry answer that arrives after an organization switch does not replace the new figures', async ({ page }, testInfo) => {
  let retrying = false;
  const { release } = await failureRouter(page, {
    fail: (path, organization) => !retrying && organization === 'o1' && path === 'account/subscription',
    hold: (path, organization) => retrying && organization === 'o1' && path === 'account/subscription',
  });
  await page.goto(`${account}/dashboard`);
  await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible();
  retrying = true;
  await page.getByRole('button', { name: 'Retry' }).click();
  await switchTo(page, 'Beta AG', testInfo.project.use.isMobile);
  const summary = page.getByRole('region', { name: 'Subscription summary' });
  await expect(summary).toContainText('2 / 100');
  const oldAnswer = page.waitForResponse((response) => response.url().endsWith('/account/subscription'));
  release();
  await oldAnswer;
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0))));
  await expect(summary).toContainText('2 / 100');
  await expect(summary).not.toContainText('77');
  await expect(page.getByText(/could not be loaded/)).toHaveCount(0);
});
