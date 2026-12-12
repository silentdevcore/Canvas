import { defineConfig, devices } from '@playwright/test';

// Account redesign (checklists/Account-Redesign.md). Starts its own Account dev server on a dedicated port, so it
// never reuses a server running on 5178 or the local preview on 5297. All API calls are answered in the browser
// with synthetic data: no real account is created and no API server is contacted.
const account = 'http://127.0.0.1:5298';
process.env.PVAD_ACCOUNT_URL = account;
export default defineConfig({
  testDir: './e2e',
  testMatch: ['account-redesign.spec.ts', 'account-accessibility.spec.ts', 'legal-account-admin.spec.ts'],
  // Admin is another site; the registration keyboard check needs a running API and is repeated with a simulated
  // registration policy in account-redesign.spec.ts.
  grepInvert: /Admin compares legal versions|Account registration supports keyboard submission/,
  timeout: 30_000, expect: { timeout: 10_000 }, workers: 1, retries: 0,
  outputDir: '../artifacts/account-redesign/browser-results',
  reporter: [['list'], ['json', { outputFile: '../artifacts/account-redesign/browser-results.json' }]],
  use: { trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [
    { name: 'chromium-desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'chromium-mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: 'npm --prefix ../websites/PVAD.Account run dev -- --host 127.0.0.1 --port 5298 --strictPort',
    url: `${account}/login`, reuseExistingServer: false,
    // Requests a test does not answer itself fail fast on a closed local port instead of reaching a running API.
    env: { PVAD_DEV_API_URL: 'http://127.0.0.1:9', VITE_PVAD_ACCOUNT_URL: `${account}/`, VITE_PVAD_COMPANY_URL: 'http://127.0.0.1:5292/',
      VITE_PVAD_DOCUMENTATION_URL: 'http://127.0.0.1:5296/', VITE_PVAD_DEMO_URL: 'http://127.0.0.1:5295/' },
  },
});
