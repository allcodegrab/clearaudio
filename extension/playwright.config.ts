import { defineConfig, devices } from '@playwright/test';

/**
 * Playwright E2E Test Configuration for ShudhVaani
 *
 * Configured for Chrome extension testing with:
 * - Extension loading in persistent context
 * - Screenshot and video capture for debugging
 * - Retry strategy for flaky tests
 */
export default defineConfig({
  // Test directory
  testDir: './tests/e2e',

  // Test file pattern
  testMatch: '**/*.spec.ts',

  // Timeout for each test
  timeout: 30_000,

  // Expect timeout
  expect: {
    timeout: 5_000,
  },

  // Run tests in parallel
  fullyParallel: false, // Extensions need sequential execution

  // Fail the build on CI if you accidentally left test.only
  forbidOnly: !!process.env.CI,

  // Retry on CI only
  retries: process.env.CI ? 2 : 0,

  // Number of workers
  workers: 1, // Single worker for extension testing

  // Reporter
  reporter: [
    ['html', { outputFolder: 'playwright-report' }],
    ['list'],
    ...(process.env.CI ? [['github'] as const] : []),
  ],

  // Shared settings for all projects
  use: {
    // Base URL for relative paths
    baseURL: 'http://localhost:5173',

    // Collect trace on first retry
    trace: 'on-first-retry',

    // Screenshot on failure
    screenshot: 'only-on-failure',

    // Video recording
    video: 'on-first-retry',

    // Action timeout
    actionTimeout: 10_000,

    // Navigation timeout
    navigationTimeout: 30_000,
  },

  // Configure projects for different test scenarios
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        // Chrome extension testing requires persistent context
        // which is set up in the test fixtures
      },
    },
  ],

  // Output folder for test artifacts
  outputDir: 'test-results/',

  // Global setup/teardown
  globalSetup: './tests/e2e/global-setup.ts',
  globalTeardown: './tests/e2e/global-teardown.ts',
});
