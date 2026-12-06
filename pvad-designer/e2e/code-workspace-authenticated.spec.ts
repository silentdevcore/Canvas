import { expect, test } from '@playwright/test';
import { readPvadEnvironment } from '../../tools/configuration/environment.mjs';

const accountUrl = 'http://localhost:5178';
const designerUrl = 'http://localhost:5176';
const email = readPvadEnvironment('PVAD_SMOKE_EMAIL');
const password = readPvadEnvironment('PVAD_SMOKE_PASSWORD');

test('authenticated customer completes the Code Designer roundtrip', async ({ page }) => {
  test.skip(!email || !password, 'Set PVAD_SMOKE_EMAIL and PVAD_SMOKE_PASSWORD for the live smoke test.');

  await page.goto(`${designerUrl}/pdf/create?mode=code`);
  await expect(page).toHaveURL(new RegExp(`^${accountUrl}/login\\?returnUrl=`));
  const authorizationUrl = new URL(page.url()).searchParams.get('returnUrl');
  expect(authorizationUrl).toMatch(new RegExp(`^${accountUrl}/designer-authorize\\?`));

  await page.locator('[name="identifier"]').fill(email!);
  await page.locator('[name="password"]').fill(password!);
  await page.locator('#login-form').getByRole('button', { name: 'Sign in' }).click();

  try {
    await page.waitForURL(new RegExp(`^${designerUrl}/pdf/create\\?mode=code`), { timeout: 12_000 });
  } catch {
    // Accounts with a pending legal acknowledgement remain on Account after login.
    // Reopening the original authorization request still uses the normal server-side
    // entitlement and one-time-code checks; it does not bypass them.
    await page.goto(authorizationUrl!);
    await page.waitForURL(new RegExp(`^${designerUrl}/pdf/create\\?mode=code`), { timeout: 20_000 });
  }

  expect(new URL(page.url()).searchParams.has('code')).toBe(false);
  expect(new URL(page.url()).searchParams.has('state')).toBe(false);
  await expect(page.getByRole('tablist', { name: 'Code sources' })).toBeVisible();

  const apply = page.getByRole('button', { name: 'Apply to design' });
  await expect(apply).toBeEnabled({ timeout: 20_000 });

  await page.getByRole('button', { name: 'More actions' }).click();
  await page.getByRole('menuitem', { name: 'Insert example …' }).click();
  const example = page.getByRole('dialog', { name: 'Insert example' });
  await example.getByRole('radio', { name: /Hello world/ }).check();
  await example.getByRole('button', { name: 'Insert Hello world' }).click();
  await expect(page.getByRole('tab', { name: /JSON design\s*Changed/ })).toBeVisible();
  await expect(page.getByRole('tab', { name: /JSON design\s*Up to date/ })).toBeVisible({ timeout: 10_000 });

  await page.getByRole('button', { name: 'Convert to …' }).click();
  await page.getByRole('menuitem', { name: 'C# data model', exact: true }).click();
  const review = page.getByRole('dialog', { name: 'Convert' });
  await expect(review).toContainText('Equivalent result');
  await expect(review).toContainText('Added');
  await review.getByRole('button', { name: 'Use generated code' }).click();

  await expect(page.getByRole('tab', { name: /C# data model\s*Generated/ })).toBeVisible();
  await page.getByRole('button', { name: 'Apply to design' }).click();
  const comparison = page.getByRole('dialog', { name: 'Apply to design?' });
  await expect(comparison).toBeVisible();
  await comparison.getByRole('button', { name: 'Apply', exact: true }).click();
  await expect(page.getByRole('tab', { name: /C# data model\s*Up to date/ })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText('Hello, PVADP!')).toBeVisible();

  await page.getByRole('button', { name: 'More actions' }).click();
  await page.getByRole('menuitem', { name: 'Reset to the design …' }).click();
  await page.getByRole('dialog', { name: /Reset C# data model/ }).getByRole('button', { name: 'Reset' }).click();
  await expect(page.getByRole('tab', { name: /C# data model\s*Outdated/ })).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
});
