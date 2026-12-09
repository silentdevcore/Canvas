import { defineConfig, devices } from '@playwright/test';

// Company website redesign (checklists/Company-Website-Redesign.md). Starts its own Company dev server on a
// dedicated port, so it never reuses a Company server already running on 5173 from another checkout.
export default defineConfig({
  testDir: './e2e', testMatch: ['company-redesign.spec.ts'],
  timeout: 30_000, expect: { timeout: 10_000 }, workers: 1, retries: 0,
  outputDir: '../artifacts/company-redesign/browser-results',
  reporter: [['list'], ['json', { outputFile: '../artifacts/company-redesign/browser-results.json' }]],
  use: { baseURL: 'http://127.0.0.1:5292', trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [
    { name: 'chromium-desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'chromium-mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: 'npm --prefix ../websites/PVAD.Company run dev -- --host 127.0.0.1 --port 5292 --strictPort',
    url: 'http://127.0.0.1:5292/', reuseExistingServer: false,
  },
});
