/**
 * ShudhVaani - Storage Utility Unit Tests
 *
 * Tests for the Chrome Storage API wrapper
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { storage } from '@/shared/utils/storage';

// =============================================================================
// Local Storage Tests
// =============================================================================

describe('storage.local', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Reset storage state
    (chrome.storage.local as ReturnType<typeof vi.fn> & { _setStorage: (data: Record<string, unknown>) => void })._setStorage({});
  });

  // ---------------------------------------------------------------------------
  // Get Tests
  // ---------------------------------------------------------------------------

  describe('get', () => {
    it('should get a value from local storage', async () => {
      // Arrange
      (chrome.storage.local as ReturnType<typeof vi.fn> & { _setStorage: (data: Record<string, unknown>) => void })._setStorage({ testKey: 'testValue' });

      // Act
      const result = await storage.local.get<string>('testKey');

      // Assert
      expect(result).toBe('testValue');
      expect(chrome.storage.local.get).toHaveBeenCalledWith('testKey');
    });

    it('should return undefined for non-existent key', async () => {
      // Act
      const result = await storage.local.get<string>('nonExistent');

      // Assert
      expect(result).toBeUndefined();
    });

    it('should get complex objects', async () => {
      // Arrange
      const complexObject = {
        name: 'test',
        nested: { value: 123 },
        array: [1, 2, 3],
      };
      (chrome.storage.local as ReturnType<typeof vi.fn> & { _setStorage: (data: Record<string, unknown>) => void })._setStorage({ complexKey: complexObject });

      // Act
      const result = await storage.local.get<typeof complexObject>('complexKey');

      // Assert
      expect(result).toEqual(complexObject);
    });
  });

  // ---------------------------------------------------------------------------
  // Set Tests
  // ---------------------------------------------------------------------------

  describe('set', () => {
    it('should set a value in local storage', async () => {
      // Act
      await storage.local.set('newKey', 'newValue');

      // Assert
      expect(chrome.storage.local.set).toHaveBeenCalledWith({ newKey: 'newValue' });
    });

    it('should set complex objects', async () => {
      // Arrange
      const complexObject = {
        enabled: true,
        settings: { sensitivity: 0.5 },
      };

      // Act
      await storage.local.set('settings', complexObject);

      // Assert
      expect(chrome.storage.local.set).toHaveBeenCalledWith({ settings: complexObject });
    });

    it('should overwrite existing values', async () => {
      // Arrange
      (chrome.storage.local as ReturnType<typeof vi.fn> & { _setStorage: (data: Record<string, unknown>) => void })._setStorage({ existingKey: 'oldValue' });

      // Act
      await storage.local.set('existingKey', 'newValue');

      // Assert
      expect(chrome.storage.local.set).toHaveBeenCalledWith({ existingKey: 'newValue' });
    });
  });

  // ---------------------------------------------------------------------------
  // Remove Tests
  // ---------------------------------------------------------------------------

  describe('remove', () => {
    it('should remove a value from local storage', async () => {
      // Act
      await storage.local.remove('keyToRemove');

      // Assert
      expect(chrome.storage.local.remove).toHaveBeenCalledWith('keyToRemove');
    });
  });

  // ---------------------------------------------------------------------------
  // Clear Tests
  // ---------------------------------------------------------------------------

  describe('clear', () => {
    it('should clear all local storage', async () => {
      // Arrange
      (chrome.storage.local as ReturnType<typeof vi.fn> & { _setStorage: (data: Record<string, unknown>) => void })._setStorage({ key1: 'value1', key2: 'value2' });

      // Act
      await storage.local.clear();

      // Assert
      expect(chrome.storage.local.clear).toHaveBeenCalled();
    });
  });

  // ---------------------------------------------------------------------------
  // GetMany Tests
  // ---------------------------------------------------------------------------

  describe('getMany', () => {
    it('should get multiple values from local storage', async () => {
      // Arrange
      (chrome.storage.local as ReturnType<typeof vi.fn> & { _setStorage: (data: Record<string, unknown>) => void })._setStorage({
        key1: 'value1',
        key2: 'value2',
        key3: 'value3',
      });

      // Act
      const result = await storage.local.getMany<{ key1: string; key2: string }>(['key1', 'key2']);

      // Assert
      expect(result).toEqual({ key1: 'value1', key2: 'value2' });
    });

    it('should return partial result for missing keys', async () => {
      // Arrange
      (chrome.storage.local as ReturnType<typeof vi.fn> & { _setStorage: (data: Record<string, unknown>) => void })._setStorage({ key1: 'value1' });

      // Act
      const result = await storage.local.getMany<{ key1: string; key2: string }>(['key1', 'key2']);

      // Assert
      expect(result).toEqual({ key1: 'value1' });
      expect(result.key2).toBeUndefined();
    });
  });

  // ---------------------------------------------------------------------------
  // SetMany Tests
  // ---------------------------------------------------------------------------

  describe('setMany', () => {
    it('should set multiple values in local storage', async () => {
      // Arrange
      const items = {
        key1: 'value1',
        key2: 'value2',
      };

      // Act
      await storage.local.setMany(items);

      // Assert
      expect(chrome.storage.local.set).toHaveBeenCalledWith(items);
    });
  });
});

// =============================================================================
// Sync Storage Tests
// =============================================================================

describe('storage.sync', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (chrome.storage.sync as ReturnType<typeof vi.fn> & { _setStorage: (data: Record<string, unknown>) => void })._setStorage({});
  });

  // ---------------------------------------------------------------------------
  // Get Tests
  // ---------------------------------------------------------------------------

  describe('get', () => {
    it('should get a value from sync storage', async () => {
      // Arrange
      (chrome.storage.sync as ReturnType<typeof vi.fn> & { _setStorage: (data: Record<string, unknown>) => void })._setStorage({ syncKey: 'syncValue' });

      // Act
      const result = await storage.sync.get<string>('syncKey');

      // Assert
      expect(result).toBe('syncValue');
      expect(chrome.storage.sync.get).toHaveBeenCalledWith('syncKey');
    });

    it('should return undefined for non-existent key', async () => {
      // Act
      const result = await storage.sync.get<string>('nonExistent');

      // Assert
      expect(result).toBeUndefined();
    });
  });

  // ---------------------------------------------------------------------------
  // Set Tests
  // ---------------------------------------------------------------------------

  describe('set', () => {
    it('should set a value in sync storage', async () => {
      // Act
      await storage.sync.set('syncKey', 'syncValue');

      // Assert
      expect(chrome.storage.sync.set).toHaveBeenCalledWith({ syncKey: 'syncValue' });
    });
  });

  // ---------------------------------------------------------------------------
  // Remove Tests
  // ---------------------------------------------------------------------------

  describe('remove', () => {
    it('should remove a value from sync storage', async () => {
      // Act
      await storage.sync.remove('syncKey');

      // Assert
      expect(chrome.storage.sync.remove).toHaveBeenCalledWith('syncKey');
    });
  });

  // ---------------------------------------------------------------------------
  // GetMany Tests
  // ---------------------------------------------------------------------------

  describe('getMany', () => {
    it('should get multiple values from sync storage', async () => {
      // Arrange
      (chrome.storage.sync as ReturnType<typeof vi.fn> & { _setStorage: (data: Record<string, unknown>) => void })._setStorage({
        key1: 'value1',
        key2: 'value2',
      });

      // Act
      const result = await storage.sync.getMany<{ key1: string; key2: string }>(['key1', 'key2']);

      // Assert
      expect(result).toEqual({ key1: 'value1', key2: 'value2' });
    });
  });

  // ---------------------------------------------------------------------------
  // SetMany Tests
  // ---------------------------------------------------------------------------

  describe('setMany', () => {
    it('should set multiple values in sync storage', async () => {
      // Arrange
      const items = { key1: 'value1', key2: 'value2' };

      // Act
      await storage.sync.setMany(items);

      // Assert
      expect(chrome.storage.sync.set).toHaveBeenCalledWith(items);
    });
  });
});

// =============================================================================
// Error Handling Tests
// =============================================================================

describe('storage error handling', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('local storage errors', () => {
    it('should throw error when get fails', async () => {
      // Arrange
      vi.mocked(chrome.storage.local.get).mockRejectedValueOnce(new Error('Storage error'));

      // Act & Assert
      await expect(storage.local.get('key')).rejects.toThrow('Storage error');
    });

    it('should throw error when set fails', async () => {
      // Arrange
      vi.mocked(chrome.storage.local.set).mockRejectedValueOnce(new Error('Storage error'));

      // Act & Assert
      await expect(storage.local.set('key', 'value')).rejects.toThrow('Storage error');
    });

    it('should throw error when remove fails', async () => {
      // Arrange
      vi.mocked(chrome.storage.local.remove).mockRejectedValueOnce(new Error('Storage error'));

      // Act & Assert
      await expect(storage.local.remove('key')).rejects.toThrow('Storage error');
    });

    it('should throw error when clear fails', async () => {
      // Arrange
      vi.mocked(chrome.storage.local.clear).mockRejectedValueOnce(new Error('Storage error'));

      // Act & Assert
      await expect(storage.local.clear()).rejects.toThrow('Storage error');
    });
  });

  describe('sync storage errors', () => {
    it('should throw error when sync get fails', async () => {
      // Arrange
      vi.mocked(chrome.storage.sync.get).mockRejectedValueOnce(new Error('Sync error'));

      // Act & Assert
      await expect(storage.sync.get('key')).rejects.toThrow('Sync error');
    });

    it('should throw error when sync set fails', async () => {
      // Arrange
      vi.mocked(chrome.storage.sync.set).mockRejectedValueOnce(new Error('Sync error'));

      // Act & Assert
      await expect(storage.sync.set('key', 'value')).rejects.toThrow('Sync error');
    });
  });
});

// =============================================================================
// Type Safety Tests
// =============================================================================

describe('storage type safety', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should preserve type information for complex objects', async () => {
    // Arrange
    interface UserSettings {
      enabled: boolean;
      sensitivity: number;
      languages: string[];
    }

    const settings: UserSettings = {
      enabled: true,
      sensitivity: 0.5,
      languages: ['en', 'hi'],
    };

    (chrome.storage.local as ReturnType<typeof vi.fn> & { _setStorage: (data: Record<string, unknown>) => void })._setStorage({ userSettings: settings });

    // Act
    const result = await storage.local.get<UserSettings>('userSettings');

    // Assert
    expect(result).toEqual(settings);
    expect(result?.enabled).toBe(true);
    expect(result?.sensitivity).toBe(0.5);
    expect(result?.languages).toContain('en');
  });

  it('should handle array types', async () => {
    // Arrange
    const words = ['word1', 'word2', 'word3'];
    (chrome.storage.local as ReturnType<typeof vi.fn> & { _setStorage: (data: Record<string, unknown>) => void })._setStorage({ blockedWords: words });

    // Act
    const result = await storage.local.get<string[]>('blockedWords');

    // Assert
    expect(result).toEqual(words);
    expect(Array.isArray(result)).toBe(true);
  });
});
