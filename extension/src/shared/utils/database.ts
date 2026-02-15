/**
 * ShudhVaani - IndexedDB Database Wrapper
 * Type-safe wrapper using idb library for IndexedDB operations
 *
 * Stores:
 * - models: ML model binary data (Whisper, IndicBERT, etc.)
 * - wordlists: Curated word lists for each language/category
 * - logs: Detection event logs for statistics
 * - migrations: Database schema version tracking
 */

import { type DBSchema, deleteDB, type IDBPDatabase, openDB } from 'idb';
import type { FilterAction, FilterCategory, LanguageCode, ModelId } from '../types';
import { logger } from './logger';

const log = logger.child('Database');

// =============================================================================
// Database Constants
// =============================================================================

/**
 * Database name
 */
export const DB_NAME = 'shudhvaani-db';

/**
 * Current database version
 */
export const DB_VERSION = 1;

/**
 * Store names
 */
export const STORES = {
  MODELS: 'models',
  WORDLISTS: 'wordlists',
  LOGS: 'logs',
  MIGRATIONS: 'migrations',
} as const;

// =============================================================================
// Database Schema Types
// =============================================================================

/**
 * Model store entry - stores ML model binary data
 */
export interface ModelStoreEntry {
  /** Unique model identifier (e.g., "whisper-tiny-q5") */
  id: string;
  /** Human-readable model name */
  name: string;
  /** Model version string */
  version: string;
  /** Model type identifier */
  modelType: ModelId;
  /** Model binary data */
  data: ArrayBuffer;
  /** Size in bytes */
  size: number;
  /** Download timestamp */
  downloadedAt: number;
  /** Last used timestamp */
  lastUsed: number;
  /** Hash for integrity verification */
  hash: string;
  /** Model metadata */
  metadata: {
    quantized: boolean;
    precision: 'fp32' | 'fp16' | 'int8' | 'int4';
    description: string;
  };
}

/**
 * Word list store entry - stores language/category word lists
 */
export interface WordListStoreEntry {
  /** Unique word list identifier (e.g., "hindi-profanity-v1") */
  id: string;
  /** Language code */
  language: LanguageCode;
  /** Filter category */
  category: FilterCategory;
  /** Version string */
  version: string;
  /** Array of words/phrases */
  words: WordEntry[];
  /** Last updated timestamp */
  updatedAt: number;
  /** Source information */
  source: 'bundled' | 'community' | 'custom';
  /** Number of words */
  wordCount: number;
  /** Hash for integrity verification */
  hash: string;
}

/**
 * Individual word entry with metadata
 */
export interface WordEntry {
  /** The word or phrase */
  word: string;
  /** Normalized form for matching */
  normalized: string;
  /** Severity level */
  severity: 'critical' | 'high' | 'medium' | 'low';
  /** Common variations/misspellings */
  variants?: string[];
  /** Context hints for AI */
  contextHints?: string[];
}

/**
 * Detection log store entry - stores detection events
 */
export interface DetectionLogEntry {
  /** Auto-increment ID */
  id?: number;
  /** Detection timestamp */
  timestamp: number;
  /** Page URL (sanitized) */
  url: string;
  /** Domain only */
  domain: string;
  /** Detected text */
  detectedText: string;
  /** Filter category */
  category: FilterCategory;
  /** Optional subcategory */
  subcategory?: string;
  /** Detection confidence (0-1) */
  confidence: number;
  /** Detected language */
  language: LanguageCode;
  /** Audio features */
  audioFeatures: {
    pitch: number;
    rms: number;
    aggressionScore: number;
  };
  /** Action taken */
  actionTaken: FilterAction;
  /** Duration of filter in ms */
  duration: number;
  /** User feedback on accuracy */
  userFeedback?: 'correct' | 'incorrect' | null;
  /** Session ID for grouping */
  sessionId: string;
}

/**
 * Migration tracking entry
 */
export interface MigrationEntry {
  /** Migration version */
  version: number;
  /** Migration name */
  name: string;
  /** Applied timestamp */
  appliedAt: number;
  /** Duration in ms */
  duration: number;
  /** Success status */
  success: boolean;
  /** Error message if failed */
  error?: string;
}

/**
 * Database schema definition for idb
 */
interface ShudhVaaniDBSchema extends DBSchema {
  models: {
    key: string;
    value: ModelStoreEntry;
    indexes: {
      'by-type': ModelId;
      'by-lastUsed': number;
    };
  };
  wordlists: {
    key: string;
    value: WordListStoreEntry;
    indexes: {
      'by-language': LanguageCode;
      'by-category': FilterCategory;
      'by-language-category': [LanguageCode, FilterCategory];
    };
  };
  logs: {
    key: number;
    value: DetectionLogEntry;
    indexes: {
      'by-timestamp': number;
      'by-category': FilterCategory;
      'by-domain': string;
      'by-sessionId': string;
      'by-feedback': string;
    };
  };
  migrations: {
    key: number;
    value: MigrationEntry;
  };
}

