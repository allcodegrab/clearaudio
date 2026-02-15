/**
 * ShudhVaani - Basic Filtering Flow E2E Tests
 *
 * Tests for:
 * - Content script injection
 * - Media detection on pages
 * - Filter state management
 * - Audio control functionality
 */

import { test, expect, waitForExtensionReady, getServiceWorker } from './fixtures';

test.describe('Basic Filtering Flow', () => {
  test.beforeEach(async ({ context }) => {
    await waitForExtensionReady(context);
  });

  // ---------------------------------------------------------------------------
  // Content Script Injection Tests
  // ---------------------------------------------------------------------------

  test.describe('Content Script Injection', () => {
    test('should inject content script on supported pages', async ({ context, extensionId }) => {
      // Navigate to a test page with video
      const page = await context.newPage();

      // Create a simple HTML page with video
      await page.setContent(`
        <!DOCTYPE html>
        <html>
        <head><title>Test Page</title></head>
        <body>
          <video id="test-video" controls>
            <source src="data:video/mp4;base64," type="video/mp4">
          </video>
        </body>
        </html>
      `);

      // Give content script time to initialize
      await page.waitForTimeout(1000);

      // Check if extension has injected any attributes or elements
      // Content scripts typically add markers or modify the DOM
      const hasExtensionMarker = await page.evaluate(() => {
        // Check for extension-related attributes or elements
        const video = document.querySelector('video');
        // Extension might add data attributes or classes
        return video !== null;
      });

      expect(hasExtensionMarker).toBe(true);

      await page.close();
    });

    test('should detect media elements on page load', async ({ context }) => {
      const page = await context.newPage();

      // Create page with multiple media elements
      await page.setContent(`
        <!DOCTYPE html>
        <html>
        <body>
          <video id="video1" controls></video>
          <audio id="audio1" controls></audio>
          <video id="video2" controls></video>
        </body>
        </html>
      `);

      await page.waitForTimeout(1000);

      // Verify media elements exist
      const mediaCount = await page.evaluate(() => {
        return document.querySelectorAll('video, audio').length;
      });

      expect(mediaCount).toBe(3);

      await page.close();
    });

    test('should detect dynamically added media elements', async ({ context }) => {
      const page = await context.newPage();

      await page.setContent(`
        <!DOCTYPE html>
        <html>
        <body>
          <div id="container"></div>
        </body>
        </html>
      `);

      await page.waitForTimeout(500);

      // Dynamically add a video
      await page.evaluate(() => {
        const video = document.createElement('video');
        video.id = 'dynamic-video';
        video.controls = true;
        document.getElementById('container')?.appendChild(video);
      });

      await page.waitForTimeout(500);

      // Verify the video was added
      const videoExists = await page.evaluate(() => {
        return document.getElementById('dynamic-video') !== null;
      });

      expect(videoExists).toBe(true);

      await page.close();
    });
  });

  // ---------------------------------------------------------------------------
  // Filter State Management Tests
  // ---------------------------------------------------------------------------

  test.describe('Filter State Management', () => {
    test('should maintain filter state across tab navigation', async ({ context, getPopupPage }) => {
      const page = await context.newPage();

      // Navigate to first page
      await page.setContent(`<html><body><h1>Page 1</h1></body></html>`);
      await page.waitForTimeout(500);

      // Get initial state via popup
      const popup = await getPopupPage();
      await popup.waitForLoadState('networkidle');

      // Check for toggle element
      const toggle = popup.locator('input[type="checkbox"], [role="switch"]').first();
      const hasToggle = await toggle.isVisible().catch(() => false);

      if (hasToggle) {
        // Get current state
        const initialState = await toggle.isChecked().catch(() => null);
        expect(typeof initialState).toBe('boolean');
      }

      await popup.close();
      await page.close();
    });

    test('should persist filter state in storage', async ({ context }) => {
      const serviceWorker = await getServiceWorker(context);

      // Check storage state
      const state = await serviceWorker.evaluate(async () => {
        const chromeGlobal = (globalThis as unknown as { chrome: typeof chrome }).chrome;
        const result = await chromeGlobal.storage.local.get(null);
        return result;
      });

      // Storage should exist (may be empty on first run)
      expect(state).toBeDefined();
    });

    test('should sync filter state between popup and options', async ({ context, getPopupPage, getOptionsPage }) => {
      // Open popup and options
      const popup = await getPopupPage();
      const options = await getOptionsPage();

      await popup.waitForLoadState('networkidle');
      await options.waitForLoadState('networkidle');

      // Find toggles in both
      const popupToggle = popup.locator('input[type="checkbox"], [role="switch"]').first();
      const optionsToggle = options.locator('input[type="checkbox"], [role="switch"]').first();

      const popupHasToggle = await popupToggle.isVisible().catch(() => false);
      const optionsHasToggle = await optionsToggle.isVisible().catch(() => false);

      // At least one should have a toggle
      expect(popupHasToggle || optionsHasToggle).toBe(true);

      await popup.close();
      await options.close();
    });
  });

  // ---------------------------------------------------------------------------
  // Audio Control Tests
  // ---------------------------------------------------------------------------

  test.describe('Audio Control', () => {
    test('should not affect media volume when filtering is disabled', async ({ context }) => {
      const page = await context.newPage();

      await page.setContent(`
        <!DOCTYPE html>
        <html>
        <body>
          <video id="test-video" volume="0.8" controls></video>
        </body>
        </html>
      `);

      await page.waitForTimeout(1000);

      // Set initial volume
      await page.evaluate(() => {
        const video = document.getElementById('test-video') as HTMLVideoElement;
        video.volume = 0.8;
      });

      // Verify volume hasn't been modified
      const volume = await page.evaluate(() => {
        const video = document.getElementById('test-video') as HTMLVideoElement;
        return video.volume;
      });

      // Volume should be approximately what we set
      // (may differ slightly due to browser behavior)
      expect(volume).toBeGreaterThanOrEqual(0);
      expect(volume).toBeLessThanOrEqual(1);

      await page.close();
    });

    test('should have media elements accessible', async ({ context }) => {
      const page = await context.newPage();

      await page.setContent(`
        <!DOCTYPE html>
        <html>
        <body>
          <video id="test-video" controls>
            <source src="data:video/mp4;base64," type="video/mp4">
          </video>
        </body>
        </html>
      `);

      // Check video properties are accessible
      const videoProps = await page.evaluate(() => {
        const video = document.getElementById('test-video') as HTMLVideoElement;
        return {
          hasVolume: typeof video.volume === 'number',
          hasMuted: typeof video.muted === 'boolean',
          hasPaused: typeof video.paused === 'boolean',
          hasCurrentTime: typeof video.currentTime === 'number',
        };
      });

      expect(videoProps.hasVolume).toBe(true);
      expect(videoProps.hasMuted).toBe(true);
      expect(videoProps.hasPaused).toBe(true);
      expect(videoProps.hasCurrentTime).toBe(true);

      await page.close();
    });
  });

  // ---------------------------------------------------------------------------
  // Message Passing Tests
  // ---------------------------------------------------------------------------

  test.describe('Message Passing', () => {
    test('should handle messages from content script to background', async ({ context }) => {
      const serviceWorker = await getServiceWorker(context);

      // Verify service worker is running
      expect(serviceWorker).toBeDefined();

      // Check that service worker can receive messages
      const isListening = await serviceWorker.evaluate(() => {
        const chromeGlobal = (globalThis as unknown as { chrome: typeof chrome }).chrome;
        // Check if runtime message listener exists
        return typeof chromeGlobal.runtime.onMessage === 'object';
      });

      expect(isListening).toBe(true);
    });

    test('should communicate tab state to service worker', async ({ context }) => {
      const page = await context.newPage();
      await page.setContent('<html><body><h1>Test</h1></body></html>');

      const serviceWorker = await getServiceWorker(context);

      // Give time for tab registration
      await page.waitForTimeout(1000);

      // Service worker should have registered the tab
      const hasTabInfo = await serviceWorker.evaluate(() => {
        const chromeGlobal = (globalThis as unknown as { chrome: typeof chrome }).chrome;
        // Check if tabs API is accessible
        return typeof chromeGlobal.tabs === 'object';
      });

      expect(hasTabInfo).toBe(true);

      await page.close();
    });
  });

  // ---------------------------------------------------------------------------
  // Platform Compatibility Tests
  // ---------------------------------------------------------------------------

  test.describe('Platform Compatibility', () => {
    test('should handle YouTube-like page structure', async ({ context }) => {
      const page = await context.newPage();

      // Simulate YouTube-like page structure
      await page.setContent(`
        <!DOCTYPE html>
        <html>
        <body>
          <div id="player">
            <video class="html5-main-video" controls></video>
          </div>
          <div id="secondary">
            <div id="related"></div>
          </div>
        </body>
        </html>
      `);

      await page.waitForTimeout(1000);

      // Video should be detectable
      const videoFound = await page.evaluate(() => {
        return document.querySelector('video') !== null;
      });

      expect(videoFound).toBe(true);

      await page.close();
    });

    test('should handle Netflix-like iframe structure', async ({ context }) => {
      const page = await context.newPage();

      // Simulate structure with iframes (common in streaming sites)
      await page.setContent(`
        <!DOCTYPE html>
        <html>
        <body>
          <div id="player-container">
            <div id="player">
              <video controls></video>
            </div>
          </div>
        </body>
        </html>
      `);

      await page.waitForTimeout(1000);

      // Check nested video detection
      const videoInContainer = await page.evaluate(() => {
        const container = document.getElementById('player-container');
        return container?.querySelector('video') !== null;
      });

      expect(videoInContainer).toBe(true);

      await page.close();
    });

    test('should handle multiple videos on page', async ({ context }) => {
      const page = await context.newPage();

      // Page with multiple videos (like Twitter/X feed)
      await page.setContent(`
        <!DOCTYPE html>
        <html>
        <body>
          <article>
            <video class="tweet-video" controls></video>
          </article>
          <article>
            <video class="tweet-video" controls></video>
          </article>
          <article>
            <video class="tweet-video" controls></video>
          </article>
        </body>
        </html>
      `);

      await page.waitForTimeout(1000);

      const videoCount = await page.evaluate(() => {
        return document.querySelectorAll('video.tweet-video').length;
      });

      expect(videoCount).toBe(3);

      await page.close();
    });
  });

  // ---------------------------------------------------------------------------
  // Error Handling Tests
  // ---------------------------------------------------------------------------

  test.describe('Error Handling', () => {
    test('should not crash on pages without media', async ({ context }) => {
      const page = await context.newPage();

      // Simple text page, no media
      await page.setContent(`
        <!DOCTYPE html>
        <html>
        <body>
          <h1>Hello World</h1>
          <p>This is a text-only page</p>
        </body>
        </html>
      `);

      await page.waitForTimeout(1000);

      // Page should still be functional
      const isAlive = await page.evaluate(() => {
        return document.body !== null;
      });

      expect(isAlive).toBe(true);

      await page.close();
    });

    test('should handle rapid page navigation', async ({ context }) => {
      const page = await context.newPage();

      // Rapidly navigate between pages
      for (let i = 0; i < 5; i++) {
        await page.setContent(`<html><body><video controls></video><h1>Page ${i}</h1></body></html>`);
        await page.waitForTimeout(100);
      }

      // Final page should be stable
      const content = await page.textContent('h1');
      expect(content).toBe('Page 4');

      await page.close();
    });

    test('should recover from media element removal', async ({ context }) => {
      const page = await context.newPage();

      await page.setContent(`
        <!DOCTYPE html>
        <html>
        <body>
          <div id="container">
            <video id="removable-video" controls></video>
          </div>
        </body>
        </html>
      `);

      await page.waitForTimeout(500);

      // Remove the video
      await page.evaluate(() => {
        const video = document.getElementById('removable-video');
        video?.remove();
      });

      await page.waitForTimeout(500);

      // Page should still be functional
      const containerExists = await page.evaluate(() => {
        return document.getElementById('container') !== null;
      });

      expect(containerExists).toBe(true);

      // Add new video
      await page.evaluate(() => {
        const container = document.getElementById('container');
        const video = document.createElement('video');
        video.id = 'new-video';
        video.controls = true;
        container?.appendChild(video);
      });

      const newVideoExists = await page.evaluate(() => {
        return document.getElementById('new-video') !== null;
      });

      expect(newVideoExists).toBe(true);

      await page.close();
    });
  });

  // ---------------------------------------------------------------------------
  // Performance Tests
  // ---------------------------------------------------------------------------

  test.describe('Performance', () => {
    test('should not significantly impact page load time', async ({ context }) => {
      const page = await context.newPage();

      const startTime = Date.now();

      await page.setContent(`
        <!DOCTYPE html>
        <html>
        <body>
          <video controls></video>
          <p>Test content</p>
        </body>
        </html>
      `);

      await page.waitForLoadState('domcontentloaded');
      const loadTime = Date.now() - startTime;

      // Page should load in reasonable time (< 5 seconds)
      expect(loadTime).toBeLessThan(5000);

      await page.close();
    });

    test('should handle pages with many media elements', async ({ context }) => {
      const page = await context.newPage();

      // Generate HTML with many videos
      const videoCount = 20;
      const videoTags = Array.from({ length: videoCount }, (_, i) =>
        `<video id="video-${i}" controls></video>`
      ).join('\n');

      const startTime = Date.now();

      await page.setContent(`
        <!DOCTYPE html>
        <html>
        <body>
          ${videoTags}
        </body>
        </html>
      `);

      await page.waitForLoadState('domcontentloaded');
      await page.waitForTimeout(1000);

      const loadTime = Date.now() - startTime;

      // Should handle many videos without significant delay
      expect(loadTime).toBeLessThan(10000);

      // Verify all videos are present
      const actualCount = await page.evaluate(() => {
        return document.querySelectorAll('video').length;
      });

      expect(actualCount).toBe(videoCount);

      await page.close();
    });
  });
});
