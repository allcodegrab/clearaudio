/**
 * ShudhVaani - Detection Pipeline Performance Benchmarks
 *
 * End-to-end benchmarks for the full detection flow:
 * - Text normalization
 * - Keyword matching
 * - Context classification
 * - Tone analysis
 */

import { describe, it, expect, beforeAll, vi } from 'vitest';
import { KeywordMatcher } from '@/detection/keyword-matcher';
import type { NormalizedWord, ContextClassificationResult } from '@/detection/types';
import type { ContentCategory, Severity, SupportedLanguage } from '@/shared/types';

// =============================================================================
// Mock Dependencies
// =============================================================================

// Mock ContextClassifier for benchmarking
class MockContextClassifier {
  classify(text: string, matches: unknown[]): ContextClassificationResult {
    return {
      categories: [{ category: 'profanity' as ContentCategory, confidence: 0.9 }],
      overallConfidence: 0.9,
      contextualFactors: [],
      recommendations: [],
    };
  }
}

// Mock ToneAnalyzer for benchmarking
class MockToneAnalyzer {
  analyze(text: string): { tone: string; confidence: number; indicators: string[] } {
    return {
      tone: 'aggressive',
      confidence: 0.8,
      indicators: ['caps', 'punctuation'],
    };
  }
}

// =============================================================================
// Test Data
// =============================================================================

/**
 * Generate realistic offensive content patterns
 */
function generateRealisticPatterns(): NormalizedWord[] {
  const categories: ContentCategory[] = ['profanity', 'casteism', 'sexism', 'communalism', 'aggression'];
  const severities: Severity[] = ['low', 'medium', 'high', 'critical'];
  const languages: SupportedLanguage[] = ['en', 'hi'];

  // Simulate real wordlist structure
  const patterns: NormalizedWord[] = [];

  // English patterns
  const englishBadWords = [
    'badword', 'offensive', 'slur', 'hate', 'abuse',
    'insult', 'curse', 'vulgar', 'profane', 'derogatory',
  ];

  for (let i = 0; i < 200; i++) {
    const base = englishBadWords[i % englishBadWords.length]!;
    const suffix = i > 10 ? String(i) : '';

    patterns.push({
      original: base + suffix,
      normalized: (base + suffix).toLowerCase(),
      language: 'en',
      category: categories[i % categories.length]!,
      severity: severities[i % severities.length]!,
      variants: [`${base}${suffix}s`, `${base}${suffix}ing`],
      falsePositives: [],
      context: ['any'],
    });
  }

  // Hindi patterns (romanized)
  const hindiBadWords = [
    'gaali', 'bura', 'ganda', 'bekaar', 'bekar',
    'kharab', 'galat', 'besharam', 'nalayak', 'kamina',
  ];

  for (let i = 0; i < 200; i++) {
    const base = hindiBadWords[i % hindiBadWords.length]!;
    const suffix = i > 10 ? String(i) : '';

    patterns.push({
      original: base + suffix,
      normalized: (base + suffix).toLowerCase(),
      language: 'hi',
      category: categories[i % categories.length]!,
      severity: severities[(i + 1) % severities.length]!,
      variants: [],
      falsePositives: [],
      context: ['any'],
    });
  }

  return patterns;
}

/**
 * Generate sample transcription segments (like from speech-to-text)
 */
function generateTranscriptionSegments(count: number, hasOffensive: boolean = true): string[] {
  const cleanPhrases = [
    'hello how are you doing today',
    'I think this is a great idea',
    'Let me explain the concept',
    'Welcome to our channel',
    'Thanks for watching',
    'Please subscribe and share',
    'Today we are going to learn',
    'This is an important topic',
  ];

  const offensivePhrases = [
    'this is badword content',
    'you are a slur type person',
    'what offensive behavior',
    'that is so vulgar',
    'stop the hate speech',
  ];

  const segments: string[] = [];

  for (let i = 0; i < count; i++) {
    if (hasOffensive && i % 10 === 0) {
      segments.push(offensivePhrases[i % offensivePhrases.length]!);
    } else {
      segments.push(cleanPhrases[i % cleanPhrases.length]!);
    }
  }

  return segments;
}

// =============================================================================
// Detection Pipeline Simulation
// =============================================================================

/**
 * Simulates the full detection pipeline
 */
class DetectionPipeline {
  private matcher: KeywordMatcher;
  private contextClassifier: MockContextClassifier;
  private toneAnalyzer: MockToneAnalyzer;

  constructor(patterns: NormalizedWord[]) {
    this.matcher = new KeywordMatcher();
    this.matcher.addPatterns(patterns);
    this.matcher.build();

    this.contextClassifier = new MockContextClassifier();
    this.toneAnalyzer = new MockToneAnalyzer();
  }

