/**
 * Playwright Global Teardown
 *
 * Runs once after all tests to:
 * - Clean up resources
 * - Generate reports
 */

async function globalTeardown(): Promise<void> {
  console.log('🧹 Cleaning up E2E test environment...');

  // Add any cleanup logic here if needed
  // For example: closing browser contexts, cleaning temp files, etc.

  console.log('✅ E2E test cleanup complete');
}

export default globalTeardown;
