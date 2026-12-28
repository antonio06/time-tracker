import { defineConfig, devices } from '@playwright/test';
import { APP_PORT, APP_URL, MOCK_PORT, MOCK_URL } from './e2e/support/urls';

export default defineConfig({
  testDir: 'e2e',
  // `.e2e.ts`, not `.spec.ts`: Vitest picks up every `.spec.ts`
  testMatch: '**/*.e2e.ts',

  // The mock keeps its data in memory and every test starts by resetting it, so they can't run in parallel
  workers: 1,
  fullyParallel: false,
  retries: 0,
  // A `test.only` left in a commit would skip the rest of the suite in the CI and still pass
  forbidOnly: !!process.env.CI,

  reporter: [
    ['list'],
    // `open: 'never'`: by default a failed run opens the report in a server and the command never ends
    ['html', { open: 'never' }],
  ],

  use: {
    baseURL: APP_URL,
    // The totals use the language of the browser, like the hour inputs. Fixed, so the expected
    // numbers don't depend on the machine
    locale: 'en-US',
    trace: 'retain-on-failure',
  },

  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],

  // Never reuse a server that is already running: it could be the dev one, with other data
  webServer: [
    {
      // The mock, with the reset route that the tests use between one test and the next. The process inherits the
      // variables of the terminal, so the simulation of delays and failures is turned off here (0 is off): a
      // MOCK_FAIL_RATE left in a PowerShell session would otherwise make tests fail that have nothing wrong
      command: 'npx tsx src/index.ts',
      cwd: 'server-mock',
      env: {
        MOCK_PORT: String(MOCK_PORT),
        MOCK_ENABLE_RESET: 'true',
        MOCK_MAX_DELAY_MS: '0',
        MOCK_FAIL_RATE: '0',
        MOCK_SAVE_DELAY_MS: '0',
        MOCK_SESSION_TTL_MS: '0',
      },
      url: `${MOCK_URL}/api/years?userId=1`,
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      // The app is built and served, not run with the dev server: in dev, StrictMode loads everything twice,
      // and Vite may reload the page when it finds exceljs (a dynamic import) in the middle of a test.
      // The variables of the process win over the .env file. API_PROXY_TARGET makes /api go to the mock of the tests
      command: `npx vite build --outDir dist-e2e && npx vite preview --outDir dist-e2e --port ${APP_PORT} --strictPort`,
      env: { VITE_IS_MOCK: 'true', API_PROXY_TARGET: MOCK_URL },
      url: APP_URL,
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
});
