/**
 * ShudhVaani - Word List Validator Unit Tests
 *
 * Tests for word list file validation
 */

import { describe, it, expect } from 'vitest';
import { validateWordList, WordListValidator } from '@/detection/wordlist-validator';
import type { WordListFile, WordListEntry } from '@/detection/types';

// =============================================================================
// Test Fixtures
// =============================================================================

/**
 * Create a valid word list file for testing
 */
function createValidWordList(
  overrides: Partial<WordListFile> = {}
): WordListFile {
  return {
    version: '1.0.0',
    language: 'en',
    category: 'profanity',
    entries: [
      {
        word: 'test',
        severity: 'medium',
        variants: ['tst'],
        context: ['standalone'],
      },
    ],
    ...overrides,
  };
}

/**
 * Create a valid word entry for testing
 */
function createValidEntry(
  overrides: Partial<WordListEntry> = {}
): WordListEntry {
  return {
    word: 'testword',
    severity: 'medium',
    variants: [],
    context: ['standalone'],
    ...overrides,
  };
}

// =============================================================================
// validateWordList Tests
// =============================================================================

describe('validateWordList', () => {
  // ---------------------------------------------------------------------------
  // Valid Word Lists
  // ---------------------------------------------------------------------------

  describe('valid word lists', () => {
    it('should validate a minimal valid word list', () => {
      const wordList = createValidWordList();
      const result = validateWordList(wordList);

      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should validate word list with multiple entries', () => {
      const wordList = createValidWordList({
        entries: [
          createValidEntry({ word: 'word1' }),
          createValidEntry({ word: 'word2' }),
          createValidEntry({ word: 'word3' }),
        ],
      });

      const result = validateWordList(wordList);
      expect(result.valid).toBe(true);
    });

    it('should validate word list with all optional fields', () => {
      const wordList = createValidWordList({
        script: 'roman',
        entries: [
          {
            word: 'test',
            severity: 'high',
            variants: ['tst', 't3st'],
            context: ['standalone', 'directed'],
            falsePositives: ['testing'],
            regions: ['US', 'UK'],
            notes: 'Test note',
            addedBy: 'test-user',
            addedDate: '2024-01-01',
          },
        ],
      });

      const result = validateWordList(wordList);
      expect(result.valid).toBe(true);
    });

    it('should validate all supported languages', () => {
      const languages = ['en', 'hi', 'ta', 'te', 'bn', 'mr'] as const;

      for (const lang of languages) {
        const wordList = createValidWordList({ language: lang });
        const result = validateWordList(wordList);
        expect(result.valid).toBe(true);
      }
    });

    it('should validate all supported categories', () => {
      const categories = ['profanity', 'casteism', 'sexism', 'communalism', 'aggression'] as const;

      for (const category of categories) {
        const wordList = createValidWordList({ category });
        const result = validateWordList(wordList);
        expect(result.valid).toBe(true);
      }
    });

    it('should validate all severity levels', () => {
      const severities = ['low', 'medium', 'high', 'critical'] as const;

      for (const severity of severities) {
        const wordList = createValidWordList({
          entries: [createValidEntry({ severity })],
        });
        const result = validateWordList(wordList);
        expect(result.valid).toBe(true);
      }
    });

    it('should return stats for valid word list', () => {
      const wordList = createValidWordList({
        entries: [
          createValidEntry({ word: 'word1', severity: 'low', variants: ['v1'] }),
          createValidEntry({ word: 'word2', severity: 'medium', variants: ['v2', 'v3'] }),
          createValidEntry({ word: 'word3', severity: 'high' }),
        ],
      });

      const result = validateWordList(wordList);
      expect(result.stats).toBeDefined();
      expect(result.stats?.totalEntries).toBe(3);
      expect(result.stats?.totalVariants).toBe(3);
      expect(result.stats?.bySeverity.low).toBe(1);
      expect(result.stats?.bySeverity.medium).toBe(1);
      expect(result.stats?.bySeverity.high).toBe(1);
    });
  });

  // ---------------------------------------------------------------------------
  // Invalid Word Lists - Missing Fields
  // ---------------------------------------------------------------------------

  describe('missing required fields', () => {
    it('should reject word list without version', () => {
      const wordList = createValidWordList();
      // @ts-expect-error - Testing invalid input
      delete wordList.version;

      const result = validateWordList(wordList);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.field === 'version')).toBe(true);
    });

    it('should reject word list without language', () => {
      const wordList = createValidWordList();
      // @ts-expect-error - Testing invalid input
      delete wordList.language;

      const result = validateWordList(wordList);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.field === 'language')).toBe(true);
    });

    it('should reject word list without category', () => {
      const wordList = createValidWordList();
      // @ts-expect-error - Testing invalid input
      delete wordList.category;

      const result = validateWordList(wordList);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.field === 'category')).toBe(true);
    });

    it('should reject word list without entries', () => {
      const wordList = createValidWordList();
      // @ts-expect-error - Testing invalid input
      delete wordList.entries;

      const result = validateWordList(wordList);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.field === 'entries')).toBe(true);
    });

    it('should reject entry without word', () => {
      const wordList = createValidWordList({
        entries: [
          // @ts-expect-error - Testing invalid input
          { severity: 'medium' },
        ],
      });

      const result = validateWordList(wordList);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.field === 'word')).toBe(true);
    });

    it('should reject entry without severity', () => {
      const wordList = createValidWordList({
        entries: [
          // @ts-expect-error - Testing invalid input
          { word: 'test' },
        ],
      });

      const result = validateWordList(wordList);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.field === 'severity')).toBe(true);
    });
  });

  // ---------------------------------------------------------------------------
  // Invalid Word Lists - Invalid Values
  // ---------------------------------------------------------------------------

  describe('invalid values', () => {
    it('should reject invalid version format', () => {
      const wordList = createValidWordList({ version: 'invalid' });
      const result = validateWordList(wordList);

      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.field === 'version')).toBe(true);
    });

    it('should reject invalid language code', () => {
      // @ts-expect-error - Testing invalid input
      const wordList = createValidWordList({ language: 'xx' });
      const result = validateWordList(wordList);

      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.field === 'language')).toBe(true);
    });

    it('should reject invalid category', () => {
      // @ts-expect-error - Testing invalid input
      const wordList = createValidWordList({ category: 'invalid' });
      const result = validateWordList(wordList);

      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.field === 'category')).toBe(true);
    });

    it('should reject invalid severity', () => {
      const wordList = createValidWordList({
        entries: [
          // @ts-expect-error - Testing invalid input
          createValidEntry({ severity: 'extreme' }),
        ],
      });

      const result = validateWordList(wordList);
      expect(result.valid).toBe(false);
    });

    it('should reject invalid context tag', () => {
      const wordList = createValidWordList({
        entries: [
          // @ts-expect-error - Testing invalid input
          createValidEntry({ context: ['invalid_context'] }),
        ],
      });

      const result = validateWordList(wordList);
      expect(result.valid).toBe(false);
    });

    it('should reject empty word', () => {
      const wordList = createValidWordList({
        entries: [createValidEntry({ word: '' })],
      });

      const result = validateWordList(wordList);
      expect(result.valid).toBe(false);
    });

    it('should allow empty entries array (valid but with no words)', () => {
      // Empty word list is technically valid but has no filtering effect
      const wordList = createValidWordList({ entries: [] });
      const result = validateWordList(wordList);

      // Empty entries is valid - stats will show 0 entries
      expect(result.valid).toBe(true);
      expect(result.stats?.totalEntries).toBe(0);
    });
  });

  // ---------------------------------------------------------------------------
  // Duplicate Detection
  // ---------------------------------------------------------------------------

  describe('duplicate detection', () => {
    it('should detect duplicate words', () => {
      const wordList = createValidWordList({
        entries: [
          createValidEntry({ word: 'duplicate' }),
          createValidEntry({ word: 'duplicate' }),
        ],
      });

      const result = validateWordList(wordList);
      // May produce warning or error depending on implementation
      expect(
        result.warnings.some((w) => w.type === 'duplicate') ||
        result.errors.some((e) => e.type === 'duplicate')
      ).toBe(true);
    });

    it('should detect case-insensitive duplicates', () => {
      const wordList = createValidWordList({
        entries: [
          createValidEntry({ word: 'Test' }),
          createValidEntry({ word: 'test' }),
        ],
      });

      const result = validateWordList(wordList);
      expect(
        result.warnings.some((w) => w.type === 'duplicate') ||
        result.errors.some((e) => e.type === 'duplicate')
      ).toBe(true);
    });
  });

  // ---------------------------------------------------------------------------
  // Edge Cases
  // ---------------------------------------------------------------------------

  describe('edge cases', () => {
    it('should handle word list with many entries', () => {
      const entries = Array.from({ length: 1000 }, (_, i) =>
        createValidEntry({ word: `word${i}` })
      );

      const wordList = createValidWordList({ entries });
      const result = validateWordList(wordList);

      expect(result.valid).toBe(true);
      expect(result.stats?.totalEntries).toBe(1000);
    });

    it('should handle Unicode words', () => {
      const wordList = createValidWordList({
        language: 'hi',
        entries: [
          createValidEntry({ word: 'गाली' }),
          createValidEntry({ word: 'अपशब्द' }),
        ],
      });

      const result = validateWordList(wordList);
      expect(result.valid).toBe(true);
    });

    it('should handle words with special characters', () => {
      const wordList = createValidWordList({
        entries: [
          createValidEntry({ word: 'f**k' }),
          createValidEntry({ word: '@$$' }),
        ],
      });

      const result = validateWordList(wordList);
      expect(result.valid).toBe(true);
    });

    it('should handle null input gracefully', () => {
      // @ts-expect-error - Testing invalid input
      const result = validateWordList(null);
      expect(result.valid).toBe(false);
    });

    it('should handle undefined input gracefully', () => {
      // @ts-expect-error - Testing invalid input
      const result = validateWordList(undefined);
      expect(result.valid).toBe(false);
    });
  });
});

// =============================================================================
// WordListValidator Class Tests
// =============================================================================

describe('WordListValidator', () => {
  let validator: WordListValidator;

  it('should create a validator instance', () => {
    validator = new WordListValidator();
    expect(validator).toBeInstanceOf(WordListValidator);
  });

  it('should validate using instance method', () => {
    validator = new WordListValidator();
    const wordList = createValidWordList();
    const result = validator.validateWordList(wordList);

    expect(result.valid).toBe(true);
  });
});
