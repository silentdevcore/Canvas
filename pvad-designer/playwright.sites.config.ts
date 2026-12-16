import { defineConfig, devices } from '@playwright/test';

// Documentation and Demo redesign (checklists/Docs-Demo-Redesign.md).
// Starts its own Demo and Documentation dev servers on dedicated ports, so it never reuses a server already running on
// 5174/5175 or the local previews on 5293/5294.
const env = {
  VITE_PVAD_COMPANY_URL: 'http://127.0.0.1:5292/',
  VITE_PVAD_DEMO_URL: 'http://127.0.0.1:5295/',
  VITE_PVAD_DOCUMENTATION_URL: 'http://127.0.0.1:5296/',
};
export default defineConfig({
  testDir: './e2e', testMatch: ['demo-redesign.spec.ts', 'docs-redesign.spec.ts', 'try-invoice.spec.ts', 'try-report-viewer.spec.ts', 'try-pdf-tasks.spec.ts', 'try-wave3.spec.ts'],
  timeout: 30_000, expect: { timeout: 10_000 }, workers: 1, retries: 0,
  outputDir: '../artifacts/docs-demo-redesign/browser-results',
  reporter: [['list'], ['json', { outputFile: '../artifacts/docs-demo-redesign/browser-results.json' }]],
  use: { trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [
    { name: 'chromium-desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'chromium-mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: [
    {
      command: 'npm --prefix ../websites/PVAD.Demo run dev -- --host 127.0.0.1 --port 5295 --strictPort',
      url: 'http://127.0.0.1:5295/', reuseExistingServer: false, env,
    },
    {
      command: 'npm --prefix ../websites/PVAD.Documentation run dev -- --host 127.0.0.1 --port 5296 --strictPort',
      url: 'http://127.0.0.1:5296/', reuseExistingServer: false, env,
    },
  ],
});
