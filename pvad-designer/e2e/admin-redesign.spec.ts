import { expect, test, type Page } from '@playwright/test';

// Admin redesign (checklists/Admin-Redesign.md): frame R, dashboard S1, lists T, Settings hidden U.
// Every API call is answered here with synthetic data (Northwind Labs).
const admin = process.env.PVAD_ADMIN_URL ?? 'http://127.0.0.1:5300';
const day = 86_400_000;
const iso = (offsetDays: number) => new Date(Date.now() + offsetDays * day).toISOString();
const org = { id: 'o1', name: 'Northwind Labs', slug: 'northwind-labs' };
const page = (items: unknown[], total = items.length) => ({ items, total, page: 1, pageSize: 25 });
const users = [
  ['u1', 'm1', 'Alex Morgan', 'a***@example.test', 'alex.morgan', ['System Administrator', 'Organization Administrator']],
  ['u2', 'm2', 'Jamie Rivera', 'j***@example.test', 'jamie.rivera', ['Manager']],
].map(([id, membershipId, displayName, email, username, roles]) => ({ id, membershipId, displayName, email, username, roles,
  isActive: true, membershipStatus: 'Active', lastLoginAt: iso(-1), createdAt: iso(-90), organizationId: 'o1' }));
const subscription = { id: 's1', organizationId: 'o1', organizationName: 'Northwind Labs', edition: 'Enterprise', accountType: 'Company',
  status: 'Active', billingPeriod: 'Annual', deploymentMode: 'Hybrid', seatLimit: 25, assignedSeats: 1, startsAt: iso(-200),
  currentPeriodStartsAt: iso(-200), currentPeriodEndsAt: iso(165), trialEndsAt: null, cancellationEffectiveAt: null, gracePeriodEndsAt: null,
  entitlements: ['generator', 'designer', 'migration'].map((capability) => ({ capability, enabled: true, limit: null, unit: null, source: 'EditionDefault', expiresAt: null })),
  createdAt: iso(-200), updatedAt: iso(-1) };
const trial = { ...subscription, id: 's2', organizationId: 'o2', organizationName: 'Contoso', edition: 'Trial', status: 'Trialing', trialEndsAt: iso(5) };

async function open(target: Page, path: string, { system = true, forbid = '' }: { system?: boolean; forbid?: string } = {}) {
  const requested: string[] = [];
  await target.route('**/api/pvad/v1/**', (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname.replace('/api/pvad/v1/', '');
    const status = url.searchParams.get('status');
    requested.push(`${path}${status ? `?status=${status}` : ''}`);
    if (forbid && path.startsWith(forbid)) return route.fulfill({ status: 403, contentType: 'application/problem+json', body: '{"status":403,"title":"Forbidden"}' });
    const answers: Record<string, unknown> = {
      'auth/me': { id: 'u1', username: 'alex.morgan', email: 'a***@example.test', displayName: 'Alex Morgan',
        roles: system ? ['System Administrator', 'Organization Administrator'] : ['Organization Administrator'], permissions: [],
        organizations: [org], activeOrganizationId: 'o1', lastLoginAt: iso(-1) },
      'auth/csrf': { token: 'synthetic-csrf' },
      'admin/users': page(users, 3),
      'admin/organizations': page([{ ...org, status: 'Active', memberCount: 3, createdAt: iso(-300) }, { id: 'o2', name: 'Contoso', slug: 'contoso', status: 'Active', memberCount: 1, createdAt: iso(-20) }]),
      'admin/subscriptions': status === 'Trialing' ? page([trial]) : status === 'Active' ? page([subscription]) : page([subscription, trial]),
      'admin/subscriptions/s1/seats': [{ membershipId: 'm1', userId: 'u1', displayName: 'Alex Morgan', email: 'a***@example.test', membershipStatus: 'Active', assigned: true }],
      'admin/mail': status === 'Failed' ? page([], 2) : status === 'DeadLetter' ? page([], 1) : page([], 0),
      'admin/audit': page([{ id: 'a1', createdAt: iso(0), action: 'users.roles.update', actorName: 'Alex Morgan', actorEmail: 'a***@example.test', targetType: 'User', outcome: 'Succeeded' }]),
      'admin/migration-approvals': [{ id: 'm1', status: 'pending' }, { id: 'm2', status: 'pending' }],
      'admin/system/health': { status: 'Degraded', components: [], checkedAt: iso(0) },
      'admin/service-accounts': [], 'admin/licenses': [],
    };
    return path in answers ? route.fulfill({ json: answers[path] }) : route.fulfill({ json: page([]) });
  });
  await target.goto(`${admin}${path}`);
  await expect(target.locator('.admin-app-shell')).toBeVisible();
  const understood = target.locator('[data-pvad-storage-notice]').getByRole('button', { name: 'Understood' });
  if (await understood.isVisible()) await understood.click();
  return requested;
}
const navigation = (target: Page) => target.getByRole('navigation', { name: 'Administration' });

