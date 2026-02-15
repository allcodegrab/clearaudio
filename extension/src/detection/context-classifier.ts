/**
 * ShudhVaani - Context Classifier
 * AI-powered text classification for offensive content detection
 *
 * Uses Transformers.js to run text classification models in the browser.
 * Provides context-aware classification to reduce false positives from
 * keyword matching by understanding the actual intent and context.
 *
 * Supported categories:
 * - profanity: General offensive language
 * - casteism: Caste-based discrimination
 * - sexism: Gender-based discrimination
 * - communalism: Religious/community hate speech
 * - aggression: Aggressive/threatening language
 */

import {
  env,
  pipeline,
  type TextClassificationPipeline,
} from '@huggingface/transformers';
import type { FilterCategory } from '@/shared/types';
import type { KeywordMatchResult } from './types';
import { logger } from '@/shared/utils/logger';

const log = logger.child('ContextClassifier');

// =============================================================================
// Types
// =============================================================================

/**
 * Context classifier model variants
 */
export type ClassifierModelId =
  | 'Xenova/toxic-bert'
  | 'Xenova/distilbert-base-uncased-finetuned-sst-2-english'
  | 'Xenova/multilingual-e5-small';

/**
 * Model configuration for context classification
 */
export interface ClassifierModelConfig {
  /** Model ID on Hugging Face Hub */
  readonly modelId: ClassifierModelId;
  /** Human-readable name */
  readonly name: string;
  /** Model description */
  readonly description: string;
  /** Approximate model size in MB */
  readonly sizeInMB: number;
  /** Supports multiple languages */
  readonly multilingual: boolean;
  /** Primary use case */
  readonly useCase: 'toxicity' | 'sentiment' | 'embedding';
  /** Recommended for this extension */
  readonly recommended: boolean;
}

/**
 * Available classifier models
 */
export const CLASSIFIER_MODELS: Record<ClassifierModelId, ClassifierModelConfig> = {
  'Xenova/toxic-bert': {
    modelId: 'Xenova/toxic-bert',
    name: 'Toxic BERT',
    description: 'Multi-label toxicity classifier trained on Jigsaw dataset',
    sizeInMB: 110,
    multilingual: false,
    useCase: 'toxicity',
    recommended: true,
  },
  'Xenova/distilbert-base-uncased-finetuned-sst-2-english': {
    modelId: 'Xenova/distilbert-base-uncased-finetuned-sst-2-english',
    name: 'DistilBERT SST-2',
    description: 'Sentiment analysis model, good for detecting negative tone',
    sizeInMB: 67,
    multilingual: false,
    useCase: 'sentiment',
    recommended: false,
  },
  'Xenova/multilingual-e5-small': {
    modelId: 'Xenova/multilingual-e5-small',
    name: 'Multilingual E5 Small',
    description: 'Multilingual embedding model for semantic similarity',
    sizeInMB: 118,
    multilingual: true,
    useCase: 'embedding',
    recommended: false,
  },
};

/**
 * Default classifier model
 */
export const DEFAULT_CLASSIFIER_MODEL: ClassifierModelId = 'Xenova/toxic-bert';

/**
 * Classification result from the context classifier
 */
export interface ContextClassificationResult {
  /** Whether the content is offensive */
  readonly isOffensive: boolean;
  /** Primary category of offense */
  readonly category: FilterCategory;
  /** Confidence score (0-1) */
  readonly confidence: number;
  /** All category scores */
  readonly scores: Partial<Record<FilterCategory, number>>;
  /** Raw model output labels */
  readonly rawLabels: readonly ClassificationLabel[];
  /** Whether keyword matches influenced the result */
  readonly keywordInfluenced: boolean;
  /** Processing time in ms */
  readonly processingTime: number;
}

/**
 * Raw classification label from model
 */
export interface ClassificationLabel {
  readonly label: string;
  readonly score: number;
}

/**
 * Context classifier configuration
 */
export interface ContextClassifierConfig {
  /** Model to use */
  readonly modelId?: ClassifierModelId;
  /** Minimum confidence threshold to report as offensive */
  readonly confidenceThreshold?: number;
  /** Use WebGPU acceleration if available */
  readonly useWebGPU?: boolean;
  /** Number of top predictions to consider */
  readonly topK?: number;
  /** Boost confidence when keywords are found */
  readonly keywordBoost?: number;
}

