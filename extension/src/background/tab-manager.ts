/**
 * ShudhVaani - Tab Manager
 * Manages tab-specific state and lifecycle
 */

import type { TabState } from '@/shared/types';
import { SUPPORTED_PLATFORMS } from '@/shared/constants';
import { logger } from '@/shared/utils/logger';
import type { StateManager } from './state-manager';

const log = logger.child('TabManager');

/**
 * Tab Manager class
 */
export class TabManager {
  private stateManager: StateManager;

  constructor(stateManager: StateManager) {
    this.stateManager = stateManager;
  }

  /**
   * Check if URL is a supported platform
   */
  isSupportedUrl(url: string): boolean {
    try {
      const urlObj = new URL(url);
      const hostname = urlObj.hostname;

      for (const platform of Object.values(SUPPORTED_PLATFORMS)) {
        if (!platform.supported) {continue;}

        for (const pattern of platform.patterns) {
          // Convert glob pattern to regex
          const regexPattern = pattern
            .replace(/\*/g, '.*')
            .replace(/\//g, '\\/')
            .replace(/\./g, '\\.');

          const regex = new RegExp(`^${regexPattern}$`);
          const testUrl = `${urlObj.protocol}//${hostname}${urlObj.pathname}`;

          if (regex.test(testUrl)) {
            return true;
          }
        }
      }

      return false;
    } catch {
      return false;
    }
  }

  /**
   * Get platform name from URL
   */
  getPlatformName(url: string): string | null {
    try {
      const hostname = new URL(url).hostname;

      for (const [key, platform] of Object.entries(SUPPORTED_PLATFORMS)) {
        for (const pattern of platform.patterns) {
          if (pattern.includes(hostname.replace('www.', ''))) {
            return key;
          }
        }
      }

      return null;
    } catch {
      return null;
    }
  }

  /**
   * Activate filtering for a tab
   */
  activateTab(tabId: number, url: string): void {
    log.info('Activating tab', { tabId, url });

    const tabState: TabState = {
      tabId,
      url,
      status: 'initializing',
      isEnabled: true,
      hasAudio: false,
      lastActivity: Date.now(),
    };

    this.stateManager.setTabState(tabId, tabState);

    // Update status to active after initialization
    this.stateManager.setTabState(tabId, {
      ...tabState,
      status: 'active',
    });

    log.info('Tab activated', { tabId });
  }

  /**
   * Deactivate filtering for a tab
   */
  deactivateTab(tabId: number): void {
    log.info('Deactivating tab', { tabId });

    const currentState = this.stateManager.getTabState(tabId);
    if (currentState) {
      this.stateManager.setTabState(tabId, {
        ...currentState,
        status: 'inactive',
        isEnabled: false,
      });
    }
  }

  /**
   * Handle tab URL update
   */
  handleTabUpdate(tabId: number, url: string): void {
    const currentState = this.stateManager.getTabState(tabId);

    // If tab was active and URL changed significantly, update state
    if (currentState) {
      const wasSupported = this.isSupportedUrl(currentState.url);
      const isSupported = this.isSupportedUrl(url);

      if (wasSupported && !isSupported) {
        // Navigated away from supported site
        log.info('Tab navigated away from supported site', { tabId });
        this.deactivateTab(tabId);
      } else if (currentState.isEnabled) {
        // Update URL in state
        this.stateManager.setTabState(tabId, {
          ...currentState,
          url,
          lastActivity: Date.now(),
        });
      }
    }
  }

  /**
   * Handle tab removal
   */
  handleTabRemove(tabId: number): void {
    log.debug('Tab removed', { tabId });
    this.stateManager.removeTabState(tabId);
  }

  /**
   * Handle tab activation (user switched to tab)
   */
  handleTabActivate(tabId: number): void {
    const tabState = this.stateManager.getTabState(tabId);
    if (tabState?.isEnabled) {
      this.stateManager.setTabState(tabId, {
        ...tabState,
        lastActivity: Date.now(),
      });
    }
  }

  /**
   * Get all active tabs
   */
  getActiveTabs(): TabState[] {
    const state = this.stateManager.getState();
    return Array.from(state.activeTabs.values()).filter(
      (tab) => tab.isEnabled && tab.status === 'active'
    );
  }

  /**
   * Check if any tabs are actively processing
   */
  hasActiveProcessing(): boolean {
    const state = this.stateManager.getState();
    for (const tab of state.activeTabs.values()) {
      if (tab.status === 'processing') {
        return true;
      }
    }
    return false;
  }

  /**
   * Set tab status
   */
  setTabStatus(tabId: number, status: TabState['status'], error?: string): void {
    const currentState = this.stateManager.getTabState(tabId);
    if (currentState) {
      const newState: TabState = {
        ...currentState,
        status,
        lastActivity: Date.now(),
      };
      // Only include error if it's defined
      if (error !== undefined) {
        (newState as { error: string }).error = error;
      }
      this.stateManager.setTabState(tabId, newState);
    }
  }

  /**
   * Clean up stale tabs (not active for a while)
   */
  cleanupStaleTabs(maxAgeMs: number = 30 * 60 * 1000): void {
    const state = this.stateManager.getState();
    const now = Date.now();
    const staleTabs: number[] = [];

    for (const [tabId, tabState] of state.activeTabs) {
      if (now - tabState.lastActivity > maxAgeMs) {
        staleTabs.push(tabId);
      }
    }

    for (const tabId of staleTabs) {
      log.info('Cleaning up stale tab', { tabId });
      this.stateManager.removeTabState(tabId);
    }
  }
}
