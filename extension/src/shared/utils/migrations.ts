/**
 * ShudhVaani - Database Migration System
 * Handles schema migrations and data transformations
 */

import { database } from './database';
import { logger } from './logger';

const log = logger.child('Migrations');

// =============================================================================
// Migration Types
// =============================================================================

/**
 * Migration function interface
 */
export interface Migration {
  /** Migration version number */
  version: number;
  /** Human-readable migration name */
  name: string;
  /** Migration description */
  description: string;
  /** Migration function - returns true on success */
  up: () => Promise<boolean>;
  /** Rollback function (optional) */
  down?: () => Promise<boolean>;
}

// =============================================================================
// Migration Definitions
// =============================================================================

/**
 * All migrations in order
 * Add new migrations to this array with incrementing versions
 */
const migrations: Migration[] = [
  {
    version: 1,
    name: 'initial-schema',
    description: 'Create initial database schema with models, wordlists, and logs stores',
    up: () => {
      // Initial schema is created by database.ts during openDB
      // This migration just marks the initial state
      log.info('Initial schema migration (handled by database initialization)');
      return Promise.resolve(true);
    },
    down: () => {
      // Cannot rollback initial schema without deleting database
      log.warn('Cannot rollback initial schema migration');
      return Promise.resolve(false);
    },
  },
];

// =============================================================================
// Migration Manager
// =============================================================================

/**
 * Migration Manager class
 * Handles running and tracking database migrations
 */
export class MigrationManager {
  private applied = new Set<number>();
  private isInitialized = false;

  /**
   * Initialize the migration manager
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) {
      return;
    }

    await database.initialize();
    const appliedMigrations = await database.getMigrations();

    for (const migration of appliedMigrations) {
      this.applied.add(migration.version);
    }

    this.isInitialized = true;
    log.info('Migration manager initialized', { appliedCount: this.applied.size });
  }

  /**
   * Get pending migrations that need to be applied
   */
  getPendingMigrations(): Migration[] {
    return migrations.filter((m) => !this.applied.has(m.version)).sort((a, b) => a.version - b.version);
  }

  /**
   * Get applied migrations
   */
  getAppliedMigrations(): Migration[] {
    return migrations.filter((m) => this.applied.has(m.version)).sort((a, b) => a.version - b.version);
  }

  /**
   * Run all pending migrations
   */
  async runPendingMigrations(): Promise<{
    success: boolean;
    applied: number;
    errors: string[];
  }> {
    await this.initialize();

    const pending = this.getPendingMigrations();
    const result = {
      success: true,
      applied: 0,
      errors: [] as string[],
    };

    if (pending.length === 0) {
      log.info('No pending migrations');
      return result;
    }

    log.info('Running pending migrations', { count: pending.length });

    for (const migration of pending) {
      try {
        const migrationResult = await this.runMigration(migration);

        if (migrationResult.success) {
          result.applied++;
          this.applied.add(migration.version);
        } else {
          result.success = false;
          result.errors.push(`Migration ${migration.version} (${migration.name}) failed: ${migrationResult.error}`);
          break; // Stop on first failure
        }
      } catch (error) {
        result.success = false;
        result.errors.push(
          `Migration ${migration.version} (${migration.name}) threw error: ${error instanceof Error ? error.message : 'Unknown error'}`
        );
        break;
      }
    }

    log.info('Migration run complete', {
      success: result.success,
      applied: result.applied,
      total: pending.length,
    });

    return result;
  }

  /**
   * Run a single migration
   */
  private async runMigration(migration: Migration): Promise<{
    success: boolean;
    error?: string;
  }> {
    const startTime = performance.now();
    log.info('Running migration', {
      version: migration.version,
      name: migration.name,
    });

    try {
      const success = await migration.up();
      const duration = performance.now() - startTime;

      // Record migration result (database handles this internally for schema migrations)
      // For data migrations, we would record here

      if (success) {
        log.info('Migration completed', {
          version: migration.version,
          duration: duration.toFixed(2) + 'ms',
        });
        return { success: true };
      } else {
        log.error('Migration returned false', { version: migration.version });
        return { success: false, error: 'Migration returned false' };
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      log.error('Migration failed', {
        version: migration.version,
        error: errorMessage,
      });
      return { success: false, error: errorMessage };
    }
  }

  /**
   * Get migration status
   */
  async getStatus(): Promise<{
    currentVersion: number;
    latestVersion: number;
    pendingCount: number;
    migrations: {
      version: number;
      name: string;
      applied: boolean;
    }[];
  }> {
    await this.initialize();

    const currentVersion = await database.getCurrentVersion();
    const latestVersion = migrations.length > 0 ? Math.max(...migrations.map((m) => m.version)) : 0;

    return {
      currentVersion,
      latestVersion,
      pendingCount: this.getPendingMigrations().length,
      migrations: migrations.map((m) => ({
        version: m.version,
        name: m.name,
        applied: this.applied.has(m.version),
      })),
    };
  }

  /**
   * Force reset migrations (dangerous - for development only)
   */
  async reset(): Promise<void> {
    log.warn('Resetting all migrations (development only)');
    await database.deleteDatabase();
    this.applied.clear();
    this.isInitialized = false;
    await database.initialize();
    await this.initialize();
    log.info('Migrations reset complete');
  }
}

// =============================================================================
// Singleton Instance
// =============================================================================

/**
 * Singleton migration manager instance
 */
export const migrationManager = new MigrationManager();

/**
 * Convenience function to run all pending migrations
 */
export async function runMigrations(): Promise<boolean> {
  const result = await migrationManager.runPendingMigrations();
  return result.success;
}

/**
 * Convenience function to check migration status
 */
export async function checkMigrationStatus(): Promise<{
  upToDate: boolean;
  pendingCount: number;
}> {
  const status = await migrationManager.getStatus();
  return {
    upToDate: status.pendingCount === 0,
    pendingCount: status.pendingCount,
  };
}
