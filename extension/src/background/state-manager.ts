/**
 * ShudhVaani - State Manager
 * Manages global extension state
 */

import type {
  ExtensionState,
  FilterCategory,
  FilterStatistics,
  LanguageCode,
  TabState,
  Unsubscribe,
  UserSettings,
} from '@/shared/types';
import { DEFAULT_SETTINGS, STORAGE_KEYS } from '@/shared/constants';
import { logger } from '@/shared/utils/logger';
import { storage } from '@/shared/utils/storage';

const log = logger.child('StateManager');

/**
 * State change listener type
 */
type StateListener = (state: ExtensionState) => void;

/**
 * Settings change listener type
 */
type SettingsListener = (settings: UserSettings) => void;

/**
 * Default statistics
 */
const DEFAULT_STATISTICS: FilterStatistics = {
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
};

/**
 * State Manager class
 */
export class StateManager {
  private state: ExtensionState;
  private settings: UserSettings;
  private statistics: FilterStatistics;
  private stateListeners: Set<StateListener>;
  private settingsListeners: Set<SettingsListener>;
  private storageUnsubscribe: Unsubscribe | null;

  constructor() {
    this.state = {
      isInitialized: false,
      globalEnabled: true,
      activeTabs: new Map(),
      modelsLoaded: [],
    };
    this.settings = DEFAULT_SETTINGS;
    this.statistics = DEFAULT_STATISTICS;
    this.stateListeners = new Set();
    this.settingsListeners = new Set();
    this.storageUnsubscribe = null;
  }

  /**
   * Initialize the state manager
   */
  async initialize(): Promise<void> {
    log.info('Initializing state manager');

    // Load settings from storage
    await this.loadSettings();

    // Load statistics from storage
    await this.loadStatistics();

    // Subscribe to storage changes
    this.storageUnsubscribe = storage.onChange((changes, areaName) => {
      this.handleStorageChange(changes, areaName);
    });

    // Mark as initialized
    this.state = {
      ...this.state,
      isInitialized: true,
      globalEnabled: this.settings.enabled,
    };

    this.notifyStateListeners();
    log.info('State manager initialized');
  }

  /**
   * Load settings from storage
   */
  private async loadSettings(): Promise<void> {
    try {
      const saved = await storage.local.get<UserSettings>(STORAGE_KEYS.SETTINGS);
      if (saved) {
        this.settings = { ...DEFAULT_SETTINGS, ...saved };
        log.debug('Loaded settings from storage');
      } else {
        // First run - save defaults
        await this.saveSettings();
        log.info('Saved default settings');
      }
    } catch (error) {
      log.error('Failed to load settings', { error });
    }
  }

  /**
   * Save settings to storage
   */
  private async saveSettings(): Promise<void> {
    try {
      await storage.local.set(STORAGE_KEYS.SETTINGS, this.settings);
      log.debug('Saved settings to storage');
    } catch (error) {
      log.error('Failed to save settings', { error });
    }
  }

  /**
   * Load statistics from storage
   */
  private async loadStatistics(): Promise<void> {
    try {
      const saved = await storage.local.get<FilterStatistics>(STORAGE_KEYS.STATISTICS);
      if (saved) {
        this.statistics = saved;
        log.debug('Loaded statistics from storage');
      }
    } catch (error) {
      log.error('Failed to load statistics', { error });
    }
  }

  /**
   * Save statistics to storage
   */
  private async saveStatistics(): Promise<void> {
    try {
      await storage.local.set(STORAGE_KEYS.STATISTICS, this.statistics);
    } catch (error) {
      log.error('Failed to save statistics', { error });
    }
  }

  /**
   * Handle storage changes from other contexts
   */
  private handleStorageChange(
    changes: Record<string, chrome.storage.StorageChange>,
    areaName: 'local' | 'sync'
  ): void {
    if (areaName !== 'local') {return;}

    const settingsChange = changes[STORAGE_KEYS.SETTINGS];
    if (settingsChange?.newValue) {
      const newSettings = settingsChange.newValue as UserSettings;
      this.settings = newSettings;
      this.state = {
        ...this.state,
        globalEnabled: newSettings.enabled,
      };
      this.notifySettingsListeners();
      this.notifyStateListeners();
    }
  }

  /**
   * Get current state
   */
  getState(): ExtensionState {
    return this.state;
  }

  /**
   * Get current settings
   */
  getSettings(): UserSettings {
    return this.settings;
  }

  /**
   * Get current statistics
   */
  getStatistics(): FilterStatistics {
    return this.statistics;
  }

  /**
   * Update settings
   */
  async updateSettings(updates: Partial<UserSettings>): Promise<void> {
    this.settings = { ...this.settings, ...updates };

    // Update global enabled state
    if ('enabled' in updates) {
      this.state = {
        ...this.state,
        globalEnabled: updates.enabled ?? this.state.globalEnabled,
      };
      this.notifyStateListeners();
    }

    await this.saveSettings();
    this.notifySettingsListeners();
    log.info('Settings updated', { keys: Object.keys(updates) });
  }

