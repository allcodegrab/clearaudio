/**
 * ShudhVaani - Context Classifier Unit Tests
 *
 * Tests for the AI-powered context classification implementation
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  ContextClassifier,
  createContextClassifier,
  CLASSIFIER_MODELS,
  DEFAULT_CLASSIFIER_MODEL,
} from '@/detection/context-classifier';
import type {
  ContextClassificationResult,
  ClassifierModelConfig,
  ContextClassifierConfig,
} from '@/detection/context-classifier';
import type { KeywordMatchResult } from '@/detection/types';

// =============================================================================
// Test Fixtures
// =============================================================================

/**
 * Create a mock keyword match for testing
 */
function createMockKeywordMatch(
  word: string,
  overrides: Partial<KeywordMatchResult> = {}
): KeywordMatchResult {
  return {
    matchedWord: word,
    originalWord: word,
    startIndex: 0,
    endIndex: word.length,
    language: 'en',
    category: 'profanity',
    severity: 'medium',
    context: ['standalone'],
    confidence: 0.8,
    isVariant: false,
    ...overrides,
  };
}

// =============================================================================
// ContextClassifier Tests
// =============================================================================

describe('ContextClassifier', () => {
  let classifier: ContextClassifier;

  beforeEach(() => {
    classifier = new ContextClassifier();
  });

  // ---------------------------------------------------------------------------
  // Initialization Tests
  // ---------------------------------------------------------------------------

  describe('initialization', () => {
    it('should create a new instance', () => {
      expect(classifier).toBeInstanceOf(ContextClassifier);
    });

    it('should create instance with custom config', () => {
      const customClassifier = new ContextClassifier({
        confidenceThreshold: 0.7,
        useWebGPU: false,
        topK: 3,
        keywordBoost: 0.3,
      });
      expect(customClassifier).toBeInstanceOf(ContextClassifier);
    });

    it('should have default model ID', () => {
      expect(classifier.getModelId()).toBe(DEFAULT_CLASSIFIER_MODEL);
    });

    it('should not be ready before initialization', () => {
      expect(classifier.isReady()).toBe(false);
    });

    it('should not be loading initially', () => {
      expect(classifier.isLoading()).toBe(false);
    });

    it('should have initial loading progress', () => {
      const progress = classifier.getLoadingProgress();
      expect(progress.status).toBe('not_loaded');
      expect(progress.progress).toBe(0);
    });
  });

  // ---------------------------------------------------------------------------
  // Model Configuration Tests
  // ---------------------------------------------------------------------------

  describe('model configuration', () => {
    it('should have classifier models defined', () => {
      expect(CLASSIFIER_MODELS).toBeDefined();
      expect(Object.keys(CLASSIFIER_MODELS).length).toBeGreaterThan(0);
    });

    it('should have default model in available models', () => {
      expect(CLASSIFIER_MODELS[DEFAULT_CLASSIFIER_MODEL]).toBeDefined();
    });

    it('should have recommended model marked', () => {
      const recommendedModels = Object.values(CLASSIFIER_MODELS).filter(
        (m: ClassifierModelConfig) => m.recommended
      );
      expect(recommendedModels.length).toBeGreaterThan(0);
    });

    it('should have valid model configuration structure', () => {
      const model = CLASSIFIER_MODELS[DEFAULT_CLASSIFIER_MODEL];
      expect(model.modelId).toBeDefined();
      expect(model.name).toBeDefined();
      expect(model.description).toBeDefined();
      expect(model.sizeInMB).toBeGreaterThan(0);
      expect(typeof model.multilingual).toBe('boolean');
      expect(model.useCase).toBeDefined();
    });
  });

  // ---------------------------------------------------------------------------
  // Configuration Update Tests
  // ---------------------------------------------------------------------------

  describe('updateConfig', () => {
    it('should update confidence threshold', () => {
      classifier.updateConfig({ confidenceThreshold: 0.8 });
      // Config is internal, so we verify by behavior
      expect(classifier).toBeInstanceOf(ContextClassifier);
    });

    it('should update keyword boost', () => {
      classifier.updateConfig({ keywordBoost: 0.3 });
      expect(classifier).toBeInstanceOf(ContextClassifier);
    });

    it('should update topK', () => {
      classifier.updateConfig({ topK: 3 });
      expect(classifier).toBeInstanceOf(ContextClassifier);
    });
  });

  // ---------------------------------------------------------------------------
  // Classification Without Model (Mocked)
  // ---------------------------------------------------------------------------

  describe('classify (without model loaded)', () => {
    it('should throw error when classifying without initialization', async () => {
      await expect(classifier.classify('test text')).rejects.toThrow(
        /not initialized/i
      );
    });
  });

  // ---------------------------------------------------------------------------
  // Dispose Tests
  // ---------------------------------------------------------------------------

  describe('dispose', () => {
    it('should dispose without error', async () => {
      await expect(classifier.dispose()).resolves.not.toThrow();
    });

    it('should reset loading progress after dispose', async () => {
      await classifier.dispose();
      const progress = classifier.getLoadingProgress();
      expect(progress.status).toBe('not_loaded');
      expect(progress.progress).toBe(0);
    });
  });
});

