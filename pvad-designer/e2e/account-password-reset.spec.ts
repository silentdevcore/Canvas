import { expect, test, type Page } from '@playwright/test';

const account = 'http://127.0.0.1:5198';
const returnUrl = 'http://localhost:5176/pdf/create';
const resetPath = `/reset-password?token=synthetic-reset-token&returnUrl=${encodeURIComponent(returnUrl)}`;
const password = 'Synthetic-Reset-Password-2026!';

async function openReset(page: Page) {
  await page.goto(account + resetPath);
  await page.locator('[data-pvad-storage-notice]').getByRole('button', { name: 'Understood', exact: true }).click();
}

async function fixture(page: Page, signedIn: boolean, rejectReset = false) {
  let confirmations = 0;
  await page.addInitScript(() => localStorage.setItem('pvad_locale', 'en'));
  await page.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('/auth/me')) return route.fulfill({ status: signedIn ? 200 : 401,
      json: signedIn ? { id: '11111111-1111-1111-1111-111111111111', username: 'reset@example.test',
        email: 'reset@example.test', displayName: 'Reset fixture', roles: [], permissions: [],
        organizations: [], activeOrganizationId: null, lastLoginAt: null } : {} });
    if (path.endsWith('/account/profile')) return route.fulfill({ status: signedIn ? 200 : 401,
      json: { legalPolicyAvailable: true, requiresTermsAcceptance: false, requiresPrivacyAcknowledgement: false } });
    if (path.endsWith('/auth/csrf')) return route.fulfill({ json: { token: 'synthetic-csrf' } });
    if (path.endsWith('/auth/password-reset/confirm')) {
      confirmations++;
      expect(route.request().method()).toBe('POST');
      expect(route.request().headers()['x-pvad-csrf']).toBe('synthetic-csrf');
      expect(route.request().postDataJSON()).toEqual({ token: 'synthetic-reset-token', newPassword: password });
      if (rejectReset) return route.fulfill({ status: 400,
        json: { title: 'Reset link expired', detail: 'Request a new reset link.' } });
      signedIn = false; // The server revokes the user's sessions on success.
      return route.fulfill({ status: 204 });
    }
    return route.fulfill({ status: 404, json: {} });
  });
  return () => confirmations;
}

for (const signedIn of [false, true]) {
  test(`successful reset shows login instead of redirecting a ${signedIn ? 'previously signed-in' : 'signed-out'} user`, async ({ page }) => {
    const confirmations = await fixture(page, signedIn);
    await openReset(page);
    await page.locator('[name=password]').fill(password);
    await page.locator('[name=confirmation]').fill(password);
    await page.locator('#reset-form button[type=submit]').click();
    await expect(page).toHaveURL(account + '/login?returnUrl=' + encodeURIComponent(returnUrl));
    await expect(page.locator('#login-form')).toBeVisible();
    await expect(page.getByRole('status')).toHaveText('Your password was updated. Sign in with the new password.');
    expect(confirmations()).toBe(1);
    expect(new URL(page.url()).searchParams.has('token')).toBe(false);
    await expect(page.locator('[data-token]')).toHaveCount(0);
    await expect(page.locator('#login-form [name=password]')).toHaveValue('');
    await page.screenshot({ path: test.info().outputPath(`reset-login-${signedIn ? 'signed-in' : 'signed-out'}.png`), fullPage: true });
  });
}

test('rejected reset stays on the form and does not show a success message', async ({ page }) => {
  const confirmations = await fixture(page, false, true);
  await openReset(page);
  await page.locator('[name=password]').fill(password);
  await page.locator('[name=confirmation]').fill(password);
  await page.locator('#reset-form button[type=submit]').click();
  await expect(page.getByRole('alert')).toHaveText('Request a new reset link.');
  await expect(page.locator('#reset-form')).toBeVisible();
  await expect(page.locator('#login-form')).toHaveCount(0);
  await expect(page.locator('[name=password]')).toHaveValue('');
  await expect(page.locator('[name=confirmation]')).toHaveValue('');
  expect(confirmations()).toBe(1);
});

test('password mismatch keeps the form and sends no reset request', async ({ page }) => {
  const confirmations = await fixture(page, false);
  await openReset(page);
  await page.locator('[name=password]').fill(password);
  await page.locator('[name=confirmation]').fill(password + 'different');
  await page.locator('#reset-form button[type=submit]').click();
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.locator('#reset-form')).toBeVisible();
  expect(confirmations()).toBe(0);
});