/**
 * Model loading progress callback
 */
export interface ClassifierLoadingProgress {
  /** Current status */
  status: 'not_loaded' | 'downloading' | 'loading' | 'ready' | 'error';
  /** Progress percentage (0-100) */
  progress: number;
  /** Current file being downloaded */
  currentFile?: string;
  /** Error message if status is 'error' */
  error?: string;
}

/**
 * Progress callback type
 */
export type ClassifierProgressCallback = (progress: ClassifierLoadingProgress) => void;

// =============================================================================
// Label Mapping
// =============================================================================

/**
 * Maps toxic-bert labels to our filter categories
 */
const TOXICITY_LABEL_MAPPING: Record<string, FilterCategory> = {
  toxic: 'profanity',
  severe_toxic: 'profanity',
  obscene: 'profanity',
  threat: 'aggression',
  insult: 'profanity',
  identity_hate: 'communalism',
};

/**
 * Maps sentiment labels to relevance
 * Note: Reserved for future sentiment-weighted classification
 */
const SENTIMENT_RELEVANCE: Record<string, number> = {
  NEGATIVE: 0.3, // Negative sentiment adds some weight
  POSITIVE: -0.1, // Positive sentiment reduces weight slightly
};

// Prevent unused variable warning - reserved for future use
void SENTIMENT_RELEVANCE;

// =============================================================================
// ContextClassifier Class
// =============================================================================

/**
 * Context Classifier for AI-powered offensive content detection
 *
 * Uses Transformers.js to run text classification models in the browser.
 * Provides context-aware classification to understand the actual intent
 * behind words, reducing false positives from keyword matching.
 */
export class ContextClassifier {
  private pipeline: TextClassificationPipeline | null = null;
  private modelId: ClassifierModelId;
  private config: Required<Omit<ContextClassifierConfig, 'modelId'>>;
  private isInitializing = false;
  private initPromise: Promise<void> | null = null;
  private progressCallback: ClassifierProgressCallback | null = null;
  private loadingProgress: ClassifierLoadingProgress = {
    status: 'not_loaded',
    progress: 0,
  };

  /**
   * Create a new context classifier
   *
   * @param config - Configuration options
   */
  constructor(config: ContextClassifierConfig = {}) {
    this.modelId = config.modelId ?? DEFAULT_CLASSIFIER_MODEL;
    this.config = {
      confidenceThreshold: config.confidenceThreshold ?? 0.5,
      useWebGPU: config.useWebGPU ?? false,
      topK: config.topK ?? 5,
      keywordBoost: config.keywordBoost ?? 0.2,
    };
  }

  /**
   * Initialize the classifier model
   *
   * @param onProgress - Callback for loading progress updates
   */
  async initialize(onProgress?: ClassifierProgressCallback): Promise<void> {
    // If already initializing, wait for that to complete
    if (this.initPromise) {
      return this.initPromise;
    }

    // If already initialized, return
    if (this.pipeline) {
      log.debug('Context classifier already initialized');
      return;
    }

    this.initPromise = this.doInitialize(onProgress);

    try {
      await this.initPromise;
    } finally {
      this.initPromise = null;
    }
  }

  /**
   * Internal initialization logic
   */
  private async doInitialize(onProgress?: ClassifierProgressCallback): Promise<void> {
    this.isInitializing = true;
    this.progressCallback = onProgress ?? null;

    try {
      log.info('Initializing context classifier', { modelId: this.modelId });

      this.updateProgress({ status: 'downloading', progress: 0 });

      // Configure Transformers.js environment
      env.allowLocalModels = false;
      env.useBrowserCache = true;

      // Configure WebGPU if requested and available
      if (this.config.useWebGPU && typeof navigator !== 'undefined' && 'gpu' in navigator) {
        log.info('WebGPU available, enabling acceleration');
        // Note: WebGPU config depends on Transformers.js version
      }

      // Load the classification pipeline
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      this.pipeline = await (pipeline as any)('text-classification', this.modelId, {
        progress_callback: (progressInfo: {
          status?: string;
          file?: string;
          progress?: number;
          loaded?: number;
          total?: number;
        }) => {
          this.handleLoadingProgress(progressInfo);
        },
      }) as TextClassificationPipeline;

      this.updateProgress({ status: 'ready', progress: 100 });
      log.info('Context classifier initialized successfully');
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      log.error('Context classifier initialization failed', { error: errorMessage });

      this.updateProgress({
        status: 'error',
        progress: 0,
        error: errorMessage,
      });

      throw error;
    } finally {
      this.isInitializing = false;
    }
  }