test('frame: grouped navigation with icons, Operator console marker, person and sign out; Settings not offered but reachable', async ({ page: p }, testInfo) => {
  await open(p, '/dashboard');
  if (testInfo.project.use.isMobile) await p.getByRole('button', { name: 'Menu' }).click();
  await expect(navigation(p).locator('.admin-nav-group > span')).toHaveText(['Identity', 'Commercial', 'Access', 'Operations', 'Governance', 'Reference']);
  await expect(navigation(p).locator('a[aria-current="page"]')).toHaveText('Dashboard');
  await expect(navigation(p).getByRole('link', { name: 'Settings' })).toHaveCount(0);
  await expect(navigation(p).locator('a svg')).toHaveCount(await navigation(p).getByRole('link').count());
  await expect(p.locator('.admin-user')).toContainText('Alex Morgan');
  await expect(p.getByRole('button', { name: 'Sign out' })).toBeVisible();
  if (!testInfo.project.use.isMobile) await expect(p.locator('.admin-console-chip')).toHaveText('Operator console');
  await p.goto(`${admin}/settings`);
  await expect(p.getByText('Settings API not connected yet')).toBeVisible();
});

test('dashboard: operational figures, needs attention, recent activity and quick actions', async ({ page: p }) => {
  await open(p, '/dashboard');
  await expect(p.getByText('Persistent identity')).toHaveCount(0);
  const metrics = p.getByRole('region', { name: 'Overview' });
  await expect(metrics.getByRole('link')).toHaveText([/Users\s*3/, /Organizations\s*2/, /Subscriptions\s*2\s*1 active/, /Mail delivery problems\s*3/]);
  const attention = p.getByRole('region', { name: 'Needs attention' });
  await expect(attention.getByRole('link')).toHaveText([/Migration approvals waiting\s*2/, /Trials ending in the next 14 days\s*1/, /Mail deliveries failed or undeliverable\s*3/, /System status\s*Degraded/]);
  await expect(p.getByRole('region', { name: 'Recent activity' })).toContainText('users.roles.update');
  await expect(p.getByRole('region', { name: 'Quick actions' }).getByRole('link')).toHaveText([/Invite user/, /Create subscription/, /Issue license/, /Create service account/]);
});

