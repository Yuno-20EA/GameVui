import { existsSync } from 'node:fs';
import { defineConfig } from '@playwright/test';

const HAS_SYSTEM_CHROME = existsSync('/opt/google/chrome/chrome');
const HEADLESS_SHELL_PATH = '/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell';

export default defineConfig({
  testDir: './apps/web/e2e',
  fullyParallel: false,
  retries: 0,
  timeout: 45_000,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:3000',
    ...(HAS_SYSTEM_CHROME
      ? { channel: 'chrome' as const }
      : existsSync(HEADLESS_SHELL_PATH)
        ? { launchOptions: { executablePath: HEADLESS_SHELL_PATH } }
        : {}),
    headless: true,
    viewport: { width: 1280, height: 800 },
  },
  webServer: {
    command: 'npm run dev:web',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env['CI'],
    timeout: 60_000,
    env: {
      VITE_USE_API: 'false',
      VITE_LLM_MODE: 'fixture',
    },
  },
});
