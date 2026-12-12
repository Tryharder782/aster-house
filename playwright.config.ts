import { defineConfig } from '@playwright/test';
const port = Number(process.env.PROPERTY_EXPLORER_DEV_PORT ?? 5173);
if (!Number.isInteger(port) || port < 1024 || port > 65535) {
  throw new Error('PROPERTY_EXPLORER_DEV_PORT must be an integer from 1024 to 65535');
}
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: false,
  workers: 1,
  timeout: 30000,
  expect: { timeout: 10000 },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL,
    channel: 'chrome',
    viewport: { width: 1440, height: 1000 },
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `npm run dev -- --port ${port} --strictPort`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
  },
});