// =============================================================================
// Database Class
// =============================================================================

/**
 * ShudhVaani Database class
 * Provides type-safe IndexedDB operations
 */
export class ShudhVaaniDatabase {
  private db: IDBPDatabase<ShudhVaaniDBSchema> | null = null;
  private isInitialized = false;
  private initPromise: Promise<void> | null = null;

  /**
   * Initialize the database
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) {
      return;
    }

    // Prevent multiple simultaneous initializations
    if (this.initPromise) {
      return this.initPromise;
    }

    this.initPromise = this.doInitialize();
    await this.initPromise;
  }

  /**
   * Internal initialization logic
   */
  private async doInitialize(): Promise<void> {
    try {
      log.info('Initializing database', { version: DB_VERSION });

      this.db = await openDB<ShudhVaaniDBSchema>(DB_NAME, DB_VERSION, {
        upgrade(db, oldVersion, newVersion, transaction) {
          log.info('Upgrading database', { oldVersion, newVersion });

          // Create stores on first creation or upgrade
          if (oldVersion < 1) {
            // Models store
            const modelsStore = db.createObjectStore('models', { keyPath: 'id' });
            modelsStore.createIndex('by-type', 'modelType');
            modelsStore.createIndex('by-lastUsed', 'lastUsed');

            // Word lists store
            const wordlistsStore = db.createObjectStore('wordlists', { keyPath: 'id' });
            wordlistsStore.createIndex('by-language', 'language');
            wordlistsStore.createIndex('by-category', 'category');
            wordlistsStore.createIndex('by-language-category', ['language', 'category']);

            // Logs store with auto-increment
            const logsStore = db.createObjectStore('logs', {
              keyPath: 'id',
              autoIncrement: true,
            });
            logsStore.createIndex('by-timestamp', 'timestamp');
            logsStore.createIndex('by-category', 'category');
            logsStore.createIndex('by-domain', 'domain');
            logsStore.createIndex('by-sessionId', 'sessionId');
            logsStore.createIndex('by-feedback', 'userFeedback');

            // Migrations store
            db.createObjectStore('migrations', { keyPath: 'version' });
          }

          // Record migration
          const migrationsStore = transaction.objectStore('migrations');
          void migrationsStore.put({
            version: newVersion ?? 1,
            name: `migration-v${newVersion}`,
            appliedAt: Date.now(),
            duration: 0,
            success: true,
          });
        },
        blocked() {
          log.warn('Database blocked by another connection');
        },
        blocking() {
          log.warn('Database blocking another connection');
        },
        terminated() {
          log.error('Database connection terminated unexpectedly');
        },
      });

      this.isInitialized = true;
      log.info('Database initialized successfully');
    } catch (error) {
      log.error('Database initialization failed', { error });
      this.initPromise = null;
      throw error;
    }
  }

  /**
   * Ensure database is initialized before operations
   */
  private async ensureInitialized(): Promise<IDBPDatabase<ShudhVaaniDBSchema>> {
    if (!this.isInitialized || !this.db) {
      await this.initialize();
    }
    if (!this.db) {
      throw new Error('Database not initialized');
    }
    return this.db;
  }

  // ===========================================================================
  // Model Store Operations
  // ===========================================================================

  /**
   * Save a model to the database
   */
  async saveModel(model: ModelStoreEntry): Promise<void> {
    const db = await this.ensureInitialized();
    await db.put('models', model);
    log.debug('Saved model', { id: model.id, size: model.size });
  }

  /**
   * Get a model by ID
   */
  async getModel(id: string): Promise<ModelStoreEntry | undefined> {
    const db = await this.ensureInitialized();
    return db.get('models', id);
  }

  /**
   * Get all models of a specific type
   */
  async getModelsByType(type: ModelId): Promise<ModelStoreEntry[]> {
    const db = await this.ensureInitialized();
    return db.getAllFromIndex('models', 'by-type', type);
  }

  /**
   * Get all models
   */
  async getAllModels(): Promise<ModelStoreEntry[]> {
    const db = await this.ensureInitialized();
    return db.getAll('models');
  }

  /**
   * Delete a model by ID
   */
  async deleteModel(id: string): Promise<void> {
    const db = await this.ensureInitialized();
    await db.delete('models', id);
    log.debug('Deleted model', { id });
  }

  /**
   * Update model's lastUsed timestamp
   */
  async touchModel(id: string): Promise<void> {
    const db = await this.ensureInitialized();
    const model = await db.get('models', id);
    if (model) {
      model.lastUsed = Date.now();
      await db.put('models', model);
    }
  }

