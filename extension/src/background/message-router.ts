/**
 * ShudhVaani - Message Router
 * Routes messages between extension components
 */

import type {
  CaptureStatus,
  DetectionResult,
  FilterStatistics,
  Message,
  MessageResponse,
  TabState,
  UserSettings,
} from '@/shared/types';
import { ErrorCode, MessageType } from '@/shared/types';
import { logger } from '@/shared/utils/logger';
import type { StateManager } from './state-manager';
import type { TabManager } from './tab-manager';
import type { OffscreenManager } from './offscreen-manager';
import type { BadgeManager } from './badge-manager';

const log = logger.child('MessageRouter');

/**
 * Message handler type
 */
type MessageHandler<T, R> = (
  payload: T,
  sender: chrome.runtime.MessageSender
) => Promise<R> | R;

/**
 * Message Router class
 */
export class MessageRouter {
  private stateManager: StateManager;
  private tabManager: TabManager;
  private offscreenManager: OffscreenManager;
  private badgeManager: BadgeManager | null;
  private handlers: Map<MessageType, MessageHandler<unknown, unknown>>;

  constructor(
    stateManager: StateManager,
    tabManager: TabManager,
    offscreenManager: OffscreenManager,
    badgeManager?: BadgeManager
  ) {
    this.stateManager = stateManager;
    this.tabManager = tabManager;
    this.offscreenManager = offscreenManager;
    this.badgeManager = badgeManager ?? null;
    this.handlers = new Map();

    this.registerHandlers();
  }

  /**
   * Initialize the message router
   */
  initialize(): void {
    chrome.runtime.onMessage.addListener(
      (
        message: Message,
        sender: chrome.runtime.MessageSender,
        sendResponse: (response: MessageResponse) => void
      ) => {
        this.handleMessage(message, sender)
          .then(sendResponse)
          .catch((error) => {
            log.error('Message handler error', { type: message.type, error });
            sendResponse({
              success: false,
              error: {
                code: ErrorCode.UNKNOWN_ERROR,
                message: error instanceof Error ? error.message : 'Unknown error',
              },
            });
          });

        // Return true to indicate async response
        return true;
      }
    );

    log.info('Message router initialized');
  }

  /**
   * Register all message handlers
   */
  private registerHandlers(): void {
    // Content Script → Background
    this.handlers.set(MessageType.GET_STATUS, () => this.handleGetStatus());
    this.handlers.set(MessageType.GET_TAB_STATE, (_, sender) =>
      this.handleGetTabState(sender)
    );
    this.handlers.set(MessageType.REQUEST_ACTIVATION, (payload, sender) =>
      this.handleRequestActivation(payload as { mediaType: string; url: string }, sender)
    );
    this.handlers.set(MessageType.REQUEST_DEACTIVATION, (_, sender) =>
      this.handleRequestDeactivation(sender)
    );
    this.handlers.set(MessageType.AUDIO_DETECTED, (payload, sender) =>
      this.handleAudioDetected(payload as { hasAudio: boolean }, sender)
    );
    this.handlers.set(MessageType.REPORT_ERROR, (payload) =>
      this.handleReportError(payload as { error: string })
    );

    // Popup/Options ↔ Background
    this.handlers.set(MessageType.GET_SETTINGS, () => this.handleGetSettings());
    this.handlers.set(MessageType.UPDATE_SETTINGS, (payload) =>
      this.handleUpdateSettings(payload as Partial<UserSettings>)
    );
    this.handlers.set(MessageType.GET_STATISTICS, () => this.handleGetStatistics());
    this.handlers.set(MessageType.RESET_STATISTICS, () => this.handleResetStatistics());
    this.handlers.set(MessageType.TOGGLE_ENABLED, () => this.handleToggleEnabled());

    // Offscreen → Background
    this.handlers.set(MessageType.DETECTION_RESULT, (payload, sender) =>
      this.handleDetectionResult(payload as { result: DetectionResult; tabId: number; timestamp: number }, sender)
    );
    this.handlers.set(MessageType.MODEL_LOADED, (payload) =>
      this.handleModelLoaded(payload as { modelId: string })
    );
    this.handlers.set(MessageType.MODEL_ERROR, (payload) =>
      this.handleModelError(payload as { modelId: string; error: string })
    );

    // Offscreen → Background (Capture events)
    this.handlers.set(MessageType.CAPTURE_STARTED, (payload) =>
      this.handleCaptureStarted(payload as { tabId: number })
    );
    this.handlers.set(MessageType.CAPTURE_STOPPED, (payload) =>
      this.handleCaptureStopped(payload as { tabId: number | null })
    );
    this.handlers.set(MessageType.CAPTURE_ERROR, (payload) =>
      this.handleCaptureError(payload as { tabId: number; error: string })
    );
    this.handlers.set(MessageType.CAPTURE_STATE_CHANGED, (payload) =>
      this.handleCaptureStateChanged(payload as { state: string; tabId: number | null; error?: string })
    );
  }

