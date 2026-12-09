import { expect, test, type Page } from '@playwright/test';

const account = process.env.PVAD_ACCOUNT_URL ?? 'http://localhost:5178';
const termsId = '22222222-2222-2222-2222-222222222222';
const privacyId = '33333333-3333-3333-3333-333333333333';

async function fixture(page: Page, profileFailure: number | null, reviewRequired = true) {
  let failure = profileFailure;
  let confirmations = 0;
  const profile = () => ({ legalPolicyAvailable: true,
    requiresTermsAcceptance: reviewRequired, requiresPrivacyAcknowledgement: reviewRequired,
    currentTermsVersion: 'fixture-terms', currentPrivacyVersion: 'fixture-privacy',
    currentTermsVersionId: termsId, currentPrivacyVersionId: privacyId, marketingConsent: false });
  await page.addInitScript(() => localStorage.setItem('pvad_locale', 'en'));
  await page.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('/auth/me')) return route.fulfill({ json: {
      id: '11111111-1111-1111-1111-111111111111', username: 'operator@example.test',
      email: 'operator@example.test', displayName: 'Operator fixture', roles: ['System Administrator'],
      permissions: ['account.profile.manage'], organizations: [], activeOrganizationId: null,
    } });
    if (path.endsWith('/account/profile')) return route.fulfill({ status: failure ?? 200,
      json: failure ? { title: 'Profile unavailable' } : profile() });
    if (path.endsWith('/auth/csrf')) return route.fulfill({ json: { token: 'synthetic-csrf' } });
    if (path.endsWith('/account/profile/consent')) {
      confirmations++;
      expect(route.request().postDataJSON()).toEqual({ acceptTerms: true, acceptPrivacy: true,
        marketingConsent: false, termsVersionId: termsId, privacyVersionId: privacyId });
      reviewRequired = false;
      return route.fulfill({ json: profile() });
    }
    return route.fulfill({ json: [] });
  });
  return { recover: () => { failure = null; }, confirmations: () => confirmations };
}

for (const status of [403, 503]) {
  test(`profile failure ${status} stays on legal review and can be retried`, async ({ page }) => {
    const state = await fixture(page, status);
    await page.goto(account + '/legal-review');
    await expect(page.getByRole('heading', { name: 'Legal review unavailable' })).toBeVisible();
    await expect(page).toHaveURL(account + '/legal-review');
    await expect(page.getByRole('alert')).toContainText('Your account profile could not be loaded');
    expect(state.confirmations()).toBe(0);
    state.recover();
    await page.getByRole('button', { name: 'Retry', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Review updated legal documents' })).toBeVisible();
    await expect(page.locator('[name=acceptPrivacy]')).not.toBeChecked();
    expect(state.confirmations()).toBe(0);
  });
}

test('legal review requires explicit confirmation and sends the exact publication IDs', async ({ page }) => {
  const state = await fixture(page, null);
  await page.goto(account + '/legal-review');
  await page.locator('[data-pvad-storage-notice]').getByRole('button', { name: 'Understood' }).click();
  await expect(page.locator('[name=acceptTerms]')).not.toBeChecked();
  await expect(page.locator('[name=acceptPrivacy]')).not.toBeChecked();
  await expect(page.getByRole('link', { name: 'Read the current Privacy Notice' })).toHaveAttribute('target', '_blank');
  expect(state.confirmations()).toBe(0);
  await page.getByRole('button', { name: 'Confirm and continue' }).click();
  expect(state.confirmations()).toBe(0);
  await page.locator('[name=acceptTerms]').check();
  await page.locator('[name=acceptPrivacy]').check();
  await page.getByRole('button', { name: 'Confirm and continue' }).click();
  await expect(page).toHaveURL(account + '/dashboard');
  expect(state.confirmations()).toBe(1);
});

test('a successfully loaded profile with no obligations can return to the dashboard', async ({ page }) => {
  const state = await fixture(page, null, false);
  await page.goto(account + '/legal-review');
  await expect(page).toHaveURL(account + '/dashboard');
  expect(state.confirmations()).toBe(0);
});