test('dashboard: organization administrators see no system-only figures or actions, and nothing is requested for them', async ({ page: p }) => {
  const requested = await open(p, '/dashboard', { system: false });
  await expect(p.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
  await expect(p.getByRole('region', { name: 'Needs attention' })).not.toContainText('Migration approvals');
  await expect(p.getByRole('region', { name: 'Needs attention' })).not.toContainText('System status');
  await expect(p.getByRole('region', { name: 'Quick actions' }).getByRole('link')).toHaveText([/Invite user/, /Create service account/]);
  expect(requested.filter((path) => /migration-approvals|system\/health/.test(path))).toEqual([]);
});

test('dashboard: a forbidden figure is left out instead of turning the page into "access denied"', async ({ page: p }) => {
  await open(p, '/dashboard', { forbid: 'admin/mail' });
  await expect(p.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
  await expect(p.getByRole('region', { name: 'Overview' })).not.toContainText('Mail delivery problems');
  await expect(p.getByRole('region', { name: 'Overview' })).toContainText('Users');
  await expect(p.getByText(/access denied|do not have access/i)).toHaveCount(0);
  await expect(p.getByText(/could not be loaded/)).toHaveCount(0); // V-02: missing rights stay silent
});

test('lists: the list comes first, create forms open from a button, from a quick action, and stay open while editing', async ({ page: p }) => {
  await open(p, '/subscriptions');
  const panel = p.locator('details[data-create-panel="subscription"]');
  await expect(panel).not.toHaveAttribute('open', '');
  const list = p.locator('.admin-table-section');
  await expect(list).toBeVisible();
  await panel.locator('summary').click();
  await expect(p.locator('#subscription-create-form')).toBeVisible();
  // A re-render (filtering the list) keeps the form open.
  await p.locator('#subscription-filter-form').getByRole('button', { name: 'Apply' }).click();
  await expect(p.locator('#subscription-create-form')).toBeVisible();
  await p.goto(`${admin}/dashboard`);
  await p.getByRole('region', { name: 'Quick actions' }).getByRole('link', { name: /Create service account/ }).click();
  await expect(p).toHaveURL(`${admin}/service-accounts`);
  await expect(p.locator('#service-account-create-form')).toBeVisible();
});

test('users: compact rows with email under the name and a product summary that keeps the full list for screen readers', async ({ page: p }) => {
  await open(p, '/users');
  const table = p.locator('.admin-table-section table');
  await expect(table.locator('thead th')).toHaveText(['', 'User', 'Roles', 'Product access', 'Status', 'Last login']);
  const first = table.locator('tbody tr').first();
  await expect(first.locator('.admin-user-link')).toContainText('a***@example.test · alex.morgan');
  await expect(first.locator('.admin-product-access strong')).toHaveAttribute('title', 'generator, designer, migration');
  await expect(first.locator('.admin-product-access strong')).toHaveText('3 products: generator, designer, migration');
  await expect(first.locator('.admin-product-access small')).toHaveText('Seat assigned');
});

test('desktop: sidebar and top bar stay in place while the page scrolls', async ({ page: p }, testInfo) => {
  test.skip(Boolean(testInfo.project.use.isMobile), 'desktop layout');
  await p.setViewportSize({ width: 1440, height: 500 });
  await open(p, '/dashboard');
  await expect(p.getByRole('region', { name: 'Quick actions' })).toBeVisible();
  await p.mouse.move(800, 300); // over the content: the sidebar scrolls on its own
  await p.mouse.wheel(0, 600);
  await expect.poll(() => p.evaluate(() => window.scrollY)).toBeGreaterThan(100);
  expect(Math.abs((await p.locator('#admin-sidebar').boundingBox())!.y)).toBeLessThan(1);
  expect(Math.abs((await p.locator('.admin-topbar').boundingBox())!.y)).toBeLessThan(1);
});

test('phone: the menu covers the page, keeps focus inside, closes with Escape, and leaves nothing blocked', async ({ page: p }, testInfo) => {
  test.skip(!testInfo.project.use.isMobile, 'phone layout');
  await open(p, '/dashboard');
  expect(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  await p.getByRole('button', { name: 'Menu' }).click();
  await expect(p.getByRole('button', { name: 'Close menu' })).toHaveAttribute('aria-expanded', 'true');
  await expect(navigation(p).getByRole('link', { name: 'Dashboard' })).toBeFocused();
  await expect(p.locator('#admin-content')).toHaveAttribute('inert', '');
  for (let step = 0; step < 25; step += 1) {
    await p.keyboard.press('Tab');
    const behind = await p.evaluate(() => Boolean(document.activeElement?.closest('#admin-content, .admin-skip-link')));
    expect(behind, `Tab #${step}`).toBe(false);
  }
  await p.keyboard.press('Escape');
  await expect(p.getByRole('button', { name: 'Menu' })).toBeFocused();
  await expect(p.locator('[inert]')).toHaveCount(0);
});

// Review handoff (checklists/Websites-Review-AI-Handoff.md) F-01, F-03, F-04: context changes and answer order.
// Held answers are released explicitly by the test, never by timing.
type Gate = { hold: (path: string) => boolean; released: Promise<void>; release: () => void };
function gate(hold: (path: string) => boolean): Gate {
  let release = () => {};
  const released = new Promise<void>((resolve) => { release = resolve; });
  return { hold, released, release };
}
const systemUser = { id: 'u1', username: 'alex.morgan', email: 'a***@example.test', displayName: 'Alex Morgan',
  roles: ['System Administrator', 'Organization Administrator'], permissions: [], organizations: [org], activeOrganizationId: 'o1', lastLoginAt: iso(-1) };
const organizationUser = { ...systemUser, id: 'u9', username: 'jamie.rivera', displayName: 'Jamie Rivera', roles: ['Organization Administrator'],
  organizations: [{ id: 'o2', name: 'Contoso', slug: 'contoso' }], activeOrganizationId: 'o2' };

async function contextRouter(p: Page, options: { gate?: Gate; trialPages?: (pageNumber: number) => unknown; fail?: (key: string) => boolean; mail?: () => Record<string, number | 'fail' | 'forbid'> } = {}) {
  const session = { user: systemUser as typeof systemUser | null };
  await p.route('**/api/pvad/v1/**', async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname.replace('/api/pvad/v1/', '');
    const status = url.searchParams.get('status');
    const user = session.user;
    if (options.gate?.hold(`${path}|${user?.id}`)) await options.gate.released;
    if (options.fail?.(`${path}|${user?.id}`)) return route.fulfill({ status: 503, contentType: 'application/problem+json', body: '{"status":503,"title":"Service unavailable"}' });
    const marker = (u: typeof user) => (u?.id === 'u1' ? 'SYSTEM-WIDE-MARKER' : 'CONTOSO-MARKER');
    if (path === 'auth/me') return user ? route.fulfill({ json: user }) : route.fulfill({ status: 401, json: { status: 401 } });
    if (path === 'auth/csrf') return route.fulfill({ json: { token: 'synthetic-csrf' } });
    if (path === 'auth/logout') { session.user = null; return route.fulfill({ status: 204 }); }
    if (path === 'auth/login') { session.user = organizationUser; return route.fulfill({ json: { user: organizationUser } }); }
    if (path === 'admin/audit') return route.fulfill({ json: page([{ id: 'a', createdAt: iso(0), action: marker(user), actorName: 'Synthetic', targetType: 'User' }]) });
    if (path === 'admin/migration-approvals') return route.fulfill({ json: [{ id: 'm1', status: 'pending' }, { id: 'm2', status: 'pending' }, { id: 'm3', status: 'pending' }] });
    if (path === 'admin/system/health') return route.fulfill({ json: { status: 'Degraded', components: [] } });
    if (path === 'admin/users') return route.fulfill({ json: page([], user?.id === 'u1' ? 41 : 4) });
    const mail = path === 'admin/mail' && status ? options.mail?.()[status] : undefined;
    if (mail === 'fail') return route.fulfill({ status: 503, contentType: 'application/problem+json', body: '{"status":503}' });
    if (mail === 'forbid') return route.fulfill({ status: 403, contentType: 'application/problem+json', body: '{"status":403,"code":"PVADAPI002"}' });
    if (typeof mail === 'number') return route.fulfill({ json: page([], mail) });
    if (path === 'admin/subscriptions' && status === 'Trialing' && options.trialPages)
      return route.fulfill({ json: options.trialPages(Number(url.searchParams.get('page'))) });
    return route.fulfill({ json: page([]) });
  });
  return session;
}

async function signOutAndInAsOrganizationAdministrator(p: Page, testInfo: { project: { use: { isMobile?: boolean } } }) {
  if (testInfo.project.use.isMobile) await p.getByRole('button', { name: 'Menu' }).click();
  await p.getByRole('button', { name: 'Sign out' }).click();
  await p.locator('#login-form [name="identifier"]').fill('jamie.rivera');
  await p.locator('#login-form [name="password"]').fill('synthetic-password');
  await p.locator('#login-form').getByRole('button', { name: 'Sign in' }).click();
  await expect(p.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
}

test('F-01: after signing out and in as an organization administrator (no reload) only the new context is shown', async ({ page: p }, testInfo) => {
  await contextRouter(p);
  await p.goto(`${admin}/dashboard`);
  await expect(p.getByRole('region', { name: 'Recent activity' })).toContainText('SYSTEM-WIDE-MARKER');
  await expect(p.getByRole('region', { name: 'Needs attention' })).toContainText('Migration approvals waiting');
  await expect(p.getByRole('region', { name: 'Overview' })).toContainText('41');
  await signOutAndInAsOrganizationAdministrator(p, testInfo);
  await expect(p.getByRole('region', { name: 'Recent activity' })).toContainText('CONTOSO-MARKER');
  await expect(p.getByText('SYSTEM-WIDE-MARKER')).toHaveCount(0);
  await expect(p.getByText('Migration approvals waiting')).toHaveCount(0);
  await expect(p.getByText('System status', { exact: true }).filter({ visible: true })).toHaveCount(0);
  await expect(p.getByRole('region', { name: 'Overview' })).toContainText(/Users\s*4/);
});

test('F-01: an answer that arrives after the context changed does not bring old figures back', async ({ page: p }, testInfo) => {
  const held = gate((key) => key === 'admin/audit|u1');
  await contextRouter(p, { gate: held });
  await p.goto(`${admin}/dashboard`);
  await expect(p.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
  await signOutAndInAsOrganizationAdministrator(p, testInfo);
  await expect(p.getByRole('region', { name: 'Recent activity' })).toContainText('CONTOSO-MARKER');
  const oldAnswer = p.waitForResponse((response) => response.url().includes('/admin/audit'));
  held.release();
  await oldAnswer;
  await p.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)))); // its handlers ran
  await expect(p.getByText('SYSTEM-WIDE-MARKER')).toHaveCount(0);
  await expect(p.getByRole('region', { name: 'Recent activity' })).toContainText('CONTOSO-MARKER');
  await expect(p.getByText('Migration approvals waiting')).toHaveCount(0);
});

