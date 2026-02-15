/**
 * ShudhVaani - Detection Engine
 * Orchestrates the detection pipeline
 *
 * Integrates:
 * - Whisper for speech-to-text transcription
 * - Keyword matching for fast detection
 * - Context classification for accurate filtering
 * - Tone analysis for aggression detection
 */

import type {
  ContextResult,
  DetectionConfig,
  DetectionResult,
  FilterSegment,
  KeywordMatch,
  ModelQuality,
  Severity,
  ToneResult,
  TranscriptionResult,
} from '@/shared/types';
import { DEFAULT_SETTINGS, FILTER_MODE_THRESHOLDS } from '@/shared/constants';
import { logger } from '@/shared/utils/logger';
import {
  DEFAULT_WHISPER_MODEL,
  getRecommendedModel,
  type ModelLoadingProgress,
  type WhisperModelId,
  whisperService,
} from '@/models';
import {
  contextClassifier,
  KeywordMatcher,
  type KeywordMatchResult,
  type ToneAnalysisResult,
  toneAnalyzer,
  wordListLoader,
} from '@/detection';

const log = logger.child('DetectionEngine');

/**
 * Processed audio interface
 */
interface ProcessedAudio {
  samples: Float32Array;
  sampleRate: number;
  duration: number;
}

/**
 * Detection engine initialization options
 */
export interface DetectionEngineOptions {
  /** Model quality setting */
  modelQuality?: ModelQuality;
  /** Specific Whisper model to use (overrides modelQuality) */
  whisperModelId?: WhisperModelId;
  /** Callback for model loading progress */
  onModelProgress?: (progress: ModelLoadingProgress) => void;
  /** Skip Whisper initialization (for testing) */
  skipWhisperInit?: boolean;
}

/**
 * Detection Engine class
 *
 * Orchestrates the full detection pipeline:
 * 1. Speech-to-text transcription using Whisper
 * 2. Fast keyword matching using Trie/Aho-Corasick
 * 3. Context classification using Transformers.js
 * 4. Tone/emotion analysis for aggression detection
 */
export class DetectionEngine {
  private config: DetectionConfig;
  private isInitialized = false;
  private initPromise: Promise<void> | null = null;
  private modelLoadingProgress: ModelLoadingProgress = {
    status: 'not_loaded',
    progress: 0,
  };
  private progressCallback: ((progress: ModelLoadingProgress) => void) | null = null;
  private keywordMatcher: KeywordMatcher;
  private contextClassifierEnabled = false;
  private toneAnalyzerEnabled = false;

  constructor() {
    this.config = {
      languages: DEFAULT_SETTINGS.enabledLanguages,
      categories: DEFAULT_SETTINGS.enabledCategories,
      mode: DEFAULT_SETTINGS.filterMode,
      sensitivity: DEFAULT_SETTINGS.sensitivity,
    };
    this.keywordMatcher = new KeywordMatcher({
      languages: this.config.languages,
      categories: this.config.categories,
    });
  }

  /**
   * Initialize the detection engine
   *
   * @param options - Initialization options
   */
  async initialize(options: DetectionEngineOptions = {}): Promise<void> {
    // If already initializing, wait for that to complete
    if (this.initPromise) {
      return this.initPromise;
    }

    if (this.isInitialized) {
      return;
    }

    this.initPromise = this.doInitialize(options);

    try {
      await this.initPromise;
    } finally {
      this.initPromise = null;
    }
  }

