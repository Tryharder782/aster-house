import { defineConfig } from '@playwright/test';

const port = Number(process.env.PROPERTY_EXPLORER_PREVIEW_PORT ?? 4173);
if (!Number.isInteger(port) || port < 1024 || port > 65535) {
  throw new Error('PROPERTY_EXPLORER_PREVIEW_PORT must be an integer from 1024 to 65535');
}
const previewUrl = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: 'tests/performance',
  workers: 1,
  timeout: 45000,
  expect: { timeout: 10000 },
  reporter: 'list',
  use: {
    baseURL: previewUrl,
    channel: 'chrome',
    viewport: { width: 1440, height: 1000 },
  },
  webServer: {
    command: `npm run preview -- --port ${port} --strictPort`,
    url: previewUrl,
    reuseExistingServer: !process.env.CI,
  },
});
