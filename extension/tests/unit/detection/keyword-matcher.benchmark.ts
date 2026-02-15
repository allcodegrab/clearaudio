/**
 * ShudhVaani - Keyword Matcher Benchmark Tests
 *
 * Performance benchmarks for the Aho-Corasick implementation
 * Target: < 1ms for keyword matching
 */

import { describe, it, expect, beforeAll } from 'vitest';
import { KeywordMatcher } from '@/detection/keyword-matcher';
import type { NormalizedWord } from '@/detection/types';

// =============================================================================
// Test Fixtures
// =============================================================================

/**
 * Create a normalized word for benchmarking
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

/**
 * Generate random text with occasional bad words
 */
function generateTestText(wordCount: number, badWordFrequency: number = 100): string {
  const goodWords = [
    'the', 'quick', 'brown', 'fox', 'jumps', 'over', 'lazy', 'dog',
    'hello', 'world', 'this', 'is', 'a', 'test', 'sample', 'text',
    'for', 'benchmark', 'testing', 'performance', 'speed', 'fast',
  ];

  const badWords = ['badword', 'offensive', 'slur'];

  const words: string[] = [];
  for (let i = 0; i < wordCount; i++) {
    if (i % badWordFrequency === badWordFrequency - 1) {
      words.push(badWords[Math.floor(Math.random() * badWords.length)]!);
    } else {
      words.push(goodWords[Math.floor(Math.random() * goodWords.length)]!);
    }
  }
  return words.join(' ');
}

/**
 * Generate profanity word list for realistic testing
 */
function generateWordList(count: number): NormalizedWord[] {
  const words: NormalizedWord[] = [];
  const prefixes = ['bad', 'evil', 'mean', 'ugly', 'rude'];
  const suffixes = ['word', 'term', 'phrase', 'thing', 'stuff'];

  // Add actual test patterns
  words.push(createTestWord('badword'));
  words.push(createTestWord('offensive'));
  words.push(createTestWord('slur'));

  // Generate more patterns
  for (let i = 0; i < count - 3; i++) {
    const prefix = prefixes[i % prefixes.length];
    const suffix = suffixes[Math.floor(i / prefixes.length) % suffixes.length];
    words.push(createTestWord(`${prefix}${suffix}${i}`));
  }

  return words;
}

// =============================================================================
// Benchmark Tests
// =============================================================================

