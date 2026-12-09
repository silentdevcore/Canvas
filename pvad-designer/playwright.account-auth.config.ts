import { defineConfig, devices } from '@playwright/test';

process.env.PVAD_ACCOUNT_URL = 'http://127.0.0.1:5198';

export default defineConfig({
  testDir: './e2e', testMatch: ['account-password-reset.spec.ts', 'account-legal-review-access.spec.ts'],
  timeout: 30_000, expect: { timeout: 10_000 }, workers: 1, retries: 0,
  outputDir: '../artifacts/account-password-reset/browser-results',
  reporter: [['list'], ['json', { outputFile: '../artifacts/account-password-reset/browser-results.json' }]],
  use: { trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [
    { name: 'chromium-desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'chromium-mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: 'npm --prefix ../websites/PVAD.Account run dev -- --host 127.0.0.1 --port 5198 --strictPort',
    url: 'http://127.0.0.1:5198/login', reuseExistingServer: false,
  },
});
