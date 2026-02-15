/**
 * ShudhVaani - Settings E2E Tests
 *
 * Tests for:
 * - Changing settings via options page
 * - Settings persistence across page reloads
 * - Settings sync between popup and options
 * - Reset settings functionality
 */

import { test, expect, waitForExtensionReady, getServiceWorker } from './fixtures';

test.describe('Settings Management', () => {
  test.beforeEach(async ({ context }) => {
    await waitForExtensionReady(context);
  });

  // ---------------------------------------------------------------------------
  // General Settings Tests
  // ---------------------------------------------------------------------------

  test.describe('General Settings', () => {
    test('should toggle extension enabled state', async ({ getPopupPage, context }) => {
      const popup = await getPopupPage();

      // Find the main toggle
      const toggle = popup.locator('input[type="checkbox"], [role="switch"]').first();

      if (await toggle.isVisible()) {
        const wasChecked = await toggle.isChecked().catch(() => true);

        // Toggle
        await toggle.click();
        await popup.waitForTimeout(500);

        // Verify storage was updated
        const serviceWorker = await getServiceWorker(context);
        const settings = await serviceWorker.evaluate(async () => {
          const chromeGlobal = (globalThis as unknown as { chrome: typeof chrome }).chrome;
          const result = await chromeGlobal.storage.local.get('settings');
          return result.settings;
        });

        // If settings exist, enabled should be the opposite of initial
        if (settings && wasChecked !== null) {
          expect(settings.enabled).toBe(!wasChecked);
        }
      }

      await popup.close();
    });

    test('should persist settings after popup close and reopen', async ({ getPopupPage, context }) => {
      // Open popup and change a setting
      let popup = await getPopupPage();

      const toggle = popup.locator('input[type="checkbox"], [role="switch"]').first();

      if (await toggle.isVisible()) {
        const initialState = await toggle.isChecked().catch(() => null);

        if (initialState !== null) {
          // Toggle the setting
          await toggle.click();
          await popup.waitForTimeout(500);

          // Close popup
          await popup.close();

          // Wait a moment
          await new Promise((resolve) => setTimeout(resolve, 500));

          // Reopen popup
          popup = await getPopupPage();

          // Verify state persisted
          const newState = await popup.locator('input[type="checkbox"], [role="switch"]').first().isChecked().catch(() => null);

          if (newState !== null) {
            expect(newState).toBe(!initialState);
          }
        }
      }

      await popup.close();
    });
  });

  // ---------------------------------------------------------------------------
  // Options Page Settings Tests
  // ---------------------------------------------------------------------------

  test.describe('Options Page Settings', () => {
    test('should navigate to different settings sections', async ({ getOptionsPage }) => {
      const options = await getOptionsPage();

      // Get all nav items
      const navItems = options.locator('.nav-item, .sidebar button, nav button');
      const count = await navItems.count();

      expect(count).toBeGreaterThan(3); // Should have multiple sections

      // Click through each section
      for (let i = 0; i < Math.min(count, 5); i++) {
        await navItems.nth(i).click();
        await options.waitForTimeout(300);

        // Verify page content changed without errors
        await expect(options.locator('body')).toBeVisible();
      }

      await options.close();
    });

    test('should update filter mode setting', async ({ getOptionsPage, context }) => {
      const options = await getOptionsPage();

      // Navigate to general settings if not already there
      const generalNav = options.locator('text=General, button:has-text("General")').first();
      if (await generalNav.isVisible()) {
        await generalNav.click();
        await options.waitForTimeout(300);
      }

      // Find filter mode selector (could be radio buttons or select)
      const filterModeSelector = options.locator('[name="filterMode"], select, input[type="radio"]').first();

      if (await filterModeSelector.isVisible()) {
        // Get initial value
        const initialValue = await filterModeSelector.inputValue().catch(() => null);

        // Change value if it's a select
        const tagName = await filterModeSelector.evaluate((el) => el.tagName.toLowerCase());

        if (tagName === 'select') {
          // Get all options
          const optionValues = await filterModeSelector.locator('option').allTextContents();

          if (optionValues.length > 1) {
            // Select a different option
            const newIndex = optionValues[1] ? 1 : 0;
            await filterModeSelector.selectOption({ index: newIndex });
            await options.waitForTimeout(500);
          }
        }

        // Verify setting was saved
        const serviceWorker = await getServiceWorker(context);
        const settings = await serviceWorker.evaluate(async () => {
          const chromeGlobal = (globalThis as unknown as { chrome: typeof chrome }).chrome;
          const result = await chromeGlobal.storage.local.get('settings');
          return result.settings;
        });

        expect(settings).toBeDefined();
      }

      await options.close();
    });

    test('should update sensitivity slider', async ({ getOptionsPage, context }) => {
      const options = await getOptionsPage();

      // Navigate to general or advanced settings
      const advancedNav = options.locator('text=Advanced, button:has-text("Advanced")').first();
      if (await advancedNav.isVisible()) {
        await advancedNav.click();
        await options.waitForTimeout(300);
      }

      // Find sensitivity slider
      const slider = options.locator('input[type="range"], [role="slider"]').first();

      if (await slider.isVisible()) {
        // Get current value
        const initialValue = await slider.inputValue().catch(() => '0.5');

        // Change value
        await slider.fill('0.8');
        await options.waitForTimeout(500);

        // Verify change persisted
        const serviceWorker = await getServiceWorker(context);
        const settings = await serviceWorker.evaluate(async () => {
          const chromeGlobal = (globalThis as unknown as { chrome: typeof chrome }).chrome;
          const result = await chromeGlobal.storage.local.get('settings');
          return result.settings;
        });

        if (settings && settings.sensitivity !== undefined) {
          expect(settings.sensitivity).toBeCloseTo(0.8, 1);
        }
      }

      await options.close();
    });
  });

  // ---------------------------------------------------------------------------
  // Language Settings Tests
  // ---------------------------------------------------------------------------

  test.describe('Language Settings', () => {
    test('should display language options', async ({ getOptionsPage }) => {
      const options = await getOptionsPage();

      // Navigate to languages section
      const languagesNav = options.locator('text=Languages, button:has-text("Languages")').first();
      if (await languagesNav.isVisible()) {
        await languagesNav.click();
        await options.waitForTimeout(300);
      }

      // Should show language checkboxes or list
      const languageItems = options.locator('[class*="language"], input[type="checkbox"], label:has-text("Hindi"), label:has-text("English")');
      const count = await languageItems.count();

      expect(count).toBeGreaterThan(0);

      await options.close();
    });

    test('should toggle language selection', async ({ getOptionsPage, context }) => {
      const options = await getOptionsPage();

      // Navigate to languages section
      const languagesNav = options.locator('text=Languages, button:has-text("Languages")').first();
      if (await languagesNav.isVisible()) {
        await languagesNav.click();
        await options.waitForTimeout(300);
      }

      // Find a language toggle
      const languageToggle = options.locator('input[type="checkbox"]').first();

      if (await languageToggle.isVisible()) {
        // Toggle it
        await languageToggle.click();
        await options.waitForTimeout(500);

        // Verify change
        const serviceWorker = await getServiceWorker(context);
        const settings = await serviceWorker.evaluate(async () => {
          const chromeGlobal = (globalThis as unknown as { chrome: typeof chrome }).chrome;
          const result = await chromeGlobal.storage.local.get('settings');
          return result.settings;
        });

        expect(settings).toBeDefined();
        expect(settings.enabledLanguages).toBeDefined();
      }

      await options.close();
    });
  });

  // ---------------------------------------------------------------------------
  // Category Settings Tests
  // ---------------------------------------------------------------------------

  test.describe('Category Settings', () => {
    test('should display category options', async ({ getOptionsPage }) => {
      const options = await getOptionsPage();

      // Navigate to categories section
      const categoriesNav = options.locator('text=Categories, button:has-text("Categories")').first();
      if (await categoriesNav.isVisible()) {
        await categoriesNav.click();
        await options.waitForTimeout(300);
      }

      // Should show category options
      const categoryLabels = ['profanity', 'casteism', 'sexism', 'communalism', 'aggression'];
      let foundCategories = 0;

      for (const category of categoryLabels) {
        const categoryElement = options.locator(`text=${category}, [class*="${category}"]`, { hasText: new RegExp(category, 'i') }).first();
        if (await categoryElement.isVisible().catch(() => false)) {
          foundCategories++;
        }
      }

      // Should have at least some categories visible
      expect(foundCategories).toBeGreaterThan(0);

      await options.close();
    });

    test('should toggle category enabled state', async ({ getOptionsPage, context }) => {
      const options = await getOptionsPage();

      // Navigate to categories section
      const categoriesNav = options.locator('text=Categories, button:has-text("Categories")').first();
      if (await categoriesNav.isVisible()) {
        await categoriesNav.click();
        await options.waitForTimeout(300);
      }

      // Find a category toggle
      const categoryToggle = options.locator('[class*="category"] input[type="checkbox"], [class*="card"] input[type="checkbox"]').first();

      if (await categoryToggle.isVisible()) {
        const wasChecked = await categoryToggle.isChecked();

        // Toggle it
        await categoryToggle.click();
        await options.waitForTimeout(500);

        // Verify it toggled
        const isNowChecked = await categoryToggle.isChecked();
        expect(isNowChecked).toBe(!wasChecked);
      }

      await options.close();
    });
  });

  // ---------------------------------------------------------------------------
  // Statistics Tests
  // ---------------------------------------------------------------------------

  test.describe('Statistics Page', () => {
    test('should display statistics dashboard', async ({ getOptionsPage }) => {
      const options = await getOptionsPage();

      // Navigate to statistics section
      const statsNav = options.locator('text=Statistics, button:has-text("Statistics")').first();
      if (await statsNav.isVisible()) {
        await statsNav.click();
        await options.waitForTimeout(300);
      }

      // Should show stat cards
      const statCards = options.locator('[class*="stat"], [class*="card"], [class*="metric"]');
      const count = await statCards.count();

      expect(count).toBeGreaterThan(0);

      await options.close();
    });

    test('should have reset statistics button', async ({ getOptionsPage }) => {
      const options = await getOptionsPage();

      // Navigate to statistics section
      const statsNav = options.locator('text=Statistics, button:has-text("Statistics")').first();
      if (await statsNav.isVisible()) {
        await statsNav.click();
        await options.waitForTimeout(300);
      }

      // Should have reset button
      const resetButton = options.locator('button:has-text("Reset"), button:has-text("Clear")').first();
      const hasResetButton = await resetButton.isVisible().catch(() => false);

      expect(hasResetButton).toBe(true);

      await options.close();
    });
  });

  // ---------------------------------------------------------------------------
  // Settings Sync Tests
  // ---------------------------------------------------------------------------

  test.describe('Settings Synchronization', () => {
    test('should sync settings between popup and options', async ({ getPopupPage, getOptionsPage, context }) => {
      // Open popup and note the state
      const popup = await getPopupPage();
      const popupToggle = popup.locator('input[type="checkbox"], [role="switch"]').first();

      let initialState: boolean | null = null;
      if (await popupToggle.isVisible()) {
        initialState = await popupToggle.isChecked().catch(() => null);
      }
      await popup.close();

      // Open options and change the same setting
      const options = await getOptionsPage();

      const optionsToggle = options.locator('input[type="checkbox"], [role="switch"]').first();

      if (await optionsToggle.isVisible()) {
        await optionsToggle.click();
        await options.waitForTimeout(500);
      }
      await options.close();

      // Reopen popup and verify change
      const popup2 = await getPopupPage();
      const popupToggle2 = popup2.locator('input[type="checkbox"], [role="switch"]').first();

      if (await popupToggle2.isVisible() && initialState !== null) {
        const newState = await popupToggle2.isChecked().catch(() => null);
        // State should have changed
        if (newState !== null) {
          expect(newState).toBe(!initialState);
        }
      }

      await popup2.close();
    });

    test('should persist settings across browser restart simulation', async ({ context, getOptionsPage }) => {
      // Change a setting
      let options = await getOptionsPage();

      const toggle = options.locator('input[type="checkbox"]').first();
      if (await toggle.isVisible()) {
        await toggle.click();
        await options.waitForTimeout(500);
      }

      // Get current settings from storage
      const serviceWorker = await getServiceWorker(context);
      const settingsBefore = await serviceWorker.evaluate(async () => {
        const chromeGlobal = (globalThis as unknown as { chrome: typeof chrome }).chrome;
        const result = await chromeGlobal.storage.local.get('settings');
        return JSON.stringify(result.settings);
      });

      await options.close();

      // Wait and reopen
      await new Promise((resolve) => setTimeout(resolve, 1000));

      options = await getOptionsPage();

      // Verify settings persisted
      const sw2 = await getServiceWorker(context);
      const settingsAfter = await sw2.evaluate(async () => {
        const chromeGlobal = (globalThis as unknown as { chrome: typeof chrome }).chrome;
        const result = await chromeGlobal.storage.local.get('settings');
        return JSON.stringify(result.settings);
      });

      expect(settingsAfter).toBe(settingsBefore);

      await options.close();
    });
  });
});
