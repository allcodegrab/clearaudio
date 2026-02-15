/**
 * ShudhVaani - Badge Manager
 *
 * Manages the extension icon badge to display filter statistics
 * and status information to users.
 *
 * Features:
 * - Real-time filter count on extension icon
 * - Color-coded status (active, inactive, error)
 * - Session-based counter with reset
 * - Per-tab badge support
 *
 * @module background/badge-manager
 */

import { logger } from '@/shared/utils/logger';
import type { ExtensionStatus, FilterCategory } from '@/shared/types';

const log = logger.child('BadgeManager');

// =============================================================================
// Types & Interfaces
// =============================================================================

/**
 * Badge status for visual indicator
 */
export type BadgeStatus = 'active' | 'inactive' | 'processing' | 'error' | 'filtering';

/**
 * Badge configuration
 */
export interface BadgeConfig {
  /** Maximum count to display before showing "99+" */
  readonly maxDisplayCount: number;
  /** Auto-clear badge after this many milliseconds (0 = never) */
  readonly autoClearMs: number;
  /** Show badge on specific tab only (null = global) */
  readonly tabSpecific: boolean;
}

/**
 * Badge colors for different statuses
 */
const BADGE_COLORS: Record<BadgeStatus, string> = {
  active: '#1a1a1a', // Black - actively filtering
  inactive: '#a8a49c', // Warm gray - extension disabled
  processing: '#5c5850', // Dark warm gray - processing audio
  error: '#3d3a34', // Darker warm gray - error state
  filtering: '#252320', // Near black - filter action in progress
};

/**
 * Default badge configuration
 */
const DEFAULT_CONFIG: BadgeConfig = {
  maxDisplayCount: 99,
  autoClearMs: 0,
  tabSpecific: false,
};

// =============================================================================
// Badge Manager Class
// =============================================================================

/**
 * Badge Manager for extension icon badge control
 *
 * Manages the badge displayed on the extension icon in the browser toolbar.
 * Shows filter count and status through color-coded badges.
 *
 * @example
 * ```typescript
 * const badgeManager = new BadgeManager();
 *
 * // Increment filter count
 * badgeManager.incrementCount();
 *
 * // Set status
 * badgeManager.setStatus('active');
 *
 * // Clear badge
 * badgeManager.clear();
 * ```
 */
export class BadgeManager {
  private config: BadgeConfig;
  private currentCount = 0;
  private currentStatus: BadgeStatus = 'inactive';
  private autoClearTimeout: ReturnType<typeof setTimeout> | null = null;
  private sessionFilterCount = 0;

