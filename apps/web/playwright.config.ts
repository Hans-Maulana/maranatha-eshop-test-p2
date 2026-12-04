import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, devices } from '@playwright/test';

const webDirectory = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(webDirectory, '../..');
const envFile = existsSync(path.join(repoRoot, '.env')) ? '--env-file=.env ' : '';
const reuseExistingServer = !process.env.CI;

export default defineConfig({
  testDir: './e2e',
  outputDir: 'test-results',
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: [
    ['list'],
    ['html', { open: 'never' }]
  ],
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure'
  },
  webServer: [
    {
      command: `bun ${envFile}run --filter api dev`,
      cwd: repoRoot,
      url: 'http://localhost:8787/health',
      reuseExistingServer,
      timeout: 120_000
    },
    {
      command: `bun ${envFile}run --filter web dev`,
      cwd: repoRoot,
      url: 'http://localhost:5173',
      reuseExistingServer,
      timeout: 120_000
    }
  ],
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] }
    }
  ]
});
