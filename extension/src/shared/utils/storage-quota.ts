/**
 * ShudhVaani - Storage Quota Handler
 * Manages storage quotas, cleanup, and persistence
 */

import { database } from './database';
import { logger } from './logger';

const log = logger.child('StorageQuota');

// =============================================================================
// Constants
// =============================================================================

/**
 * Storage quota limits
 */
export const STORAGE_LIMITS = {
  /** Maximum total storage usage (500MB) */
  MAX_TOTAL_STORAGE: 500 * 1024 * 1024,
  /** Maximum model cache size (400MB) */
  MAX_MODEL_CACHE: 400 * 1024 * 1024,
  /** Maximum wordlist storage (50MB) */
  MAX_WORDLIST_STORAGE: 50 * 1024 * 1024,
  /** Maximum log storage (50MB) */
  MAX_LOG_STORAGE: 50 * 1024 * 1024,
  /** Log retention period (30 days) */
  LOG_RETENTION_MS: 30 * 24 * 60 * 60 * 1000,
  /** Warning threshold percentage */
  WARNING_THRESHOLD_PERCENT: 80,
  /** Critical threshold percentage */
  CRITICAL_THRESHOLD_PERCENT: 95,
} as const;

// =============================================================================
// Types
// =============================================================================

/**
 * Storage usage info
 */
export interface StorageUsageInfo {
  /** Total bytes used */
  totalUsed: number;
  /** Total quota available */
  totalQuota: number;
  /** Percentage used */
  percentUsed: number;
  /** Model cache size */
  modelCacheSize: number;
  /** Is storage persistent */
  isPersistent: boolean;
  /** Storage status */
  status: 'ok' | 'warning' | 'critical';
}

/**
 * Cleanup result
 */
export interface CleanupResult {
  /** Bytes freed */
  bytesFreed: number;
  /** Models removed */
  modelsRemoved: number;
  /** Logs deleted */
  logsDeleted: number;
  /** Success status */
  success: boolean;
}

// =============================================================================
// Storage Quota Manager
// =============================================================================

/**
 * Storage Quota Manager class
 * Handles storage monitoring, cleanup, and persistence
 */
export class StorageQuotaManager {
  private isInitialized = false;
  private isPersistent = false;

  /**
   * Initialize storage quota manager
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) {
      return;
    }

    await database.initialize();
    this.isPersistent = await database.isStoragePersistent();

    log.info('Storage quota manager initialized', {
      isPersistent: this.isPersistent,
    });

    this.isInitialized = true;
  }

  /**
   * Get storage usage information
   */
  async getUsageInfo(): Promise<StorageUsageInfo> {
    await this.initialize();

    const estimate = await database.getStorageEstimate();
    const modelCacheSize = await database.getModelsCacheSize();

    let status: 'ok' | 'warning' | 'critical' = 'ok';

    if (estimate.percentUsed >= STORAGE_LIMITS.CRITICAL_THRESHOLD_PERCENT) {
      status = 'critical';
    } else if (estimate.percentUsed >= STORAGE_LIMITS.WARNING_THRESHOLD_PERCENT) {
      status = 'warning';
    }

    return {
      totalUsed: estimate.usage,
      totalQuota: estimate.quota,
      percentUsed: estimate.percentUsed,
      modelCacheSize,
      isPersistent: this.isPersistent,
      status,
    };
  }

  /**
   * Request persistent storage from the browser
   */
  async requestPersistentStorage(): Promise<boolean> {
    await this.initialize();

    const granted = await database.requestPersistentStorage();
    this.isPersistent = granted;

    log.info('Persistent storage request', { granted });
    return granted;
  }

  /**
   * Check if storage is within quota
   */
  async isWithinQuota(): Promise<boolean> {
    const info = await this.getUsageInfo();
    return info.status !== 'critical';
  }

  /**
   * Check if there's space for a specific size
   */
  async hasSpaceFor(sizeBytes: number): Promise<boolean> {
    const info = await this.getUsageInfo();
    const projectedUsage = info.totalUsed + sizeBytes;
    const projectedPercent = (projectedUsage / info.totalQuota) * 100;

    return projectedPercent < STORAGE_LIMITS.CRITICAL_THRESHOLD_PERCENT;
  }

  /**
   * Run automatic cleanup if storage is critical
   */
  async autoCleanupIfNeeded(): Promise<CleanupResult | null> {
    const info = await this.getUsageInfo();

    if (info.status === 'critical') {
      log.warn('Storage critical, running automatic cleanup');
      return this.runCleanup('aggressive');
    } else if (info.status === 'warning') {
      log.info('Storage warning, running light cleanup');
      return this.runCleanup('light');
    }

    return null;
  }

