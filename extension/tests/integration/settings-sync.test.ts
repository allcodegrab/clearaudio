/**
 * ShudhVaani - Settings Sync Integration Tests
 *
 * Tests for the end-to-end settings synchronization flow
 * between UI components, state manager, and Chrome storage
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { StateManager } from '@/background/state-manager';
import { storage } from '@/shared/utils/storage';
import { DEFAULT_SETTINGS, STORAGE_KEYS } from '@/shared/constants';
import type { UserSettings, FilterStatistics } from '@/shared/types';

// =============================================================================
// Integration Test Setup
// =============================================================================

describe('Settings Sync Integration', () => {
  let stateManager: StateManager;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();

    // Reset storage state
    (chrome.storage.local as ReturnType<typeof vi.fn> & { _setStorage: (data: Record<string, unknown>) => void })._setStorage({});
    (chrome.storage.sync as ReturnType<typeof vi.fn> & { _setStorage: (data: Record<string, unknown>) => void })._setStorage({});

    stateManager = new StateManager();
  });

  afterEach(() => {
    stateManager.dispose();
    vi.useRealTimers();
  });

  // ---------------------------------------------------------------------------
  // Initial Load Flow Tests
  // ---------------------------------------------------------------------------

  describe('initial settings load flow', () => {
    it('should load default settings on first run', async () => {
      // Act
      await stateManager.initialize();

      // Assert
      const settings = stateManager.getSettings();
      expect(settings.enabled).toBe(DEFAULT_SETTINGS.enabled);
      expect(settings.filterMode).toBe(DEFAULT_SETTINGS.filterMode);
      expect(settings.sensitivity).toBe(DEFAULT_SETTINGS.sensitivity);
    });

    it('should restore settings from storage on subsequent runs', async () => {
      // Arrange - simulate existing settings in storage
      const existingSettings: UserSettings = {
        ...DEFAULT_SETTINGS,
        enabled: false,
        filterMode: 'strict',
        sensitivity: 0.8,
        firstInstallDate: Date.now() - 86400000, // 1 day ago
      };

      (chrome.storage.local as ReturnType<typeof vi.fn> & { _setStorage: (data: Record<string, unknown>) => void })._setStorage({
        [STORAGE_KEYS.SETTINGS]: existingSettings,
      });

      // Act
      await stateManager.initialize();

      // Assert
      const settings = stateManager.getSettings();
      expect(settings.enabled).toBe(false);
      expect(settings.filterMode).toBe('strict');
      expect(settings.sensitivity).toBe(0.8);
    });

    it('should restore statistics from storage', async () => {
      // Arrange
      const existingStats: FilterStatistics = {
        totalDetections: 500,
        totalFiltered: 450,
        byCategory: {
          profanity: 200,
          casteism: 100,
          sexism: 75,
          communalism: 50,
          aggression: 25,
        },
        byLanguage: {
          en: 150,
          hi: 300,
          ta: 0,
          te: 0,
          bn: 0,
          mr: 0,
          gu: 0,
          kn: 0,
          ml: 0,
          pa: 0,
        },
        audioProcessedMs: 3600000, // 1 hour
        sessionStart: Date.now() - 7200000, // 2 hours ago
        lastUpdated: Date.now() - 300000, // 5 minutes ago
      };

      (chrome.storage.local as ReturnType<typeof vi.fn> & { _setStorage: (data: Record<string, unknown>) => void })._setStorage({
        [STORAGE_KEYS.STATISTICS]: existingStats,
      });

      // Act
      await stateManager.initialize();

      // Assert
      const stats = stateManager.getStatistics();
      expect(stats.totalDetections).toBe(500);
      expect(stats.totalFiltered).toBe(450);
      expect(stats.byCategory.profanity).toBe(200);
      expect(stats.byLanguage.hi).toBe(300);
    });
  });

  // ---------------------------------------------------------------------------
  // Settings Update Flow Tests
  // ---------------------------------------------------------------------------

  describe('settings update flow', () => {
    beforeEach(async () => {
      await stateManager.initialize();
    });

    it('should persist settings changes to storage', async () => {
      // Act
      await stateManager.updateSettings({ filterMode: 'strict' });

      // Assert
      expect(chrome.storage.local.set).toHaveBeenCalledWith(
        expect.objectContaining({
          [STORAGE_KEYS.SETTINGS]: expect.objectContaining({
            filterMode: 'strict',
          }),
        })
      );
    });

    it('should update global enabled state when enabled setting changes', async () => {
      // Act
      await stateManager.updateSettings({ enabled: false });

      // Assert
      const state = stateManager.getState();
      expect(state.globalEnabled).toBe(false);
    });

    it('should notify listeners when settings change', async () => {
      // Arrange
      const listener = vi.fn();
      stateManager.onSettingsChange(listener);

      // Act
      await stateManager.updateSettings({ sensitivity: 0.9 });

      // Assert
      expect(listener).toHaveBeenCalledTimes(1);
      expect(listener).toHaveBeenCalledWith(
        expect.objectContaining({ sensitivity: 0.9 })
      );
    });

    it('should handle multiple rapid settings updates', async () => {
      // Act - rapid fire updates
      await stateManager.updateSettings({ sensitivity: 0.1 });
      await stateManager.updateSettings({ sensitivity: 0.3 });
      await stateManager.updateSettings({ sensitivity: 0.5 });
      await stateManager.updateSettings({ sensitivity: 0.7 });
      await stateManager.updateSettings({ sensitivity: 0.9 });

      // Assert - final state should be correct
      const settings = stateManager.getSettings();
      expect(settings.sensitivity).toBe(0.9);
    });
  });

  // ---------------------------------------------------------------------------
  // Statistics Update Flow Tests
  // ---------------------------------------------------------------------------

  describe('statistics update flow', () => {
    beforeEach(async () => {
      await stateManager.initialize();
    });

    it('should increment statistics correctly', () => {
      // Act
      stateManager.incrementStatistics('totalDetections', 10);
      stateManager.incrementStatistics('totalFiltered', 8);

      // Assert
      const stats = stateManager.getStatistics();
      expect(stats.totalDetections).toBe(10);
      expect(stats.totalFiltered).toBe(8);
    });

    it('should increment category statistics correctly', () => {
      // Act
      stateManager.incrementCategoryStatistic('profanity', 5);
      stateManager.incrementCategoryStatistic('casteism', 3);
      stateManager.incrementCategoryStatistic('profanity', 2);

      // Assert
      const stats = stateManager.getStatistics();
      expect(stats.byCategory.profanity).toBe(7);
      expect(stats.byCategory.casteism).toBe(3);
    });

    it('should increment language statistics correctly', () => {
      // Act
      stateManager.incrementLanguageStatistic('hi', 20);
      stateManager.incrementLanguageStatistic('en', 10);

      // Assert
      const stats = stateManager.getStatistics();
      expect(stats.byLanguage.hi).toBe(20);
      expect(stats.byLanguage.en).toBe(10);
    });

    it('should debounce statistics persistence to storage', async () => {
      // Arrange
      const initialCallCount = vi.mocked(chrome.storage.local.set).mock.calls.length;

      // Act - many rapid increments
      for (let i = 0; i < 100; i++) {
        stateManager.incrementStatistics('totalDetections', 1);
      }

      // Advance time less than debounce period
      vi.advanceTimersByTime(500);

      // Assert - should not have saved yet
      const midCallCount = vi.mocked(chrome.storage.local.set).mock.calls.length;
      expect(midCallCount).toBe(initialCallCount);

      // Advance past debounce period
      vi.advanceTimersByTime(1000);

      // Assert - should have saved now
      const finalCallCount = vi.mocked(chrome.storage.local.set).mock.calls.length;
      expect(finalCallCount).toBeGreaterThan(initialCallCount);
    });
  });

  // ---------------------------------------------------------------------------
  // Reset Flow Tests
  // ---------------------------------------------------------------------------

  describe('reset flow', () => {
    beforeEach(async () => {
      await stateManager.initialize();
    });

    it('should reset settings to defaults while preserving install date', async () => {
      // Arrange - modify settings
      const originalDate = stateManager.getSettings().firstInstallDate;
      await stateManager.updateSettings({
        enabled: false,
        filterMode: 'strict',
        sensitivity: 0.9,
      });

      // Act
      await stateManager.resetSettings();

      // Assert
      const settings = stateManager.getSettings();
      expect(settings.enabled).toBe(DEFAULT_SETTINGS.enabled);
      expect(settings.filterMode).toBe(DEFAULT_SETTINGS.filterMode);
      expect(settings.sensitivity).toBe(DEFAULT_SETTINGS.sensitivity);
      expect(settings.firstInstallDate).toBe(originalDate);
    });

    it('should reset statistics to zero', async () => {
      // Arrange - accumulate statistics
      stateManager.incrementStatistics('totalDetections', 100);
      stateManager.incrementStatistics('totalFiltered', 90);
      stateManager.incrementCategoryStatistic('profanity', 50);

      // Act
      await stateManager.resetStatistics();

      // Assert
      const stats = stateManager.getStatistics();
      expect(stats.totalDetections).toBe(0);
      expect(stats.totalFiltered).toBe(0);
      expect(stats.byCategory.profanity).toBe(0);
    });
  });

  // ---------------------------------------------------------------------------
  // Cross-Component Sync Tests
  // ---------------------------------------------------------------------------

  describe('cross-component synchronization', () => {
    beforeEach(async () => {
      await stateManager.initialize();
    });

    it('should sync state changes to all listeners', async () => {
      // Arrange
      const stateListener1 = vi.fn();
      const stateListener2 = vi.fn();
      const settingsListener = vi.fn();

      stateManager.onStateChange(stateListener1);
      stateManager.onStateChange(stateListener2);
      stateManager.onSettingsChange(settingsListener);

      // Act - update settings
      await stateManager.updateSettings({ enabled: false });

      // Assert - all relevant listeners should be notified
      expect(settingsListener).toHaveBeenCalledTimes(1);
      // State listeners are notified when global enabled changes
      expect(stateListener1).toHaveBeenCalled();
      expect(stateListener2).toHaveBeenCalled();
    });

    it('should maintain consistency between memory and storage', async () => {
      // Act
      await stateManager.updateSettings({ filterMode: 'light' });
      stateManager.incrementStatistics('totalDetections', 25);

      // Advance timers to ensure debounced save completes
      vi.advanceTimersByTime(2000);

      // Assert - verify storage was called with correct data
      expect(chrome.storage.local.set).toHaveBeenCalledWith(
        expect.objectContaining({
          [STORAGE_KEYS.SETTINGS]: expect.objectContaining({
            filterMode: 'light',
          }),
        })
      );
    });
  });

  // ---------------------------------------------------------------------------
  // Tab State Sync Tests
  // ---------------------------------------------------------------------------

  describe('tab state synchronization', () => {
    beforeEach(async () => {
      await stateManager.initialize();
    });

    it('should track multiple tabs independently', () => {
      // Arrange
      const tab1State = {
        tabId: 1,
        url: 'https://youtube.com',
        status: 'active' as const,
        isEnabled: true,
        hasAudio: true,
        lastActivity: Date.now(),
      };

      const tab2State = {
        tabId: 2,
        url: 'https://netflix.com',
        status: 'active' as const,
        isEnabled: true,
        hasAudio: false,
        lastActivity: Date.now(),
      };

      // Act
      stateManager.setTabState(1, tab1State);
      stateManager.setTabState(2, tab2State);

      // Assert
      expect(stateManager.getTabState(1)?.url).toBe('https://youtube.com');
      expect(stateManager.getTabState(2)?.url).toBe('https://netflix.com');
      expect(stateManager.getState().activeTabs.size).toBe(2);
    });

    it('should notify listeners when tab state changes', () => {
      // Arrange
      const listener = vi.fn();
      stateManager.onStateChange(listener);

      // Act
      stateManager.setTabState(1, {
        tabId: 1,
        url: 'https://youtube.com',
        status: 'active',
        isEnabled: true,
        hasAudio: true,
        lastActivity: Date.now(),
      });

      // Assert
      expect(listener).toHaveBeenCalledTimes(1);
    });

    it('should clean up tab state on removal', () => {
      // Arrange
      stateManager.setTabState(1, {
        tabId: 1,
        url: 'https://youtube.com',
        status: 'active',
        isEnabled: true,
        hasAudio: true,
        lastActivity: Date.now(),
      });

      // Act
      stateManager.removeTabState(1);

      // Assert
      expect(stateManager.getTabState(1)).toBeUndefined();
      expect(stateManager.getState().activeTabs.size).toBe(0);
    });
  });

  // ---------------------------------------------------------------------------
  // Error Handling Tests
  // ---------------------------------------------------------------------------

  describe('error handling and recovery', () => {
    it('should handle storage read errors gracefully', async () => {
      // Arrange
      vi.mocked(chrome.storage.local.get).mockRejectedValueOnce(new Error('Storage read error'));

      // Act & Assert - should not throw
      await expect(stateManager.initialize()).resolves.not.toThrow();

      // Should have default settings
      const settings = stateManager.getSettings();
      expect(settings.enabled).toBe(DEFAULT_SETTINGS.enabled);
    });

    it('should handle listener errors gracefully', async () => {
      // Arrange
      const errorListener = vi.fn(() => {
        throw new Error('Listener error');
      });
      const normalListener = vi.fn();

      stateManager.onSettingsChange(errorListener);
      stateManager.onSettingsChange(normalListener);

      await stateManager.initialize();

      // Act - should not throw despite listener error
      await expect(stateManager.updateSettings({ enabled: false })).resolves.not.toThrow();

      // Assert - both listeners were called
      expect(errorListener).toHaveBeenCalled();
      expect(normalListener).toHaveBeenCalled();
    });

    it('should allow unsubscribe during iteration', async () => {
      // Arrange
      let unsubscribe1: (() => void) | null = null;

      const listener1 = vi.fn(() => {
        // Unsubscribe during callback
        if (unsubscribe1) unsubscribe1();
      });
      const listener2 = vi.fn();

      unsubscribe1 = stateManager.onSettingsChange(listener1);
      stateManager.onSettingsChange(listener2);

      await stateManager.initialize();

      // Act
      await stateManager.updateSettings({ enabled: false });

      // Assert - both should have been called for this update
      expect(listener1).toHaveBeenCalled();
      expect(listener2).toHaveBeenCalled();

      // Clear and update again
      vi.clearAllMocks();
      await stateManager.updateSettings({ enabled: true });

      // listener1 should not be called since it unsubscribed
      expect(listener1).not.toHaveBeenCalled();
      expect(listener2).toHaveBeenCalled();
    });
  });

  // ---------------------------------------------------------------------------
  // Concurrent Operations Tests
  // ---------------------------------------------------------------------------

  describe('concurrent operations', () => {
    beforeEach(async () => {
      await stateManager.initialize();
    });

    it('should handle concurrent settings updates', async () => {
      // Act - fire multiple updates simultaneously
      const updates = Promise.all([
        stateManager.updateSettings({ sensitivity: 0.1 }),
        stateManager.updateSettings({ sensitivity: 0.5 }),
        stateManager.updateSettings({ sensitivity: 0.9 }),
      ]);

      await updates;

      // Assert - final state should be deterministic
      const settings = stateManager.getSettings();
      expect(settings.sensitivity).toBe(0.9); // Last update wins
    });

    it('should maintain consistency with concurrent statistics updates', () => {
      // Act - rapid concurrent increments
      for (let i = 0; i < 50; i++) {
        stateManager.incrementStatistics('totalDetections', 1);
        stateManager.incrementCategoryStatistic('profanity', 1);
        stateManager.incrementLanguageStatistic('hi', 1);
      }

      // Assert
      const stats = stateManager.getStatistics();
      expect(stats.totalDetections).toBe(50);
      expect(stats.byCategory.profanity).toBe(50);
      expect(stats.byLanguage.hi).toBe(50);
    });
  });
});
