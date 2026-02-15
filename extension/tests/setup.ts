/**
 * Vitest Test Setup
 *
 * This file runs before each test file to:
 * - Setup global mocks
 * - Configure Chrome API mocks
 * - Setup DOM environment
 */

import { vi } from 'vitest';

// =============================================================================
// Chrome Extension API Mocks
// =============================================================================

/**
 * Mock Chrome Storage API
 */
const createStorageMock = () => {
  const storage: Record<string, unknown> = {};

  return {
    get: vi.fn((keys: string | string[] | null, callback?: (items: Record<string, unknown>) => void) => {
      const result: Record<string, unknown> = {};

      if (keys === null) {
        Object.assign(result, storage);
      } else if (typeof keys === 'string') {
        if (keys in storage) {
          result[keys] = storage[keys];
        }
      } else if (Array.isArray(keys)) {
        for (const key of keys) {
          if (key in storage) {
            result[key] = storage[key];
          }
        }
      }

      if (callback) {
        callback(result);
      }
      return Promise.resolve(result);
    }),

    set: vi.fn((items: Record<string, unknown>, callback?: () => void) => {
      Object.assign(storage, items);
      if (callback) {
        callback();
      }
      return Promise.resolve();
    }),

    remove: vi.fn((keys: string | string[], callback?: () => void) => {
      const keysArray = Array.isArray(keys) ? keys : [keys];
      for (const key of keysArray) {
        delete storage[key];
      }
      if (callback) {
        callback();
      }
      return Promise.resolve();
    }),

    clear: vi.fn((callback?: () => void) => {
      Object.keys(storage).forEach((key) => delete storage[key]);
      if (callback) {
        callback();
      }
      return Promise.resolve();
    }),

    // For testing purposes
    _getStorage: () => storage,
    _setStorage: (data: Record<string, unknown>) => {
      Object.keys(storage).forEach((key) => delete storage[key]);
      Object.assign(storage, data);
    },
  };
};

/**
 * Mock Chrome Runtime API
 */
const createRuntimeMock = () => {
  const listeners: Map<string, Set<(...args: unknown[]) => void>> = new Map();

  return {
    id: 'mock-extension-id',

    sendMessage: vi.fn((message: unknown, callback?: (response: unknown) => void) => {
      if (callback) {
        callback({ success: true });
      }
      return Promise.resolve({ success: true });
    }),

    onMessage: {
      addListener: vi.fn((callback: (...args: unknown[]) => void) => {
        if (!listeners.has('message')) {
          listeners.set('message', new Set());
        }
        listeners.get('message')?.add(callback);
      }),
      removeListener: vi.fn((callback: (...args: unknown[]) => void) => {
        listeners.get('message')?.delete(callback);
      }),
      hasListener: vi.fn((callback: (...args: unknown[]) => void) => {
        return listeners.get('message')?.has(callback) ?? false;
      }),
    },

    onInstalled: {
      addListener: vi.fn((callback: (...args: unknown[]) => void) => {
        if (!listeners.has('installed')) {
          listeners.set('installed', new Set());
        }
        listeners.get('installed')?.add(callback);
      }),
      removeListener: vi.fn((callback: (...args: unknown[]) => void) => {
        listeners.get('installed')?.delete(callback);
      }),
    },

    getURL: vi.fn((path: string) => `chrome-extension://mock-extension-id/${path}`),

    getManifest: vi.fn(() => ({
      manifest_version: 3,
      name: 'ShudhVaani',
      version: '0.1.0',
    })),

    // For testing purposes
    _triggerMessage: (message: unknown, sender: unknown, sendResponse: (...args: unknown[]) => void) => {
      listeners.get('message')?.forEach((callback) => {
        callback(message, sender, sendResponse);
      });
    },

    _triggerInstalled: (details: unknown) => {
      listeners.get('installed')?.forEach((callback) => {
        callback(details);
      });
    },
  };
};

/**
 * Mock Chrome Tabs API
 */
const createTabsMock = () => ({
  query: vi.fn(() => Promise.resolve([{ id: 1, url: 'https://example.com' }])),
  get: vi.fn((tabId: number) => Promise.resolve({ id: tabId, url: 'https://example.com' })),
  sendMessage: vi.fn(() => Promise.resolve({ success: true })),
  create: vi.fn((options: { url: string }) => Promise.resolve({ id: 2, url: options.url })),
  update: vi.fn((tabId: number, options: unknown) => Promise.resolve({ id: tabId, ...options })),
  remove: vi.fn(() => Promise.resolve()),

  onUpdated: {
    addListener: vi.fn(),
    removeListener: vi.fn(),
  },

  onActivated: {
    addListener: vi.fn(),
    removeListener: vi.fn(),
  },
});

/**
 * Mock Chrome Action API (MV3)
 */