  /**
   * Handle incoming message
   */
  private async handleMessage(
    message: Message,
    sender: chrome.runtime.MessageSender
  ): Promise<MessageResponse> {
    const handler = this.handlers.get(message.type);

    if (!handler) {
      log.warn('Unknown message type', { type: message.type });
      return {
        success: false,
        error: {
          code: ErrorCode.UNKNOWN_ERROR,
          message: `Unknown message type: ${message.type}`,
        },
      };
    }

    try {
      log.debug('Handling message', { type: message.type, tabId: sender.tab?.id });
      const result = await handler(message.payload, sender);
      return { success: true, data: result };
    } catch (error) {
      log.error('Handler error', { type: message.type, error });
      return {
        success: false,
        error: {
          code: ErrorCode.UNKNOWN_ERROR,
          message: error instanceof Error ? error.message : 'Handler error',
        },
      };
    }
  }

  // =========================================================================
  // Content Script Handlers
  // =========================================================================

  private handleGetStatus(): { isInitialized: boolean; globalEnabled: boolean; modelsLoaded: string[] } {
    const state = this.stateManager.getState();
    return {
      isInitialized: state.isInitialized,
      globalEnabled: state.globalEnabled,
      modelsLoaded: state.modelsLoaded,
    };
  }

  private handleGetTabState(sender: chrome.runtime.MessageSender): TabState | null {
    const tabId = sender.tab?.id;
    if (!tabId) {return null;}
    return this.stateManager.getTabState(tabId) ?? null;
  }

  private async handleRequestActivation(
    payload: { mediaType: string; url: string },
    sender: chrome.runtime.MessageSender
  ): Promise<{ activated: boolean }> {
    const tabId = sender.tab?.id;
    if (!tabId) {
      return { activated: false };
    }

    const settings = this.stateManager.getSettings();
    if (!settings.enabled) {
      return { activated: false };
    }

    // Activate the tab
    await this.tabManager.activateTab(tabId, payload.url);

    // Ensure offscreen document is ready
    await this.offscreenManager.ensureCreated();

    return { activated: true };
  }

  private handleRequestDeactivation(
    sender: chrome.runtime.MessageSender
  ): { deactivated: boolean } {
    const tabId = sender.tab?.id;
    if (!tabId) {
      return { deactivated: false };
    }

    this.tabManager.deactivateTab(tabId);
    return { deactivated: true };
  }

  private handleAudioDetected(
    payload: { hasAudio: boolean },
    sender: chrome.runtime.MessageSender
  ): void {
    const tabId = sender.tab?.id;
    if (!tabId) {return;}

    const currentState = this.stateManager.getTabState(tabId);
    if (currentState) {
      this.stateManager.setTabState(tabId, {
        ...currentState,
        hasAudio: payload.hasAudio,
        lastActivity: Date.now(),
      });
    }
  }

  private handleReportError(payload: { error: string }): void {
    log.error('Error reported from content script', { error: payload.error });
  }

  // =========================================================================
  // Settings Handlers
  // =========================================================================

  private handleGetSettings(): UserSettings {
    return this.stateManager.getSettings();
  }

  private async handleUpdateSettings(
    updates: Partial<UserSettings>
  ): Promise<UserSettings> {
    await this.stateManager.updateSettings(updates);
    return this.stateManager.getSettings();
  }

  private handleGetStatistics(): FilterStatistics {
    return this.stateManager.getStatistics();
  }

  private async handleResetStatistics(): Promise<FilterStatistics> {
    await this.stateManager.resetStatistics();

    // Reset badge counter when statistics are reset
    if (this.badgeManager) {
      this.badgeManager.resetSession();
      await this.badgeManager.clear();
    }

    return this.stateManager.getStatistics();
  }

  private async handleToggleEnabled(): Promise<{ enabled: boolean }> {
    const settings = this.stateManager.getSettings();
    const newEnabled = !settings.enabled;
    await this.stateManager.updateSettings({ enabled: newEnabled });

    // Update badge to reflect enabled/disabled state
    if (this.badgeManager) {
      if (newEnabled) {
        await this.badgeManager.setStatus('active');
      } else {
        await this.badgeManager.clear();
      }
    }

    return { enabled: newEnabled };
  }

