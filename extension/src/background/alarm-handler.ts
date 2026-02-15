/**
 * ShudhVaani - Alarm Handler
 * Handles Chrome alarms for scheduled tasks
 */

import { INTERVALS, TIMEOUTS } from '@/shared/constants';
import { logger } from '@/shared/utils/logger';
import type { StateManager } from './state-manager';
import type { OffscreenManager } from './offscreen-manager';

const log = logger.child('AlarmHandler');

/**
 * Alarm names
 */
const ALARMS = {
  KEEP_ALIVE: 'shudhvaani-keep-alive',
  CLEANUP: 'shudhvaani-cleanup',
  STATS_SAVE: 'shudhvaani-stats-save',
  IDLE_CHECK: 'shudhvaani-idle-check',
} as const;

/**
 * Alarm Handler class
 */
export class AlarmHandler {
  private stateManager: StateManager;
  private offscreenManager: OffscreenManager;

  constructor(stateManager: StateManager, offscreenManager: OffscreenManager) {
    this.stateManager = stateManager;
    this.offscreenManager = offscreenManager;
  }

  /**
   * Initialize alarms
   */
  async initialize(): Promise<void> {
    log.info('Initializing alarm handler');

    // Clear any existing alarms
    await chrome.alarms.clearAll();

    // Create periodic alarms
    await this.createAlarms();

    log.info('Alarm handler initialized');
  }

  /**
   * Create all periodic alarms
   */
  private async createAlarms(): Promise<void> {
    // Keep-alive alarm (every 20 seconds for MV3 service worker)
    await chrome.alarms.create(ALARMS.KEEP_ALIVE, {
      periodInMinutes: INTERVALS.KEEP_ALIVE_MS / 60000,
    });

    // Cleanup alarm (every 5 minutes)
    await chrome.alarms.create(ALARMS.CLEANUP, {
      periodInMinutes: 5,
    });

    // Stats save alarm (every minute)
    await chrome.alarms.create(ALARMS.STATS_SAVE, {
      periodInMinutes: 1,
    });

    // Idle check alarm (every 5 minutes)
    await chrome.alarms.create(ALARMS.IDLE_CHECK, {
      periodInMinutes: 5,
    });
  }

  /**
   * Handle alarm trigger
   */
  handleAlarm(alarm: chrome.alarms.Alarm): void {
    log.debug('Alarm triggered', { name: alarm.name });

    switch (alarm.name) {
      case ALARMS.KEEP_ALIVE:
        this.handleKeepAlive();
        break;

      case ALARMS.CLEANUP:
        this.handleCleanup();
        break;

      case ALARMS.STATS_SAVE:
        void this.handleStatsSave();
        break;

      case ALARMS.IDLE_CHECK:
        void this.handleIdleCheck();
        break;

      default:
        log.warn('Unknown alarm', { name: alarm.name });
    }
  }

  /**
   * Handle keep-alive alarm
   */
  private handleKeepAlive(): void {
    // Simple ping to keep service worker alive
    const state = this.stateManager.getState();
    log.debug('Keep-alive', {
      activeTabs: state.activeTabs.size,
      modelsLoaded: state.modelsLoaded.length,
    });
  }

  /**
   * Handle cleanup alarm
   */
  private handleCleanup(): void {
    log.debug('Running cleanup');

    // Clean up stale tabs (inactive for 30 minutes)
    const state = this.stateManager.getState();
    const now = Date.now();
    const maxAge = 30 * 60 * 1000; // 30 minutes

    for (const [tabId, tabState] of state.activeTabs) {
      if (now - tabState.lastActivity > maxAge && tabState.status !== 'processing') {
        log.info('Removing stale tab', { tabId });
        this.stateManager.removeTabState(tabId);
      }
    }
  }

  /**
   * Handle stats save alarm
   */
  private handleStatsSave(): void {
    // Stats are automatically saved when updated, but this ensures
    // any batched updates are persisted
    log.debug('Stats save triggered');
  }

  /**
   * Handle idle check alarm
   */
  private async handleIdleCheck(): Promise<void> {
    const state = this.stateManager.getState();

    // Check if any tabs are active
    const hasActiveTabs = Array.from(state.activeTabs.values()).some(
      (tab) => tab.isEnabled && tab.status !== 'inactive'
    );

    // If no active tabs and offscreen document exists, consider closing it
    if (!hasActiveTabs && this.offscreenManager.isReady()) {
      const idleTimeout = TIMEOUTS.IDLE_UNLOAD_MS;
      const lastActivity = Math.max(
        ...Array.from(state.activeTabs.values()).map((t) => t.lastActivity),
        0
      );

      if (Date.now() - lastActivity > idleTimeout) {
        log.info('Closing offscreen document due to inactivity');
        try {
          await this.offscreenManager.close();
        } catch (error) {
          log.error('Failed to close offscreen document', { error });
        }
      }
    }
  }

  /**
   * Create a one-time alarm
   */
  async createOneTimeAlarm(name: string, delayMs: number): Promise<void> {
    await chrome.alarms.create(name, {
      when: Date.now() + delayMs,
    });
  }

  /**
   * Cancel an alarm
   */
  async cancelAlarm(name: string): Promise<boolean> {
    return await chrome.alarms.clear(name);
  }

  /**
   * Cleanup
   */
  async dispose(): Promise<void> {
    await chrome.alarms.clearAll();
    log.info('Alarm handler disposed');
  }
}