  /**
   * Reset settings to defaults
   */
  async resetSettings(): Promise<void> {
    this.settings = { ...DEFAULT_SETTINGS, firstInstallDate: this.settings.firstInstallDate };
    this.state = {
      ...this.state,
      globalEnabled: this.settings.enabled,
    };
    await this.saveSettings();
    this.notifySettingsListeners();
    this.notifyStateListeners();
    log.info('Settings reset to defaults');
  }

  /**
   * Update statistics
   */
  async updateStatistics(updates: Partial<FilterStatistics>): Promise<void> {
    this.statistics = {
      ...this.statistics,
      ...updates,
      lastUpdated: Date.now(),
    };
    await this.saveStatistics();
  }

  /**
   * Reset statistics
   */
  async resetStatistics(): Promise<void> {
    this.statistics = {
      ...DEFAULT_STATISTICS,
      sessionStart: Date.now(),
    };
    await this.saveStatistics();
    log.info('Statistics reset');
  }

  /**
   * Increment a statistics field
   */
  incrementStatistics(field: keyof Pick<FilterStatistics, 'totalDetections' | 'totalFiltered' | 'audioProcessedMs'>, amount: number): void {
    this.statistics = {
      ...this.statistics,
      [field]: (this.statistics[field] as number) + amount,
      lastUpdated: Date.now(),
    };
    // Debounce save
    this.scheduleSaveStatistics();
  }

  /**
   * Increment category statistic
   */
  incrementCategoryStatistic(category: FilterCategory, amount: number): void {
    this.statistics = {
      ...this.statistics,
      byCategory: {
        ...this.statistics.byCategory,
        [category]: this.statistics.byCategory[category] + amount,
      },
      lastUpdated: Date.now(),
    };
    this.scheduleSaveStatistics();
  }

  /**
   * Increment language statistic
   */
  incrementLanguageStatistic(language: LanguageCode, amount: number): void {
    this.statistics = {
      ...this.statistics,
      byLanguage: {
        ...this.statistics.byLanguage,
        [language]: this.statistics.byLanguage[language] + amount,
      },
      lastUpdated: Date.now(),
    };
    this.scheduleSaveStatistics();
  }

  private saveStatisticsTimeout: ReturnType<typeof setTimeout> | null = null;

  /**
   * Schedule debounced save of statistics
   */
  private scheduleSaveStatistics(): void {
    if (this.saveStatisticsTimeout) {
      clearTimeout(this.saveStatisticsTimeout);
    }
    this.saveStatisticsTimeout = setTimeout(() => {
      void this.saveStatistics();
      this.saveStatisticsTimeout = null;
    }, 1000);
  }

  /**
   * Set tab state
   */
  setTabState(tabId: number, tabState: TabState): void {
    const newActiveTabs = new Map(this.state.activeTabs);
    newActiveTabs.set(tabId, tabState);
    this.state = {
      ...this.state,
      activeTabs: newActiveTabs,
    };
    this.notifyStateListeners();
  }

  /**
   * Get tab state
   */
  getTabState(tabId: number): TabState | undefined {
    return this.state.activeTabs.get(tabId);
  }

  /**
   * Remove tab state
   */
  removeTabState(tabId: number): void {
    const newActiveTabs = new Map(this.state.activeTabs);
    newActiveTabs.delete(tabId);
    this.state = {
      ...this.state,
      activeTabs: newActiveTabs,
    };
    this.notifyStateListeners();
  }

  /**
   * Update models loaded
   */
  setModelsLoaded(models: string[]): void {
    this.state = {
      ...this.state,
      modelsLoaded: models,
    };
    this.notifyStateListeners();
  }

  /**
   * Subscribe to state changes
   */
  onStateChange(listener: StateListener): Unsubscribe {
    this.stateListeners.add(listener);
    return () => {
      this.stateListeners.delete(listener);
    };
  }

  /**
   * Subscribe to settings changes
   */
  onSettingsChange(listener: SettingsListener): Unsubscribe {
    this.settingsListeners.add(listener);
    return () => {
      this.settingsListeners.delete(listener);
    };
  }

  /**
   * Notify all state listeners
   */
  private notifyStateListeners(): void {
    for (const listener of this.stateListeners) {
      try {
        listener(this.state);
      } catch (error) {
        log.error('State listener error', { error });
      }
    }
  }

  /**
   * Notify all settings listeners
   */
  private notifySettingsListeners(): void {
    for (const listener of this.settingsListeners) {
      try {
        listener(this.settings);
      } catch (error) {
        log.error('Settings listener error', { error });
      }
    }
  }

  /**
   * Cleanup
   */
  dispose(): void {
    if (this.storageUnsubscribe) {
      this.storageUnsubscribe();
      this.storageUnsubscribe = null;
    }
    this.stateListeners.clear();
    this.settingsListeners.clear();
  }
}