  /**
   * Run cleanup to free storage space
   */
  async runCleanup(mode: 'light' | 'aggressive' = 'light'): Promise<CleanupResult> {
    await this.initialize();

    const result: CleanupResult = {
      bytesFreed: 0,
      modelsRemoved: 0,
      logsDeleted: 0,
      success: true,
    };

    const startUsage = await this.getUsageInfo();
    log.info('Starting cleanup', { mode, currentUsage: startUsage.percentUsed.toFixed(1) + '%' });

    try {
      // Step 1: Delete old logs (always)
      const retentionMs = mode === 'aggressive'
        ? STORAGE_LIMITS.LOG_RETENTION_MS / 2 // 15 days for aggressive
        : STORAGE_LIMITS.LOG_RETENTION_MS; // 30 days for light

      result.logsDeleted = await database.deleteOldLogs(retentionMs);

      // Step 2: Remove unused models (aggressive only)
      if (mode === 'aggressive') {
        const unusedModels = await this.findUnusedModels();
        for (const modelId of unusedModels) {
          const model = await database.getModel(modelId);
          if (model) {
            await database.deleteModel(modelId);
            result.modelsRemoved++;
            result.bytesFreed += model.size;
          }
        }
      }

      // Step 3: Trim model cache if still over limit
      const modelCacheSize = await database.getModelsCacheSize();
      if (modelCacheSize > STORAGE_LIMITS.MAX_MODEL_CACHE) {
        const lruModels = await this.getLRUModels();
        for (const modelId of lruModels) {
          const currentSize = await database.getModelsCacheSize();
          if (currentSize <= STORAGE_LIMITS.MAX_MODEL_CACHE * 0.8) {
            break;
          }

          const model = await database.getModel(modelId);
          if (model) {
            await database.deleteModel(modelId);
            result.modelsRemoved++;
            result.bytesFreed += model.size;
          }
        }
      }

      const endUsage = await this.getUsageInfo();
      result.bytesFreed = Math.max(0, startUsage.totalUsed - endUsage.totalUsed);

      log.info('Cleanup complete', {
        modelsRemoved: result.modelsRemoved,
        logsDeleted: result.logsDeleted,
        bytesFreed: this.formatBytes(result.bytesFreed),
        newUsage: endUsage.percentUsed.toFixed(1) + '%',
      });

      return result;
    } catch (error) {
      log.error('Cleanup failed', { error });
      result.success = false;
      return result;
    }
  }

  /**
   * Find models that haven't been used recently
   */
  private async findUnusedModels(): Promise<string[]> {
    const models = await database.getAllModels();
    const unusedThreshold = Date.now() - 7 * 24 * 60 * 60 * 1000; // 7 days

    return models
      .filter((m) => m.lastUsed < unusedThreshold)
      .map((m) => m.id);
  }

  /**
   * Get models sorted by least recently used
   */
  private async getLRUModels(): Promise<string[]> {
    const models = await database.getAllModels();
    return models
      .sort((a, b) => a.lastUsed - b.lastUsed)
      .map((m) => m.id);
  }

  /**
   * Format bytes to human-readable string
   */
  formatBytes(bytes: number): string {
    const units = ['B', 'KB', 'MB', 'GB'];
    let unitIndex = 0;
    let value = bytes;

    while (value >= 1024 && unitIndex < units.length - 1) {
      value /= 1024;
      unitIndex++;
    }

    return `${value.toFixed(1)} ${units[unitIndex]}`;
  }

  /**
   * Get recommended actions based on storage status
   */
  async getRecommendations(): Promise<string[]> {
    const info = await this.getUsageInfo();
    const recommendations: string[] = [];

    if (!info.isPersistent) {
      recommendations.push('Enable persistent storage to prevent data loss when browser cache is cleared');
    }

    if (info.status === 'warning') {
      recommendations.push('Storage is getting full. Consider removing unused models.');
    }

    if (info.status === 'critical') {
      recommendations.push('Storage is critically full! Automatic cleanup will run.');
      recommendations.push('Remove unused models or clear detection logs.');
    }

    if (info.modelCacheSize > STORAGE_LIMITS.MAX_MODEL_CACHE * 0.8) {
      recommendations.push('Model cache is large. Consider using smaller/quantized models.');
    }

    return recommendations;
  }
}

// =============================================================================
// Singleton Instance
// =============================================================================

/**
 * Singleton storage quota manager instance
 */
export const storageQuota = new StorageQuotaManager();

/**
 * Convenience function to get storage info
 */
export async function getStorageUsage(): Promise<StorageUsageInfo> {
  return storageQuota.getUsageInfo();
}

/**
 * Convenience function to request persistent storage
 */
export async function requestPersistence(): Promise<boolean> {
  return storageQuota.requestPersistentStorage();
}
