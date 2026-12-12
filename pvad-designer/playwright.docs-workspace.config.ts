import { defineConfig } from '@playwright/test';

// Synthetic auth responses isolate documentation layout; no backend preview is exercised.
export default defineConfig({
  testDir: './e2e', testMatch: 'docs-workspace.spec.ts',
  timeout: 30_000, expect: { timeout: 10_000 }, workers: 1, retries: 0,
  outputDir: '../artifacts/docs-workspace/browser-results',
  reporter: [['list'], ['json', { outputFile: '../artifacts/docs-workspace/browser-results.json' }]],
  use: { screenshot: 'only-on-failure', trace: 'retain-on-failure' },
  webServer: { command: 'npm run dev -- --host 127.0.0.1 --port 5196 --strictPort', url: 'http://127.0.0.1:5196', reuseExistingServer: false },
});
