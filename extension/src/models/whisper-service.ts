/**
 * ShudhVaani - Whisper Service
 * Speech-to-text service using Transformers.js and OpenAI Whisper models
 *
 * Provides offline transcription capabilities with support for:
 * - Hindi, Tamil, Telugu, Bengali, Marathi, and other Indian languages
 * - English
 * - Language auto-detection
 * - Word-level timestamps
 */

import { type AutomaticSpeechRecognitionPipeline, pipeline } from '@huggingface/transformers';
import type { LanguageCode, TranscriptionResult, TranscriptionSegment } from '@/shared/types';
import { logger } from '@/shared/utils/logger';
import {
  DEFAULT_TRANSCRIPTION_OPTIONS,
  DEFAULT_WHISPER_MODEL,
  LANGUAGE_CODE_TO_WHISPER,
  type ModelLoadingProgress,
  type TranscriptionOptions,
  WHISPER_MODELS,
  type WhisperModelId,
} from './model-config';

const log = logger.child('WhisperService');

// =============================================================================
// Types
// =============================================================================

/**
 * Whisper pipeline output chunk
 */
interface WhisperChunk {
  timestamp: [number, number | null];
  text: string;
}

/**
 * Whisper pipeline output
 */
interface WhisperOutput {
  text: string;
  chunks?: WhisperChunk[];
}

/**
 * Progress callback type
 */
type ProgressCallback = (progress: ModelLoadingProgress) => void;

/**
 * Progress info from Transformers.js
 */
interface TransformersProgressInfo {
  status: string;
  file?: string;
  progress?: number;
  loaded?: number;
  total?: number;
  name?: string;
}

// =============================================================================
// WhisperService Class
// =============================================================================

/**
 * Whisper Service for speech-to-text transcription
 *
 * Uses Transformers.js to run Whisper models directly in the browser.
 * Models are automatically downloaded and cached in IndexedDB.
 */
export class WhisperService {
  private pipeline: AutomaticSpeechRecognitionPipeline | null = null;
  private modelId: WhisperModelId | null = null;
  private isInitializing = false;
  private initPromise: Promise<void> | null = null;
  private progressCallback: ProgressCallback | null = null;

  /**
   * Initialize the Whisper model
   *
   * @param modelId - The model ID to load (defaults to quality-based selection)
   * @param onProgress - Callback for loading progress updates
   */
  async initialize(
    modelId?: WhisperModelId,
    onProgress?: ProgressCallback
  ): Promise<void> {
    // If already initializing, wait for that to complete
    if (this.initPromise) {
      return this.initPromise;
    }

    // If already initialized with same model, return
    if (this.pipeline && this.modelId === modelId) {
      log.debug('Whisper already initialized with same model');
      return;
    }

    this.initPromise = this.doInitialize(modelId, onProgress);

    try {
      await this.initPromise;
    } finally {
      this.initPromise = null;
    }
  }