describe('KeywordMatcher Performance Benchmarks', () => {
  let matcher: KeywordMatcher;
  let largeWordList: NormalizedWord[];
  let shortText: string;
  let mediumText: string;
  let longText: string;

  beforeAll(() => {
    // Setup large word list (500+ patterns like production)
    largeWordList = generateWordList(500);

    // Generate test texts of varying sizes
    shortText = generateTestText(50, 10);      // ~50 words, ~5 bad words
    mediumText = generateTestText(500, 50);    // ~500 words, ~10 bad words
    longText = generateTestText(5000, 100);    // ~5000 words, ~50 bad words

    // Initialize matcher with full word list
    matcher = new KeywordMatcher();
    for (const word of largeWordList) {
      matcher.addPattern(word);
    }
    matcher.build();
  });

  // ---------------------------------------------------------------------------
  // Build Performance
  // ---------------------------------------------------------------------------

  describe('build performance', () => {
    it('should build trie with 500 patterns in < 100ms', () => {
      const testMatcher = new KeywordMatcher();
      for (const word of largeWordList) {
        testMatcher.addPattern(word);
      }

      const start = performance.now();
      testMatcher.build();
      const elapsed = performance.now() - start;

      expect(elapsed).toBeLessThan(100);
      console.log(`Build time (500 patterns): ${elapsed.toFixed(2)}ms`);
    });

    it('should build trie with 1000 patterns in < 200ms', () => {
      const extraWords = generateWordList(1000);
      const testMatcher = new KeywordMatcher();
      for (const word of extraWords) {
        testMatcher.addPattern(word);
      }

      const start = performance.now();
      testMatcher.build();
      const elapsed = performance.now() - start;

      expect(elapsed).toBeLessThan(200);
      console.log(`Build time (1000 patterns): ${elapsed.toFixed(2)}ms`);
    });
  });

  // ---------------------------------------------------------------------------
  // Match Performance
  // ---------------------------------------------------------------------------

  describe('match performance', () => {
    it('should match short text (50 words) in < 1ms', () => {
      const iterations = 100;
      let totalTime = 0;

      for (let i = 0; i < iterations; i++) {
        const start = performance.now();
        matcher.match(shortText);
        totalTime += performance.now() - start;
      }

      const avgTime = totalTime / iterations;
      expect(avgTime).toBeLessThan(1);
      console.log(`Average match time (50 words): ${avgTime.toFixed(3)}ms`);
    });

    it('should match medium text (500 words) in < 1ms', () => {
      const iterations = 50;
      let totalTime = 0;

      for (let i = 0; i < iterations; i++) {
        const start = performance.now();
        matcher.match(mediumText);
        totalTime += performance.now() - start;
      }

      const avgTime = totalTime / iterations;
      expect(avgTime).toBeLessThan(1);
      console.log(`Average match time (500 words): ${avgTime.toFixed(3)}ms`);
    });

    it('should match long text (5000 words) in < 5ms', () => {
      const iterations = 20;
      let totalTime = 0;

      for (let i = 0; i < iterations; i++) {
        const start = performance.now();
        matcher.match(longText);
        totalTime += performance.now() - start;
      }

      const avgTime = totalTime / iterations;
      expect(avgTime).toBeLessThan(5);
      console.log(`Average match time (5000 words): ${avgTime.toFixed(3)}ms`);
    });
  });

  // ---------------------------------------------------------------------------
  // Word Boundary Match Performance
  // ---------------------------------------------------------------------------

  describe('matchWordBoundary performance', () => {
    it('should match with word boundaries in < 2ms for medium text', () => {
      const iterations = 50;
      let totalTime = 0;

      for (let i = 0; i < iterations; i++) {
        const start = performance.now();
        matcher.matchWordBoundary(mediumText);
        totalTime += performance.now() - start;
      }

      const avgTime = totalTime / iterations;
      expect(avgTime).toBeLessThan(2);
      console.log(`Average word boundary match time (500 words): ${avgTime.toFixed(3)}ms`);
    });
  });

  // ---------------------------------------------------------------------------
  // Realistic Whisper Output Simulation
  // ---------------------------------------------------------------------------

  describe('realistic transcription matching', () => {
    it('should process typical Whisper chunk (2-3 seconds audio) in < 1ms', () => {
      // Typical Whisper output is ~20-30 words for 2-3 seconds of audio
      const whisperChunk = generateTestText(25, 100); // ~25 words, maybe 1 bad word
      const iterations = 100;
      let totalTime = 0;

      for (let i = 0; i < iterations; i++) {
        const start = performance.now();
        matcher.matchWordBoundary(whisperChunk);
        totalTime += performance.now() - start;
      }

      const avgTime = totalTime / iterations;
      expect(avgTime).toBeLessThan(1);
      console.log(`Average Whisper chunk processing time: ${avgTime.toFixed(3)}ms`);
    });

    it('should maintain < 1ms with concurrent pattern matching', () => {
      // Simulate processing multiple chunks in sequence
      const chunks = Array.from({ length: 10 }, () => generateTestText(25, 100));

      const start = performance.now();
      for (const chunk of chunks) {
        matcher.matchWordBoundary(chunk);
      }
      const elapsed = performance.now() - start;

      expect(elapsed).toBeLessThan(10); // < 1ms per chunk average
      console.log(`10 chunks sequential processing: ${elapsed.toFixed(2)}ms (avg ${(elapsed / 10).toFixed(3)}ms/chunk)`);
    });
  });

  // ---------------------------------------------------------------------------
  // Memory Usage (Informational)
  // ---------------------------------------------------------------------------

  describe('memory footprint', () => {
    it('should report pattern count', () => {
      console.log(`Pattern count: ${matcher.getPatternCount()}`);
      expect(matcher.getPatternCount()).toBeGreaterThan(0);
    });
  });

  // ---------------------------------------------------------------------------
  // Unicode Performance
  // ---------------------------------------------------------------------------

  describe('unicode text performance', () => {
    it('should handle Hindi text efficiently', () => {
      const hindiMatcher = new KeywordMatcher();
      // Add some Hindi patterns
      hindiMatcher.addPattern(createTestWord('गाली', { language: 'hi' }));
      hindiMatcher.addPattern(createTestWord('अपशब्द', { language: 'hi' }));
      hindiMatcher.addPattern(createTestWord('बुरा', { language: 'hi' }));
      hindiMatcher.build();

      const hindiText = 'यह एक परीक्षण है जिसमें कुछ गाली शब्द हो सकते हैं और अपशब्द भी';

      const iterations = 100;
      let totalTime = 0;

      for (let i = 0; i < iterations; i++) {
        const start = performance.now();
        hindiMatcher.match(hindiText);
        totalTime += performance.now() - start;
      }

      const avgTime = totalTime / iterations;
      expect(avgTime).toBeLessThan(1);
      console.log(`Average Hindi text match time: ${avgTime.toFixed(3)}ms`);
    });
  });
});
