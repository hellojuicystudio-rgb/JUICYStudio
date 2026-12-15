import { defineConfig } from '@playwright/test';

// Em ambiente sem CDN do Playwright, defina CHROMIUM_PATH com um binário Chromium.
const executablePath = process.env.CHROMIUM_PATH || undefined;

export default defineConfig({
  testDir: 'e2e',
  timeout: 30000,
  use: {
    baseURL: 'http://localhost:4173',
    headless: true,
    launchOptions: {
      executablePath,
      args: process.env.PW_SINGLE ? ['--no-sandbox', '--disable-gpu', '--no-zygote', '--single-process', '--headless=shell'] : ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'],
    },
  },
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: true,
    timeout: 120000,
  },
});
