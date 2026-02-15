/**
 * ShudhVaani - Shared Utilities
 * Central export for all utility modules
 */

// Logger
export { logger, type LogLevel, type LogEntry, type Logger, type ChildLogger } from './logger';

// Chrome Storage API wrapper
export { storage, type Storage } from './storage';

// IndexedDB wrapper
export {
  database,
  ShudhVaaniDatabase,
  DB_NAME,
  DB_VERSION,
  STORES,
  type Database,
  type ModelStoreEntry,
  type WordListStoreEntry,
  type WordEntry,
  type DetectionLogEntry,
  type MigrationEntry,
} from './database';

// Migration system
export {
  migrationManager,
  MigrationManager,
  runMigrations,
  checkMigrationStatus,
  type Migration,
} from './migrations';

// Storage quota management
export {
  storageQuota,
  StorageQuotaManager,
  getStorageUsage,
  requestPersistence,
  STORAGE_LIMITS,
  type StorageUsageInfo,
  type CleanupResult,
} from './storage-quota';
