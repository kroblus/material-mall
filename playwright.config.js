import { defineConfig, devices } from 'playwright/test';

const apiProxyTarget = process.env.E2E_API_PROXY_TARGET || 'http://localhost:8080';
const nodeExecutable = JSON.stringify(process.execPath);

export default defineConfig({
  testDir: './tests/e2e',
  testMatch: '**/*.e2e.js',
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI
    ? [['line'], ['html', { open: 'never' }]]
    : 'list',
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command: `${nodeExecutable} ./node_modules/@react-router/dev/dist/cli/index.js dev --host 127.0.0.1 --port 4173 --strictPort`,
    url: 'http://127.0.0.1:4173/login',
    reuseExistingServer: process.env.E2E_REUSE_SERVER === 'true',
    timeout: 120_000,
    env: {
      ...process.env,
      VITE_DEV_API_PROXY_TARGET: apiProxyTarget,
    },
  },
});
