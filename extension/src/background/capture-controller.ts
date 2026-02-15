/**
 * ShudhVaani - Capture Controller
 * Controls audio capture lifecycle from the background service worker
 */

import { logger } from '@/shared/utils/logger';
import type { CaptureState, CaptureStatus, Message } from '@/shared/types';
import { MessageType } from '@/shared/types';
import type { StateManager } from './state-manager';
import type { OffscreenManager } from './offscreen-manager';

const log = logger.child('CaptureController');

// =============================================================================
// Types
// =============================================================================

/**
 * Capture controller state
 */
interface ControllerState {
  isCapturing: boolean;
  activeTabId: number | null;
  streamId: string | null;
  captureState: CaptureState;
  lastError: string | null;
}

// =============================================================================
// Capture Controller Class
// =============================================================================

/**
 * Controls audio capture from the background service worker
 * Manages chrome.tabCapture API and coordinates with offscreen document
 */
export class CaptureController {
  private stateManager: StateManager;
  private offscreenManager: OffscreenManager;
  private state: ControllerState;

  constructor(stateManager: StateManager, offscreenManager: OffscreenManager) {
    this.stateManager = stateManager;
    this.offscreenManager = offscreenManager;
    this.state = {
      isCapturing: false,
      activeTabId: null,
      streamId: null,
      captureState: 'inactive',
      lastError: null,
    };
  }

  /**
   * Get current controller state
   */
  getState(): Readonly<ControllerState> {
    return { ...this.state };
  }

  /**
   * Check if capture is active
   */
  isCapturing(): boolean {
    return this.state.isCapturing;
  }

  /**
   * Get active tab ID
   */
  getActiveTabId(): number | null {
    return this.state.activeTabId;
  }

  /**
   * Check if tabCapture permission is granted
   */
  async checkPermission(): Promise<boolean> {
    try {
      const granted = await chrome.permissions.contains({
        permissions: ['tabCapture'],
      });
      return granted;
    } catch (error) {
      log.error('Failed to check tabCapture permission', { error });
      return false;
    }
  }

  /**
   * Request tabCapture permission
   */
  async requestPermission(): Promise<boolean> {
    try {
      const granted = await chrome.permissions.request({
        permissions: ['tabCapture'],
      });
      log.info('TabCapture permission request', { granted });
      return granted;
    } catch (error) {
      log.error('Failed to request tabCapture permission', { error });
      return false;
    }
  }

  /**
   * Start audio capture for a tab
   * @param tabId - The tab ID to capture audio from
   * @returns Promise<boolean> - Whether capture started successfully
   */
  async startCapture(tabId: number): Promise<boolean> {
    if (this.state.isCapturing) {
      if (this.state.activeTabId === tabId) {
        log.warn('Already capturing this tab', { tabId });
        return true;
      }

      // Stop existing capture before starting new one
      log.info('Stopping existing capture to start new one', {
        oldTabId: this.state.activeTabId,
        newTabId: tabId,
      });
      await this.stopCapture();
    }

    log.info('Starting capture', { tabId });

    // Check permission
    const hasPermission = await this.checkPermission();
    if (!hasPermission) {
      log.warn('TabCapture permission not granted');
      this.state.lastError = 'TabCapture permission not granted';
      return false;
    }

    try {
      // Ensure offscreen document is ready
      await this.offscreenManager.ensureCreated();

      // Get stream ID from tabCapture API
      const streamId = await this.getTabCaptureStreamId(tabId);

      if (!streamId) {
        this.state.lastError = 'Failed to get tab capture stream ID';
        return false;
      }

      this.state.streamId = streamId;

      // Initialize pipeline in offscreen document
      const initResponse = await this.sendToOffscreen({
        type: MessageType.INITIALIZE_PIPELINE,
        payload: null,
        timestamp: Date.now(),
      });

      if (!initResponse.success) {
        this.state.lastError = 'Failed to initialize capture pipeline';
        return false;
      }

      // Start capture in offscreen document
      const startResponse = await this.sendToOffscreen({
        type: MessageType.START_CAPTURE,
        payload: { streamId, tabId },
        timestamp: Date.now(),
      });

      if (!startResponse.success) {
        this.state.lastError = startResponse.error?.message ?? 'Failed to start capture';
        return false;
      }

      // Update state
      this.state.isCapturing = true;
      this.state.activeTabId = tabId;
      this.state.captureState = 'active';
      this.state.lastError = null;

      // Update tab state
      const tabState = this.stateManager.getTabState(tabId);
      if (tabState) {
        this.stateManager.setTabState(tabId, {
          ...tabState,
          status: 'active',
          lastActivity: Date.now(),
        });
      }

      log.info('Capture started successfully', { tabId });
      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      log.error('Failed to start capture', { tabId, error: message });
      this.state.lastError = message;
      return false;
    }
  }

