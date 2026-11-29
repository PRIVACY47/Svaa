import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  // One at a time: parallel 3D pages compete for the GPU and can lose their context.
  workers: 1,
  // Uses the installed Edge, so no browser download is needed.
  use: { baseURL: 'http://localhost:4173', channel: 'msedge' },
  webServer: { command: 'npm run build && npm run preview -- --port 4173 --strictPort', url: 'http://localhost:4173', reuseExistingServer: false, timeout: 180_000 },
});
