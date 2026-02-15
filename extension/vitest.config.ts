import { defineConfig } from 'vitest/config';
import { resolve } from 'path';

/**
 * Vitest configuration for ShudhVaani
 *
 * Configured for:
 * - Unit tests with fast execution
 * - Integration tests
 * - Coverage reporting
 * - Chrome extension API mocking
 */
export default defineConfig({
  test: {
    // Global test configuration
    globals: true,

    // Test environment
    environment: 'jsdom',

    // Setup files run before each test file
    setupFiles: ['./tests/setup.ts'],

    // Include patterns
    include: [
      'tests/unit/**/*.{test,spec}.{ts,tsx}',
      'tests/integration/**/*.{test,spec}.{ts,tsx}',
      'tests/performance/**/*.{test,spec,bench}.{ts,tsx}',
    ],

    // Exclude patterns
    exclude: [
      'tests/e2e/**/*',
      'node_modules/**/*',
      'dist/**/*',
    ],

    // Coverage configuration
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov'],
      reportsDirectory: './coverage',

      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/**/*.d.ts',
        'src/**/*.test.{ts,tsx}',
        'src/**/*.spec.{ts,tsx}',
        'src/**/index.ts',
        'src/shared/types/**/*',
      ],

      // Coverage thresholds
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 75,
        statements: 80,
      },
    },

    // Test timeout
    testTimeout: 10000,

    // Hook timeout
    hookTimeout: 10000,

    // Retry failed tests
    retry: 0,

    // Reporter
    reporters: ['verbose'],

    // Type checking
    typecheck: {
      enabled: false,
      include: ['**/*.{test,spec}.{ts,tsx}'],
    },

    // Mock configuration
    mockReset: true,
    restoreMocks: true,

    // Pool configuration for parallel execution
    pool: 'forks',
    poolOptions: {
      forks: {
        singleFork: false,
      },
    },
  },

  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
      '@/shared': resolve(__dirname, 'src/shared'),
      '@/background': resolve(__dirname, 'src/background'),
      '@/content': resolve(__dirname, 'src/content'),
      '@/popup': resolve(__dirname, 'src/popup'),
      '@/options': resolve(__dirname, 'src/options'),
      '@/detection': resolve(__dirname, 'src/detection'),
      '@/models': resolve(__dirname, 'src/models'),
      '@/wordlists': resolve(__dirname, 'src/wordlists'),
    },
  },
});
