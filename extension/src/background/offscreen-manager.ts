/**
 * ShudhVaani - Offscreen Manager
 * Manages the offscreen document for audio processing
 */

import { OFFSCREEN_DOCUMENT_PATH } from '@/shared/constants';
import { logger } from '@/shared/utils/logger';

const log = logger.child('OffscreenManager');

/**
 * Offscreen Manager class
 */
export class OffscreenManager {
  private creating: Promise<void> | null = null;
  private isCreated = false;

  /**
   * Check if offscreen document exists
   */
  private async hasDocument(): Promise<boolean> {
    // Check if offscreen document exists
    // getContexts is available in Chrome 116+
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const chromeRuntime = chrome.runtime as any;
    const contexts = await chromeRuntime.getContexts({
      contextTypes: ['OFFSCREEN_DOCUMENT'],
      documentUrls: [chrome.runtime.getURL(OFFSCREEN_DOCUMENT_PATH)],
    });

    return (contexts as unknown[]).length > 0;
  }

  /**
   * Ensure offscreen document is created
   */
  async ensureCreated(): Promise<void> {
    // If already created, verify it still exists
    if (this.isCreated) {
      const exists = await this.hasDocument();
      if (exists) {
        return;
      }
      this.isCreated = false;
    }

    // If currently creating, wait for it
    if (this.creating) {
      await this.creating;
      return;
    }

    // Check if already exists
    const exists = await this.hasDocument();
    if (exists) {
      this.isCreated = true;
      return;
    }

    // Create the document
    this.creating = this.createDocument();

    try {
      await this.creating;
      this.isCreated = true;
      log.info('Offscreen document created');
    } finally {
      this.creating = null;
    }
  }

  /**
   * Create the offscreen document
   */
  private async createDocument(): Promise<void> {
    log.info('Creating offscreen document');

    try {
      await chrome.offscreen.createDocument({
        url: chrome.runtime.getURL(OFFSCREEN_DOCUMENT_PATH),
        reasons: [
          chrome.offscreen.Reason.AUDIO_PLAYBACK,
          chrome.offscreen.Reason.WORKERS,
        ],
        justification:
          'ClearAudio needs offscreen document for audio processing using Web Audio API and Web Workers for ML inference.',
      });
    } catch (error) {
      // Document might already exist (race condition)
      if (
        error instanceof Error &&
        error.message.includes('Only a single offscreen')
      ) {
        log.warn('Offscreen document already exists');
        this.isCreated = true;
        return;
      }
      throw error;
    }
  }

  /**
   * Close the offscreen document
   */
  async close(): Promise<void> {
    if (!this.isCreated) {
      return;
    }

    log.info('Closing offscreen document');

    try {
      await chrome.offscreen.closeDocument();
      this.isCreated = false;
      log.info('Offscreen document closed');
    } catch (error) {
      log.error('Failed to close offscreen document', { error });
      throw error;
    }
  }

  /**
   * Check if offscreen document is ready
   */
  isReady(): boolean {
    return this.isCreated;
  }
}