  /**
   * Process a single text segment
   */
  process(text: string): {
    hasOffensiveContent: boolean;
    matches: number;
    processingTime: number;
  } {
    const start = performance.now();

    // Step 1: Keyword matching
    const matches = this.matcher.matchWordBoundary(text);

    // Step 2: Context classification (if matches found)
    if (matches.length > 0) {
      this.contextClassifier.classify(text, matches);
    }

    // Step 3: Tone analysis
    this.toneAnalyzer.analyze(text);

    const processingTime = performance.now() - start;

    return {
      hasOffensiveContent: matches.length > 0,
      matches: matches.length,
      processingTime,
    };
  }

  /**
   * Process multiple segments (batch)
   */
  processBatch(segments: string[]): {
    totalMatches: number;
    segmentsWithOffensive: number;
    totalTime: number;
    avgTimePerSegment: number;
  } {
    const start = performance.now();

    let totalMatches = 0;
    let segmentsWithOffensive = 0;

    for (const segment of segments) {
      const result = this.process(segment);
      totalMatches += result.matches;
      if (result.hasOffensiveContent) {
        segmentsWithOffensive++;
      }
    }

    const totalTime = performance.now() - start;

    return {
      totalMatches,
      segmentsWithOffensive,
      totalTime,
      avgTimePerSegment: totalTime / segments.length,
    };
  }
}

// =============================================================================
// Benchmark Suite
// =============================================================================