test('F-04: trials are counted across all pages, only those ending between now and 14 days', async ({ page: p }) => {
  const far = Array.from({ length: 100 }, (_, index) => ({ ...trial, id: `t${index}`, trialEndsAt: iso(60) }));
  await contextRouter(p, { trialPages: (n) => (n === 1 ? page(far, 103)
    : page([{ ...trial, id: 'soon', trialEndsAt: iso(3) }, { ...trial, id: 'past', trialEndsAt: iso(-2) }, { ...trial, id: 'bad', trialEndsAt: 'not-a-date' }], 103)) });
  await p.goto(`${admin}/dashboard`);
  await expect(p.getByRole('region', { name: 'Needs attention' }).getByRole('link', { name: /Trials ending/ })).toContainText(/Trials ending in the next 14 days\s*1/);
});

test('F-04: when a page of trials cannot be read, no trial count is claimed', async ({ page: p }) => {
  await contextRouter(p, { trialPages: (n) => (n === 1 ? page(Array.from({ length: 100 }, (_, i) => ({ ...trial, id: `t${i}`, trialEndsAt: iso(60) })), 150) : page([], 150)) });
  await p.goto(`${admin}/dashboard`);
  await expect(p.getByRole('region', { name: 'Needs attention' })).toContainText('Migration approvals waiting');
  await expect(p.getByText(/Trials ending/)).toHaveCount(0);
});