  /**
   * Handle loading progress from Transformers.js
   */
  private handleLoadingProgress(progressInfo: {
    status?: string;
    file?: string;
    progress?: number;
    loaded?: number;
    total?: number;
  }): void {
    const progress: ClassifierLoadingProgress = {
      status: 'downloading',
      progress: progressInfo.progress ?? 0,
    };

    // Only set currentFile if defined
    if (progressInfo.file !== undefined) {
      progress.currentFile = progressInfo.file;
    }

    if (progressInfo.status === 'done') {
      progress.status = 'loading';
      progress.progress = 100;
    }

    this.updateProgress(progress);
  }

  /**
   * Update loading progress and notify callback
   */
  private updateProgress(progress: ClassifierLoadingProgress): void {
    this.loadingProgress = progress;
    this.progressCallback?.(progress);
  }

  /**
   * Classify text for offensive content
   *
   * @param text - Text to classify
   * @param keywordMatches - Optional keyword matches for context boosting
   * @param context - Optional surrounding text for better context
   * @returns Classification result
   */
  async classify(
    text: string,
    keywordMatches: readonly KeywordMatchResult[] = [],
    context?: string
  ): Promise<ContextClassificationResult> {
    const startTime = performance.now();

    if (!this.pipeline) {
      throw new Error('Context classifier not initialized. Call initialize() first.');
    }

    if (!text || text.trim().length === 0) {
      return this.createEmptyResult(startTime);
    }

    try {
      // Prepare input with optional context
      const input = this.prepareInput(text, context, keywordMatches);

      // Run classification
      const rawOutput = await this.pipeline(input, {
        top_k: this.config.topK,
      });

      // Handle both single and array outputs - force to array
      const results = (Array.isArray(rawOutput) ? rawOutput : [rawOutput]) as { label: string; score: number }[];

      // Interpret results
      const result = this.interpretResults(
        results as ClassificationLabel[],
        keywordMatches,
        startTime
      );

      log.debug('Classification complete', {
        text: text.slice(0, 50),
        isOffensive: result.isOffensive,
        confidence: result.confidence.toFixed(2),
        category: result.category,
      });

      return result;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Classification failed';
      log.error('Classification error', { error: errorMessage });

      // Return non-offensive result on error
      return this.createEmptyResult(startTime);
    }
  }

  /**
   * Prepare input text for classification
   */
  private prepareInput(
    text: string,
    context: string | undefined,
    keywordMatches: readonly KeywordMatchResult[]
  ): string {
    let input = text;

    // Add context if provided (use [SEP] token for BERT models)
    if (context && context.trim().length > 0) {
      input = `${context.trim()} [SEP] ${input}`;
    }

    // Add keyword hints for better classification
    if (keywordMatches.length > 0) {
      const uniqueWords = [...new Set(keywordMatches.map((m) => m.matchedWord))];
      const keywords = uniqueWords.slice(0, 5).join(', '); // Limit to 5 keywords
      input = `[Keywords: ${keywords}] ${input}`;
    }

    // Truncate to model's max length (typically 512 tokens, ~400 chars safe)
    const maxLength = 400;
    if (input.length > maxLength) {
      input = input.slice(0, maxLength);
    }

    return input;
  }

