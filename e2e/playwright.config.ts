import path from 'node:path';
import { defineConfig, devices } from '@playwright/test';

const here = typeof __dirname !== 'undefined' ? __dirname : process.cwd();
const root = path.resolve(here, '..');
const port = Number(process.env.WEB_PORT ?? 19006);
const baseURL = process.env.APP_URL ?? `http://127.0.0.1:${port}`;
const storageState = path.resolve(
  process.env.E2E_STORAGE_STATE ?? path.join(here, '.auth', 'user.json'),
);

export default defineConfig({
  testDir: './playwright/tests',
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  forbidOnly: Boolean(process.env.CI),
  timeout: 120_000,
  expect: { timeout: 20_000 },
  globalSetup: './playwright/global-setup.ts',
  globalTeardown: './playwright/global-teardown.ts',
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
  ],
  outputDir: 'test-results',
  use: {
    baseURL,
    storageState,
    ...devices['Pixel 7'],
    headless: process.env.HEADED !== '1',
    launchOptions: {
      slowMo: process.env.HEADED === '1' ? Number(process.env.SLOW_MO ?? 150) : 0,
    },
    actionTimeout: 30_000,
    navigationTimeout: 30_000,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'web-mobile',
      use: { ...devices['Pixel 7'] },
    },
  ],
  webServer: process.env.APP_URL
    ? undefined
    : {
        command: `node ${path.join(here, 'serve-web.mjs')}`,
        url: baseURL,
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
        env: {
          WEB_PORT: String(port),
          E2E_WEB_DIR:
            process.env.E2E_WEB_DIR ?? path.join(here, 'web-build'),
        },
      },
});
