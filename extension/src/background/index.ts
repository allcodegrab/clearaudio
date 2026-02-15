/**
 * ShudhVaani - Background Service Worker
 * Main entry point for the extension's background process
 */

import { logger } from '@/shared/utils/logger';
import { database, requestPersistence, runMigrations, storageQuota } from '@/shared/utils';
import { StateManager } from './state-manager';
import { MessageRouter } from './message-router';
import { OffscreenManager } from './offscreen-manager';
import { TabManager } from './tab-manager';
import { AlarmHandler } from './alarm-handler';
import { CaptureController } from './capture-controller';
import { BadgeManager } from './badge-manager';

const log = logger.child('Background');

// =============================================================================
// Global State
// =============================================================================

let isInitialized = false;
let stateManager: StateManager;
let messageRouter: MessageRouter;
let offscreenManager: OffscreenManager;
let tabManager: TabManager;
let alarmHandler: AlarmHandler;
let captureController: CaptureController;
let badgeManager: BadgeManager;

// =============================================================================
// Initialization
// =============================================================================

/**
 * Initialize the background service worker
 */
async function initialize(): Promise<void> {
  if (isInitialized) {
    log.warn('Background already initialized');
    return;
  }

  log.info('Initializing background service worker');

  try {
    // Initialize database and run migrations
    await database.initialize();
    await runMigrations();
    log.info('Database initialized');

    // Request persistent storage (non-blocking)
    void requestPersistence().then((granted) => {
      log.info('Persistent storage', { granted });
    });

    // Check storage quota and run cleanup if needed
    const quotaInfo = await storageQuota.getUsageInfo();
    log.info('Storage quota', {
      used: storageQuota.formatBytes(quotaInfo.totalUsed),
      status: quotaInfo.status,
    });

    if (quotaInfo.status !== 'ok') {
      void storageQuota.autoCleanupIfNeeded().then((result) => {
        if (result) {
          log.info('Auto cleanup completed', { bytesFreed: result.bytesFreed });
        }
      });
    }

    // Initialize state manager
    stateManager = new StateManager();
    await stateManager.initialize();

    // Initialize tab manager
    tabManager = new TabManager(stateManager);

    // Initialize offscreen manager
    offscreenManager = new OffscreenManager();

    // Initialize capture controller
    captureController = new CaptureController(stateManager, offscreenManager);

    // Initialize alarm handler
    alarmHandler = new AlarmHandler(stateManager, offscreenManager);
    await alarmHandler.initialize();

    // Initialize badge manager
    badgeManager = new BadgeManager();
    await badgeManager.initialize();

    // Initialize message router (with badge manager for filter notifications)
    messageRouter = new MessageRouter(stateManager, tabManager, offscreenManager, badgeManager);
    messageRouter.initialize();

    isInitialized = true;
    log.info('Background service worker initialized successfully');
  } catch (error) {
    log.error('Failed to initialize background service worker', { error });
    throw error;
  }
}

// =============================================================================
// Event Listeners
// =============================================================================

/**
 * Handle extension install/update
 */
chrome.runtime.onInstalled.addListener((details) => {
  log.info('Extension installed/updated', { reason: details.reason });

  if (details.reason === 'install') {
    // First install - open onboarding welcome page
    void chrome.tabs.create({
      url: chrome.runtime.getURL('onboarding.html'),
    });
  } else if (details.reason === 'update') {
    // Extension updated
    log.info('Extension updated', {
      previousVersion: details.previousVersion,
    });
  }

  // Initialize if not already done
  if (!isInitialized) {
    void initialize();
  }
});

/**
 * Handle service worker startup
 */
chrome.runtime.onStartup.addListener(() => {
  log.info('Browser started, initializing extension');
  if (!isInitialized) {
    void initialize();
  }
});

/**
 * Handle tab updates
 */
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (isInitialized && changeInfo.status === 'complete' && tab.url) {
    tabManager.handleTabUpdate(tabId, tab.url);
  }
});

/**
 * Handle tab removal
 */
chrome.tabs.onRemoved.addListener((tabId) => {
  if (isInitialized) {
    tabManager.handleTabRemove(tabId);
    // Stop capture if this tab was being captured
    void captureController.handleTabClosed(tabId);
  }
});

/**
 * Handle tab activation
 */
chrome.tabs.onActivated.addListener((activeInfo) => {
  if (isInitialized) {
    tabManager.handleTabActivate(activeInfo.tabId);
  }
});

/**
 * Handle alarms
 */
chrome.alarms.onAlarm.addListener((alarm) => {
  if (isInitialized) {
    alarmHandler.handleAlarm(alarm);
  }
});

// =============================================================================
// Keep Alive (for MV3 service worker)
// =============================================================================

/**
 * Keep the service worker alive during active processing
 */
const KEEP_ALIVE_INTERVAL = 20 * 1000; // 20 seconds

let keepAliveIntervalId: ReturnType<typeof setInterval> | null = null;

function startKeepAlive(): void {
  if (keepAliveIntervalId) {return;}

  keepAliveIntervalId = setInterval(() => {
    // Simple ping to keep service worker alive
    log.debug('Keep-alive ping');
  }, KEEP_ALIVE_INTERVAL);
}

function stopKeepAlive(): void {
  if (keepAliveIntervalId) {
    clearInterval(keepAliveIntervalId);
    keepAliveIntervalId = null;
  }
}

// Export for use by other modules
export function setKeepAlive(active: boolean): void {
  if (active) {
    startKeepAlive();
  } else {
    stopKeepAlive();
  }
}

// =============================================================================
// Self-initialization
// =============================================================================

// Initialize on script load
initialize().catch((error) => {
  log.error('Critical: Failed to initialize extension', { error });
});
