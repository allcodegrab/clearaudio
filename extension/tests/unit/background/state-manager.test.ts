/**
 * ShudhVaani - State Manager Unit Tests
 *
 * Tests for the extension state management implementation
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { StateManager } from '@/background/state-manager';
import { DEFAULT_SETTINGS, STORAGE_KEYS } from '@/shared/constants';
import type { TabState, ExtensionState, UserSettings, FilterStatistics } from '@/shared/types';

// =============================================================================
// Test Setup
// =============================================================================

describe('StateManager', () => {
  let stateManager: StateManager;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();

    // Reset storage state
    (chrome.storage.local as ReturnType<typeof vi.fn> & { _setStorage: (data: Record<string, unknown>) => void })._setStorage({});

    stateManager = new StateManager();
  });

  afterEach(() => {
    stateManager.dispose();
    vi.useRealTimers();
  });

  // ---------------------------------------------------------------------------
  // Initialization Tests
  // ---------------------------------------------------------------------------

  describe('initialization', () => {
    it('should create a new instance', () => {
      expect(stateManager).toBeInstanceOf(StateManager);
    });

    it('should have initial state before initialization', () => {
      const state = stateManager.getState();

      expect(state.isInitialized).toBe(false);
      expect(state.globalEnabled).toBe(true);
      expect(state.activeTabs.size).toBe(0);
      expect(state.modelsLoaded).toEqual([]);
    });

    it('should initialize with default settings', async () => {
      await stateManager.initialize();

      const state = stateManager.getState();
      const settings = stateManager.getSettings();

      expect(state.isInitialized).toBe(true);
      expect(settings.enabled).toBe(DEFAULT_SETTINGS.enabled);
      expect(settings.filterMode).toBe(DEFAULT_SETTINGS.filterMode);
    });

    it('should load settings from storage on initialize', async () => {
      // Arrange - set stored settings
      const storedSettings: Partial<UserSettings> = {
        ...DEFAULT_SETTINGS,
        enabled: false,
        filterMode: 'strict',
      };
      (chrome.storage.local as ReturnType<typeof vi.fn> & { _setStorage: (data: Record<string, unknown>) => void })._setStorage({
        [STORAGE_KEYS.SETTINGS]: storedSettings,
      });

      // Act
      await stateManager.initialize();

      // Assert
      const settings = stateManager.getSettings();
      expect(settings.enabled).toBe(false);
      expect(settings.filterMode).toBe('strict');
    });

    it('should save default settings on first run', async () => {
      // Act
      await stateManager.initialize();

      // Assert
      expect(chrome.storage.local.set).toHaveBeenCalled();
    });

    it('should load statistics from storage', async () => {
      // Arrange
      const storedStats: FilterStatistics = {
        totalDetections: 100,
        totalFiltered: 80,
        byCategory: {
          profanity: 50,
          casteism: 10,
          sexism: 10,
          communalism: 5,
          aggression: 5,
        },
        byLanguage: {
          en: 30,
          hi: 50,
          ta: 0,
          te: 0,
          bn: 0,
          mr: 0,
          gu: 0,
          kn: 0,
          ml: 0,
          pa: 0,
        },
        audioProcessedMs: 50000,
        sessionStart: Date.now() - 3600000,
        lastUpdated: Date.now(),
      };
      (chrome.storage.local as ReturnType<typeof vi.fn> & { _setStorage: (data: Record<string, unknown>) => void })._setStorage({
        [STORAGE_KEYS.STATISTICS]: storedStats,
      });

      // Act
      await stateManager.initialize();

      // Assert
      const stats = stateManager.getStatistics();
      expect(stats.totalDetections).toBe(100);
      expect(stats.totalFiltered).toBe(80);
    });
  });

  // ---------------------------------------------------------------------------
  // Settings Tests
  // ---------------------------------------------------------------------------

  describe('settings management', () => {
    beforeEach(async () => {
      await stateManager.initialize();
    });

    it('should get current settings', () => {
      const settings = stateManager.getSettings();

      expect(settings).toBeDefined();
      expect(settings.enabled).toBeDefined();
      expect(settings.filterMode).toBeDefined();
    });

    it('should update settings partially', async () => {
      // Act
      await stateManager.updateSettings({ enabled: false });

      // Assert
      const settings = stateManager.getSettings();
      expect(settings.enabled).toBe(false);
      expect(settings.filterMode).toBe(DEFAULT_SETTINGS.filterMode); // unchanged
    });

    it('should update global enabled state when enabled changes', async () => {
      // Act
      await stateManager.updateSettings({ enabled: false });

      // Assert
      const state = stateManager.getState();
      expect(state.globalEnabled).toBe(false);
    });

    it('should save settings to storage on update', async () => {
      // Act
      await stateManager.updateSettings({ filterMode: 'strict' });

      // Assert
      expect(chrome.storage.local.set).toHaveBeenCalled();
    });

    it('should reset settings to defaults', async () => {
      // Arrange - change settings first
      await stateManager.updateSettings({ enabled: false, filterMode: 'light' });

      // Act
      await stateManager.resetSettings();

      // Assert
      const settings = stateManager.getSettings();
      expect(settings.enabled).toBe(DEFAULT_SETTINGS.enabled);
      expect(settings.filterMode).toBe(DEFAULT_SETTINGS.filterMode);
    });

    it('should preserve firstInstallDate on reset', async () => {
      // Arrange
      const originalDate = stateManager.getSettings().firstInstallDate;
      await stateManager.updateSettings({ filterMode: 'strict' });

      // Act
      await stateManager.resetSettings();

      // Assert
      expect(stateManager.getSettings().firstInstallDate).toBe(originalDate);
    });

    it('should notify settings listeners on update', async () => {
      // Arrange
      const listener = vi.fn();
      stateManager.onSettingsChange(listener);

      // Act
      await stateManager.updateSettings({ enabled: false });

      // Assert
      expect(listener).toHaveBeenCalledTimes(1);
      expect(listener).toHaveBeenCalledWith(expect.objectContaining({ enabled: false }));
    });

    it('should allow unsubscribing from settings changes', async () => {
      // Arrange
      const listener = vi.fn();
      const unsubscribe = stateManager.onSettingsChange(listener);

      // Act
      unsubscribe();
      await stateManager.updateSettings({ enabled: false });

      // Assert
      expect(listener).not.toHaveBeenCalled();
    });
  });

  // ---------------------------------------------------------------------------
  // Statistics Tests
  // ---------------------------------------------------------------------------

  describe('statistics management', () => {
    beforeEach(async () => {
      await stateManager.initialize();
    });

    it('should get current statistics', () => {
      const stats = stateManager.getStatistics();

      expect(stats).toBeDefined();
      expect(stats.totalDetections).toBe(0);
      expect(stats.totalFiltered).toBe(0);
    });

    it('should update statistics', async () => {
      // Act
      await stateManager.updateStatistics({ totalDetections: 50 });

      // Assert
      const stats = stateManager.getStatistics();
      expect(stats.totalDetections).toBe(50);
      expect(stats.lastUpdated).toBeGreaterThan(0);
    });

    it('should reset statistics', async () => {
      // Arrange
      await stateManager.updateStatistics({ totalDetections: 100, totalFiltered: 80 });

      // Act
      await stateManager.resetStatistics();

      // Assert
      const stats = stateManager.getStatistics();
      expect(stats.totalDetections).toBe(0);
      expect(stats.totalFiltered).toBe(0);
    });

    it('should increment statistics field', () => {
      // Act
      stateManager.incrementStatistics('totalDetections', 5);
      stateManager.incrementStatistics('totalDetections', 3);

      // Assert
      const stats = stateManager.getStatistics();
      expect(stats.totalDetections).toBe(8);
    });

    it('should increment category statistic', () => {
      // Act
      stateManager.incrementCategoryStatistic('profanity', 3);
      stateManager.incrementCategoryStatistic('casteism', 2);

      // Assert
      const stats = stateManager.getStatistics();
      expect(stats.byCategory.profanity).toBe(3);
      expect(stats.byCategory.casteism).toBe(2);
    });

    it('should increment language statistic', () => {
      // Act
      stateManager.incrementLanguageStatistic('hi', 10);
      stateManager.incrementLanguageStatistic('en', 5);

      // Assert
      const stats = stateManager.getStatistics();
      expect(stats.byLanguage.hi).toBe(10);
      expect(stats.byLanguage.en).toBe(5);
    });

    it('should debounce statistics save', async () => {
      // Act
      stateManager.incrementStatistics('totalDetections', 1);
      stateManager.incrementStatistics('totalDetections', 1);
      stateManager.incrementStatistics('totalDetections', 1);

      // Fast forward less than debounce time
      vi.advanceTimersByTime(500);

      // Assert - save not called yet
      const initialCallCount = vi.mocked(chrome.storage.local.set).mock.calls.length;

      // Fast forward past debounce time
      vi.advanceTimersByTime(1000);

      // Assert - save called
      expect(vi.mocked(chrome.storage.local.set).mock.calls.length).toBeGreaterThan(initialCallCount);
    });
  });

  // ---------------------------------------------------------------------------
  // Tab State Tests
  // ---------------------------------------------------------------------------

  describe('tab state management', () => {
    beforeEach(async () => {
      await stateManager.initialize();
    });

    it('should set tab state', () => {
      // Arrange
      const tabState: TabState = {
        tabId: 1,
        url: 'https://youtube.com',
        status: 'active',
        isEnabled: true,
        hasAudio: true,
        lastActivity: Date.now(),
      };

      // Act
      stateManager.setTabState(1, tabState);

      // Assert
      const state = stateManager.getState();
      expect(state.activeTabs.has(1)).toBe(true);
      expect(state.activeTabs.get(1)).toEqual(tabState);
    });

    it('should get tab state', () => {
      // Arrange
      const tabState: TabState = {
        tabId: 1,
        url: 'https://youtube.com',
        status: 'active',
        isEnabled: true,
        hasAudio: true,
        lastActivity: Date.now(),
      };
      stateManager.setTabState(1, tabState);

      // Act
      const result = stateManager.getTabState(1);

      // Assert
      expect(result).toEqual(tabState);
    });

    it('should return undefined for non-existent tab', () => {
      // Act
      const result = stateManager.getTabState(999);

      // Assert
      expect(result).toBeUndefined();
    });

    it('should remove tab state', () => {
      // Arrange
      const tabState: TabState = {
        tabId: 1,
        url: 'https://youtube.com',
        status: 'active',
        isEnabled: true,
        hasAudio: true,
        lastActivity: Date.now(),
      };
      stateManager.setTabState(1, tabState);

      // Act
      stateManager.removeTabState(1);

      // Assert
      const state = stateManager.getState();
      expect(state.activeTabs.has(1)).toBe(false);
    });

    it('should handle multiple tabs', () => {
      // Arrange & Act
      const tabState1: TabState = {
        tabId: 1,
        url: 'https://youtube.com',
        status: 'active',
        isEnabled: true,
        hasAudio: true,
        lastActivity: Date.now(),
      };
      const tabState2: TabState = {
        tabId: 2,
        url: 'https://netflix.com',
        status: 'active',
        isEnabled: true,
        hasAudio: false,
        lastActivity: Date.now(),
      };

      stateManager.setTabState(1, tabState1);
      stateManager.setTabState(2, tabState2);

      // Assert
      const state = stateManager.getState();
      expect(state.activeTabs.size).toBe(2);
      expect(state.activeTabs.get(1)?.url).toBe('https://youtube.com');
      expect(state.activeTabs.get(2)?.url).toBe('https://netflix.com');
    });
  });

  // ---------------------------------------------------------------------------
  // Models Loaded Tests
  // ---------------------------------------------------------------------------

  describe('models loaded management', () => {
    beforeEach(async () => {
      await stateManager.initialize();
    });

    it('should set models loaded', () => {
      // Act
      stateManager.setModelsLoaded(['whisper-tiny', 'indic-bert']);

      // Assert
      const state = stateManager.getState();
      expect(state.modelsLoaded).toEqual(['whisper-tiny', 'indic-bert']);
    });

    it('should update models loaded', () => {
      // Arrange
      stateManager.setModelsLoaded(['whisper-tiny']);

      // Act
      stateManager.setModelsLoaded(['whisper-tiny', 'indic-bert', 'tone-classifier']);

      // Assert
      const state = stateManager.getState();
      expect(state.modelsLoaded).toHaveLength(3);
    });
  });

  // ---------------------------------------------------------------------------
  // State Listener Tests
  // ---------------------------------------------------------------------------

  describe('state listeners', () => {
    beforeEach(async () => {
      await stateManager.initialize();
    });

    it('should notify state listeners on tab state change', () => {
      // Arrange
      const listener = vi.fn();
      stateManager.onStateChange(listener);

      const tabState: TabState = {
        tabId: 1,
        url: 'https://youtube.com',
        status: 'active',
        isEnabled: true,
        hasAudio: true,
        lastActivity: Date.now(),
      };

      // Act
      stateManager.setTabState(1, tabState);

      // Assert
      expect(listener).toHaveBeenCalledTimes(1);
      expect(listener).toHaveBeenCalledWith(expect.objectContaining({
        activeTabs: expect.any(Map),
      }));
    });

    it('should notify state listeners on models loaded change', () => {
      // Arrange
      const listener = vi.fn();
      stateManager.onStateChange(listener);

      // Act
      stateManager.setModelsLoaded(['whisper-tiny']);

      // Assert
      expect(listener).toHaveBeenCalledTimes(1);
    });

    it('should allow unsubscribing from state changes', () => {
      // Arrange
      const listener = vi.fn();
      const unsubscribe = stateManager.onStateChange(listener);

      // Act
      unsubscribe();
      stateManager.setModelsLoaded(['whisper-tiny']);

      // Assert
      expect(listener).not.toHaveBeenCalled();
    });

    it('should handle listener errors gracefully', () => {
      // Arrange
      const errorListener = vi.fn(() => {
        throw new Error('Listener error');
      });
      const normalListener = vi.fn();

      stateManager.onStateChange(errorListener);
      stateManager.onStateChange(normalListener);

      // Act - should not throw
      expect(() => stateManager.setModelsLoaded(['whisper-tiny'])).not.toThrow();

      // Assert - both listeners should have been called
      expect(errorListener).toHaveBeenCalled();
      expect(normalListener).toHaveBeenCalled();
    });
  });

  // ---------------------------------------------------------------------------
  // Dispose Tests
  // ---------------------------------------------------------------------------

  describe('dispose', () => {
    it('should clear all listeners on dispose', async () => {
      // Arrange
      await stateManager.initialize();
      const stateListener = vi.fn();
      const settingsListener = vi.fn();

      stateManager.onStateChange(stateListener);
      stateManager.onSettingsChange(settingsListener);

      // Act
      stateManager.dispose();
      stateManager.setModelsLoaded(['whisper-tiny']);
      await stateManager.updateSettings({ enabled: false });

      // Assert
      expect(stateListener).not.toHaveBeenCalled();
      expect(settingsListener).not.toHaveBeenCalled();
    });
  });
});