  /**
   * Get total size of cached models
   */
  async getModelsCacheSize(): Promise<number> {
    const models = await this.getAllModels();
    return models.reduce((total, model) => total + model.size, 0);
  }

  // ===========================================================================
  // Word List Store Operations
  // ===========================================================================

  /**
   * Save a word list
   */
  async saveWordList(wordlist: WordListStoreEntry): Promise<void> {
    const db = await this.ensureInitialized();
    await db.put('wordlists', wordlist);
    log.debug('Saved wordlist', { id: wordlist.id, wordCount: wordlist.wordCount });
  }

  /**
   * Get a word list by ID
   */
  async getWordList(id: string): Promise<WordListStoreEntry | undefined> {
    const db = await this.ensureInitialized();
    return db.get('wordlists', id);
  }

  /**
   * Get word lists by language
   */
  async getWordListsByLanguage(language: LanguageCode): Promise<WordListStoreEntry[]> {
    const db = await this.ensureInitialized();
    return db.getAllFromIndex('wordlists', 'by-language', language);
  }

  /**
   * Get word lists by category
   */
  async getWordListsByCategory(category: FilterCategory): Promise<WordListStoreEntry[]> {
    const db = await this.ensureInitialized();
    return db.getAllFromIndex('wordlists', 'by-category', category);
  }

  /**
   * Get word list for specific language and category
   */
  async getWordListByLanguageAndCategory(
    language: LanguageCode,
    category: FilterCategory
  ): Promise<WordListStoreEntry | undefined> {
    const db = await this.ensureInitialized();
    const results = await db.getAllFromIndex('wordlists', 'by-language-category', [
      language,
      category,
    ]);
    return results[0];
  }

  /**
   * Get all word lists
   */
  async getAllWordLists(): Promise<WordListStoreEntry[]> {
    const db = await this.ensureInitialized();
    return db.getAll('wordlists');
  }

  /**
   * Delete a word list by ID
   */
  async deleteWordList(id: string): Promise<void> {
    const db = await this.ensureInitialized();
    await db.delete('wordlists', id);
    log.debug('Deleted wordlist', { id });
  }

  // ===========================================================================
  // Detection Log Store Operations
  // ===========================================================================

  /**
   * Add a detection log entry
   */
  async addLog(entry: Omit<DetectionLogEntry, 'id'>): Promise<number> {
    const db = await this.ensureInitialized();
    const id = await db.add('logs', entry as DetectionLogEntry);
    log.debug('Added log entry', { id, category: entry.category });
    return id;
  }

  /**
   * Get a log entry by ID
   */
  async getLog(id: number): Promise<DetectionLogEntry | undefined> {
    const db = await this.ensureInitialized();
    return db.get('logs', id);
  }

  /**
   * Get logs by time range
   */
  async getLogsByTimeRange(startTime: number, endTime: number): Promise<DetectionLogEntry[]> {
    const db = await this.ensureInitialized();
    return db.getAllFromIndex('logs', 'by-timestamp', IDBKeyRange.bound(startTime, endTime));
  }

  /**
   * Get logs by category
   */
  async getLogsByCategory(category: FilterCategory): Promise<DetectionLogEntry[]> {
    const db = await this.ensureInitialized();
    return db.getAllFromIndex('logs', 'by-category', category);
  }

  /**
   * Get logs by domain
   */
  async getLogsByDomain(domain: string): Promise<DetectionLogEntry[]> {
    const db = await this.ensureInitialized();
    return db.getAllFromIndex('logs', 'by-domain', domain);
  }

  /**
   * Get logs by session ID
   */
  async getLogsBySession(sessionId: string): Promise<DetectionLogEntry[]> {
    const db = await this.ensureInitialized();
    return db.getAllFromIndex('logs', 'by-sessionId', sessionId);
  }

  /**
   * Get recent logs with limit
   */
  async getRecentLogs(limit = 100): Promise<DetectionLogEntry[]> {
    const db = await this.ensureInitialized();
    const tx = db.transaction('logs', 'readonly');
    const store = tx.objectStore('logs');
    const index = store.index('by-timestamp');

    const results: DetectionLogEntry[] = [];
    let cursor = await index.openCursor(null, 'prev'); // Descending order

    while (cursor && results.length < limit) {
      results.push(cursor.value);
      cursor = await cursor.continue();
    }

    return results;
  }

  /**
   * Update user feedback on a log entry
   */
  async updateLogFeedback(id: number, feedback: 'correct' | 'incorrect'): Promise<void> {
    const db = await this.ensureInitialized();
    const entry = await db.get('logs', id);
    if (entry) {
      entry.userFeedback = feedback;
      await db.put('logs', entry);
      log.debug('Updated log feedback', { id, feedback });
    }
  }