  constructor(config: Partial<BadgeConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  // ===========================================================================
  // Public API
  // ===========================================================================

  /**
   * Initialize the badge manager
   */
  async initialize(): Promise<void> {
    log.info('Initializing badge manager');

    // Set initial state - inactive with no count
    await this.clear();

    log.info('Badge manager initialized');
  }

  /**
   * Set the badge status (changes background color)
   *
   * @param status - The status to display
   * @param tabId - Optional tab ID for tab-specific badge
   */
  async setStatus(status: BadgeStatus, tabId?: number): Promise<void> {
    this.currentStatus = status;

    try {
      const color = BADGE_COLORS[status];

      if (this.config.tabSpecific && tabId !== undefined) {
        await chrome.action.setBadgeBackgroundColor({ color, tabId });
      } else {
        await chrome.action.setBadgeBackgroundColor({ color });
      }

      log.debug('Badge status set', { status, color, tabId });
    } catch (error) {
      log.error('Failed to set badge status', { status, error });
    }
  }

  /**
   * Set badge text to show count or custom text
   *
   * @param text - Text to display (empty string clears)
   * @param tabId - Optional tab ID for tab-specific badge
   */
  async setText(text: string, tabId?: number): Promise<void> {
    try {
      if (this.config.tabSpecific && tabId !== undefined) {
        await chrome.action.setBadgeText({ text, tabId });
      } else {
        await chrome.action.setBadgeText({ text });
      }

      // Set text color to white for visibility
      await chrome.action.setBadgeTextColor({ color: '#ffffff' });

      log.debug('Badge text set', { text, tabId });
    } catch (error) {
      log.error('Failed to set badge text', { text, error });
    }
  }

  /**
   * Increment the filter count and update badge
   *
   * @param amount - Amount to increment (default: 1)
   * @param tabId - Optional tab ID for tab-specific badge
   */
  async incrementCount(amount = 1, tabId?: number): Promise<void> {
    this.currentCount += amount;
    this.sessionFilterCount += amount;

    await this.updateCountDisplay(tabId);

    // Setup auto-clear if configured
    if (this.config.autoClearMs > 0) {
      this.scheduleAutoClear();
    }
  }

  /**
   * Decrement the filter count
   *
   * @param amount - Amount to decrement (default: 1)
   * @param tabId - Optional tab ID for tab-specific badge
   */
  async decrementCount(amount = 1, tabId?: number): Promise<void> {
    this.currentCount = Math.max(0, this.currentCount - amount);
    await this.updateCountDisplay(tabId);
  }

  /**
   * Set the count to a specific value
   *
   * @param count - The count to display
   * @param tabId - Optional tab ID for tab-specific badge
   */
  async setCount(count: number, tabId?: number): Promise<void> {
    this.currentCount = Math.max(0, count);
    await this.updateCountDisplay(tabId);
  }

  /**
   * Clear the badge (remove text and reset to inactive)
   *
   * @param tabId - Optional tab ID for tab-specific badge
   */
  async clear(tabId?: number): Promise<void> {
    this.currentCount = 0;
    this.cancelAutoClear();

    try {
      if (this.config.tabSpecific && tabId !== undefined) {
        await chrome.action.setBadgeText({ text: '', tabId });
      } else {
        await chrome.action.setBadgeText({ text: '' });
      }

      await this.setStatus('inactive', tabId);
      log.debug('Badge cleared', { tabId });
    } catch (error) {
      log.error('Failed to clear badge', { error });
    }
  }

  /**
   * Show a temporary notification badge
   *
   * @param text - Text to show
   * @param status - Status color
   * @param durationMs - How long to show (default: 3000ms)
   * @param tabId - Optional tab ID
   */
  async showTemporary(
    text: string,
    status: BadgeStatus,
    durationMs = 3000,
    tabId?: number
  ): Promise<void> {
    await this.setText(text, tabId);
    await this.setStatus(status, tabId);

    setTimeout(() => {
      // Restore previous state
      void this.updateCountDisplay(tabId);
      void this.setStatus(this.currentStatus, tabId);
    }, durationMs);
  }

  /**
   * Show filtering indicator (brief flash when filter is applied)
   *
   * @param category - The filter category that was triggered
   * @param tabId - Optional tab ID
   */
  async showFilterAction(category: FilterCategory, tabId?: number): Promise<void> {
    // Show a brief "!" indicator
    await this.setText('!', tabId);
    await this.setStatus('filtering', tabId);

    // Return to count display after 500ms
    setTimeout(() => {
      void this.updateCountDisplay(tabId);
      void this.setStatus('active', tabId);
    }, 500);

    log.debug('Filter action shown', { category, tabId });
  }

  /**
   * Reset session statistics
   */
  resetSession(): void {
    this.sessionFilterCount = 0;
    this.currentCount = 0;
    log.info('Badge session reset');
  }

  /**
   * Get current badge state
   */
  getState(): {
    count: number;
    status: BadgeStatus;
    sessionTotal: number;
  } {
    return {
      count: this.currentCount,
      status: this.currentStatus,
      sessionTotal: this.sessionFilterCount,
    };
  }

  /**
   * Get session filter count
   */
  getSessionCount(): number {
    return this.sessionFilterCount;
  }

  /**
   * Update badge based on extension status
   *
   * @param status - Extension status
   * @param tabId - Optional tab ID
   */
  async updateFromExtensionStatus(status: ExtensionStatus, tabId?: number): Promise<void> {
    switch (status) {
      case 'active':
        await this.setStatus('active', tabId);
        break;
      case 'inactive':
        await this.setStatus('inactive', tabId);
        await this.setText('', tabId);
        break;
      case 'processing':
        await this.setStatus('processing', tabId);
        break;
      case 'error':
        await this.setStatus('error', tabId);
        await this.setText('!', tabId);
        break;
      case 'initializing':
        await this.setStatus('processing', tabId);
        await this.setText('...', tabId);
        break;
    }
  }

  // ===========================================================================
  // Private Methods
  // ===========================================================================

  /**
   * Update the badge to show current count
   */
  private async updateCountDisplay(tabId?: number): Promise<void> {
    let displayText: string;

    if (this.currentCount === 0) {
      displayText = '';
    } else if (this.currentCount > this.config.maxDisplayCount) {
      displayText = `${this.config.maxDisplayCount}+`;
    } else {
      displayText = this.currentCount.toString();
    }

    await this.setText(displayText, tabId);

    // Set appropriate status color when showing count
    if (this.currentCount > 0) {
      await this.setStatus('active', tabId);
    }
  }

  /**
   * Schedule auto-clear of badge
   */
  private scheduleAutoClear(): void {
    this.cancelAutoClear();

    this.autoClearTimeout = setTimeout(() => {
      this.clear().catch((error) => {
        log.error('Auto-clear failed', { error });
      });
    }, this.config.autoClearMs);
  }

  /**
   * Cancel scheduled auto-clear
   */
  private cancelAutoClear(): void {
    if (this.autoClearTimeout) {
      clearTimeout(this.autoClearTimeout);
      this.autoClearTimeout = null;
    }
  }
}

// =============================================================================
// Factory & Singleton
// =============================================================================

/**
 * Create a new BadgeManager instance
 */
export function createBadgeManager(config?: Partial<BadgeConfig>): BadgeManager {
  return new BadgeManager(config);
}

/**
 * Default singleton instance
 */
export const badgeManager = new BadgeManager();