test('F-03: an asynchronous render while the phone menu is open keeps menu, ARIA, inert and scroll lock consistent', async ({ page: p }, testInfo) => {
  test.skip(!testInfo.project.use.isMobile, 'phone layout');
  const held = gate((key) => key.startsWith('admin/audit|'));
  await contextRouter(p, { gate: held });
  await p.goto(`${admin}/dashboard`);
  await p.getByRole('button', { name: 'Menu' }).click();
  await expect(p.locator('#admin-sidebar')).toHaveClass(/admin-sidebar--open/);
  held.release();
  await expect(p.getByRole('region', { name: 'Recent activity' })).toBeAttached();
  // Still open, and every part agrees.
  await expect(p.locator('#admin-sidebar')).toHaveClass(/admin-sidebar--open/);
  await expect(p.locator('#menu-button')).toHaveAttribute('aria-expanded', 'true');
  await expect(p.locator('#admin-content')).toHaveAttribute('inert', '');
  await expect(p.locator('body')).toHaveClass(/admin-nav-open/);
  await p.keyboard.press('Escape');
  await expect(p.locator('#menu-button')).toHaveAttribute('aria-expanded', 'false');
  await expect(p.locator('[inert]')).toHaveCount(0);
  await expect(p.locator('body')).not.toHaveClass(/admin-nav-open/);
  // Signing out from the open menu leaves no scroll lock on the sign-in page.
  await p.getByRole('button', { name: 'Menu' }).click();
  await p.getByRole('button', { name: 'Sign out' }).click();
  await expect(p.locator('#login-form')).toBeVisible();
  await expect(p.locator('body')).not.toHaveClass(/admin-nav-open/);
});

