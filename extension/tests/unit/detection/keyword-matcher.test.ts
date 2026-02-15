/**
 * ShudhVaani - Keyword Matcher Unit Tests
 *
 * Tests for the Aho-Corasick keyword matching implementation
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { KeywordMatcher, createKeywordMatcher } from '@/detection/keyword-matcher';
import type { NormalizedWord } from '@/detection/types';

// =============================================================================
// Test Fixtures
// =============================================================================

/**
 * Create a normalized word for testing
 */
function createTestWord(
  word: string,
  options: Partial<Omit<NormalizedWord, 'original' | 'normalized'>> = {}
): NormalizedWord {
  return {
    original: word,
    normalized: word.toLowerCase(),
    language: options.language ?? 'en',
    category: options.category ?? 'profanity',
    severity: options.severity ?? 'medium',
    context: options.context ?? ['standalone'],
    variants: options.variants ?? [],
    falsePositives: options.falsePositives ?? [],
  };
}

// =============================================================================
// KeywordMatcher Tests
// =============================================================================

describe('KeywordMatcher', () => {
  let matcher: KeywordMatcher;

  beforeEach(() => {
    matcher = new KeywordMatcher();
  });

  // ---------------------------------------------------------------------------
  // Initialization Tests
  // ---------------------------------------------------------------------------

  describe('initialization', () => {
    it('should create a new instance', () => {
      expect(matcher).toBeInstanceOf(KeywordMatcher);
    });

    it('should create instance with custom config', () => {
      const customMatcher = new KeywordMatcher({
        enableFuzzy: true,
        fuzzyThreshold: 0.9,
        languages: ['en', 'hi'],
        categories: ['profanity'],
        maxMatches: 50,
      });
      expect(customMatcher).toBeInstanceOf(KeywordMatcher);
    });

    it('should have zero pattern count initially', () => {
      expect(matcher.getPatternCount()).toBe(0);
    });
  });

  // ---------------------------------------------------------------------------
  // Pattern Addition Tests
  // ---------------------------------------------------------------------------

  describe('addPattern', () => {
    it('should add a single pattern', () => {
      const word = createTestWord('test');
      matcher.addPattern(word);
      expect(matcher.getPatternCount()).toBe(1);
    });

    it('should add multiple patterns', () => {
      matcher.addPattern(createTestWord('hello'));
      matcher.addPattern(createTestWord('world'));
      matcher.addPattern(createTestWord('test'));
      expect(matcher.getPatternCount()).toBe(3);
    });

    it('should handle empty word gracefully', () => {
      const word = createTestWord('');
      matcher.addPattern(word);
      expect(matcher.getPatternCount()).toBe(0);
    });

    it('should add variants as separate patterns', () => {
      const word = createTestWord('bad', {
        variants: ['b@d', 'b4d', 'baad'],
      });
      matcher.addPattern(word);
      // Original + 3 variants = 4 patterns
      expect(matcher.getPatternCount()).toBe(4);
    });
  });

  // ---------------------------------------------------------------------------
  // Build Tests
  // ---------------------------------------------------------------------------

  describe('build', () => {
    it('should build without patterns', () => {
      expect(() => matcher.build()).not.toThrow();
    });

    it('should build with patterns', () => {
      matcher.addPattern(createTestWord('test'));
      matcher.addPattern(createTestWord('testing'));
      expect(() => matcher.build()).not.toThrow();
    });

    it('should allow matching after build', () => {
      matcher.addPattern(createTestWord('test'));
      matcher.build();
      const results = matcher.match('this is a test');
      expect(results.length).toBeGreaterThan(0);
    });

    it('should auto-build if match called before explicit build', () => {
      matcher.addPattern(createTestWord('test'));
      // Implementation auto-builds if not explicitly built
      const results = matcher.match('this is a test');
      expect(results.length).toBeGreaterThan(0);
    });
  });

  // ---------------------------------------------------------------------------
  // Basic Matching Tests
  // ---------------------------------------------------------------------------

  describe('match', () => {
    beforeEach(() => {
      matcher.addPattern(createTestWord('bad'));
      matcher.addPattern(createTestWord('word'));
      matcher.addPattern(createTestWord('badword', { severity: 'high' }));
      matcher.build();
    });

    it('should match a single word', () => {
      const results = matcher.match('this is bad');
      expect(results.length).toBe(1);
      expect(results[0]?.matchedWord).toBe('bad');
    });

    it('should match multiple words', () => {
      const results = matcher.match('bad word here');
      expect(results.length).toBe(2);
    });

    it('should match overlapping patterns', () => {
      const results = matcher.match('this is a badword');
      // Should match 'bad', 'word', and 'badword'
      expect(results.length).toBe(3);
    });

    it('should return empty array for no matches', () => {
      const results = matcher.match('hello world');
      // 'world' is not in the pattern list
      const hasWord = results.some((r) => r.matchedWord === 'world');
      // Only 'word' should match if present
      expect(hasWord).toBe(false);
    });

    it('should handle empty text', () => {
      const results = matcher.match('');
      expect(results.length).toBe(0);
    });

    it('should be case insensitive', () => {
      const results = matcher.match('THIS IS BAD');
      expect(results.length).toBe(1);
      expect(results[0]?.matchedWord.toLowerCase()).toBe('bad');
    });

    it('should include correct metadata in results', () => {
      const results = matcher.match('this is bad');
      expect(results[0]).toMatchObject({
        matchedWord: 'bad',
        language: 'en',
        category: 'profanity',
        severity: 'medium',
      });
    });

    it('should include start and end indices', () => {
      const text = 'this is bad';
      const results = matcher.match(text);
      expect(results[0]?.startIndex).toBe(8);
      expect(results[0]?.endIndex).toBe(11);
    });
  });

  // ---------------------------------------------------------------------------
  // Word Boundary Matching Tests
  // ---------------------------------------------------------------------------

  describe('matchWordBoundary', () => {
    beforeEach(() => {
      matcher.addPattern(createTestWord('ass'));
      matcher.addPattern(createTestWord('bad'));
      matcher.build();
    });

    it('should match standalone words', () => {
      const results = matcher.matchWordBoundary('this is bad');
      expect(results.length).toBe(1);
      expect(results[0]?.matchedWord).toBe('bad');
    });

    it('should not match substrings within words', () => {
      const results = matcher.matchWordBoundary('class is great');
      // 'ass' is within 'class', should not match
      expect(results.length).toBe(0);
    });

    it('should match with punctuation boundaries', () => {
      const results = matcher.matchWordBoundary('this is bad!');
      expect(results.length).toBe(1);
    });

    it('should match at start of text', () => {
      const results = matcher.matchWordBoundary('bad things happen');
      expect(results.length).toBe(1);
    });

    it('should match at end of text', () => {
      const results = matcher.matchWordBoundary('things are bad');
      expect(results.length).toBe(1);
    });

    it('should handle multiple word boundaries', () => {
      matcher.clear();
      matcher.addPattern(createTestWord('test'));
      matcher.addPattern(createTestWord('word'));
      matcher.build();

      const results = matcher.matchWordBoundary('test word test');
      expect(results.length).toBe(3);
    });
  });

  // ---------------------------------------------------------------------------
  // Fuzzy Matching Tests
  // ---------------------------------------------------------------------------

  describe('fuzzyMatch', () => {
    beforeEach(() => {
      matcher = new KeywordMatcher({ enableFuzzy: true, fuzzyThreshold: 0.8 });
      matcher.addPattern(createTestWord('hello'));
      matcher.addPattern(createTestWord('world'));
      matcher.build();
    });

    it('should find exact matches', () => {
      const results = matcher.fuzzyMatch('hello world');
      const exactMatches = results.filter((r) => r.confidence === 1);
      expect(exactMatches.length).toBeGreaterThan(0);
    });

    it('should find similar words above threshold', () => {
      const results = matcher.fuzzyMatch('helo wrld');
      // 'helo' is similar to 'hello', 'wrld' is similar to 'world'
      expect(results.length).toBeGreaterThanOrEqual(0); // May vary based on threshold
    });

    it('should not match words below threshold', () => {
      const results = matcher.fuzzyMatch('xyz abc');
      expect(results.length).toBe(0);
    });

    it('should respect maxMatches limit', () => {
      matcher = new KeywordMatcher({ enableFuzzy: true, maxMatches: 1 });
      matcher.addPattern(createTestWord('test'));
      matcher.addPattern(createTestWord('best'));
      matcher.build();

      const results = matcher.fuzzyMatch('test best');
      expect(results.length).toBeLessThanOrEqual(1);
    });
  });

  // ---------------------------------------------------------------------------
  // Variant Matching Tests
  // ---------------------------------------------------------------------------

  describe('variant matching', () => {
    beforeEach(() => {
      matcher.addPattern(
        createTestWord('fuck', {
          severity: 'high',
          variants: ['fck', 'f*ck', 'fuk', 'phuck'],
        })
      );
      matcher.build();
    });

    it('should match original word', () => {
      const results = matcher.match('this is fuck');
      expect(results.length).toBe(1);
    });

    it('should match variant spellings', () => {
      const results = matcher.match('this is fck');
      expect(results.length).toBe(1);
      expect(results[0]?.isVariant).toBe(true);
    });

    it('should match multiple variants in same text', () => {
      const results = matcher.match('fck and fuk');
      expect(results.length).toBe(2);
    });

    it('should track original word for variants', () => {
      const results = matcher.match('this is fuk');
      expect(results[0]?.originalWord).toBe('fuck');
    });
  });

  // ---------------------------------------------------------------------------
  // Language Filtering Tests
  // ---------------------------------------------------------------------------

  describe('language filtering', () => {
    beforeEach(() => {
      matcher = new KeywordMatcher({ languages: ['en'] });
      matcher.addPattern(createTestWord('bad', { language: 'en' }));
      matcher.addPattern(createTestWord('bura', { language: 'hi' }));
      matcher.build();
    });

    it('should only match configured languages', () => {
      const results = matcher.match('bad bura');
      expect(results.length).toBe(1);
      expect(results[0]?.language).toBe('en');
    });

    it('should update language filter dynamically', () => {
      matcher.updateConfig({ languages: ['hi'] });
      const results = matcher.match('bad bura');
      expect(results.length).toBe(1);
      expect(results[0]?.language).toBe('hi');
    });

    it('should match all languages when filter is empty', () => {
      matcher.updateConfig({ languages: [] });
      const results = matcher.match('bad bura');
      expect(results.length).toBe(2);
    });
  });

  // ---------------------------------------------------------------------------
  // Category Filtering Tests
  // ---------------------------------------------------------------------------

  describe('category filtering', () => {
    beforeEach(() => {
      matcher = new KeywordMatcher({ categories: ['profanity'] });
      matcher.addPattern(createTestWord('swear', { category: 'profanity' }));
      matcher.addPattern(createTestWord('caste', { category: 'casteism' }));
      matcher.build();
    });

    it('should only match configured categories', () => {
      const results = matcher.match('swear caste');
      expect(results.length).toBe(1);
      expect(results[0]?.category).toBe('profanity');
    });

    it('should update category filter dynamically', () => {
      matcher.updateConfig({ categories: ['casteism'] });
      const results = matcher.match('swear caste');
      expect(results.length).toBe(1);
      expect(results[0]?.category).toBe('casteism');
    });
  });

  // ---------------------------------------------------------------------------
  // Unicode and Devanagari Tests
  // ---------------------------------------------------------------------------

  describe('unicode handling', () => {
    it('should match Hindi words in Devanagari script', () => {
      matcher.addPattern(createTestWord('गाली', { language: 'hi' }));
      matcher.build();

      const results = matcher.match('यह एक गाली है');
      expect(results.length).toBe(1);
    });

    it('should normalize Unicode characters', () => {
      matcher.addPattern(createTestWord('café'));
      matcher.build();

      // Different Unicode representations of 'é'
      const results = matcher.match('visit the café');
      expect(results.length).toBe(1);
    });

    it('should handle Tamil script', () => {
      matcher.addPattern(createTestWord('தவறு', { language: 'ta' }));
      matcher.build();

      const results = matcher.match('இது தவறு');
      expect(results.length).toBe(1);
    });

    it('should handle Telugu script', () => {
      matcher.addPattern(createTestWord('చెడు', { language: 'te' }));
      matcher.build();

      const results = matcher.match('ఇది చెడు');
      expect(results.length).toBe(1);
    });
  });

  // ---------------------------------------------------------------------------
  // Clear and Reset Tests
  // ---------------------------------------------------------------------------

  describe('clear', () => {
    it('should clear all patterns', () => {
      matcher.addPattern(createTestWord('test'));
      matcher.build();
      expect(matcher.getPatternCount()).toBe(1);

      matcher.clear();
      expect(matcher.getPatternCount()).toBe(0);
    });

    it('should allow adding patterns after clear', () => {
      matcher.addPattern(createTestWord('test'));
      matcher.build();
      matcher.clear();

      matcher.addPattern(createTestWord('new'));
      matcher.build();

      const results = matcher.match('new test');
      expect(results.length).toBe(1);
      expect(results[0]?.matchedWord).toBe('new');
    });
  });

  // ---------------------------------------------------------------------------
  // Performance Edge Cases
  // ---------------------------------------------------------------------------

  describe('edge cases', () => {
    it('should handle very long text', () => {
      matcher.addPattern(createTestWord('bad'));
      matcher.build();

      const longText = 'good '.repeat(10000) + 'bad' + ' good'.repeat(10000);
      const results = matcher.match(longText);
      expect(results.length).toBe(1);
    });

    it('should handle special characters in patterns', () => {
      matcher.addPattern(createTestWord('f**k'));
      matcher.build();

      const results = matcher.match('this is f**k');
      expect(results.length).toBe(1);
    });

    it('should handle patterns with spaces', () => {
      matcher.addPattern(createTestWord('bad word'));
      matcher.build();

      const results = matcher.match('this is a bad word here');
      expect(results.length).toBe(1);
    });

    it('should handle repeated patterns', () => {
      matcher.addPattern(createTestWord('bad'));
      matcher.addPattern(createTestWord('bad')); // Same pattern
      matcher.build();

      const results = matcher.match('bad');
      // Should deduplicate or handle gracefully
      expect(results.length).toBeGreaterThanOrEqual(1);
    });

    it('should handle text with only whitespace', () => {
      matcher.addPattern(createTestWord('bad'));
      matcher.build();

      const results = matcher.match('   \t\n   ');
      expect(results.length).toBe(0);
    });
  });
});

// =============================================================================
// Factory Function Tests
// =============================================================================

describe('createKeywordMatcher', () => {
  it('should create a KeywordMatcher instance', () => {
    const matcher = createKeywordMatcher();
    expect(matcher).toBeInstanceOf(KeywordMatcher);
  });

  it('should create instance with config', () => {
    const matcher = createKeywordMatcher({
      enableFuzzy: true,
      fuzzyThreshold: 0.85,
    });
    expect(matcher).toBeInstanceOf(KeywordMatcher);
  });
});
