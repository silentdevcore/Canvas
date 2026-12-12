import { defineConfig, devices } from '@playwright/test';

// Admin redesign (checklists/Admin-Redesign.md). Starts its own Admin dev server on a dedicated port, so it never
// reuses a server running on 5177 or the local preview on 5299. Every API call is answered in the browser with
// synthetic data; anything a test does not answer goes to a closed local port instead of a running API.
const admin = 'http://127.0.0.1:5300';
process.env.PVAD_ADMIN_URL = admin;
export default defineConfig({
  testDir: './e2e', testMatch: ['admin-redesign.spec.ts'],
  timeout: 30_000, expect: { timeout: 10_000 }, workers: 1, retries: 0,
  outputDir: '../artifacts/admin-redesign/browser-results',
  reporter: [['list'], ['json', { outputFile: '../artifacts/admin-redesign/browser-results.json' }]],
  use: { trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [
    { name: 'chromium-desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'chromium-mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: 'cd ../websites/PVAD.Admin && ../../pvad-designer/node_modules/.bin/vite --host 127.0.0.1 --port 5300 --strictPort',
    url: `${admin}/`, reuseExistingServer: false,
    env: { PVAD_DEV_API_URL: 'http://127.0.0.1:9', VITE_PVAD_ACCOUNT_URL: 'http://127.0.0.1:5298/' },
  },
});