  // =========================================================================
  // Offscreen Handlers
  // =========================================================================

  private async handleDetectionResult(
    payload: { result: DetectionResult; tabId: number; timestamp: number },
    _sender: chrome.runtime.MessageSender
  ): Promise<void> {
    log.debug('Detection result received', { tabId: payload.tabId, detected: payload.result.detected });

    if (!payload.result.detected || payload.result.segments.length === 0) {
      return;
    }

    // Update statistics
    this.stateManager.incrementStatistics('totalDetections', 1);

    // Send filter commands to content script for each detected segment
    for (const segment of payload.result.segments) {
      const duration = segment.endTime - segment.startTime;

      // Update category statistics
      this.stateManager.incrementCategoryStatistic(segment.category, 1);
      this.stateManager.incrementStatistics('totalFiltered', 1);

      // Update extension badge with filter count
      if (this.badgeManager) {
        await this.badgeManager.incrementCount(1, payload.tabId);
        // Show brief filter action indicator
        await this.badgeManager.showFilterAction(segment.category, payload.tabId);
      }

      // Send filter action to content script
      const filterMessage: Message = {
        type: MessageType.APPLY_FILTER,
        payload: {
          action: segment.action,
          duration,
          category: segment.category,
          confidence: segment.confidence,
        },
        timestamp: Date.now(),
      };

      try {
        await this.sendToTab(payload.tabId, filterMessage);
        log.info('Filter applied', {
          tabId: payload.tabId,
          action: segment.action,
          category: segment.category,
          duration,
        });
      } catch (error) {
        log.error('Failed to apply filter', { tabId: payload.tabId, error });
      }
    }
  }

  private handleModelLoaded(payload: { modelId: string }): void {
    const currentModels = this.stateManager.getState().modelsLoaded;
    if (!currentModels.includes(payload.modelId)) {
      this.stateManager.setModelsLoaded([...currentModels, payload.modelId]);
    }
    log.info('Model loaded', { modelId: payload.modelId });
  }

  private handleModelError(payload: { modelId: string; error: string }): void {
    log.error('Model error', payload);
  }

  // =========================================================================
  // Capture Event Handlers
  // =========================================================================

  private handleCaptureStarted(payload: { tabId: number }): void {
    log.info('Capture started', { tabId: payload.tabId });

    const tabState = this.stateManager.getTabState(payload.tabId);
    if (tabState) {
      this.stateManager.setTabState(payload.tabId, {
        ...tabState,
        status: 'active',
        lastActivity: Date.now(),
      });
    }
  }

  private handleCaptureStopped(payload: { tabId: number | null }): void {
    log.info('Capture stopped', { tabId: payload.tabId });

    if (payload.tabId) {
      const tabState = this.stateManager.getTabState(payload.tabId);
      if (tabState) {
        this.stateManager.setTabState(payload.tabId, {
          ...tabState,
          status: 'inactive',
          lastActivity: Date.now(),
        });
      }
    }
  }

  private handleCaptureError(payload: { tabId: number; error: string }): void {
    log.error('Capture error', payload);

    const tabState = this.stateManager.getTabState(payload.tabId);
    if (tabState) {
      this.stateManager.setTabState(payload.tabId, {
        ...tabState,
        status: 'error',
        error: payload.error,
        lastActivity: Date.now(),
      });
    }

    // Notify content script of error
    this.sendToTab(payload.tabId, {
      type: MessageType.UPDATE_STATUS,
      payload: { status: 'error', error: payload.error },
      timestamp: Date.now(),
    }).catch((error) => {
      log.error('Failed to notify tab of capture error', { tabId: payload.tabId, error });
    });
  }

  private handleCaptureStateChanged(payload: { state: string; tabId: number | null; error?: string }): void {
    log.debug('Capture state changed', payload);

    if (payload.tabId) {
      const tabState = this.stateManager.getTabState(payload.tabId);
      if (tabState) {
        const status = payload.state === 'active' ? 'active' as const
          : payload.state === 'paused' ? 'inactive' as const
          : payload.state === 'error' ? 'error' as const
          : 'inactive' as const;

        const baseState: TabState = {
          ...tabState,
          status,
          lastActivity: Date.now(),
        };

        // Handle optional error (exactOptionalPropertyTypes)
        if (payload.error !== undefined) {
          this.stateManager.setTabState(payload.tabId, { ...baseState, error: payload.error });
        } else {
          this.stateManager.setTabState(payload.tabId, baseState);
        }
      }
    }
  }

