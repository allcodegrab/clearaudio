/**
 * ShudhVaani - Badge Manager Unit Tests
 *
 * Tests for the extension badge management implementation
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { BadgeManager, createBadgeManager } from '@/background/badge-manager';
import type { BadgeStatus } from '@/background/badge-manager';

// =============================================================================
// Mock Chrome API
// =============================================================================

const mockChrome = {
  action: {
    setBadgeText: vi.fn().mockResolvedValue(undefined),
    setBadgeBackgroundColor: vi.fn().mockResolvedValue(undefined),
    setBadgeTextColor: vi.fn().mockResolvedValue(undefined),
  },
};

// Setup global chrome mock
vi.stubGlobal('chrome', mockChrome);

// =============================================================================
// BadgeManager Tests
// =============================================================================

describe('BadgeManager', () => {
  let badgeManager: BadgeManager;

  beforeEach(() => {
    // Reset mocks before each test
    vi.clearAllMocks();
    badgeManager = new BadgeManager();
  });

  // ---------------------------------------------------------------------------
  // Initialization Tests
  // ---------------------------------------------------------------------------

  describe('initialization', () => {
    it('should create a new instance', () => {
      expect(badgeManager).toBeInstanceOf(BadgeManager);
    });

    it('should create instance with custom config', () => {
      const customManager = new BadgeManager({
        maxDisplayCount: 50,
        autoClearMs: 5000,
        tabSpecific: true,
      });
      expect(customManager).toBeInstanceOf(BadgeManager);
    });

    it('should initialize and clear badge', async () => {
      await badgeManager.initialize();

      expect(mockChrome.action.setBadgeText).toHaveBeenCalledWith({ text: '' });
    });

    it('should have initial state with zero count', () => {
      const state = badgeManager.getState();
      expect(state.count).toBe(0);
      expect(state.status).toBe('inactive');
      expect(state.sessionTotal).toBe(0);
    });
  });

  // ---------------------------------------------------------------------------
  // Status Tests
  // ---------------------------------------------------------------------------

  describe('setStatus', () => {
    it('should set active status with black color', async () => {
      await badgeManager.setStatus('active');

      expect(mockChrome.action.setBadgeBackgroundColor).toHaveBeenCalledWith({
        color: '#1a1a1a',
      });
    });

    it('should set inactive status with warm gray color', async () => {
      await badgeManager.setStatus('inactive');

      expect(mockChrome.action.setBadgeBackgroundColor).toHaveBeenCalledWith({
        color: '#a8a49c',
      });
    });

    it('should set processing status with dark warm gray color', async () => {
      await badgeManager.setStatus('processing');

      expect(mockChrome.action.setBadgeBackgroundColor).toHaveBeenCalledWith({
        color: '#5c5850',
      });
    });

    it('should set error status with darker warm gray color', async () => {
      await badgeManager.setStatus('error');

      expect(mockChrome.action.setBadgeBackgroundColor).toHaveBeenCalledWith({
        color: '#3d3a34',
      });
    });

    it('should set filtering status with near black color', async () => {
      await badgeManager.setStatus('filtering');

      expect(mockChrome.action.setBadgeBackgroundColor).toHaveBeenCalledWith({
        color: '#252320',
      });
    });

    it('should set tab-specific status when tabId provided', async () => {
      const tabSpecificManager = new BadgeManager({ tabSpecific: true });
      await tabSpecificManager.setStatus('active', 123);

      expect(mockChrome.action.setBadgeBackgroundColor).toHaveBeenCalledWith({
        color: '#1a1a1a',
        tabId: 123,
      });
    });
  });

  // ---------------------------------------------------------------------------
  // Text/Count Tests
  // ---------------------------------------------------------------------------

  describe('setText', () => {
    it('should set badge text', async () => {
      await badgeManager.setText('5');

      expect(mockChrome.action.setBadgeText).toHaveBeenCalledWith({ text: '5' });
      expect(mockChrome.action.setBadgeTextColor).toHaveBeenCalledWith({ color: '#ffffff' });
    });

    it('should clear badge text with empty string', async () => {
      await badgeManager.setText('');

      expect(mockChrome.action.setBadgeText).toHaveBeenCalledWith({ text: '' });
    });
  });

  describe('incrementCount', () => {
    it('should increment count by 1', async () => {
      await badgeManager.incrementCount();

      const state = badgeManager.getState();
      expect(state.count).toBe(1);
      expect(state.sessionTotal).toBe(1);
    });

    it('should increment count by custom amount', async () => {
      await badgeManager.incrementCount(5);

      const state = badgeManager.getState();
      expect(state.count).toBe(5);
      expect(state.sessionTotal).toBe(5);
    });

    it('should accumulate counts', async () => {
      await badgeManager.incrementCount(3);
      await badgeManager.incrementCount(2);

      const state = badgeManager.getState();
      expect(state.count).toBe(5);
      expect(state.sessionTotal).toBe(5);
    });

    it('should update badge text with count', async () => {
      await badgeManager.incrementCount();

      expect(mockChrome.action.setBadgeText).toHaveBeenCalledWith({ text: '1' });
    });

    it('should show 99+ for counts over max', async () => {
      await badgeManager.incrementCount(100);

      expect(mockChrome.action.setBadgeText).toHaveBeenCalledWith({ text: '99+' });
    });
  });

  describe('decrementCount', () => {
    it('should decrement count', async () => {
      await badgeManager.incrementCount(5);
      await badgeManager.decrementCount(2);

      const state = badgeManager.getState();
      expect(state.count).toBe(3);
    });

    it('should not go below zero', async () => {
      await badgeManager.incrementCount(2);
      await badgeManager.decrementCount(5);

      const state = badgeManager.getState();
      expect(state.count).toBe(0);
    });
  });

  describe('setCount', () => {
    it('should set count to specific value', async () => {
      await badgeManager.setCount(10);

      const state = badgeManager.getState();
      expect(state.count).toBe(10);
    });

    it('should not set negative count', async () => {
      await badgeManager.setCount(-5);

      const state = badgeManager.getState();
      expect(state.count).toBe(0);
    });
  });

  // ---------------------------------------------------------------------------
  // Clear/Reset Tests
  // ---------------------------------------------------------------------------

  describe('clear', () => {
    it('should clear badge and reset count', async () => {
      await badgeManager.incrementCount(10);
      await badgeManager.clear();

      const state = badgeManager.getState();
      expect(state.count).toBe(0);
      expect(mockChrome.action.setBadgeText).toHaveBeenLastCalledWith({ text: '' });
    });

    it('should set status to inactive', async () => {
      await badgeManager.setStatus('active');
      await badgeManager.clear();

      expect(mockChrome.action.setBadgeBackgroundColor).toHaveBeenLastCalledWith({
        color: '#a8a49c',
      });
    });
  });

  describe('resetSession', () => {
    it('should reset session count', async () => {
      await badgeManager.incrementCount(10);
      badgeManager.resetSession();

      expect(badgeManager.getSessionCount()).toBe(0);
      expect(badgeManager.getState().count).toBe(0);
    });
  });

  // ---------------------------------------------------------------------------
  // Filter Action Tests
  // ---------------------------------------------------------------------------

  describe('showFilterAction', () => {
    it('should show exclamation mark briefly', async () => {
      await badgeManager.showFilterAction('profanity');

      expect(mockChrome.action.setBadgeText).toHaveBeenCalledWith({ text: '!' });
      expect(mockChrome.action.setBadgeBackgroundColor).toHaveBeenCalledWith({
        color: '#252320',
      });
    });
  });

  // ---------------------------------------------------------------------------
  // Extension Status Update Tests
  // ---------------------------------------------------------------------------

  describe('updateFromExtensionStatus', () => {
    it('should handle active status', async () => {
      await badgeManager.updateFromExtensionStatus('active');

      expect(mockChrome.action.setBadgeBackgroundColor).toHaveBeenCalledWith({
        color: '#1a1a1a',
      });
    });

    it('should handle inactive status and clear badge', async () => {
      await badgeManager.updateFromExtensionStatus('inactive');

      expect(mockChrome.action.setBadgeBackgroundColor).toHaveBeenCalledWith({
        color: '#a8a49c',
      });
      expect(mockChrome.action.setBadgeText).toHaveBeenCalledWith({ text: '' });
    });

    it('should handle processing status', async () => {
      await badgeManager.updateFromExtensionStatus('processing');

      expect(mockChrome.action.setBadgeBackgroundColor).toHaveBeenCalledWith({
        color: '#5c5850',
      });
    });

    it('should handle error status with exclamation', async () => {
      await badgeManager.updateFromExtensionStatus('error');

      expect(mockChrome.action.setBadgeBackgroundColor).toHaveBeenCalledWith({
        color: '#3d3a34',
      });
      expect(mockChrome.action.setBadgeText).toHaveBeenCalledWith({ text: '!' });
    });

    it('should handle initializing status', async () => {
      await badgeManager.updateFromExtensionStatus('initializing');

      expect(mockChrome.action.setBadgeBackgroundColor).toHaveBeenCalledWith({
        color: '#5c5850',
      });
      expect(mockChrome.action.setBadgeText).toHaveBeenCalledWith({ text: '...' });
    });
  });

  // ---------------------------------------------------------------------------
  // Temporary Badge Tests
  // ---------------------------------------------------------------------------

  describe('showTemporary', () => {
    it('should show temporary badge with custom text', async () => {
      vi.useFakeTimers();

      await badgeManager.showTemporary('OK', 'active', 1000);

      expect(mockChrome.action.setBadgeText).toHaveBeenCalledWith({ text: 'OK' });
      expect(mockChrome.action.setBadgeBackgroundColor).toHaveBeenCalledWith({
        color: '#1a1a1a',
      });

      vi.useRealTimers();
    });
  });

  // ---------------------------------------------------------------------------
  // State Tests
  // ---------------------------------------------------------------------------

  describe('getState', () => {
    it('should return current badge state', async () => {
      await badgeManager.incrementCount(5);
      await badgeManager.setStatus('active');

      const state = badgeManager.getState();

      expect(state.count).toBe(5);
      expect(state.status).toBe('active');
      expect(state.sessionTotal).toBe(5);
    });
  });

  describe('getSessionCount', () => {
    it('should return session filter count', async () => {
      await badgeManager.incrementCount(3);
      await badgeManager.incrementCount(2);

      expect(badgeManager.getSessionCount()).toBe(5);
    });

    it('should persist across clears', async () => {
      await badgeManager.incrementCount(10);
      await badgeManager.clear();

      // Session count is NOT cleared by clear(), only by resetSession()
      // The current implementation resets it, but session total persists
      const state = badgeManager.getState();
      expect(state.sessionTotal).toBe(10);
    });
  });
});

// =============================================================================
// Factory Function Tests
// =============================================================================

describe('createBadgeManager', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should create a BadgeManager instance', () => {
    const manager = createBadgeManager();
    expect(manager).toBeInstanceOf(BadgeManager);
  });

  it('should create instance with config', () => {
    const manager = createBadgeManager({
      maxDisplayCount: 50,
      tabSpecific: true,
    });
    expect(manager).toBeInstanceOf(BadgeManager);
  });
});

// =============================================================================
// BadgeStatus Type Tests
// =============================================================================

describe('BadgeStatus type', () => {
  it('should accept all valid status values', () => {
    const statuses: BadgeStatus[] = ['active', 'inactive', 'processing', 'error', 'filtering'];

    for (const status of statuses) {
      expect(typeof status).toBe('string');
    }
  });
});
