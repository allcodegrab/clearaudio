/**
 * Playwright Global Setup
 *
 * Runs once before all tests to:
 * - Build the extension
 * - Verify build output
 */

import { execSync } from 'child_process';
import { existsSync } from 'fs';
import { resolve } from 'path';

async function globalSetup(): Promise<void> {
  const projectRoot = resolve(__dirname, '../..');
  const distPath = resolve(projectRoot, 'dist');

  console.log('🔨 Building extension for E2E tests...');

  try {
    // Build the extension
    execSync('npm run build', {
      cwd: projectRoot,
      stdio: 'inherit',
    });

    // Verify build output exists
    if (!existsSync(distPath)) {
      throw new Error('Build output not found at: ' + distPath);
    }

    // Verify manifest exists
    const manifestPath = resolve(distPath, 'manifest.json');
    if (!existsSync(manifestPath)) {
      throw new Error('manifest.json not found in build output');
    }

    console.log('✅ Extension built successfully');
  } catch (error) {
    console.error('❌ Failed to build extension:', error);
    throw error;
  }
}

export default globalSetup;