// V-02: a technical failure is named with a retry; missing rights stay silent (see the forbidden test above).
test('V-02: a figure that fails for technical reasons is named with Retry, never shown as 0, and Retry loads it', async ({ page: p }) => {
  let failing = true;
  await contextRouter(p, { fail: (key) => failing && key.startsWith('admin/users|') });
  await p.goto(`${admin}/dashboard`);
  const notice = p.getByRole('status').filter({ hasText: 'could not be loaded' });
  await expect(notice).toContainText('Some figures could not be loaded: Users.');
  await expect(p.getByRole('region', { name: 'Overview' })).not.toContainText('Users');
  await expect(p.getByRole('region', { name: 'Recent activity' })).toContainText('SYSTEM-WIDE-MARKER');
  failing = false;
  const retried = p.waitForResponse((response) => response.url().includes('/admin/users'));
  await notice.getByRole('button', { name: 'Retry' }).click();
  await retried;
  await expect(p.getByRole('region', { name: 'Overview' })).toContainText(/Users\s*41/);
  await expect(p.getByText(/could not be loaded/)).toHaveCount(0);
  await expect(p.getByRole('heading', { name: 'Dashboard', exact: true })).toBeFocused();
});

test('V-02: Retry while reads keep failing keeps the notice and the keyboard on Retry', async ({ page: p }) => {
  await contextRouter(p, { fail: (key) => key.startsWith('admin/users|') });
  await p.goto(`${admin}/dashboard`);
  const retry = p.getByRole('button', { name: 'Retry' });
  await expect(retry).toBeVisible();
  const retried = p.waitForResponse((response) => response.url().includes('/admin/users'));
  await retry.click();
  await retried;
  await expect(p.getByRole('button', { name: 'Retry' })).toBeFocused();
  await expect(p.getByText('Some figures could not be loaded: Users.')).toBeVisible();
});