  /**
   * Interpret raw model outputs into classification result
   */
  private interpretResults(
    rawLabels: readonly ClassificationLabel[],
    keywordMatches: readonly KeywordMatchResult[],
    startTime: number
  ): ContextClassificationResult {
    const processingTime = performance.now() - startTime;

    // Calculate scores for each category
    const scores: Partial<Record<FilterCategory, number>> = {};
    let maxScore = 0;
    let maxCategory: FilterCategory = 'profanity';

    for (const label of rawLabels) {
      const mappedCategory = TOXICITY_LABEL_MAPPING[label.label.toLowerCase()];
      if (mappedCategory) {
        const currentScore = scores[mappedCategory] ?? 0;
        const newScore = Math.max(currentScore, label.score);
        scores[mappedCategory] = newScore;

        if (newScore > maxScore) {
          maxScore = newScore;
          maxCategory = mappedCategory;
        }
      }
    }

    // Apply keyword boost if keywords were found
    let confidence = maxScore;
    let keywordInfluenced = false;

    if (keywordMatches.length > 0) {
      // Boost confidence based on keyword severity
      const maxSeverityBoost = Math.max(
        ...keywordMatches.map((m) => {
          switch (m.severity) {
            case 'critical':
              return this.config.keywordBoost * 1.5;
            case 'high':
              return this.config.keywordBoost;
            case 'medium':
              return this.config.keywordBoost * 0.7;
            case 'low':
              return this.config.keywordBoost * 0.3;
            default:
              return 0;
          }
        })
      );

      if (maxSeverityBoost > 0) {
        confidence = Math.min(1.0, confidence + maxSeverityBoost);
        keywordInfluenced = true;
      }

      // If keywords suggest a specific category, consider it
      const keywordCategories = new Set(keywordMatches.map((m) => m.category));
      if (keywordCategories.size === 1) {
        const keywordCategory = keywordMatches[0]?.category;
        if (keywordCategory && confidence > this.config.confidenceThreshold * 0.8) {
          maxCategory = keywordCategory;
        }
      }
    }

    const isOffensive = confidence >= this.config.confidenceThreshold;

    return {
      isOffensive,
      category: maxCategory,
      confidence,
      scores,
      rawLabels,
      keywordInfluenced,
      processingTime,
    };
  }

  /**
   * Create an empty/non-offensive result
   */
  private createEmptyResult(startTime: number): ContextClassificationResult {
    return {
      isOffensive: false,
      category: 'profanity',
      confidence: 0,
      scores: {},
      rawLabels: [],
      keywordInfluenced: false,
      processingTime: performance.now() - startTime,
    };
  }

  /**
   * Classify multiple texts in batch
   *
   * @param texts - Array of texts to classify
   * @returns Array of classification results
   */
  async classifyBatch(
    texts: readonly string[]
  ): Promise<readonly ContextClassificationResult[]> {
    if (!this.pipeline) {
      throw new Error('Context classifier not initialized. Call initialize() first.');
    }

    const results: ContextClassificationResult[] = [];

    // Process in batches to avoid memory issues
    const batchSize = 10;
    for (let i = 0; i < texts.length; i += batchSize) {
      const batch = texts.slice(i, i + batchSize);
      const batchResults = await Promise.all(
        batch.map((text) => this.classify(text))
      );
      results.push(...batchResults);
    }

    return results;
  }

  /**
   * Check if classifier is ready for classification
   */
  isReady(): boolean {
    return this.pipeline !== null;
  }

  /**
   * Check if classifier is currently initializing
   */
  isLoading(): boolean {
    return this.isInitializing;
  }

  /**
   * Get current loading progress
   */
  getLoadingProgress(): ClassifierLoadingProgress {
    return this.loadingProgress;
  }

  /**
   * Get current model ID
   */
  getModelId(): ClassifierModelId {
    return this.modelId;
  }

  /**
   * Update configuration
   */
  updateConfig(config: Partial<Omit<ContextClassifierConfig, 'modelId'>>): void {
    this.config = {
      ...this.config,
      ...config,
    };
    log.debug('Config updated', { config: this.config });
  }

  /**
   * Dispose resources and free memory
   */
  async dispose(): Promise<void> {
    log.info('Disposing context classifier');

    // Wait for any pending initialization
    if (this.initPromise) {
      try {
        await this.initPromise;
      } catch {
        // Ignore errors during dispose
      }
    }

    // Clear pipeline reference
    this.pipeline = null;
    this.loadingProgress = { status: 'not_loaded', progress: 0 };
    this.progressCallback = null;

    log.info('Context classifier disposed');
  }
}

// =============================================================================
// Factory Function
// =============================================================================

/**
 * Create a new context classifier instance
 *
 * @param config - Optional configuration
 * @returns New ContextClassifier instance
 */
export function createContextClassifier(
  config?: ContextClassifierConfig
): ContextClassifier {
  return new ContextClassifier(config);
}

// =============================================================================
// Singleton Instance
// =============================================================================

/**
 * Singleton context classifier instance for global use
 */
export const contextClassifier = new ContextClassifier();