  /**
   * Stop audio capture
   */
  async stopCapture(): Promise<boolean> {
    if (!this.state.isCapturing) {
      log.debug('No active capture to stop');
      return true;
    }

    log.info('Stopping capture', { tabId: this.state.activeTabId });

    try {
      // Send stop command to offscreen
      const response = await this.sendToOffscreen({
        type: MessageType.STOP_CAPTURE,
        payload: null,
        timestamp: Date.now(),
      });

      if (!response.success) {
        log.warn('Stop capture response indicates failure', { error: response.error });
      }

      // Update tab state
      if (this.state.activeTabId) {
        const tabState = this.stateManager.getTabState(this.state.activeTabId);
        if (tabState) {
          this.stateManager.setTabState(this.state.activeTabId, {
            ...tabState,
            status: 'inactive',
            lastActivity: Date.now(),
          });
        }
      }

      // Reset state
      this.state.isCapturing = false;
      this.state.activeTabId = null;
      this.state.streamId = null;
      this.state.captureState = 'inactive';

      log.info('Capture stopped');
      return true;
    } catch (error) {
      log.error('Failed to stop capture', { error });
      // Reset state anyway
      this.state.isCapturing = false;
      this.state.activeTabId = null;
      this.state.streamId = null;
      this.state.captureState = 'inactive';
      return false;
    }
  }

  /**
   * Pause audio capture
   */
  async pauseCapture(): Promise<boolean> {
    if (!this.state.isCapturing || this.state.captureState !== 'active') {
      log.warn('Cannot pause - not actively capturing');
      return false;
    }

    log.info('Pausing capture');

    try {
      const response = await this.sendToOffscreen({
        type: MessageType.PAUSE_CAPTURE,
        payload: null,
        timestamp: Date.now(),
      });

      if (response.success) {
        this.state.captureState = 'paused';
        log.info('Capture paused');
      }

      return response.success;
    } catch (error) {
      log.error('Failed to pause capture', { error });
      return false;
    }
  }

  /**
   * Resume audio capture
   */
  async resumeCapture(): Promise<boolean> {
    if (!this.state.isCapturing || this.state.captureState !== 'paused') {
      log.warn('Cannot resume - not paused');
      return false;
    }

    log.info('Resuming capture');

    try {
      const response = await this.sendToOffscreen({
        type: MessageType.RESUME_CAPTURE,
        payload: null,
        timestamp: Date.now(),
      });

      if (response.success) {
        this.state.captureState = 'active';
        log.info('Capture resumed');
      }

      return response.success;
    } catch (error) {
      log.error('Failed to resume capture', { error });
      return false;
    }
  }

  /**
   * Get capture status from offscreen document
   */
  async getCaptureStatus(): Promise<CaptureStatus | null> {
    try {
      const response = await this.sendToOffscreen({
        type: MessageType.GET_CAPTURE_STATUS,
        payload: null,
        timestamp: Date.now(),
      });

      if (response.success) {
        return response.data as CaptureStatus;
      }

      return null;
    } catch (error) {
      log.error('Failed to get capture status', { error });
      return null;
    }
  }

  /**
   * Handle tab being closed while capturing
   */
  async handleTabClosed(tabId: number): Promise<void> {
    if (this.state.activeTabId === tabId && this.state.isCapturing) {
      log.info('Active capture tab closed, stopping capture');
      await this.stopCapture();
    }
  }

  /**
   * Handle capture error from offscreen
   */
  handleCaptureError(tabId: number, error: string): void {
    if (this.state.activeTabId === tabId) {
      this.state.captureState = 'error';
      this.state.lastError = error;
      log.error('Capture error received', { tabId, error });
    }
  }

  // =============================================================================
  // Private Methods
  // =============================================================================

  /**
   * Get tab capture stream ID using chrome.tabCapture API
   */
  private getTabCaptureStreamId(tabId: number): Promise<string | null> {
    return new Promise((resolve) => {
      chrome.tabCapture.getMediaStreamId(
        { targetTabId: tabId },
        (streamId) => {
          if (chrome.runtime.lastError) {
            log.error('Tab capture error', { error: chrome.runtime.lastError.message });
            resolve(null);
          } else {
            log.debug('Got tab capture stream ID', { tabId, streamId: streamId?.slice(0, 20) });
            resolve(streamId);
          }
        }
      );
    });
  }

  /**
   * Send message to offscreen document
   */
  private async sendToOffscreen(message: Message): Promise<{ success: boolean; data?: unknown; error?: { message: string } }> {
    try {
      await this.offscreenManager.ensureCreated();
      return await chrome.runtime.sendMessage(message);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      log.error('Failed to send to offscreen', { error: errorMessage });
      return { success: false, error: { message: errorMessage } };
    }
  }
}
