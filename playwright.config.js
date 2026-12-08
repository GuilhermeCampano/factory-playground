import { defineConfig } from '@playwright/test';

// Browser tests for the page. Uses the installed Chrome, so no browser download.
// Never port 5173: that is the owner's.
export default defineConfig({
  testDir: 'e2e',
  use: { baseURL: 'http://localhost:5190', channel: 'chrome' },
  webServer: {
    command: 'PORT=5190 npm run dev',
    url: 'http://localhost:5190',
    reuseExistingServer: false,
  },
});