  /**
   * Get detection statistics
   */
  async getStatistics(): Promise<{
    total: number;
    byCategory: Record<FilterCategory, number>;
    byLanguage: Record<LanguageCode, number>;
    byDomain: Record<string, number>;
    correctFeedback: number;
    incorrectFeedback: number;
  }> {
    const db = await this.ensureInitialized();
    const logs = await db.getAll('logs');

    const stats = {
      total: logs.length,
      byCategory: {} as Record<FilterCategory, number>,
      byLanguage: {} as Record<LanguageCode, number>,
      byDomain: {} as Record<string, number>,
      correctFeedback: 0,
      incorrectFeedback: 0,
    };

    for (const log of logs) {
      // By category
      stats.byCategory[log.category] = (stats.byCategory[log.category] || 0) + 1;

      // By language
      stats.byLanguage[log.language] = (stats.byLanguage[log.language] || 0) + 1;

      // By domain
      stats.byDomain[log.domain] = (stats.byDomain[log.domain] ?? 0) + 1;

      // Feedback
      if (log.userFeedback === 'correct') {
        stats.correctFeedback++;
      } else if (log.userFeedback === 'incorrect') {
        stats.incorrectFeedback++;
      }
    }

    return stats;
  }

  /**
   * Delete old logs (retention policy)
   */
  async deleteOldLogs(maxAgeMs: number): Promise<number> {
    const db = await this.ensureInitialized();
    const cutoffTime = Date.now() - maxAgeMs;

    const tx = db.transaction('logs', 'readwrite');
    const store = tx.objectStore('logs');
    const index = store.index('by-timestamp');

    let deletedCount = 0;
    let cursor = await index.openCursor(IDBKeyRange.upperBound(cutoffTime));

    while (cursor) {
      await cursor.delete();
      deletedCount++;
      cursor = await cursor.continue();
    }

    log.info('Deleted old logs', { deletedCount, cutoffTime });
    return deletedCount;
  }

  /**
   * Clear all logs
   */
  async clearLogs(): Promise<void> {
    const db = await this.ensureInitialized();
    await db.clear('logs');
    log.info('Cleared all logs');
  }

  // ===========================================================================
  // Migration Operations
  // ===========================================================================

  /**
   * Get applied migrations
   */
  async getMigrations(): Promise<MigrationEntry[]> {
    const db = await this.ensureInitialized();
    return db.getAll('migrations');
  }

  /**
   * Get current database version
   */
  async getCurrentVersion(): Promise<number> {
    const migrations = await this.getMigrations();
    if (migrations.length === 0) {
      return 0;
    }
    return Math.max(...migrations.map((m) => m.version));
  }

  // ===========================================================================
  // Storage Quota Operations
  // ===========================================================================

  /**
   * Get estimated storage usage
   */
  async getStorageEstimate(): Promise<{
    usage: number;
    quota: number;
    percentUsed: number;
  }> {
    if ('storage' in navigator && 'estimate' in navigator.storage) {
      const estimate = await navigator.storage.estimate();
      const usage = estimate.usage ?? 0;
      const quota = estimate.quota ?? 0;
      const percentUsed = quota > 0 ? (usage / quota) * 100 : 0;

      return { usage, quota, percentUsed };
    }

    return { usage: 0, quota: 0, percentUsed: 0 };
  }

  /**
   * Request persistent storage
   */
  async requestPersistentStorage(): Promise<boolean> {
    if ('storage' in navigator && 'persist' in navigator.storage) {
      const isPersisted = await navigator.storage.persisted();
      if (isPersisted) {
        log.info('Storage is already persistent');
        return true;
      }

      const granted = await navigator.storage.persist();
      log.info('Persistent storage request', { granted });
      return granted;
    }

    log.warn('Persistent storage API not available');
    return false;
  }

  /**
   * Check if storage is persistent
   */
  async isStoragePersistent(): Promise<boolean> {
    if ('storage' in navigator && 'persisted' in navigator.storage) {
      return navigator.storage.persisted();
    }
    return false;
  }

  // ===========================================================================
  // Database Management
  // ===========================================================================

  /**
   * Close the database connection
   */
  close(): void {
    if (this.db) {
      this.db.close();
      this.db = null;
      this.isInitialized = false;
      this.initPromise = null;
      log.info('Database connection closed');
    }
  }

  /**
   * Delete the entire database
   */
  async deleteDatabase(): Promise<void> {
    this.close();
    await deleteDB(DB_NAME);
    log.info('Database deleted');
  }

  /**
   * Check if database is initialized
   */
  isReady(): boolean {
    return this.isInitialized && this.db !== null;
  }
}

// =============================================================================
// Singleton Instance
// =============================================================================

/**
 * Singleton database instance
 */
export const database = new ShudhVaaniDatabase();

/**
 * Export type for external use
 */
export type Database = ShudhVaaniDatabase;