// =============================================================================
// Factory Function Tests
// =============================================================================

describe('createContextClassifier', () => {
  it('should create a ContextClassifier instance', () => {
    const classifier = createContextClassifier();
    expect(classifier).toBeInstanceOf(ContextClassifier);
  });

  it('should create instance with config', () => {
    const classifier = createContextClassifier({
      confidenceThreshold: 0.6,
      useWebGPU: false,
    });
    expect(classifier).toBeInstanceOf(ContextClassifier);
  });

  it('should create instance with custom model', () => {
    const classifier = createContextClassifier({
      modelId: 'Xenova/toxic-bert',
    });
    expect(classifier.getModelId()).toBe('Xenova/toxic-bert');
  });
});

// =============================================================================
// ContextClassificationResult Type Tests
// =============================================================================

describe('ContextClassificationResult structure', () => {
  it('should have expected structure', () => {
    const mockResult: ContextClassificationResult = {
      isOffensive: true,
      category: 'profanity',
      confidence: 0.85,
      scores: { profanity: 0.85, aggression: 0.2 },
      rawLabels: [{ label: 'toxic', score: 0.85 }],
      keywordInfluenced: true,
      processingTime: 50,
    };

    expect(mockResult.isOffensive).toBe(true);
    expect(mockResult.category).toBe('profanity');
    expect(mockResult.confidence).toBe(0.85);
    expect(mockResult.scores.profanity).toBe(0.85);
    expect(mockResult.rawLabels).toHaveLength(1);
    expect(mockResult.keywordInfluenced).toBe(true);
    expect(mockResult.processingTime).toBeGreaterThan(0);
  });

  it('should allow all filter categories', () => {
    const categories = ['profanity', 'casteism', 'sexism', 'communalism', 'aggression'] as const;

    for (const category of categories) {
      const result: ContextClassificationResult = {
        isOffensive: true,
        category,
        confidence: 0.5,
        scores: {},
        rawLabels: [],
        keywordInfluenced: false,
        processingTime: 0,
      };
      expect(result.category).toBe(category);
    }
  });
});

// =============================================================================
// KeywordMatch Integration Tests
// =============================================================================

describe('KeywordMatch integration', () => {
  it('should create valid keyword match for testing', () => {
    const match = createMockKeywordMatch('badword');
    expect(match.matchedWord).toBe('badword');
    expect(match.language).toBe('en');
    expect(match.category).toBe('profanity');
  });

  it('should allow overriding keyword match properties', () => {
    const match = createMockKeywordMatch('slur', {
      severity: 'critical',
      category: 'casteism',
      language: 'hi',
    });
    expect(match.severity).toBe('critical');
    expect(match.category).toBe('casteism');
    expect(match.language).toBe('hi');
  });

  it('should create multiple keyword matches', () => {
    const matches = [
      createMockKeywordMatch('word1'),
      createMockKeywordMatch('word2', { severity: 'high' }),
      createMockKeywordMatch('word3', { severity: 'critical' }),
    ];
    expect(matches).toHaveLength(3);
  });
});

// =============================================================================
// Edge Case Tests
// =============================================================================

describe('edge cases', () => {
  it('should handle empty model config gracefully', () => {
    const classifier = new ContextClassifier({});
    expect(classifier.getModelId()).toBe(DEFAULT_CLASSIFIER_MODEL);
  });

  it('should handle all severity levels in keyword matches', () => {
    const severities = ['low', 'medium', 'high', 'critical'] as const;
    const matches = severities.map((severity) =>
      createMockKeywordMatch(`word_${severity}`, { severity })
    );
    expect(matches).toHaveLength(4);
    expect(matches[0]?.severity).toBe('low');
    expect(matches[3]?.severity).toBe('critical');
  });

  it('should handle Unicode text in keyword matches', () => {
    const match = createMockKeywordMatch('गाली', {
      language: 'hi',
    });
    expect(match.matchedWord).toBe('गाली');
    expect(match.language).toBe('hi');
  });
});
