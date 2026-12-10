import { defineConfig } from '@playwright/test';

// Browser tests for the page, against the whole stack: the web app on 5190 and the API on 5191.
// Never port 5173: that is the owner's.
// Locally they use the installed Chrome, so no browser download. On CI they run in Playwright's own
// image (CI is set), with the Chromium it ships. PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH overrides both.
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined;

export default defineConfig({
  testDir: 'e2e',
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:5190',
    channel: process.env.CI || executablePath ? undefined : 'chrome',
    launchOptions: executablePath ? { executablePath } : {},
  },
  webServer: [
    {
      command: 'node api/server.js',
      env: { PORT: '5191', WEB_ORIGIN: 'http://localhost:5190', GIT_SHA: 'e2e0000' },
      url: 'http://localhost:5191/api/health',
      reuseExistingServer: false,
    },
    {
      command: 'node dev.js',
      env: { PORT: '5190', API_URL: 'http://localhost:5191' },
      url: 'http://localhost:5190',
      reuseExistingServer: false,
    },
  ],
});