describe('Detection Pipeline Performance Benchmarks', () => {
  let pipeline: DetectionPipeline;
  let patterns: NormalizedWord[];

  beforeAll(() => {
    patterns = generateRealisticPatterns();
    pipeline = new DetectionPipeline(patterns);
  });

  // ---------------------------------------------------------------------------
  // Single Segment Processing
  // ---------------------------------------------------------------------------

  describe('Single Segment Processing', () => {
    it('should process short segment (<50 chars) in <1ms', () => {
      const segment = 'hello how are you doing today';

      const result = pipeline.process(segment);

      expect(result.processingTime).toBeLessThan(1);
    });

    it('should process medium segment (~200 chars) in <3ms', () => {
      const segment = 'This is a longer segment that simulates a typical transcription output from speech to text. It contains multiple sentences and various words that need to be analyzed for offensive content.';

      const result = pipeline.process(segment);

      expect(result.processingTime).toBeLessThan(3);
    });

    it('should process segment with offensive content in <2ms', () => {
      const segment = 'This contains badword and offensive slur content';

      const result = pipeline.process(segment);

      expect(result.processingTime).toBeLessThan(2);
      expect(result.hasOffensiveContent).toBe(true);
    });

    it('should process long segment (~1KB) in <5ms', () => {
      const segment = 'This is a sample transcription. '.repeat(30); // ~1KB

      const result = pipeline.process(segment);

      expect(result.processingTime).toBeLessThan(5);
    });
  });

  // ---------------------------------------------------------------------------
  // Batch Processing (Simulating Real-time Audio)
  // ---------------------------------------------------------------------------

  describe('Batch Processing', () => {
    it('should process 10 segments in <20ms', () => {
      const segments = generateTranscriptionSegments(10);

      const result = pipeline.processBatch(segments);

      expect(result.totalTime).toBeLessThan(20);
      expect(result.avgTimePerSegment).toBeLessThan(2);
    });

    it('should process 100 segments in <100ms', () => {
      const segments = generateTranscriptionSegments(100);

      const result = pipeline.processBatch(segments);

      expect(result.totalTime).toBeLessThan(100);
      expect(result.avgTimePerSegment).toBeLessThan(1);
    });

    it('should process 1000 segments in <500ms', () => {
      const segments = generateTranscriptionSegments(1000);

      const result = pipeline.processBatch(segments);

      expect(result.totalTime).toBeLessThan(500);
      expect(result.avgTimePerSegment).toBeLessThan(0.5);
    });

    it('should maintain consistent performance with all offensive content', () => {
      // Worst case: every segment has offensive content
      const segments: string[] = [];
      for (let i = 0; i < 100; i++) {
        segments.push(`This segment has badword${i} offensive slur${i} content`);
      }

      const result = pipeline.processBatch(segments);

      expect(result.totalTime).toBeLessThan(200);
      expect(result.segmentsWithOffensive).toBe(100);
    });

    it('should handle empty segments efficiently', () => {
      const segments: string[] = [];
      for (let i = 0; i < 100; i++) {
        segments.push('');
      }

      const result = pipeline.processBatch(segments);

      expect(result.totalTime).toBeLessThan(50);
      expect(result.totalMatches).toBe(0);
    });
  });

  // ---------------------------------------------------------------------------
  // Real-time Audio Simulation
  // ---------------------------------------------------------------------------

  describe('Real-time Audio Simulation', () => {
    it('should keep up with 1 segment per 100ms (10 segments/second)', async () => {
      const segmentsPerSecond = 10;
      const testDurationSeconds = 1;
      const totalSegments = segmentsPerSecond * testDurationSeconds;

      const segments = generateTranscriptionSegments(totalSegments);
      const processingTimes: number[] = [];

      for (const segment of segments) {
        const start = performance.now();
        pipeline.process(segment);
        processingTimes.push(performance.now() - start);
      }

      // Each segment should process faster than the 100ms interval
      const maxProcessingTime = Math.max(...processingTimes);
      const avgProcessingTime = processingTimes.reduce((a, b) => a + b, 0) / processingTimes.length;

      expect(maxProcessingTime).toBeLessThan(100); // Must finish before next segment
      expect(avgProcessingTime).toBeLessThan(10); // Average should be much faster
    });

    it('should handle burst of segments (simulating catch-up)', () => {
      // Simulate 5 seconds of backlogged segments arriving at once
      const segments = generateTranscriptionSegments(50);

      const start = performance.now();
      for (const segment of segments) {
        pipeline.process(segment);
      }
      const totalTime = performance.now() - start;

      // Should process all backlogged segments quickly
      expect(totalTime).toBeLessThan(100);
    });

    it('should maintain consistent latency over 1000 segments', () => {
      const segments = generateTranscriptionSegments(1000);
      const processingTimes: number[] = [];

      for (const segment of segments) {
        const start = performance.now();
        pipeline.process(segment);
        processingTimes.push(performance.now() - start);
      }

      // Calculate percentiles
      processingTimes.sort((a, b) => a - b);
      const p50 = processingTimes[Math.floor(processingTimes.length * 0.5)]!;
      const p95 = processingTimes[Math.floor(processingTimes.length * 0.95)]!;
      const p99 = processingTimes[Math.floor(processingTimes.length * 0.99)]!;

      // p50 should be very fast
      expect(p50).toBeLessThan(1);
      // p95 should still be fast
      expect(p95).toBeLessThan(5);
      // p99 should be reasonable
      expect(p99).toBeLessThan(10);
    });
  });

  // ---------------------------------------------------------------------------
  // Memory Stability
  // ---------------------------------------------------------------------------

  describe('Memory Stability', () => {
    it('should not leak memory over 10000 operations', () => {
      const initialMemory = process.memoryUsage?.().heapUsed ?? 0;

      // Process many segments
      const segments = generateTranscriptionSegments(100);
      for (let i = 0; i < 100; i++) {
        pipeline.processBatch(segments);
      }

      // Force garbage collection if available
      if (global.gc) {
        global.gc();
      }

      const finalMemory = process.memoryUsage?.().heapUsed ?? 0;
      const memoryGrowth = finalMemory - initialMemory;

      // Memory should not grow significantly (< 10MB)
      expect(memoryGrowth).toBeLessThan(10 * 1024 * 1024);
    });
  });

  // ---------------------------------------------------------------------------
  // Initialization Benchmarks
  // ---------------------------------------------------------------------------

  describe('Pipeline Initialization', () => {
    it('should initialize pipeline with 400 patterns in <100ms', () => {
      const start = performance.now();
      const newPipeline = new DetectionPipeline(patterns);
      const duration = performance.now() - start;

      expect(duration).toBeLessThan(100);
    });

    it('should initialize pipeline with 1000 patterns in <200ms', () => {
      // Generate more patterns
      const morePatterns = [...patterns, ...generateRealisticPatterns()];

      const start = performance.now();
      const newPipeline = new DetectionPipeline(morePatterns);
      const duration = performance.now() - start;

      expect(duration).toBeLessThan(200);
    });
  });

  // ---------------------------------------------------------------------------
  // Mixed Language Benchmarks
  // ---------------------------------------------------------------------------

  describe('Mixed Language Processing', () => {
    it('should handle mixed English-Hindi content efficiently', () => {
      const mixedSegments = [
        'hello this is badword content',
        'yeh gaali wala message hai',
        'this is offensive and galat baat',
        'kharab behavior with slur words',
        'completely clean and normal text',
      ];

      const results = mixedSegments.map(segment => pipeline.process(segment));

      // All should process quickly
      const maxTime = Math.max(...results.map(r => r.processingTime));
      expect(maxTime).toBeLessThan(5);

      // Should detect offensive content in mixed segments
      const offensiveCount = results.filter(r => r.hasOffensiveContent).length;
      expect(offensiveCount).toBeGreaterThan(0);
    });

    it('should process code-switched text efficiently', () => {
      // Code-switching: alternating between languages
      const segments = [
        'yaar this is so ganda behavior',
        'what a bekar performance today',
        'he is acting like kamina person',
        'such nalayak attitude man',
        'totally bekaar and offensive stuff',
      ].concat(generateTranscriptionSegments(95, false));

      const result = pipeline.processBatch(segments);

      expect(result.totalTime).toBeLessThan(100);
      expect(result.avgTimePerSegment).toBeLessThan(1);
    });
  });
});
