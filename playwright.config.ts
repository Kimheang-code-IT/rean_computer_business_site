import { defineConfig, devices } from '@playwright/test'

/**
 * Browser tests run against the static build made with fixture data
 * (`pnpm test:e2e:build` → .output-e2e/public), served with the same headers as Vercel.
 */
const PORT = 4173

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] }, grepInvert: /@mobile/ },
    {
      name: 'firefox',
      use: {
        ...devices['Desktop Firefox'],
        // Firefox's bounce-tracking heuristic flags localhost during rapid test runs and logs a warning.
        launchOptions: { firefoxUserPrefs: { 'privacy.bounceTrackingProtection.mode': 0 } },
      },
      grepInvert: /@mobile/,
    },
    { name: 'webkit', use: { ...devices['Desktop Safari'] }, grepInvert: /@mobile/ },
    { name: 'mobile-chromium', use: { ...devices['Pixel 7'] }, grep: /@mobile/ },
    { name: 'mobile-webkit', use: { ...devices['iPhone 14'] }, grep: /@mobile/ },
  ],
  webServer: {
    command: `node tests/e2e/serve.mjs .output-e2e/public ${PORT}`,
    port: PORT,
    reuseExistingServer: !process.env.CI,
  },
})
