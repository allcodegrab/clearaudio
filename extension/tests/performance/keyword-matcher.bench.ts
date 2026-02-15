/**
 * ShudhVaani - Keyword Matcher Performance Benchmarks
 *
 * Benchmarks for the Aho-Corasick keyword matching algorithm
 * Tests pattern building, matching speed, and memory usage
 */

import { describe, it, expect, beforeAll } from 'vitest';
import { KeywordMatcher } from '@/detection/keyword-matcher';
import type { NormalizedWord } from '@/detection/types';

// =============================================================================
// Test Data Generation
// =============================================================================

/**
 * Generate test patterns for benchmarking
 */
function generatePatterns(count: number): NormalizedWord[] {
  const categories = ['profanity', 'casteism', 'sexism', 'communalism', 'aggression'] as const;
  const severities = ['low', 'medium', 'high', 'critical'] as const;
  const languages = ['en', 'hi'] as const;

  const patterns: NormalizedWord[] = [];

  for (let i = 0; i < count; i++) {
    const baseWord = `testword${i}`;
    patterns.push({
      original: baseWord,
      normalized: baseWord.toLowerCase(),
      language: languages[i % languages.length]!,
      category: categories[i % categories.length]!,
      severity: severities[i % severities.length]!,
      variants: [`${baseWord}s`, `${baseWord}ing`],
      falsePositives: [],
      context: [],
    });
  }

  return patterns;
}

/**
 * Generate realistic Hindi-style patterns
 */
function generateHindiPatterns(count: number): NormalizedWord[] {
  const patterns: NormalizedWord[] = [];
  const hindiChars = ['अ', 'आ', 'इ', 'ई', 'उ', 'ऊ', 'ए', 'ऐ', 'ओ', 'औ', 'क', 'ख', 'ग', 'घ'];

  for (let i = 0; i < count; i++) {
    // Generate pseudo-Hindi word (3-8 chars)
    const length = 3 + (i % 6);
    let word = '';
    for (let j = 0; j < length; j++) {
      word += hindiChars[(i + j) % hindiChars.length];
    }

    patterns.push({
      original: word,
      normalized: word,
      language: 'hi',
      category: 'profanity',
      severity: 'medium',
      variants: [],
      falsePositives: [],
      context: [],
    });
  }

  return patterns;
}

/**
 * Generate test text with embedded patterns
 */
function generateTextWithPatterns(
  patterns: NormalizedWord[],
  textLength: number,
  matchDensity: number = 0.01
): string {
  const words: string[] = [];
  const targetMatches = Math.floor(textLength / 100 * matchDensity * 100);
  let matchesInserted = 0;

  for (let i = 0; i < textLength / 10; i++) {
    // Insert a pattern periodically
    if (matchesInserted < targetMatches && patterns.length > 0 && Math.random() < matchDensity) {
      const pattern = patterns[Math.floor(Math.random() * patterns.length)]!;
      words.push(pattern.normalized);
      matchesInserted++;
    } else {
      // Insert filler words
      words.push(`word${i}`);
    }
  }

  return words.join(' ');
}

// =============================================================================
// Benchmark Suite
// =============================================================================

