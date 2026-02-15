/**
 * ShudhVaani - Storage Utility
 * Type-safe wrapper around Chrome Storage APIs
 */

import type { Unsubscribe } from '../types';
import { logger } from './logger';

const log = logger.child('Storage');

/**
 * Storage change callback type
 */
type StorageChangeCallback = (
  changes: Record<string, chrome.storage.StorageChange>,
  areaName: 'local' | 'sync'
) => void;

/**
 * Local storage operations
 */
const local = {
  /**
   * Get a value from local storage
   */
  async get<T>(key: string): Promise<T | undefined> {
    try {
      const result = await chrome.storage.local.get(key);
      return result[key] as T | undefined;
    } catch (error) {
      log.error('Failed to get from local storage', { key, error });
      throw error;
    }
  },

  /**
   * Set a value in local storage
   */
  async set<T>(key: string, value: T): Promise<void> {
    try {
      await chrome.storage.local.set({ [key]: value });
      log.debug('Saved to local storage', { key });
    } catch (error) {
      log.error('Failed to set in local storage', { key, error });
      throw error;
    }
  },

  /**
   * Remove a value from local storage
   */
  async remove(key: string): Promise<void> {
    try {
      await chrome.storage.local.remove(key);
      log.debug('Removed from local storage', { key });
    } catch (error) {
      log.error('Failed to remove from local storage', { key, error });
      throw error;
    }
  },

  /**
   * Clear all local storage
   */
  async clear(): Promise<void> {
    try {
      await chrome.storage.local.clear();
      log.info('Cleared local storage');
    } catch (error) {
      log.error('Failed to clear local storage', { error });
      throw error;
    }
  },

  /**
   * Get multiple values from local storage
   */
  async getMany<T extends Record<string, unknown>>(keys: string[]): Promise<Partial<T>> {
    try {
      const result = await chrome.storage.local.get(keys);
      return result as Partial<T>;
    } catch (error) {
      log.error('Failed to get many from local storage', { keys, error });
      throw error;
    }
  },

  /**
   * Set multiple values in local storage
   */
  async setMany<T extends Record<string, unknown>>(items: T): Promise<void> {
    try {
      await chrome.storage.local.set(items);
      log.debug('Saved many to local storage', { keys: Object.keys(items) });
    } catch (error) {
      log.error('Failed to set many in local storage', { error });
      throw error;
    }
  },

  /**
   * Get bytes in use for local storage
   */
  async getBytesInUse(keys?: string | string[]): Promise<number> {
    try {
      return await chrome.storage.local.getBytesInUse(keys);
    } catch (error) {
      log.error('Failed to get bytes in use', { error });
      throw error;
    }
  },
};

/**
 * Sync storage operations
 */
const sync = {
  /**
   * Get a value from sync storage
   */
  async get<T>(key: string): Promise<T | undefined> {
    try {
      const result = await chrome.storage.sync.get(key);
      return result[key] as T | undefined;
    } catch (error) {
      log.error('Failed to get from sync storage', { key, error });
      throw error;
    }
  },

  /**
   * Set a value in sync storage
   */
  async set<T>(key: string, value: T): Promise<void> {
    try {
      await chrome.storage.sync.set({ [key]: value });
      log.debug('Saved to sync storage', { key });
    } catch (error) {
      log.error('Failed to set in sync storage', { key, error });
      throw error;
    }
  },

  /**
   * Remove a value from sync storage
   */
  async remove(key: string): Promise<void> {
    try {
      await chrome.storage.sync.remove(key);
      log.debug('Removed from sync storage', { key });
    } catch (error) {
      log.error('Failed to remove from sync storage', { key, error });
      throw error;
    }
  },

  /**
   * Get multiple values from sync storage
   */
  async getMany<T extends Record<string, unknown>>(keys: string[]): Promise<Partial<T>> {
    try {
      const result = await chrome.storage.sync.get(keys);
      return result as Partial<T>;
    } catch (error) {
      log.error('Failed to get many from sync storage', { keys, error });
      throw error;
    }
  },

  /**
   * Set multiple values in sync storage
   */
  async setMany<T extends Record<string, unknown>>(items: T): Promise<void> {
    try {
      await chrome.storage.sync.set(items);
      log.debug('Saved many to sync storage', { keys: Object.keys(items) });
    } catch (error) {
      log.error('Failed to set many in sync storage', { error });
      throw error;
    }
  },
};

/**
 * Subscribe to storage changes
 */
function onChange(callback: StorageChangeCallback): Unsubscribe {
  const listener = (
    changes: Record<string, chrome.storage.StorageChange>,
    areaName: string
  ): void => {
    if (areaName === 'local' || areaName === 'sync') {
      callback(changes, areaName);
    }
  };

  chrome.storage.onChanged.addListener(listener);

  return () => {
    chrome.storage.onChanged.removeListener(listener);
  };
}

/**
 * Storage utility export
 */
export const storage = {
  local,
  sync,
  onChange,
};

export type Storage = typeof storage;
