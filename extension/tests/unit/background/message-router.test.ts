/**
 * ShudhVaani - Message Router Unit Tests
 *
 * Tests for the message routing implementation
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { MessageRouter } from '@/background/message-router';
import { MessageType, ErrorCode } from '@/shared/types';
import type { UserSettings, FilterStatistics, TabState, Message, DetectionResult } from '@/shared/types';
import { DEFAULT_SETTINGS } from '@/shared/constants';

// =============================================================================
// Mock Dependencies
// =============================================================================

const createMockStateManager = () => ({
  getState: vi.fn(() => ({
    isInitialized: true,
    globalEnabled: true,
    modelsLoaded: ['whisper-tiny'],
    activeTabs: new Map<number, TabState>(),
  })),
  getSettings: vi.fn(() => ({ ...DEFAULT_SETTINGS })),
  getStatistics: vi.fn(() => ({
    totalDetections: 0,
    totalFiltered: 0,
    byCategory: {
      profanity: 0,
      casteism: 0,
      sexism: 0,
      communalism: 0,
      aggression: 0,
    },
    byLanguage: {
      en: 0,
      hi: 0,
      ta: 0,
      te: 0,
      bn: 0,
      mr: 0,
      gu: 0,
      kn: 0,
      ml: 0,
      pa: 0,
    },
    audioProcessedMs: 0,
    sessionStart: Date.now(),
    lastUpdated: Date.now(),
  })),
  getTabState: vi.fn((tabId: number) => undefined as TabState | undefined),
  setTabState: vi.fn(),
  updateSettings: vi.fn(() => Promise.resolve()),
  resetStatistics: vi.fn(() => Promise.resolve()),
  incrementStatistics: vi.fn(),
  incrementCategoryStatistic: vi.fn(),
  setModelsLoaded: vi.fn(),
});

const createMockTabManager = () => ({
  activateTab: vi.fn(() => Promise.resolve()),
  deactivateTab: vi.fn(),
  isTabActive: vi.fn(() => false),
  getActiveTabIds: vi.fn(() => []),
});

const createMockOffscreenManager = () => ({
  ensureCreated: vi.fn(() => Promise.resolve()),
  close: vi.fn(() => Promise.resolve()),
  isCreated: vi.fn(() => false),
});

const createMockBadgeManager = () => ({
  setStatus: vi.fn(() => Promise.resolve()),
  clear: vi.fn(() => Promise.resolve()),
  incrementCount: vi.fn(() => Promise.resolve()),
  showFilterAction: vi.fn(() => Promise.resolve()),
  resetSession: vi.fn(),
});

// =============================================================================
// Test Setup
// =============================================================================

describe('MessageRouter', () => {
  let messageRouter: MessageRouter;
  let mockStateManager: ReturnType<typeof createMockStateManager>;
  let mockTabManager: ReturnType<typeof createMockTabManager>;
  let mockOffscreenManager: ReturnType<typeof createMockOffscreenManager>;
  let mockBadgeManager: ReturnType<typeof createMockBadgeManager>;

  beforeEach(() => {
    vi.clearAllMocks();

    mockStateManager = createMockStateManager();
    mockTabManager = createMockTabManager();
    mockOffscreenManager = createMockOffscreenManager();
    mockBadgeManager = createMockBadgeManager();

    messageRouter = new MessageRouter(
      mockStateManager as unknown as Parameters<typeof MessageRouter['prototype']['constructor']>[0],
      mockTabManager as unknown as Parameters<typeof MessageRouter['prototype']['constructor']>[1],
      mockOffscreenManager as unknown as Parameters<typeof MessageRouter['prototype']['constructor']>[2],
      mockBadgeManager as unknown as Parameters<typeof MessageRouter['prototype']['constructor']>[3]
    );
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  // ---------------------------------------------------------------------------
  // Initialization Tests
  // ---------------------------------------------------------------------------

  describe('initialization', () => {
    it('should create a new instance', () => {
      expect(messageRouter).toBeInstanceOf(MessageRouter);
    });

    it('should create instance without badge manager', () => {
      const routerWithoutBadge = new MessageRouter(
        mockStateManager as unknown as Parameters<typeof MessageRouter['prototype']['constructor']>[0],
        mockTabManager as unknown as Parameters<typeof MessageRouter['prototype']['constructor']>[1],
        mockOffscreenManager as unknown as Parameters<typeof MessageRouter['prototype']['constructor']>[2]
      );
      expect(routerWithoutBadge).toBeInstanceOf(MessageRouter);
    });

    it('should register message listener on initialize', () => {
      messageRouter.initialize();
      expect(chrome.runtime.onMessage.addListener).toHaveBeenCalledTimes(1);
    });
  });

  // ---------------------------------------------------------------------------
  // Status Handler Tests
  // ---------------------------------------------------------------------------

  describe('GET_STATUS handler', () => {
    it('should return current extension status', async () => {
      messageRouter.initialize();

      const message: Message = {
        type: MessageType.GET_STATUS,
        payload: null,
        timestamp: Date.now(),
      };

      const sender = { tab: { id: 1 } };
      let responseCallback: (response: unknown) => void = () => {};

      // Get the listener that was registered
      const listenerCall = vi.mocked(chrome.runtime.onMessage.addListener).mock.calls[0];
      const listener = listenerCall[0] as (
        message: Message,
        sender: chrome.runtime.MessageSender,
        sendResponse: (response: unknown) => void
      ) => boolean;

      // Call the listener and capture the response
      const responsePromise = new Promise((resolve) => {
        responseCallback = resolve;
      });

      listener(message, sender as chrome.runtime.MessageSender, responseCallback);

      const response = await responsePromise;
      expect(response).toEqual({
        success: true,
        data: {
          isInitialized: true,
          globalEnabled: true,
          modelsLoaded: ['whisper-tiny'],
        },
      });
    });
  });

  // ---------------------------------------------------------------------------
  // Settings Handler Tests
  // ---------------------------------------------------------------------------

  describe('GET_SETTINGS handler', () => {
    it('should return current settings', async () => {
      messageRouter.initialize();

      const message: Message = {
        type: MessageType.GET_SETTINGS,
        payload: null,
        timestamp: Date.now(),
      };

      const sender = {};
      let responseCallback: (response: unknown) => void = () => {};

      const listenerCall = vi.mocked(chrome.runtime.onMessage.addListener).mock.calls[0];
      const listener = listenerCall[0] as (
        message: Message,
        sender: chrome.runtime.MessageSender,
        sendResponse: (response: unknown) => void
      ) => boolean;

      const responsePromise = new Promise((resolve) => {
        responseCallback = resolve;
      });

      listener(message, sender as chrome.runtime.MessageSender, responseCallback);

      const response = await responsePromise;
      expect(response).toEqual({
        success: true,
        data: expect.objectContaining({
          enabled: true,
          filterMode: 'moderate',
        }),
      });
    });
  });

  describe('UPDATE_SETTINGS handler', () => {
    it('should update settings', async () => {
      messageRouter.initialize();

      const newSettings: Partial<UserSettings> = {
        enabled: false,
        filterMode: 'strict',
      };

      const message: Message = {
        type: MessageType.UPDATE_SETTINGS,
        payload: newSettings,
        timestamp: Date.now(),
      };

      const sender = {};
      let responseCallback: (response: unknown) => void = () => {};

      const listenerCall = vi.mocked(chrome.runtime.onMessage.addListener).mock.calls[0];
      const listener = listenerCall[0] as (
        message: Message,
        sender: chrome.runtime.MessageSender,
        sendResponse: (response: unknown) => void
      ) => boolean;

      const responsePromise = new Promise((resolve) => {
        responseCallback = resolve;
      });

      listener(message, sender as chrome.runtime.MessageSender, responseCallback);

      await responsePromise;
      expect(mockStateManager.updateSettings).toHaveBeenCalledWith(newSettings);
    });
  });

  // ---------------------------------------------------------------------------
  // Statistics Handler Tests
  // ---------------------------------------------------------------------------

  describe('GET_STATISTICS handler', () => {
    it('should return current statistics', async () => {
      messageRouter.initialize();

      const message: Message = {
        type: MessageType.GET_STATISTICS,
        payload: null,
        timestamp: Date.now(),
      };

      const sender = {};
      let responseCallback: (response: unknown) => void = () => {};

      const listenerCall = vi.mocked(chrome.runtime.onMessage.addListener).mock.calls[0];
      const listener = listenerCall[0] as (
        message: Message,
        sender: chrome.runtime.MessageSender,
        sendResponse: (response: unknown) => void
      ) => boolean;

      const responsePromise = new Promise((resolve) => {
        responseCallback = resolve;
      });

      listener(message, sender as chrome.runtime.MessageSender, responseCallback);

      const response = await responsePromise;
      expect(response).toEqual({
        success: true,
        data: expect.objectContaining({
          totalDetections: 0,
          totalFiltered: 0,
        }),
      });
    });
  });

  describe('RESET_STATISTICS handler', () => {
    it('should reset statistics and badge', async () => {
      messageRouter.initialize();

      const message: Message = {
        type: MessageType.RESET_STATISTICS,
        payload: null,
        timestamp: Date.now(),
      };

      const sender = {};
      let responseCallback: (response: unknown) => void = () => {};

      const listenerCall = vi.mocked(chrome.runtime.onMessage.addListener).mock.calls[0];
      const listener = listenerCall[0] as (
        message: Message,
        sender: chrome.runtime.MessageSender,
        sendResponse: (response: unknown) => void
      ) => boolean;

      const responsePromise = new Promise((resolve) => {
        responseCallback = resolve;
      });

      listener(message, sender as chrome.runtime.MessageSender, responseCallback);

      await responsePromise;
      expect(mockStateManager.resetStatistics).toHaveBeenCalled();
      expect(mockBadgeManager.resetSession).toHaveBeenCalled();
      expect(mockBadgeManager.clear).toHaveBeenCalled();
    });
  });

  // ---------------------------------------------------------------------------
  // Toggle Enabled Handler Tests
  // ---------------------------------------------------------------------------

  describe('TOGGLE_ENABLED handler', () => {
    it('should toggle enabled state from true to false', async () => {
      messageRouter.initialize();

      const message: Message = {
        type: MessageType.TOGGLE_ENABLED,
        payload: null,
        timestamp: Date.now(),
      };

      const sender = {};
      let responseCallback: (response: unknown) => void = () => {};

      const listenerCall = vi.mocked(chrome.runtime.onMessage.addListener).mock.calls[0];
      const listener = listenerCall[0] as (
        message: Message,
        sender: chrome.runtime.MessageSender,
        sendResponse: (response: unknown) => void
      ) => boolean;

      const responsePromise = new Promise((resolve) => {
        responseCallback = resolve;
      });

      listener(message, sender as chrome.runtime.MessageSender, responseCallback);

      const response = await responsePromise;
      expect(mockStateManager.updateSettings).toHaveBeenCalledWith({ enabled: false });
      expect(response).toEqual({
        success: true,
        data: { enabled: false },
      });
    });

    it('should update badge when toggling', async () => {
      mockStateManager.getSettings.mockReturnValue({ ...DEFAULT_SETTINGS, enabled: false });

      messageRouter.initialize();

      const message: Message = {
        type: MessageType.TOGGLE_ENABLED,
        payload: null,
        timestamp: Date.now(),
      };

      const sender = {};
      let responseCallback: (response: unknown) => void = () => {};

      const listenerCall = vi.mocked(chrome.runtime.onMessage.addListener).mock.calls[0];
      const listener = listenerCall[0] as (
        message: Message,
        sender: chrome.runtime.MessageSender,
        sendResponse: (response: unknown) => void
      ) => boolean;

      const responsePromise = new Promise((resolve) => {
        responseCallback = resolve;
      });

      listener(message, sender as chrome.runtime.MessageSender, responseCallback);

      await responsePromise;
      expect(mockBadgeManager.setStatus).toHaveBeenCalledWith('active');
    });
  });

  // ---------------------------------------------------------------------------
  // Tab State Handler Tests
  // ---------------------------------------------------------------------------

  describe('GET_TAB_STATE handler', () => {
    it('should return tab state for valid tab', async () => {
      const tabState: TabState = {
        tabId: 1,
        url: 'https://youtube.com',
        status: 'active',
        isEnabled: true,
        hasAudio: true,
        lastActivity: Date.now(),
      };

      mockStateManager.getTabState.mockReturnValue(tabState);
      messageRouter.initialize();

      const message: Message = {
        type: MessageType.GET_TAB_STATE,
        payload: null,
        timestamp: Date.now(),
      };

      const sender = { tab: { id: 1 } };
      let responseCallback: (response: unknown) => void = () => {};

      const listenerCall = vi.mocked(chrome.runtime.onMessage.addListener).mock.calls[0];
      const listener = listenerCall[0] as (
        message: Message,
        sender: chrome.runtime.MessageSender,
        sendResponse: (response: unknown) => void
      ) => boolean;

      const responsePromise = new Promise((resolve) => {
        responseCallback = resolve;
      });

      listener(message, sender as chrome.runtime.MessageSender, responseCallback);

      const response = await responsePromise;
      expect(response).toEqual({
        success: true,
        data: tabState,
      });
    });

    it('should return null for tab without id', async () => {
      messageRouter.initialize();

      const message: Message = {
        type: MessageType.GET_TAB_STATE,
        payload: null,
        timestamp: Date.now(),
      };

      const sender = {}; // No tab
      let responseCallback: (response: unknown) => void = () => {};

      const listenerCall = vi.mocked(chrome.runtime.onMessage.addListener).mock.calls[0];
      const listener = listenerCall[0] as (
        message: Message,
        sender: chrome.runtime.MessageSender,
        sendResponse: (response: unknown) => void
      ) => boolean;

      const responsePromise = new Promise((resolve) => {
        responseCallback = resolve;
      });

      listener(message, sender as chrome.runtime.MessageSender, responseCallback);

      const response = await responsePromise;
      expect(response).toEqual({
        success: true,
        data: null,
      });
    });
  });

  // ---------------------------------------------------------------------------
  // Activation Handler Tests
  // ---------------------------------------------------------------------------

  describe('REQUEST_ACTIVATION handler', () => {
    it('should activate tab when enabled', async () => {
      messageRouter.initialize();

      const message: Message = {
        type: MessageType.REQUEST_ACTIVATION,
        payload: { mediaType: 'video', url: 'https://youtube.com/watch?v=123' },
        timestamp: Date.now(),
      };

      const sender = { tab: { id: 1 } };
      let responseCallback: (response: unknown) => void = () => {};

      const listenerCall = vi.mocked(chrome.runtime.onMessage.addListener).mock.calls[0];
      const listener = listenerCall[0] as (
        message: Message,
        sender: chrome.runtime.MessageSender,
        sendResponse: (response: unknown) => void
      ) => boolean;

      const responsePromise = new Promise((resolve) => {
        responseCallback = resolve;
      });

      listener(message, sender as chrome.runtime.MessageSender, responseCallback);

      const response = await responsePromise;
      expect(mockTabManager.activateTab).toHaveBeenCalledWith(1, 'https://youtube.com/watch?v=123');
      expect(mockOffscreenManager.ensureCreated).toHaveBeenCalled();
      expect(response).toEqual({
        success: true,
        data: { activated: true },
      });
    });

    it('should not activate when disabled', async () => {
      mockStateManager.getSettings.mockReturnValue({ ...DEFAULT_SETTINGS, enabled: false });
      messageRouter.initialize();

      const message: Message = {
        type: MessageType.REQUEST_ACTIVATION,
        payload: { mediaType: 'video', url: 'https://youtube.com/watch?v=123' },
        timestamp: Date.now(),
      };

      const sender = { tab: { id: 1 } };
      let responseCallback: (response: unknown) => void = () => {};

      const listenerCall = vi.mocked(chrome.runtime.onMessage.addListener).mock.calls[0];
      const listener = listenerCall[0] as (
        message: Message,
        sender: chrome.runtime.MessageSender,
        sendResponse: (response: unknown) => void
      ) => boolean;

      const responsePromise = new Promise((resolve) => {
        responseCallback = resolve;
      });

      listener(message, sender as chrome.runtime.MessageSender, responseCallback);

      const response = await responsePromise;
      expect(mockTabManager.activateTab).not.toHaveBeenCalled();
      expect(response).toEqual({
        success: true,
        data: { activated: false },
      });
    });

    it('should not activate without tab id', async () => {
      messageRouter.initialize();

      const message: Message = {
        type: MessageType.REQUEST_ACTIVATION,
        payload: { mediaType: 'video', url: 'https://youtube.com/watch?v=123' },
        timestamp: Date.now(),
      };

      const sender = {}; // No tab
      let responseCallback: (response: unknown) => void = () => {};

      const listenerCall = vi.mocked(chrome.runtime.onMessage.addListener).mock.calls[0];
      const listener = listenerCall[0] as (
        message: Message,
        sender: chrome.runtime.MessageSender,
        sendResponse: (response: unknown) => void
      ) => boolean;

      const responsePromise = new Promise((resolve) => {
        responseCallback = resolve;
      });

      listener(message, sender as chrome.runtime.MessageSender, responseCallback);

      const response = await responsePromise;
      expect(response).toEqual({
        success: true,
        data: { activated: false },
      });
    });
  });

  describe('REQUEST_DEACTIVATION handler', () => {
    it('should deactivate tab', async () => {
      messageRouter.initialize();

      const message: Message = {
        type: MessageType.REQUEST_DEACTIVATION,
        payload: null,
        timestamp: Date.now(),
      };

      const sender = { tab: { id: 1 } };
      let responseCallback: (response: unknown) => void = () => {};

      const listenerCall = vi.mocked(chrome.runtime.onMessage.addListener).mock.calls[0];
      const listener = listenerCall[0] as (
        message: Message,
        sender: chrome.runtime.MessageSender,
        sendResponse: (response: unknown) => void
      ) => boolean;

      const responsePromise = new Promise((resolve) => {
        responseCallback = resolve;
      });

      listener(message, sender as chrome.runtime.MessageSender, responseCallback);

      const response = await responsePromise;
      expect(mockTabManager.deactivateTab).toHaveBeenCalledWith(1);
      expect(response).toEqual({
        success: true,
        data: { deactivated: true },
      });
    });
  });

  // ---------------------------------------------------------------------------
  // Audio Detection Handler Tests
  // ---------------------------------------------------------------------------

  describe('AUDIO_DETECTED handler', () => {
    it('should update tab state when audio is detected', async () => {
      const tabState: TabState = {
        tabId: 1,
        url: 'https://youtube.com',
        status: 'active',
        isEnabled: true,
        hasAudio: false,
        lastActivity: Date.now(),
      };

      mockStateManager.getTabState.mockReturnValue(tabState);
      messageRouter.initialize();

      const message: Message = {
        type: MessageType.AUDIO_DETECTED,
        payload: { hasAudio: true },
        timestamp: Date.now(),
      };

      const sender = { tab: { id: 1 } };
      let responseCallback: (response: unknown) => void = () => {};

      const listenerCall = vi.mocked(chrome.runtime.onMessage.addListener).mock.calls[0];
      const listener = listenerCall[0] as (
        message: Message,
        sender: chrome.runtime.MessageSender,
        sendResponse: (response: unknown) => void
      ) => boolean;

      const responsePromise = new Promise((resolve) => {
        responseCallback = resolve;
      });

      listener(message, sender as chrome.runtime.MessageSender, responseCallback);

      await responsePromise;
      expect(mockStateManager.setTabState).toHaveBeenCalledWith(
        1,
        expect.objectContaining({ hasAudio: true })
      );
    });
  });

  // ---------------------------------------------------------------------------
  // Model Handler Tests
  // ---------------------------------------------------------------------------

  describe('MODEL_LOADED handler', () => {
    it('should add model to loaded models', async () => {
      messageRouter.initialize();

      const message: Message = {
        type: MessageType.MODEL_LOADED,
        payload: { modelId: 'indic-bert' },
        timestamp: Date.now(),
      };

      const sender = {};
      let responseCallback: (response: unknown) => void = () => {};

      const listenerCall = vi.mocked(chrome.runtime.onMessage.addListener).mock.calls[0];
      const listener = listenerCall[0] as (
        message: Message,
        sender: chrome.runtime.MessageSender,
        sendResponse: (response: unknown) => void
      ) => boolean;

      const responsePromise = new Promise((resolve) => {
        responseCallback = resolve;
      });

      listener(message, sender as chrome.runtime.MessageSender, responseCallback);

      await responsePromise;
      expect(mockStateManager.setModelsLoaded).toHaveBeenCalledWith(['whisper-tiny', 'indic-bert']);
    });

    it('should not duplicate existing model', async () => {
      messageRouter.initialize();

      const message: Message = {
        type: MessageType.MODEL_LOADED,
        payload: { modelId: 'whisper-tiny' }, // Already in loaded models
        timestamp: Date.now(),
      };

      const sender = {};
      let responseCallback: (response: unknown) => void = () => {};

      const listenerCall = vi.mocked(chrome.runtime.onMessage.addListener).mock.calls[0];
      const listener = listenerCall[0] as (
        message: Message,
        sender: chrome.runtime.MessageSender,
        sendResponse: (response: unknown) => void
      ) => boolean;

      const responsePromise = new Promise((resolve) => {
        responseCallback = resolve;
      });

      listener(message, sender as chrome.runtime.MessageSender, responseCallback);

      await responsePromise;
      expect(mockStateManager.setModelsLoaded).not.toHaveBeenCalled();
    });
  });

  // ---------------------------------------------------------------------------
  // Capture Handler Tests
  // ---------------------------------------------------------------------------

  describe('CAPTURE_STARTED handler', () => {
    it('should update tab state to active', async () => {
      const tabState: TabState = {
        tabId: 1,
        url: 'https://youtube.com',
        status: 'inactive',
        isEnabled: true,
        hasAudio: true,
        lastActivity: Date.now(),
      };

      mockStateManager.getTabState.mockReturnValue(tabState);
      messageRouter.initialize();

      const message: Message = {
        type: MessageType.CAPTURE_STARTED,
        payload: { tabId: 1 },
        timestamp: Date.now(),
      };

      const sender = {};
      let responseCallback: (response: unknown) => void = () => {};

      const listenerCall = vi.mocked(chrome.runtime.onMessage.addListener).mock.calls[0];
      const listener = listenerCall[0] as (
        message: Message,
        sender: chrome.runtime.MessageSender,
        sendResponse: (response: unknown) => void
      ) => boolean;

      const responsePromise = new Promise((resolve) => {
        responseCallback = resolve;
      });

      listener(message, sender as chrome.runtime.MessageSender, responseCallback);

      await responsePromise;
      expect(mockStateManager.setTabState).toHaveBeenCalledWith(
        1,
        expect.objectContaining({ status: 'active' })
      );
    });
  });

  describe('CAPTURE_STOPPED handler', () => {
    it('should update tab state to inactive', async () => {
      const tabState: TabState = {
        tabId: 1,
        url: 'https://youtube.com',
        status: 'active',
        isEnabled: true,
        hasAudio: true,
        lastActivity: Date.now(),
      };

      mockStateManager.getTabState.mockReturnValue(tabState);
      messageRouter.initialize();

      const message: Message = {
        type: MessageType.CAPTURE_STOPPED,
        payload: { tabId: 1 },
        timestamp: Date.now(),
      };

      const sender = {};
      let responseCallback: (response: unknown) => void = () => {};

      const listenerCall = vi.mocked(chrome.runtime.onMessage.addListener).mock.calls[0];
      const listener = listenerCall[0] as (
        message: Message,
        sender: chrome.runtime.MessageSender,
        sendResponse: (response: unknown) => void
      ) => boolean;

      const responsePromise = new Promise((resolve) => {
        responseCallback = resolve;
      });

      listener(message, sender as chrome.runtime.MessageSender, responseCallback);

      await responsePromise;
      expect(mockStateManager.setTabState).toHaveBeenCalledWith(
        1,
        expect.objectContaining({ status: 'inactive' })
      );
    });
  });

  describe('CAPTURE_ERROR handler', () => {
    it('should update tab state to error', async () => {
      const tabState: TabState = {
        tabId: 1,
        url: 'https://youtube.com',
        status: 'active',
        isEnabled: true,
        hasAudio: true,
        lastActivity: Date.now(),
      };

      mockStateManager.getTabState.mockReturnValue(tabState);
      messageRouter.initialize();

      const message: Message = {
        type: MessageType.CAPTURE_ERROR,
        payload: { tabId: 1, error: 'Capture failed' },
        timestamp: Date.now(),
      };

      const sender = {};
      let responseCallback: (response: unknown) => void = () => {};

      const listenerCall = vi.mocked(chrome.runtime.onMessage.addListener).mock.calls[0];
      const listener = listenerCall[0] as (
        message: Message,
        sender: chrome.runtime.MessageSender,
        sendResponse: (response: unknown) => void
      ) => boolean;

      const responsePromise = new Promise((resolve) => {
        responseCallback = resolve;
      });

      listener(message, sender as chrome.runtime.MessageSender, responseCallback);

      await responsePromise;
      expect(mockStateManager.setTabState).toHaveBeenCalledWith(
        1,
        expect.objectContaining({ status: 'error', error: 'Capture failed' })
      );
    });
  });

  // ---------------------------------------------------------------------------
  // Detection Result Handler Tests
  // ---------------------------------------------------------------------------

  describe('DETECTION_RESULT handler', () => {
    it('should update statistics on detection', async () => {
      messageRouter.initialize();

      const detectionResult: DetectionResult = {
        detected: true,
        segments: [
          {
            startTime: 0,
            endTime: 1,
            category: 'profanity',
            confidence: 0.9,
            action: 'mute',
          },
        ],
        processingTime: 100,
        audioLength: 1000,
      };

      const message: Message = {
        type: MessageType.DETECTION_RESULT,
        payload: { result: detectionResult, tabId: 1, timestamp: Date.now() },
        timestamp: Date.now(),
      };

      const sender = {};
      let responseCallback: (response: unknown) => void = () => {};

      const listenerCall = vi.mocked(chrome.runtime.onMessage.addListener).mock.calls[0];
      const listener = listenerCall[0] as (
        message: Message,
        sender: chrome.runtime.MessageSender,
        sendResponse: (response: unknown) => void
      ) => boolean;

      const responsePromise = new Promise((resolve) => {
        responseCallback = resolve;
      });

      listener(message, sender as chrome.runtime.MessageSender, responseCallback);

      await responsePromise;
      expect(mockStateManager.incrementStatistics).toHaveBeenCalledWith('totalDetections', 1);
      expect(mockStateManager.incrementStatistics).toHaveBeenCalledWith('totalFiltered', 1);
      expect(mockStateManager.incrementCategoryStatistic).toHaveBeenCalledWith('profanity', 1);
    });

    it('should update badge on detection', async () => {
      messageRouter.initialize();

      const detectionResult: DetectionResult = {
        detected: true,
        segments: [
          {
            startTime: 0,
            endTime: 1,
            category: 'profanity',
            confidence: 0.9,
            action: 'mute',
          },
        ],
        processingTime: 100,
        audioLength: 1000,
      };

      const message: Message = {
        type: MessageType.DETECTION_RESULT,
        payload: { result: detectionResult, tabId: 1, timestamp: Date.now() },
        timestamp: Date.now(),
      };

      const sender = {};
      let responseCallback: (response: unknown) => void = () => {};

      const listenerCall = vi.mocked(chrome.runtime.onMessage.addListener).mock.calls[0];
      const listener = listenerCall[0] as (
        message: Message,
        sender: chrome.runtime.MessageSender,
        sendResponse: (response: unknown) => void
      ) => boolean;

      const responsePromise = new Promise((resolve) => {
        responseCallback = resolve;
      });

      listener(message, sender as chrome.runtime.MessageSender, responseCallback);

      await responsePromise;
      expect(mockBadgeManager.incrementCount).toHaveBeenCalledWith(1, 1);
      expect(mockBadgeManager.showFilterAction).toHaveBeenCalledWith('profanity', 1);
    });

    it('should not process empty detection', async () => {
      messageRouter.initialize();

      const detectionResult: DetectionResult = {
        detected: false,
        segments: [],
        processingTime: 100,
        audioLength: 1000,
      };

      const message: Message = {
        type: MessageType.DETECTION_RESULT,
        payload: { result: detectionResult, tabId: 1, timestamp: Date.now() },
        timestamp: Date.now(),
      };

      const sender = {};
      let responseCallback: (response: unknown) => void = () => {};

      const listenerCall = vi.mocked(chrome.runtime.onMessage.addListener).mock.calls[0];
      const listener = listenerCall[0] as (
        message: Message,
        sender: chrome.runtime.MessageSender,
        sendResponse: (response: unknown) => void
      ) => boolean;

      const responsePromise = new Promise((resolve) => {
        responseCallback = resolve;
      });

      listener(message, sender as chrome.runtime.MessageSender, responseCallback);

      await responsePromise;
      expect(mockStateManager.incrementStatistics).not.toHaveBeenCalled();
    });
  });

  // ---------------------------------------------------------------------------
  // Error Handling Tests
  // ---------------------------------------------------------------------------

  describe('error handling', () => {
    it('should return error for unknown message type', async () => {
      messageRouter.initialize();

      const message: Message = {
        type: 'UNKNOWN_TYPE' as MessageType,
        payload: null,
        timestamp: Date.now(),
      };

      const sender = {};
      let responseCallback: (response: unknown) => void = () => {};

      const listenerCall = vi.mocked(chrome.runtime.onMessage.addListener).mock.calls[0];
      const listener = listenerCall[0] as (
        message: Message,
        sender: chrome.runtime.MessageSender,
        sendResponse: (response: unknown) => void
      ) => boolean;

      const responsePromise = new Promise((resolve) => {
        responseCallback = resolve;
      });

      listener(message, sender as chrome.runtime.MessageSender, responseCallback);

      const response = await responsePromise;
      expect(response).toEqual({
        success: false,
        error: expect.objectContaining({
          code: ErrorCode.UNKNOWN_ERROR,
          message: expect.stringContaining('Unknown message type'),
        }),
      });
    });
  });

  // ---------------------------------------------------------------------------
  // Utility Method Tests
  // ---------------------------------------------------------------------------

  describe('sendToTab', () => {
    it('should send message to tab', async () => {
      const message: Message = {
        type: MessageType.UPDATE_STATUS,
        payload: { status: 'active' },
        timestamp: Date.now(),
      };

      await messageRouter.sendToTab(1, message);
      expect(chrome.tabs.sendMessage).toHaveBeenCalledWith(1, message);
    });
  });

  describe('broadcastToTabs', () => {
    it('should broadcast message to all active tabs', async () => {
      const activeTabs = new Map<number, TabState>([
        [1, { tabId: 1, url: 'https://youtube.com', status: 'active', isEnabled: true, hasAudio: true, lastActivity: Date.now() }],
        [2, { tabId: 2, url: 'https://netflix.com', status: 'active', isEnabled: true, hasAudio: true, lastActivity: Date.now() }],
      ]);

      mockStateManager.getState.mockReturnValue({
        isInitialized: true,
        globalEnabled: true,
        modelsLoaded: [],
        activeTabs,
      });

      const message: Message = {
        type: MessageType.UPDATE_STATUS,
        payload: { status: 'active' },
        timestamp: Date.now(),
      };

      await messageRouter.broadcastToTabs(message);
      expect(chrome.tabs.sendMessage).toHaveBeenCalledTimes(2);
    });
  });
});