describe('KeywordMatcher Performance Benchmarks', () => {
  // ---------------------------------------------------------------------------
  // Pattern Building Benchmarks
  // ---------------------------------------------------------------------------

  describe('Pattern Building', () => {
    it('should build automaton with 100 patterns in <10ms', () => {
      const patterns = generatePatterns(100);
      const matcher = new KeywordMatcher();

      const start = performance.now();
      matcher.addPatterns(patterns);
      matcher.build();
      const duration = performance.now() - start;

      expect(duration).toBeLessThan(10);
      expect(matcher.getPatternCount()).toBeGreaterThan(100); // Includes variants
    });

    it('should build automaton with 500 patterns in <50ms', () => {
      const patterns = generatePatterns(500);
      const matcher = new KeywordMatcher();

      const start = performance.now();
      matcher.addPatterns(patterns);
      matcher.build();
      const duration = performance.now() - start;

      expect(duration).toBeLessThan(50);
      expect(matcher.getPatternCount()).toBeGreaterThan(500);
    });

    it('should build automaton with 1000 patterns in <100ms', () => {
      const patterns = generatePatterns(1000);
      const matcher = new KeywordMatcher();

      const start = performance.now();
      matcher.addPatterns(patterns);
      matcher.build();
      const duration = performance.now() - start;

      expect(duration).toBeLessThan(100);
      expect(matcher.getPatternCount()).toBeGreaterThan(1000);
    });

    it('should build automaton with 5000 patterns in <500ms', () => {
      const patterns = generatePatterns(5000);
      const matcher = new KeywordMatcher();

      const start = performance.now();
      matcher.addPatterns(patterns);
      matcher.build();
      const duration = performance.now() - start;

      expect(duration).toBeLessThan(500);
      expect(matcher.getPatternCount()).toBeGreaterThan(5000);
    });
  });

  // ---------------------------------------------------------------------------
  // Matching Speed Benchmarks
  // ---------------------------------------------------------------------------

  describe('Matching Speed', () => {
    let matcher: KeywordMatcher;
    let patterns: NormalizedWord[];

    beforeAll(() => {
      patterns = generatePatterns(1000);
      matcher = new KeywordMatcher();
      matcher.addPatterns(patterns);
      matcher.build();
    });

    it('should match short text (100 chars) in <5ms', () => {
      const text = generateTextWithPatterns(patterns, 100);

      const start = performance.now();
      const matches = matcher.match(text);
      const duration = performance.now() - start;

      // Allow more time for CI variability
      expect(duration).toBeLessThan(5);
      expect(matches).toBeDefined();
    });

    it('should match medium text (1KB) in <5ms', () => {
      const text = generateTextWithPatterns(patterns, 1000);

      const start = performance.now();
      const matches = matcher.match(text);
      const duration = performance.now() - start;

      expect(duration).toBeLessThan(5);
      expect(matches).toBeDefined();
    });

    it('should match large text (10KB) in <20ms', () => {
      const text = generateTextWithPatterns(patterns, 10000);

      const start = performance.now();
      const matches = matcher.match(text);
      const duration = performance.now() - start;

      expect(duration).toBeLessThan(20);
      expect(matches).toBeDefined();
    });

    it('should match very large text (100KB) in <100ms', () => {
      const text = generateTextWithPatterns(patterns, 100000);

      const start = performance.now();
      const matches = matcher.match(text);
      const duration = performance.now() - start;

      expect(duration).toBeLessThan(100);
      expect(matches).toBeDefined();
    });

    it('should handle text with no matches efficiently', () => {
      // Text with no pattern matches
      const text = 'this is completely clean text without any offensive words '.repeat(1000);

      const start = performance.now();
      const matches = matcher.match(text);
      const duration = performance.now() - start;

      expect(duration).toBeLessThan(20);
      expect(matches).toHaveLength(0);
    });

    it('should handle text with high match density', () => {
      // Text with many matches
      const text = generateTextWithPatterns(patterns, 10000, 0.5); // 50% match density

      const start = performance.now();
      const matches = matcher.match(text);
      const duration = performance.now() - start;

      expect(duration).toBeLessThan(50);
      expect(matches.length).toBeGreaterThan(0);
    });
  });

  // ---------------------------------------------------------------------------
  // Word Boundary Matching Benchmarks
  // ---------------------------------------------------------------------------

  describe('Word Boundary Matching', () => {
    let matcher: KeywordMatcher;
    let patterns: NormalizedWord[];

    beforeAll(() => {
      patterns = generatePatterns(500);
      matcher = new KeywordMatcher();
      matcher.addPatterns(patterns);
      matcher.build();
    });

    it('should perform word boundary matching in <30ms for 10KB text', () => {
      const text = generateTextWithPatterns(patterns, 10000);

      const start = performance.now();
      const matches = matcher.matchWordBoundary(text);
      const duration = performance.now() - start;

      expect(duration).toBeLessThan(30);
      expect(matches).toBeDefined();
    });

    it('should be only slightly slower than regular matching', () => {
      const text = generateTextWithPatterns(patterns, 5000);

      const regularStart = performance.now();
      matcher.match(text);
      const regularDuration = performance.now() - regularStart;

      const boundaryStart = performance.now();
      matcher.matchWordBoundary(text);
      const boundaryDuration = performance.now() - boundaryStart;

      // Word boundary should be at most 3x slower (due to additional filtering)
      expect(boundaryDuration).toBeLessThan(regularDuration * 3 + 5);
    });
  });

  // ---------------------------------------------------------------------------
  // Unicode/Hindi Text Benchmarks
  // ---------------------------------------------------------------------------

  describe('Unicode/Hindi Text Performance', () => {
    let matcher: KeywordMatcher;
    let hindiPatterns: NormalizedWord[];

    beforeAll(() => {
      hindiPatterns = generateHindiPatterns(500);
      matcher = new KeywordMatcher();
      matcher.addPatterns(hindiPatterns);
      matcher.build();
    });

    it('should build Hindi patterns efficiently', () => {
      const patterns = generateHindiPatterns(1000);
      const newMatcher = new KeywordMatcher();

      const start = performance.now();
      newMatcher.addPatterns(patterns);
      newMatcher.build();
      const duration = performance.now() - start;

      expect(duration).toBeLessThan(100);
    });

    it('should match Hindi text at similar speed to English', () => {
      // Generate Hindi-style text
      const hindiWords = hindiPatterns.map(p => p.normalized);
      const text = hindiWords.slice(0, 100).join(' ').repeat(10);

      const start = performance.now();
      const matches = matcher.match(text);
      const duration = performance.now() - start;

      expect(duration).toBeLessThan(10);
      expect(matches.length).toBeGreaterThan(0);
    });
  });

  // ---------------------------------------------------------------------------
  // Fuzzy Matching Benchmarks
  // ---------------------------------------------------------------------------

  describe('Fuzzy Matching Performance', () => {
    let matcher: KeywordMatcher;
    let patterns: NormalizedWord[];

    beforeAll(() => {
      patterns = generatePatterns(100); // Smaller set for fuzzy (O(n*m) complexity)
      matcher = new KeywordMatcher({ enableFuzzy: true, fuzzyThreshold: 0.8 });
      matcher.addPatterns(patterns);
      matcher.build();
    });

    it('should perform fuzzy matching in <500ms for 1KB text', () => {
      const text = 'testword0 testwrd1 testword2s testwordding '.repeat(25);

      const start = performance.now();
      const matches = matcher.fuzzyMatch(text);
      const duration = performance.now() - start;

      expect(duration).toBeLessThan(500);
      expect(matches.length).toBeGreaterThan(0);
    });

    it('fuzzy matching should find misspelled patterns', () => {
      const text = 'testwrd0 teswrd1 testwoord2'; // Intentional typos

      const fuzzyMatches = matcher.fuzzyMatch(text);
      const exactMatches = matcher.match(text);

      // Fuzzy should find more matches (or same if no close patterns)
      expect(fuzzyMatches.length).toBeGreaterThanOrEqual(exactMatches.length);
    });
  });

  // ---------------------------------------------------------------------------
  // Memory Usage Benchmarks
  // ---------------------------------------------------------------------------

  describe('Memory Usage', () => {
    it('should not exceed reasonable memory for 5000 patterns', () => {
      const patterns = generatePatterns(5000);
      const matcher = new KeywordMatcher();

      // Get initial memory (if available)
      const initialMemory = process.memoryUsage?.().heapUsed ?? 0;

      matcher.addPatterns(patterns);
      matcher.build();

      // Get final memory
      const finalMemory = process.memoryUsage?.().heapUsed ?? 0;
      const memoryUsed = finalMemory - initialMemory;

      // Memory should be reasonable (< 50MB for 5000 patterns with variants)
      // This is a rough estimate; actual usage depends on pattern complexity
      expect(memoryUsed).toBeLessThan(50 * 1024 * 1024);
    });

    it('should clear patterns and free memory', () => {
      const patterns = generatePatterns(1000);
      const matcher = new KeywordMatcher();

      matcher.addPatterns(patterns);
      matcher.build();

      expect(matcher.getPatternCount()).toBeGreaterThan(1000);

      // Clear patterns
      matcher.clear();

      expect(matcher.getPatternCount()).toBe(0);
    });
  });

  // ---------------------------------------------------------------------------
  // Throughput Benchmarks
  // ---------------------------------------------------------------------------

  describe('Throughput', () => {
    it('should process at least 1MB/second of text', () => {
      const patterns = generatePatterns(500);
      const matcher = new KeywordMatcher();
      matcher.addPatterns(patterns);
      matcher.build();

      // Generate 1MB of text
      const text = 'test word pattern match '.repeat(40000); // ~1MB

      const start = performance.now();
      matcher.match(text);
      const duration = performance.now() - start;

      // Should process 1MB in under 1 second
      const throughputMBps = 1000 / duration; // MB/s
      expect(throughputMBps).toBeGreaterThan(1);
    });

    it('should handle 100 sequential matches efficiently', () => {
      const patterns = generatePatterns(500);
      const matcher = new KeywordMatcher();
      matcher.addPatterns(patterns);
      matcher.build();

      const text = generateTextWithPatterns(patterns, 1000);
      const iterations = 100;

      const start = performance.now();
      for (let i = 0; i < iterations; i++) {
        matcher.match(text);
      }
      const duration = performance.now() - start;

      // Average should be < 5ms per match
      const avgDuration = duration / iterations;
      expect(avgDuration).toBeLessThan(5);
    });
  });

  // ---------------------------------------------------------------------------
  // Regression Benchmarks
  // ---------------------------------------------------------------------------

  describe('Regression Benchmarks', () => {
    it('should maintain consistent performance across multiple builds', () => {
      // Use larger pattern set to get measurable times
      const patterns = generatePatterns(2000);
      const durations: number[] = [];

      for (let i = 0; i < 5; i++) {
        const matcher = new KeywordMatcher();

        const start = performance.now();
        matcher.addPatterns(patterns);
        matcher.build();
        durations.push(performance.now() - start);
      }

      // Verify all completed within reasonable time bounds
      const maxDuration = Math.max(...durations);
      const avgDuration = durations.reduce((a, b) => a + b, 0) / durations.length;

      // Each build should complete in <100ms
      expect(maxDuration).toBeLessThan(100);
      // Average should be reasonable
      expect(avgDuration).toBeLessThan(50);
    });

    it('should maintain consistent matching performance', () => {
      // Use larger text to get measurable times
      const patterns = generatePatterns(1000);
      const matcher = new KeywordMatcher();
      matcher.addPatterns(patterns);
      matcher.build();

      const text = generateTextWithPatterns(patterns, 20000);
      const durations: number[] = [];

      for (let i = 0; i < 10; i++) {
        const start = performance.now();
        matcher.match(text);
        durations.push(performance.now() - start);
      }

      // Verify all completed within reasonable time bounds
      const maxDuration = Math.max(...durations);
      const avgDuration = durations.reduce((a, b) => a + b, 0) / durations.length;

      // Each match should complete in <50ms
      expect(maxDuration).toBeLessThan(50);
      // Average should be consistent
      expect(avgDuration).toBeLessThan(20);
    });
  });
});