  /**
   * Internal initialization logic
   */
  private async doInitialize(options: DetectionEngineOptions): Promise<void> {
    log.info('Initializing detection engine', {
      modelQuality: options.modelQuality,
      whisperModelId: options.whisperModelId,
    });

    this.progressCallback = options.onModelProgress ?? null;

    try {
      // Initialize Whisper model (unless skipped for testing)
      if (!options.skipWhisperInit) {
        const modelId =
          options.whisperModelId ??
          (options.modelQuality
            ? DEFAULT_WHISPER_MODEL[options.modelQuality]
            : getRecommendedModel(this.config.languages));

        log.info('Loading Whisper model', { modelId });

        await whisperService.initialize(modelId, (progress) => {
          this.modelLoadingProgress = progress;
          this.progressCallback?.(progress);
        });
      }

      // Initialize word list loader and keyword matcher
      await wordListLoader.initialize(this.config.languages);

      // Build keyword matcher from loaded word lists
      for (const language of this.config.languages) {
        const compiledList = wordListLoader.getCompiledWordList(language);
        if (compiledList) {
          for (const word of compiledList.allWords.values()) {
            this.keywordMatcher.addPattern(word);
          }
        }
      }
      this.keywordMatcher.build();

      log.info('Keyword matcher built', {
        patternCount: this.keywordMatcher.getPatternCount(),
      });

      // Initialize context classifier (optional - may take time to download)
      try {
        log.info('Initializing context classifier');
        await contextClassifier.initialize((progress) => {
          log.debug('Context classifier progress', { status: progress.status, progress: progress.progress });
        });
        this.contextClassifierEnabled = true;
        log.info('Context classifier initialized');
      } catch (error) {
        // Context classifier is optional - log warning but continue
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        log.warn('Context classifier initialization failed, continuing without it', { error: errorMessage });
        this.contextClassifierEnabled = false;
      }

      // Initialize tone analyzer (lightweight, no external models needed)
      // Tone analyzer uses pure DSP techniques, so it's always available
      this.toneAnalyzerEnabled = true;
      log.info('Tone analyzer enabled');

      this.isInitialized = true;
      log.info('Detection engine initialized successfully', {
        contextClassifierEnabled: this.contextClassifierEnabled,
        toneAnalyzerEnabled: this.toneAnalyzerEnabled,
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      log.error('Detection engine initialization failed', { error: errorMessage });

      this.modelLoadingProgress = {
        status: 'error',
        progress: 0,
        error: errorMessage,
      };
      this.progressCallback?.(this.modelLoadingProgress);

      throw error;
    }
  }

  /**
   * Get current model loading progress
   */
  getModelLoadingProgress(): ModelLoadingProgress {
    return this.modelLoadingProgress;
  }

  /**
   * Run detection on processed audio
   */
  async detect(audio: ProcessedAudio): Promise<DetectionResult> {
    const startTime = performance.now();

    // Step 1: Transcribe audio
    const transcription = await this.transcribe(audio);

    // Step 2: Keyword matching
    const keywordMatches = this.matchKeywords(transcription.text);

    // Step 3: Context classification (if keywords found)
    let contextResult: ContextResult | null = null;
    if (keywordMatches.length > 0) {
      contextResult = await this.classifyContext(transcription.text, keywordMatches);
    }

    // Step 4: Tone analysis
    const toneResult = await this.analyzeTone(audio);

    // Step 5: Make final decision
    const segments = this.makeDecision(
      transcription,
      keywordMatches,
      contextResult,
      toneResult
    );

    const processingTime = performance.now() - startTime;

    return {
      detected: segments.length > 0,
      segments,
      transcription,
      processingTime,
    };
  }

  /**
   * Transcribe audio using Whisper
   *
   * Converts audio samples to text with timestamps.
   * Supports multiple Indian languages and code-mixing.
   */
  private async transcribe(audio: ProcessedAudio): Promise<TranscriptionResult> {
    log.debug('Transcribing audio', {
      duration: audio.duration.toFixed(2) + 'ms',
      sampleRate: audio.sampleRate,
      samples: audio.samples.length,
    });

    // Check if Whisper is ready
    if (!whisperService.isReady()) {
      log.warn('Whisper not ready, returning empty transcription');
      return {
        text: '',
        language: this.config.languages[0] ?? 'en',
        languageConfidence: 0,
        segments: [],
        processingTime: 0,
      };
    }

    try {
      // Ensure audio is at 16kHz (required by Whisper)
      const audioData = this.ensureSampleRate(audio.samples, audio.sampleRate, 16000);

      // Transcribe using Whisper service
      const transcribeOptions = this.config.languages.length === 1 && this.config.languages[0]
        ? { language: this.config.languages[0], returnTimestamps: true as const }
        : { returnTimestamps: true as const };
      const result = await whisperService.transcribe(audioData, transcribeOptions);

      log.debug('Transcription complete', {
        textLength: result.text.length,
        segmentCount: result.segments.length,
        language: result.language,
        processingTimeMs: result.processingTime.toFixed(0),
      });

      return result;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Transcription failed';
      log.error('Transcription error', { error: errorMessage });

      // Return empty result on error rather than failing
      return {
        text: '',
        language: this.config.languages[0] ?? 'en',
        languageConfidence: 0,
        segments: [],
        processingTime: 0,
      };
    }
  }

  /**
   * Resample audio to target sample rate
   *
   * Uses linear interpolation for simplicity.
   * For production, consider using a more sophisticated algorithm.
   */
  private ensureSampleRate(
    samples: Float32Array,
    sourceSampleRate: number,
    targetSampleRate: number
  ): Float32Array {
    if (sourceSampleRate === targetSampleRate) {
      return samples;
    }

    const ratio = sourceSampleRate / targetSampleRate;
    const newLength = Math.floor(samples.length / ratio);
    const result = new Float32Array(newLength);

    for (let i = 0; i < newLength; i++) {
      const srcIndex = i * ratio;
      const srcIndexFloor = Math.floor(srcIndex);
      const srcIndexCeil = Math.min(srcIndexFloor + 1, samples.length - 1);
      const fraction = srcIndex - srcIndexFloor;

      // Linear interpolation
      const floorSample = samples[srcIndexFloor] ?? 0;
      const ceilSample = samples[srcIndexCeil] ?? 0;
      result[i] = floorSample * (1 - fraction) + ceilSample * fraction;
    }

    return result;
  }

  /**
   * Match keywords in transcribed text using Aho-Corasick algorithm
   */
  private matchKeywords(text: string): KeywordMatch[] {
    if (!text || text.trim().length === 0) {
      return [];
    }

    // Use word boundary matching for better accuracy
    const matchResults = this.keywordMatcher.matchWordBoundary(text);

    // Convert KeywordMatchResult to KeywordMatch
    return matchResults.map((result: KeywordMatchResult) => ({
      word: result.matchedWord,
      position: result.startIndex,
      category: result.category,
      severity: result.severity,
      language: result.language,
    }));
  }

  /**
   * Classify context using AI-powered context classifier
   */
  private async classifyContext(
    text: string,
    matches: KeywordMatch[]
  ): Promise<ContextResult> {
    log.debug('Classifying context', { textPreview: text.slice(0, 50), matchCount: matches.length });

    // If context classifier is not enabled, return a basic result based on keywords
    if (!this.contextClassifierEnabled || !contextClassifier.isReady()) {
      // Fall back to keyword-based confidence
      if (matches.length > 0) {
        const firstMatch = matches[0];
        if (!firstMatch) {
          return null;
        }
        const maxSeverityMatch = matches.reduce((max, m) => {
          const severityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
          const maxOrder = severityOrder[max.severity] ?? 0;
          const currentOrder = severityOrder[m.severity] ?? 0;
          return currentOrder > maxOrder ? m : max;
        }, firstMatch);

        const severityConfidence: Record<Severity, number> = {
          critical: 0.9,
          high: 0.75,
          medium: 0.5,
          low: 0.3,
        };

        return {
          isOffensive: true,
          category: maxSeverityMatch.category,
          confidence: severityConfidence[maxSeverityMatch.severity] ?? 0.5,
        };
      }

      return {
        isOffensive: false,
        category: 'profanity',
        confidence: 0,
      };
    }

    try {
      // Convert KeywordMatch[] to KeywordMatchResult[] for the classifier
      const keywordMatchResults = matches.map((m) => ({
        matchedWord: m.word,
        originalWord: m.word,
        startIndex: m.position,
        endIndex: m.position + m.word.length,
        language: m.language,
        category: m.category,
        severity: m.severity,
        context: ['standalone'] as readonly ('standalone' | 'directed' | 'casual' | 'reclaimed' | 'regional' | 'generational' | 'euphemism' | 'compound')[],
        confidence: 0.8,
        isVariant: false,
      }));

      // Use the AI context classifier
      const result = await contextClassifier.classify(text, keywordMatchResults);

      return {
        isOffensive: result.isOffensive,
        category: result.category,
        confidence: result.confidence,
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Classification failed';
      log.error('Context classification error', { error: errorMessage });

      // Fall back to keyword-based result on error
      return {
        isOffensive: matches.length > 0,
        category: matches[0]?.category ?? 'profanity',
        confidence: matches.length > 0 ? 0.6 : 0,
      };
    }
  }

  /**
   * Analyze tone of audio for aggression detection
   *
   * Uses DSP-based feature extraction:
   * - Pitch (F0) via autocorrelation
   * - RMS energy
   * - MFCC coefficients
   * - Spectral flux
   * - Speech rate estimation
   */
  private async analyzeTone(audio: ProcessedAudio): Promise<ToneResult> {
    // If tone analyzer is not enabled, return neutral result
    if (!this.toneAnalyzerEnabled) {
      return {
        isAggressive: false,
        emotionScores: {
          anger: 0,
          neutral: 1,
          other: 0,
        },
        confidence: 0,
      };
    }

    try {
      // Analyze audio using ToneAnalyzer
      const result: ToneAnalysisResult = await toneAnalyzer.analyze(audio.samples, audio.sampleRate);

      log.debug('Tone analysis complete', {
        isAggressive: result.isAggressive,
        aggressionScore: result.aggressionScore,
        emotion: result.emotion,
        confidence: result.confidence,
        processingTime: result.processingTime,
      });

      return {
        isAggressive: result.isAggressive,
        emotionScores: result.emotionScores,
        confidence: result.confidence,
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      log.warn('Tone analysis failed', { error: errorMessage });

      // Return neutral result on error
      return {
        isAggressive: false,
        emotionScores: {
          anger: 0,
          neutral: 1,
          other: 0,
        },
        confidence: 0,
      };
    }
  }

  /**
   * Make final decision based on all signals
   */
  private makeDecision(
    transcription: TranscriptionResult,
    keywordMatches: KeywordMatch[],
    contextResult: ContextResult | null,
    toneResult: ToneResult
  ): FilterSegment[] {
    const segments: FilterSegment[] = [];
    const threshold = FILTER_MODE_THRESHOLDS[this.config.mode];

    // Process keyword matches
    for (const match of keywordMatches) {
      // Skip if category is not enabled
      if (!this.config.categories.includes(match.category)) {
        continue;
      }

      // Calculate confidence based on context
      let confidence = 0.7; // Base confidence for keyword match
      if (contextResult?.isOffensive) {
        confidence = Math.max(confidence, contextResult.confidence);
      }

      // Apply sensitivity adjustment
      confidence *= this.config.sensitivity;

      if (confidence >= threshold) {
        // Find the segment in transcription
        const segment = transcription.segments.find(
          (s) => s.text.toLowerCase().includes(match.word.toLowerCase())
        );

        segments.push({
          startTime: segment?.start ?? 0,
          endTime: segment?.end ?? 500,
          category: match.category,
          severity: match.severity,
          confidence,
          action: this.getActionForSeverity(match.severity),
          text: match.word,
        });
      }
    }

    // Check for aggressive tone (if enabled)
    if (
      this.config.categories.includes('aggression') &&
      toneResult.isAggressive &&
      toneResult.confidence >= threshold
    ) {
      segments.push({
        startTime: 0,
        endTime: transcription.segments[transcription.segments.length - 1]?.end ?? 500,
        category: 'aggression',
        severity: 'medium',
        confidence: toneResult.confidence,
        action: 'duck',
      });
    }

    return segments;
  }

  /**
   * Get filter action based on severity
   */
  private getActionForSeverity(severity: Severity): 'mute' | 'beep' | 'duck' {
    switch (severity) {
      case 'critical':
      case 'high':
        return 'mute';
      case 'medium':
        return 'beep';
      case 'low':
        return 'duck';
      default:
        return 'mute';
    }
  }

  /**
   * Update configuration
   */
  updateConfig(config: Partial<DetectionConfig>): void {
    const oldLanguages = this.config.languages;
    this.config = { ...this.config, ...config };

    // Update keyword matcher config
    this.keywordMatcher.updateConfig({
      languages: this.config.languages,
      categories: this.config.categories,
    });

    // If languages changed, we may need to reload word lists
    const newLanguages = config.languages;
    const languagesChanged =
      newLanguages &&
      (oldLanguages.length !== newLanguages.length ||
        !oldLanguages.every((lang) => newLanguages.includes(lang)));

    if (languagesChanged) {
      log.info('Languages changed, word lists may need reloading');
      // Note: Full reload would be async, so we just log for now
      // In production, this would trigger an async reload
    }

    log.info('Config updated', { config: this.config });
  }

  /**
   * Get current configuration
   */
  getConfig(): DetectionConfig {
    return this.config;
  }

  /**
   * Check if engine is initialized and ready for detection
   */
  isReady(): boolean {
    return this.isInitialized && whisperService.isReady();
  }

  /**
   * Check if engine is in the process of initializing
   */
  isInitializing(): boolean {
    return this.initPromise !== null;
  }

  /**
   * Dispose resources and free memory
   */
  async dispose(): Promise<void> {
    log.info('Disposing detection engine');

    // Wait for any pending initialization
    if (this.initPromise) {
      try {
        await this.initPromise;
      } catch {
        // Ignore errors during dispose
      }
    }

    // Dispose Whisper service
    await whisperService.dispose();

    // Clear keyword matcher
    this.keywordMatcher.clear();

    // Dispose context classifier
    if (this.contextClassifierEnabled) {
      await contextClassifier.dispose();
      this.contextClassifierEnabled = false;
    }

    // Reset tone analyzer flag (no disposal needed - uses pure DSP)
    this.toneAnalyzerEnabled = false;

    this.isInitialized = false;
    this.modelLoadingProgress = {
      status: 'not_loaded',
      progress: 0,
    };

    log.info('Detection engine disposed');
  }

  /**
   * Reload models with new configuration
   */
  async reloadModels(options: DetectionEngineOptions = {}): Promise<void> {
    log.info('Reloading detection engine models');

    await this.dispose();
    await this.initialize(options);
  }
}
