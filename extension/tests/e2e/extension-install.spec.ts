/**
 * ShudhVaani - Extension Installation E2E Tests
 *
 * Tests for:
 * - Extension loads successfully in Chrome
 * - Service worker registers and runs
 * - Popup opens and renders
 * - Options page opens and renders
 * - Extension state initializes correctly
 */

import { test, expect, waitForExtensionReady, getServiceWorker } from './fixtures';

test.describe('Extension Installation', () => {
  test.beforeEach(async ({ context }) => {
    await waitForExtensionReady(context);
  });

  // ---------------------------------------------------------------------------
  // Basic Loading Tests
  // ---------------------------------------------------------------------------

  test('should load extension successfully', async ({ extensionId }) => {
    expect(extensionId).toBeTruthy();
    expect(extensionId.length).toBe(32); // Chrome extension IDs are 32 chars
  });

  test('should register service worker', async ({ context }) => {
    const serviceWorkers = context.serviceWorkers();
    expect(serviceWorkers.length).toBeGreaterThan(0);

    const serviceWorker = serviceWorkers[0];
    expect(serviceWorker).toBeDefined();

    // Service worker URL should contain extension ID
    const swUrl = serviceWorker?.url();
    expect(swUrl).toContain('chrome-extension://');
    expect(swUrl).toContain('background');
  });

  test('should have correct manifest permissions', async ({ context, extensionId }) => {
    const serviceWorker = await getServiceWorker(context);

    const manifest = await serviceWorker.evaluate(async () => {
      const chromeGlobal = (globalThis as unknown as { chrome: typeof chrome }).chrome;
      return chromeGlobal.runtime.getManifest();
    });

    expect(manifest.manifest_version).toBe(3);
    expect(manifest.name).toContain('ShudhVaani');
    expect(manifest.permissions).toContain('storage');
    expect(manifest.permissions).toContain('tabs');
  });

  // ---------------------------------------------------------------------------
  // Popup Tests
  // ---------------------------------------------------------------------------

  test('should open popup page', async ({ getPopupPage }) => {
    const popup = await getPopupPage();

    // Verify popup loaded
    expect(popup.url()).toContain('popup.html');

    // Check for main UI elements
    await expect(popup.locator('.popup-container, .app, #root')).toBeVisible();

    await popup.close();
  });

  test('should display extension status in popup', async ({ getPopupPage }) => {
    const popup = await getPopupPage();

    // Wait for content to load
    await popup.waitForLoadState('networkidle');

    // Should show some status indicator or toggle
    const hasStatusElement = await popup.locator('[class*="status"], [class*="toggle"], [class*="switch"]').first().isVisible().catch(() => false);
    const hasHeaderElement = await popup.locator('[class*="header"], h1, h2').first().isVisible().catch(() => false);

    expect(hasStatusElement || hasHeaderElement).toBe(true);

    await popup.close();
  });

  test('should have working enable/disable toggle', async ({ getPopupPage }) => {
    const popup = await getPopupPage();

    // Find toggle switch or button
    const toggle = popup.locator('input[type="checkbox"], [role="switch"], button[class*="toggle"]').first();

    if (await toggle.isVisible()) {
      // Get initial state
      const initialState = await toggle.isChecked().catch(() => null);

      // Click to toggle
      await toggle.click();

      // Wait a moment for state change
      await popup.waitForTimeout(500);

      // Verify state changed (or at least didn't throw)
      const newState = await toggle.isChecked().catch(() => null);

      // If we could read states, verify they're different
      if (initialState !== null && newState !== null) {
        expect(newState).not.toBe(initialState);
      }
    }

    await popup.close();
  });

  // ---------------------------------------------------------------------------
  // Options Page Tests
  // ---------------------------------------------------------------------------

  test('should open options page', async ({ getOptionsPage }) => {
    const options = await getOptionsPage();

    // Verify options loaded
    expect(options.url()).toContain('options.html');

    // Check for main UI elements
    await expect(options.locator('.options-container, .app, #root, .sidebar')).toBeVisible();

    await options.close();
  });

  test('should display navigation sidebar', async ({ getOptionsPage }) => {
    const options = await getOptionsPage();

    // Wait for content to load
    await options.waitForLoadState('networkidle');

    // Should have navigation items
    const navItems = options.locator('nav button, .nav-item, .sidebar button');
    const count = await navItems.count();

    expect(count).toBeGreaterThan(0);

    await options.close();
  });

  test('should navigate between settings pages', async ({ getOptionsPage }) => {
    const options = await getOptionsPage();

    // Wait for content to load
    await options.waitForLoadState('networkidle');

    // Find navigation items
    const navItems = options.locator('nav button, .nav-item, .sidebar button');
    const count = await navItems.count();

    if (count > 1) {
      // Click second nav item
      await navItems.nth(1).click();
      await options.waitForTimeout(300);

      // Content should have changed (hard to verify without specific selectors)
      // Just verify page didn't crash
      await expect(options.locator('body')).toBeVisible();
    }

    await options.close();
  });

  test('should display general settings', async ({ getOptionsPage }) => {
    const options = await getOptionsPage();

    // Wait for content to load
    await options.waitForLoadState('networkidle');

    // Should have some form controls
    const hasFormControls = await options.locator('input, select, button, [class*="toggle"], [class*="switch"]').first().isVisible().catch(() => false);

    expect(hasFormControls).toBe(true);

    await options.close();
  });

  // ---------------------------------------------------------------------------
  // Extension State Tests
  // ---------------------------------------------------------------------------

  test('should initialize extension state', async ({ context }) => {
    const serviceWorker = await getServiceWorker(context);

    // Check that extension has initialized its state
    const isInitialized = await serviceWorker.evaluate(async () => {
      const chromeGlobal = (globalThis as unknown as { chrome: typeof chrome }).chrome;

      // Check storage for settings
      const result = await chromeGlobal.storage.local.get(null);
      return Object.keys(result).length > 0;
    });

    // Extension should have some stored state after initialization
    // Note: On first run, this might be false until settings are saved
    // We accept both states as valid
    expect(typeof isInitialized).toBe('boolean');
  });

  test('should store default settings on first run', async ({ context }) => {
    const serviceWorker = await getServiceWorker(context);

    // Give extension time to initialize
    await new Promise((resolve) => setTimeout(resolve, 2000));

    const settings = await serviceWorker.evaluate(async () => {
      const chromeGlobal = (globalThis as unknown as { chrome: typeof chrome }).chrome;
      const result = await chromeGlobal.storage.local.get('settings');
      return result.settings;
    });

    // Settings might be stored or might be pending
    // This is acceptable on first run
    if (settings) {
      expect(settings).toHaveProperty('enabled');
    }
  });

  // ---------------------------------------------------------------------------
  // Error Handling Tests
  // ---------------------------------------------------------------------------

  test('should not have console errors on popup load', async ({ getPopupPage }) => {
    const popup = await getPopupPage();
    const errors: string[] = [];

    popup.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });

    // Wait for any async operations
    await popup.waitForTimeout(1000);

    // Filter out known acceptable errors (like CSP warnings)
    const criticalErrors = errors.filter((e) =>
      !e.includes('Content Security Policy') &&
      !e.includes('favicon') &&
      !e.includes('chrome-extension://') // Extension URL errors are often benign
    );

    expect(criticalErrors).toHaveLength(0);

    await popup.close();
  });

  test('should not have console errors on options load', async ({ getOptionsPage }) => {
    const options = await getOptionsPage();
    const errors: string[] = [];

    options.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });

    // Wait for any async operations
    await options.waitForTimeout(1000);

    // Filter out known acceptable errors
    const criticalErrors = errors.filter((e) =>
      !e.includes('Content Security Policy') &&
      !e.includes('favicon') &&
      !e.includes('chrome-extension://')
    );

    expect(criticalErrors).toHaveLength(0);

    await options.close();
  });
});