  // =========================================================================
  // Utility Methods
  // =========================================================================

  /**
   * Send message to a specific tab
   */
  async sendToTab<T>(tabId: number, message: Message<T>): Promise<MessageResponse> {
    try {
      return await chrome.tabs.sendMessage(tabId, message);
    } catch (error) {
      log.error('Failed to send message to tab', { tabId, error });
      throw error;
    }
  }

  /**
   * Send message to offscreen document
   */
  async sendToOffscreen<T>(message: Message<T>): Promise<MessageResponse> {
    try {
      await this.offscreenManager.ensureCreated();
      return await chrome.runtime.sendMessage(message);
    } catch (error) {
      log.error('Failed to send message to offscreen', { error });
      throw error;
    }
  }

  /**
   * Broadcast message to all active tabs
   */
  async broadcastToTabs<T>(message: Message<T>): Promise<void> {
    const state = this.stateManager.getState();
    const promises: Promise<unknown>[] = [];

    for (const [tabId] of state.activeTabs) {
      promises.push(
        this.sendToTab(tabId, message).catch((error) => {
          log.warn('Failed to broadcast to tab', { tabId, error });
        })
      );
    }

    await Promise.all(promises);
  }

  // =========================================================================
  // Capture Control Methods
  // =========================================================================

  /**
   * Start audio capture for a tab
   */
  async startCapture(tabId: number): Promise<boolean> {
    try {
      log.info('Starting capture for tab', { tabId });

      // Ensure offscreen document is ready
      await this.offscreenManager.ensureCreated();

      // Request tabCapture permission and get stream ID
      const streamId = await this.getTabCaptureStreamId(tabId);

      if (!streamId) {
        log.error('Failed to get tab capture stream ID', { tabId });
        return false;
      }

      // Initialize pipeline in offscreen document
      const initResponse = await this.sendToOffscreen({
        type: MessageType.INITIALIZE_PIPELINE,
        payload: null,
        timestamp: Date.now(),
      });

      if (!initResponse.success) {
        log.error('Failed to initialize capture pipeline', { tabId });
        return false;
      }

      // Start capture in offscreen document
      const startResponse = await this.sendToOffscreen({
        type: MessageType.START_CAPTURE,
        payload: { streamId, tabId },
        timestamp: Date.now(),
      });

      return startResponse.success;
    } catch (error) {
      log.error('Failed to start capture', { tabId, error });
      return false;
    }
  }

  /**
   * Stop audio capture
   */
  async stopCapture(): Promise<boolean> {
    try {
      log.info('Stopping capture');

      const response = await this.sendToOffscreen({
        type: MessageType.STOP_CAPTURE,
        payload: null,
        timestamp: Date.now(),
      });

      return response.success;
    } catch (error) {
      log.error('Failed to stop capture', { error });
      return false;
    }
  }

  /**
   * Pause audio capture
   */
  async pauseCapture(): Promise<boolean> {
    try {
      const response = await this.sendToOffscreen({
        type: MessageType.PAUSE_CAPTURE,
        payload: null,
        timestamp: Date.now(),
      });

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
    try {
      const response = await this.sendToOffscreen({
        type: MessageType.RESUME_CAPTURE,
        payload: null,
        timestamp: Date.now(),
      });

      return response.success;
    } catch (error) {
      log.error('Failed to resume capture', { error });
      return false;
    }
  }

  /**
   * Get capture status
   */
  async getCaptureStatus(): Promise<CaptureStatus | null> {
    try {
      const response = await this.sendToOffscreen({
        type: MessageType.GET_CAPTURE_STATUS,
        payload: null,
        timestamp: Date.now(),
      });

      return response.success ? (response.data as CaptureStatus) : null;
    } catch (error) {
      log.error('Failed to get capture status', { error });
      return null;
    }
  }

  /**
   * Get tab capture stream ID using chrome.tabCapture API
   * This must be called from a user gesture context or have tabCapture permission
   */
  private async getTabCaptureStreamId(tabId: number): Promise<string | null> {
    try {
      // Request tab capture - this requires the tabCapture permission
      // and must be triggered by a user action
      return new Promise((resolve) => {
        chrome.tabCapture.getMediaStreamId(
          { targetTabId: tabId },
          (streamId) => {
            if (chrome.runtime.lastError) {
              log.error('Tab capture error', { error: chrome.runtime.lastError.message });
              resolve(null);
            } else {
              resolve(streamId);
            }
          }
        );
      });
    } catch (error) {
      log.error('Failed to get tab capture stream ID', { tabId, error });
      return null;
    }
  }
}
