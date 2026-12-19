import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  // A few at a time: the pages are light, but the speech model in the Notetaker tests is not.
  workers: 4,
  // Uses the installed Edge, so no browser download is needed.
  use: { baseURL: 'http://localhost:4173', channel: 'msedge' },
  webServer: { command: 'npm run build && npm run preview -- --port 4173 --strictPort', url: 'http://localhost:4173', reuseExistingServer: false, timeout: 180_000 },
});