  /**
   * Internal initialization logic
   */
  private async doInitialize(
    modelId?: WhisperModelId,
    onProgress?: ProgressCallback
  ): Promise<void> {
    this.isInitializing = true;
    this.progressCallback = onProgress ?? null;

    const targetModelId = modelId ?? DEFAULT_WHISPER_MODEL.balanced;
    const modelConfig = WHISPER_MODELS[targetModelId];

    log.info('Initializing Whisper model', {
      modelId: targetModelId,
      name: modelConfig.name,
      sizeInMB: modelConfig.sizeInMB,
    });

    this.reportProgress({
      status: 'downloading',
      progress: 0,
    });

    try {
      // Create the ASR pipeline with Whisper model
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const pipelineInstance = await (pipeline as any)(
        'automatic-speech-recognition',
        targetModelId,
        {
          dtype: modelConfig.defaultDtype,
          device: 'wasm', // Use WASM for browser compatibility
          progress_callback: (event: TransformersProgressInfo) => {
            this.handleProgressEvent(event);
          },
        }
      );
      this.pipeline = pipelineInstance as AutomaticSpeechRecognitionPipeline;

      this.modelId = targetModelId;

      this.reportProgress({
        status: 'ready',
        progress: 100,
      });

      log.info('Whisper model initialized successfully', { modelId: targetModelId });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      log.error('Failed to initialize Whisper model', { error: errorMessage });

      this.reportProgress({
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
   * Handle progress events from Transformers.js
   */
  private handleProgressEvent(event: TransformersProgressInfo): void {
    // Handle different event types from Transformers.js
    if (event.status === 'initiate') {
      this.reportProgress({
        status: 'downloading',
        progress: 0,
        currentFile: event.file,
      });
    } else if (event.status === 'progress') {
      const loaded = event.loaded ?? 0;
      const total = event.total ?? 0;
      const progress = total > 0 ? Math.round((loaded / total) * 100) : 0;

      this.reportProgress({
        status: 'downloading',
        progress,
        downloadedBytes: loaded,
        totalBytes: total,
        currentFile: event.file,
      });
    } else if (event.status === 'done') {
      this.reportProgress({
        status: 'loading',
        progress: 95,
        currentFile: event.file,
      });
    } else if (event.status === 'ready') {
      this.reportProgress({
        status: 'ready',
        progress: 100,
      });
    }
  }

  /**
   * Report progress to callback
   */
  private reportProgress(progress: ModelLoadingProgress): void {
    if (this.progressCallback) {
      this.progressCallback(progress);
    }
  }

  /**
   * Transcribe audio data
   *
   * @param audioData - Float32Array of audio samples at 16kHz mono
   * @param options - Transcription options
   * @returns Transcription result with text and timestamps
   */
  async transcribe(
    audioData: Float32Array,
    options: TranscriptionOptions = {}
  ): Promise<TranscriptionResult> {
    if (!this.pipeline) {
      throw new Error('Whisper not initialized. Call initialize() first.');
    }

    const startTime = performance.now();
    const mergedOptions = { ...DEFAULT_TRANSCRIPTION_OPTIONS, ...options };

    log.debug('Starting transcription', {
      audioLength: audioData.length,
      durationMs: (audioData.length / 16000) * 1000,
      language: mergedOptions.language,
    });

    try {
      // Prepare pipeline options
      const pipelineOptions: Record<string, unknown> = {
        return_timestamps: mergedOptions.returnTimestamps,
        chunk_length_s: mergedOptions.chunkLengthS,
        stride_length_s: mergedOptions.strideLengthS,
        max_new_tokens: mergedOptions.maxNewTokens,
        task: mergedOptions.task,
      };

      // Set language if specified
      if (mergedOptions.language !== undefined) {
        pipelineOptions['language'] = LANGUAGE_CODE_TO_WHISPER[mergedOptions.language];
      }

      // Run transcription
      const result = (await this.pipeline(audioData, pipelineOptions)) as WhisperOutput;

      const processingTime = performance.now() - startTime;

      // Extract language from result or use the specified one
      const detectedLanguage = this.extractLanguage(result, mergedOptions.language);

      // Convert to our format
      const transcriptionResult: TranscriptionResult = {
        text: result.text.trim(),
        language: detectedLanguage,
        languageConfidence: 0.9, // Whisper doesn't provide confidence, use high default
        segments: this.convertChunksToSegments(result.chunks ?? []),
        processingTime,
      };

      log.debug('Transcription complete', {
        textLength: transcriptionResult.text.length,
        segmentCount: transcriptionResult.segments.length,
        processingTimeMs: processingTime.toFixed(0),
        language: transcriptionResult.language,
      });

      return transcriptionResult;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Transcription failed';
      log.error('Transcription error', { error: errorMessage });
      throw error;
    }
  }

  /**
   * Transcribe audio with streaming results (chunk by chunk)
   *
   * @param audioData - Full audio data
   * @param chunkSize - Size of each chunk in samples (default: 30 seconds)
   * @param onChunk - Callback for each transcribed chunk
   */
  async transcribeStream(
    audioData: Float32Array,
    chunkSize: number = 16000 * 30, // 30 seconds at 16kHz
    onChunk?: (result: TranscriptionResult, chunkIndex: number) => void
  ): Promise<TranscriptionResult> {
    if (!this.pipeline) {
      throw new Error('Whisper not initialized. Call initialize() first.');
    }

    const startTime = performance.now();
    const chunks = this.splitAudioIntoChunks(audioData, chunkSize);
    const allSegments: TranscriptionSegment[] = [];
    let fullText = '';
    let timeOffset = 0;

    log.debug('Starting streaming transcription', {
      totalSamples: audioData.length,
      chunkCount: chunks.length,
      chunkSizeSeconds: chunkSize / 16000,
    });

    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];
      if (!chunk) {continue;}
      const chunkResult = await this.transcribe(chunk);

      // Adjust timestamps for chunk offset
      const adjustedSegments = chunkResult.segments.map((segment) => ({
        ...segment,
        start: segment.start + timeOffset,
        end: segment.end + timeOffset,
      }));

      allSegments.push(...adjustedSegments);
      fullText += (fullText ? ' ' : '') + chunkResult.text;

      // Calculate offset for next chunk
      timeOffset += (chunk.length / 16000) * 1000;

      // Report chunk progress
      if (onChunk) {
        onChunk(
          {
            text: chunkResult.text,
            language: chunkResult.language,
            languageConfidence: chunkResult.languageConfidence,
            segments: adjustedSegments,
            processingTime: chunkResult.processingTime,
          },
          i
        );
      }
    }

    const processingTime = performance.now() - startTime;

    return {
      text: fullText.trim(),
      language: allSegments[0]?.text ? 'en' : 'en', // Default to English
      languageConfidence: 0.9,
      segments: allSegments,
      processingTime,
    };
  }

  /**
   * Split audio into overlapping chunks
   */
  private splitAudioIntoChunks(
    audioData: Float32Array,
    chunkSize: number
  ): Float32Array[] {
    const chunks: Float32Array[] = [];
    const stride = Math.floor(chunkSize * 0.9); // 10% overlap

    for (let offset = 0; offset < audioData.length; offset += stride) {
      const end = Math.min(offset + chunkSize, audioData.length);
      chunks.push(audioData.slice(offset, end));

      // If this is the last chunk, break
      if (end >= audioData.length) {break;}
    }

    return chunks;
  }

  /**
   * Convert Whisper chunks to our segment format
   */
  private convertChunksToSegments(chunks: WhisperChunk[]): TranscriptionSegment[] {
    return chunks.map((chunk) => ({
      text: chunk.text.trim(),
      start: chunk.timestamp[0] * 1000, // Convert to milliseconds
      end: (chunk.timestamp[1] ?? chunk.timestamp[0] + 0.5) * 1000,
      confidence: 0.9, // Whisper doesn't provide per-segment confidence
    }));
  }

  /**
   * Extract detected language from result
   */
  private extractLanguage(
    result: WhisperOutput,
    specifiedLanguage?: LanguageCode
  ): LanguageCode {
    // If language was specified, use it
    if (specifiedLanguage) {
      return specifiedLanguage;
    }

    // Try to detect from text patterns (basic heuristic)

    // Check for Devanagari script (Hindi, Marathi)
    if (/[\u0900-\u097F]/.test(result.text)) {
      return 'hi'; // Default to Hindi for Devanagari
    }

    // Check for Tamil script
    if (/[\u0B80-\u0BFF]/.test(result.text)) {
      return 'ta';
    }

    // Check for Telugu script
    if (/[\u0C00-\u0C7F]/.test(result.text)) {
      return 'te';
    }

    // Check for Bengali script
    if (/[\u0980-\u09FF]/.test(result.text)) {
      return 'bn';
    }

    // Check for Kannada script
    if (/[\u0C80-\u0CFF]/.test(result.text)) {
      return 'kn';
    }

    // Check for Malayalam script
    if (/[\u0D00-\u0D7F]/.test(result.text)) {
      return 'ml';
    }

    // Check for Gujarati script
    if (/[\u0A80-\u0AFF]/.test(result.text)) {
      return 'gu';
    }

    // Check for Gurmukhi script (Punjabi)
    if (/[\u0A00-\u0A7F]/.test(result.text)) {
      return 'pa';
    }

    // Default to English
    return 'en';
  }

  /**
   * Check if model is loaded and ready
   */
  isReady(): boolean {
    return this.pipeline !== null && !this.isInitializing;
  }

  /**
   * Get current model ID
   */
  getCurrentModelId(): WhisperModelId | null {
    return this.modelId;
  }

  /**
   * Get loading status
   */
  getStatus(): ModelLoadingProgress {
    if (this.pipeline) {
      return { status: 'ready', progress: 100 };
    }
    if (this.isInitializing) {
      return { status: 'loading', progress: 50 };
    }
    return { status: 'not_loaded', progress: 0 };
  }

  /**
   * Unload the model and free memory
   */
  dispose(): void {
    if (this.pipeline) {
      log.info('Disposing Whisper model', { modelId: this.modelId });

      this.reportProgress({
        status: 'unloading',
        progress: 50,
      });

      // Transformers.js doesn't have explicit dispose, but we can null the reference
      this.pipeline = null;
      this.modelId = null;

      // Force garbage collection hint
      if (typeof globalThis.gc === 'function') {
        globalThis.gc();
      }

      this.reportProgress({
        status: 'not_loaded',
        progress: 0,
      });

      log.info('Whisper model disposed');
    }
  }

  /**
   * Switch to a different model
   */
  async switchModel(
    newModelId: WhisperModelId,
    onProgress?: ProgressCallback
  ): Promise<void> {
    log.info('Switching Whisper model', {
      from: this.modelId,
      to: newModelId,
    });

    // Dispose current model
    await this.dispose();

    // Initialize new model
    await this.initialize(newModelId, onProgress);
  }
}

// =============================================================================
// Singleton Instance
// =============================================================================

/**
 * Singleton instance of WhisperService
 */
export const whisperService = new WhisperService();

/**
 * Export type for external use
 */
export type { WhisperService as WhisperServiceType };