const createActionMock = () => ({
  setIcon: vi.fn(() => Promise.resolve()),
  setTitle: vi.fn(() => Promise.resolve()),
  setBadgeText: vi.fn(() => Promise.resolve()),
  setBadgeBackgroundColor: vi.fn(() => Promise.resolve()),
  setPopup: vi.fn(() => Promise.resolve()),
  getPopup: vi.fn(() => Promise.resolve('popup.html')),

  onClicked: {
    addListener: vi.fn(),
    removeListener: vi.fn(),
  },
});

/**
 * Mock Chrome TabCapture API
 */
const createTabCaptureMock = () => ({
  capture: vi.fn(() => Promise.resolve(new MediaStream())),
  getMediaStreamId: vi.fn(() => Promise.resolve('mock-stream-id')),
  getCapturedTabs: vi.fn(() => Promise.resolve([])),

  onStatusChanged: {
    addListener: vi.fn(),
    removeListener: vi.fn(),
  },
});

/**
 * Mock Chrome Offscreen API
 */
const createOffscreenMock = () => ({
  createDocument: vi.fn(() => Promise.resolve()),
  closeDocument: vi.fn(() => Promise.resolve()),
  hasDocument: vi.fn(() => Promise.resolve(false)),
  Reason: {
    AUDIO_PLAYBACK: 'AUDIO_PLAYBACK',
    TESTING: 'TESTING',
  },
});

/**
 * Mock Chrome Alarms API
 */
const createAlarmsMock = () => ({
  create: vi.fn(),
  get: vi.fn(() => Promise.resolve(null)),
  getAll: vi.fn(() => Promise.resolve([])),
  clear: vi.fn(() => Promise.resolve(true)),
  clearAll: vi.fn(() => Promise.resolve(true)),

  onAlarm: {
    addListener: vi.fn(),
    removeListener: vi.fn(),
  },
});

// =============================================================================
// Global Chrome Mock
// =============================================================================

const chromeMock = {
  storage: {
    local: createStorageMock(),
    sync: createStorageMock(),
    session: createStorageMock(),
    onChanged: {
      addListener: vi.fn(),
      removeListener: vi.fn(),
      hasListener: vi.fn(() => false),
    },
  },
  runtime: createRuntimeMock(),
  tabs: createTabsMock(),
  action: createActionMock(),
  tabCapture: createTabCaptureMock(),
  offscreen: createOffscreenMock(),
  alarms: createAlarmsMock(),
};

// Assign to global
vi.stubGlobal('chrome', chromeMock);

// =============================================================================
// Web Audio API Mocks
// =============================================================================

class MockAudioContext {
  sampleRate = 48000;
  state: AudioContextState = 'running';
  currentTime = 0;
  baseLatency = 0.01;
  outputLatency = 0.01;
  destination = {} as AudioDestinationNode;

  createGain = vi.fn(() => ({
    gain: { value: 1, setValueAtTime: vi.fn() },
    connect: vi.fn(),
    disconnect: vi.fn(),
  }));

  createOscillator = vi.fn(() => ({
    frequency: { value: 440 },
    type: 'sine',
    connect: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
  }));

  createAnalyser = vi.fn(() => ({
    fftSize: 2048,
    frequencyBinCount: 1024,
    getFloatFrequencyData: vi.fn(),
    getByteFrequencyData: vi.fn(),
    connect: vi.fn(),
  }));

  createMediaStreamSource = vi.fn(() => ({
    connect: vi.fn(),
    disconnect: vi.fn(),
  }));

  close = vi.fn(() => Promise.resolve());
  suspend = vi.fn(() => Promise.resolve());
  resume = vi.fn(() => Promise.resolve());
}

vi.stubGlobal('AudioContext', MockAudioContext);
vi.stubGlobal('webkitAudioContext', MockAudioContext);

// =============================================================================
// IndexedDB Mock
// =============================================================================

// Using fake-indexeddb would be better for full testing,
// but for now we use a simple mock
const indexedDBMock = {
  open: vi.fn(() => ({
    result: {} as IDBDatabase,
    error: null,
    onsuccess: null,
    onerror: null,
    onupgradeneeded: null,
  })),
  deleteDatabase: vi.fn(),
};

vi.stubGlobal('indexedDB', indexedDBMock);

// =============================================================================
// Performance Mock
// =============================================================================

vi.stubGlobal('performance', {
  now: vi.fn(() => Date.now()),
  mark: vi.fn(),
  measure: vi.fn(),
  getEntriesByName: vi.fn(() => []),
  getEntriesByType: vi.fn(() => []),
  clearMarks: vi.fn(),
  clearMeasures: vi.fn(),
});

// =============================================================================
// Console Spy (optional - to catch unexpected console usage)
// =============================================================================

// Uncomment to spy on console methods
// vi.spyOn(console, 'log');
// vi.spyOn(console, 'warn');
// vi.spyOn(console, 'error');

// =============================================================================
// Cleanup
// =============================================================================

// Reset all mocks after each test
afterEach(() => {
  vi.clearAllMocks();
});

// Export mocks for use in tests
export { chromeMock };
