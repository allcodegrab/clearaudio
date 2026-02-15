/**
 * ShudhVaani - Playwright Test Fixtures
 *
 * Custom fixtures for Chrome extension E2E testing:
 * - Persistent browser context with extension loaded
 * - Extension page helpers
 * - Popup and options page access
 */

import { test as base, chromium, type BrowserContext, type Page } from '@playwright/test';
import { resolve } from 'path';

// Extension paths
const EXTENSION_PATH = resolve(__dirname, '../../dist');

/**
 * Custom fixture types
 */
export interface ExtensionFixtures {
  /** Browser context with extension loaded */
  context: BrowserContext;
  /** Extension ID (retrieved after loading) */
  extensionId: string;
  /** Helper to get extension popup page */
  getPopupPage: () => Promise<Page>;
  /** Helper to get extension options page */
  getOptionsPage: () => Promise<Page>;
  /** Helper to get background service worker */
  getBackgroundPage: () => Promise<Page | null>;
}

/**
 * Extended test with extension fixtures
 */
export const test = base.extend<ExtensionFixtures>({
  // Override context to use persistent context with extension
  context: async ({}, use) => {
    const pathToExtension = EXTENSION_PATH;

    // Launch browser with extension
    const context = await chromium.launchPersistentContext('', {
      headless: false, // Extensions require headed mode
      args: [
        `--disable-extensions-except=${pathToExtension}`,
        `--load-extension=${pathToExtension}`,
        '--no-first-run',
        '--disable-default-apps',
        '--disable-popup-blocking',
        '--disable-translate',
        '--disable-sync',
        '--disable-background-networking',
        '--metrics-recording-only',
        '--safebrowsing-disable-auto-update',
      ],
      viewport: { width: 1280, height: 720 },
    });

    await use(context);
    await context.close();
  },

  // Get extension ID
  extensionId: async ({ context }, use) => {
    // Wait for service worker to be registered
    let serviceWorker = context.serviceWorkers()[0];

    if (!serviceWorker) {
      // Wait for service worker to start
      serviceWorker = await context.waitForEvent('serviceworker');
    }

    // Extract extension ID from service worker URL
    // Format: chrome-extension://<extension-id>/background.js
    const extensionId = serviceWorker.url().split('/')[2];

    if (!extensionId) {
      throw new Error('Could not extract extension ID from service worker URL');
    }

    await use(extensionId);
  },

  // Helper to get popup page
  getPopupPage: async ({ context, extensionId }, use) => {
    const getPopup = async (): Promise<Page> => {
      const popupUrl = `chrome-extension://${extensionId}/popup.html`;
      const page = await context.newPage();
      await page.goto(popupUrl);
      await page.waitForLoadState('domcontentloaded');
      return page;
    };

    await use(getPopup);
  },

  // Helper to get options page
  getOptionsPage: async ({ context, extensionId }, use) => {
    const getOptions = async (): Promise<Page> => {
      const optionsUrl = `chrome-extension://${extensionId}/options.html`;
      const page = await context.newPage();
      await page.goto(optionsUrl);
      await page.waitForLoadState('domcontentloaded');
      return page;
    };

    await use(getOptions);
  },

  // Helper to get background service worker
  getBackgroundPage: async ({ context }, use) => {
    const getBackground = async (): Promise<Page | null> => {
      const serviceWorker = context.serviceWorkers()[0];
      if (!serviceWorker) {
        return null;
      }
      // Note: Service workers don't have a Page, but we can evaluate on them
      // For debugging purposes, we return null - use serviceWorker.evaluate() directly
      return null;
    };

    await use(getBackground);
  },
});

export { expect } from '@playwright/test';

/**
 * Wait for extension to be fully loaded
 */
export async function waitForExtensionReady(context: BrowserContext): Promise<void> {
  // Wait for service worker to be active
  const serviceWorker = context.serviceWorkers()[0] ?? await context.waitForEvent('serviceworker');

  // Wait a bit for initialization
  await new Promise((resolve) => setTimeout(resolve, 1000));

  // Verify service worker is ready by checking it can respond
  try {
    await serviceWorker.evaluate(() => {
      return true;
    });
  } catch {
    // Service worker might not be ready yet, wait more
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
}

/**
 * Get extension service worker for direct evaluation
 */
export async function getServiceWorker(context: BrowserContext) {
  return context.serviceWorkers()[0] ?? await context.waitForEvent('serviceworker');
}

/**
 * Navigate to a test page with media content
 */
export async function navigateToMediaPage(page: Page, url: string): Promise<void> {
  await page.goto(url);
  await page.waitForLoadState('networkidle');
}

/**
 * Wait for extension badge to show specific text
 */
export async function waitForBadgeText(
  context: BrowserContext,
  expectedText: string,
  timeout = 5000
): Promise<boolean> {
  const startTime = Date.now();

  while (Date.now() - startTime < timeout) {
    const serviceWorker = context.serviceWorkers()[0];
    if (serviceWorker) {
      try {
        const badgeText = await serviceWorker.evaluate(async () => {
          const action = (globalThis as unknown as { chrome: typeof chrome }).chrome?.action;
          if (action?.getBadgeText) {
            return await action.getBadgeText({});
          }
          return '';
        });

        if (badgeText === expectedText) {
          return true;
        }
      } catch {
        // Ignore errors and retry
      }
    }

    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  return false;
}