test('V-02: a retry answer that arrives after the context changed does not bring old figures back', async ({ page: p }, testInfo) => {
  let retrying = false;
  const held = gate((key) => retrying && key === 'admin/audit|u1');
  await contextRouter(p, { gate: held, fail: (key) => !retrying && key === 'admin/users|u1' });
  await p.goto(`${admin}/dashboard`);
  await expect(p.getByRole('button', { name: 'Retry' })).toBeVisible();
  retrying = true;
  await p.getByRole('button', { name: 'Retry' }).click();
  await signOutAndInAsOrganizationAdministrator(p, testInfo);
  await expect(p.getByRole('region', { name: 'Recent activity' })).toContainText('CONTOSO-MARKER');
  const oldAnswer = p.waitForResponse((response) => response.url().includes('/admin/audit'));
  held.release();
  await oldAnswer;
  await p.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0))));
  await expect(p.getByText('SYSTEM-WIDE-MARKER')).toHaveCount(0);
  await expect(p.getByRole('region', { name: 'Overview' })).toContainText(/Users\s*4/);
  await expect(p.getByText(/could not be loaded/)).toHaveCount(0);
});

// R-02: the mail sum is shown only when both parts (Failed, DeadLetter) were read; a missing part is never 0.
const mailFigure = (p: Page) => p.getByRole('region', { name: 'Overview' }).getByRole('link', { name: /Mail delivery problems/ });
const mailAttention = (p: Page) => p.getByRole('region', { name: 'Needs attention' }).getByRole('link', { name: /Mail deliveries failed/ });
for (const [name, parts, technical] of [
  ['Failed fails, DeadLetter 0', { Failed: 'fail', DeadLetter: 0 }, true],
  ['DeadLetter fails, Failed 0', { Failed: 0, DeadLetter: 'fail' }, true],
  ['Failed fails, DeadLetter positive', { Failed: 'fail', DeadLetter: 4 }, true],
  ['both fail', { Failed: 'fail', DeadLetter: 'fail' }, true],
  ['Failed forbidden, DeadLetter 2', { Failed: 'forbid', DeadLetter: 2 }, false],
] as const) {
  test(`R-02: no mail total when a part is missing (${name})`, async ({ page: p }) => {
    await contextRouter(p, { mail: () => parts });
    await p.goto(`${admin}/dashboard`);
    await expect(p.getByRole('region', { name: 'Recent activity' })).toContainText('SYSTEM-WIDE-MARKER');
    await expect(mailFigure(p)).toHaveCount(0);
    await expect(mailAttention(p)).toHaveCount(0);
    await expect(p.getByText('Some figures could not be loaded: Mail delivery.')).toHaveCount(technical ? 1 : 0);
  });
}

test('R-02: both parts read gives the sum, including a real 0', async ({ page: p }) => {
  await contextRouter(p, { mail: () => ({ Failed: 0, DeadLetter: 0 }) });
  await p.goto(`${admin}/dashboard`);
  await expect(mailFigure(p)).toContainText(/Mail delivery problems\s*0/);
  await expect(mailAttention(p)).toContainText(/0/);
});

test('R-02: Retry restores the complete sum in both places and removes the notice', async ({ page: p }) => {
  let parts: Record<string, number | 'fail'> = { Failed: 'fail', DeadLetter: 1 };
  await contextRouter(p, { mail: () => parts });
  await p.goto(`${admin}/dashboard`);
  await expect(p.getByText('Some figures could not be loaded: Mail delivery.')).toBeVisible();
  await expect(mailFigure(p)).toHaveCount(0);
  parts = { Failed: 2, DeadLetter: 1 };
  const retried = p.waitForResponse((response) => response.url().includes('/admin/mail') && response.url().includes('Failed'));
  await p.getByRole('button', { name: 'Retry' }).click();
  await retried;
  await expect(mailFigure(p)).toContainText(/Mail delivery problems\s*3/);
  await expect(mailAttention(p)).toContainText('3');
  await expect(p.getByText(/could not be loaded/)).toHaveCount(0);
});
