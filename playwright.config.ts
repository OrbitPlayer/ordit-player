import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  webServer: {
    command: 'vite build examples/core-only && npx sirv-cli examples/core-only/dist --single --port 5173 --host 127.0.0.1',
    port: 5173,
    reuseExistingServer: !process.env.CI,
    timeout: 120000
  },
  use: {
    headless: true,
    viewport: { width: 1280, height: 800 }
  }
});
