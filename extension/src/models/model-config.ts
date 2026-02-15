/**
 * ShudhVaani - Model Configuration
 * Configuration for Whisper and other ML models used in the extension
 *
 * Uses Transformers.js from Hugging Face for browser-based inference
 */

import type { LanguageCode, ModelQuality } from '@/shared/types';

// =============================================================================
// Whisper Model Configuration
// =============================================================================

/**
 * Whisper model variants available for use
 */
export type WhisperModelId =
  | 'Xenova/whisper-tiny'
  | 'Xenova/whisper-tiny.en'
  | 'Xenova/whisper-base'
  | 'Xenova/whisper-base.en'
  | 'Xenova/whisper-small'
  | 'Xenova/whisper-small.en';

/**
 * Whisper model configuration
 */
export interface WhisperModelConfig {
  /** Model ID on Hugging Face Hub */
  readonly modelId: WhisperModelId;
  /** Human-readable name */
  readonly name: string;
  /** Model description */
  readonly description: string;
  /** Approximate model size in MB */
  readonly sizeInMB: number;
  /** Supports multiple languages */
  readonly multilingual: boolean;
  /** Supported languages (if multilingual) */
  readonly supportedLanguages: LanguageCode[] | 'all';
  /** Quality level mapping */
  readonly quality: ModelQuality;
  /** Recommended for this use case */
  readonly recommended: boolean;
  /** Default data type for quantization */
  readonly defaultDtype: 'fp32' | 'fp16' | 'q8' | 'q4';
  /** Expected processing speed (realtime factor) */
  readonly realtimeFactor: number;
}

/**
 * Available Whisper models with their configurations
 */
export const WHISPER_MODELS: Record<WhisperModelId, WhisperModelConfig> = {
  'Xenova/whisper-tiny': {
    modelId: 'Xenova/whisper-tiny',
    name: 'Whisper Tiny (Multilingual)',
    description: 'Fastest model, supports 99+ languages including Hindi, Tamil, Telugu',
    sizeInMB: 75,
    multilingual: true,
    supportedLanguages: 'all',
    quality: 'fast',
    recommended: true,
    defaultDtype: 'q8',
    realtimeFactor: 3,
  },
  'Xenova/whisper-tiny.en': {
    modelId: 'Xenova/whisper-tiny.en',
    name: 'Whisper Tiny (English)',
    description: 'Fastest model, English only',
    sizeInMB: 40,
    multilingual: false,
    supportedLanguages: ['en'],
    quality: 'fast',
    recommended: false,
    defaultDtype: 'q8',
    realtimeFactor: 4,
  },
  'Xenova/whisper-base': {
    modelId: 'Xenova/whisper-base',
    name: 'Whisper Base (Multilingual)',
    description: 'Good balance of speed and accuracy, supports 99+ languages',
    sizeInMB: 145,
    multilingual: true,
    supportedLanguages: 'all',
    quality: 'balanced',
    recommended: true,
    defaultDtype: 'q8',
    realtimeFactor: 2,
  },
  'Xenova/whisper-base.en': {
    modelId: 'Xenova/whisper-base.en',
    name: 'Whisper Base (English)',
    description: 'Good accuracy for English content',
    sizeInMB: 75,
    multilingual: false,
    supportedLanguages: ['en'],
    quality: 'balanced',
    recommended: false,
    defaultDtype: 'q8',
    realtimeFactor: 2.5,
  },
  'Xenova/whisper-small': {
    modelId: 'Xenova/whisper-small',
    name: 'Whisper Small (Multilingual)',
    description: 'Best accuracy, supports 99+ languages, slower processing',
    sizeInMB: 466,
    multilingual: true,
    supportedLanguages: 'all',
    quality: 'accurate',
    recommended: false,
    defaultDtype: 'q8',
    realtimeFactor: 1,
  },
  'Xenova/whisper-small.en': {
    modelId: 'Xenova/whisper-small.en',
    name: 'Whisper Small (English)',
    description: 'Best accuracy for English content',
    sizeInMB: 240,
    multilingual: false,
    supportedLanguages: ['en'],
    quality: 'accurate',
    recommended: false,
    defaultDtype: 'q8',
    realtimeFactor: 1.2,
  },
};

/**
 * Default model based on quality setting
 */
export const DEFAULT_WHISPER_MODEL: Record<ModelQuality, WhisperModelId> = {
  fast: 'Xenova/whisper-tiny',
  balanced: 'Xenova/whisper-base',
  accurate: 'Xenova/whisper-small',
};

// =============================================================================
// Language Code Mapping
// =============================================================================

/**
 * Maps our language codes to Whisper language codes
 * Whisper uses ISO 639-1 codes with some variations
 */
export const LANGUAGE_CODE_TO_WHISPER: Record<LanguageCode, string> = {
  en: 'english',
  hi: 'hindi',
  ta: 'tamil',
  te: 'telugu',
  bn: 'bengali',
  mr: 'marathi',
  gu: 'gujarati',
  kn: 'kannada',
  ml: 'malayalam',
  pa: 'punjabi',
};

/**
 * Maps Whisper language codes back to our language codes
 */
export const WHISPER_TO_LANGUAGE_CODE: Record<string, LanguageCode> = {
  english: 'en',
  hindi: 'hi',
  tamil: 'ta',
  telugu: 'te',
  bengali: 'bn',
  marathi: 'mr',
  gujarati: 'gu',
  kannada: 'kn',
  malayalam: 'ml',
  punjabi: 'pa',
};

// =============================================================================
// Transcription Configuration
// =============================================================================

/**
 * Transcription task types
 */
export type TranscriptionTask = 'transcribe' | 'translate';

/**
 * Transcription options
 */
export interface TranscriptionOptions {
  /** Language of the audio (auto-detect if not specified) */
  language?: LanguageCode;
  /** Task to perform */
  task?: TranscriptionTask;
  /** Return word-level timestamps */
  returnTimestamps?: boolean | 'word';
  /** Maximum length of generated tokens */
  maxNewTokens?: number;
  /** Chunk length in seconds for long audio */
  chunkLengthS?: number;
  /** Stride length in seconds for overlapping chunks */
  strideLengthS?: number;
}

/**
 * Default transcription options
 */
export const DEFAULT_TRANSCRIPTION_OPTIONS: TranscriptionOptions = {
  task: 'transcribe',
  returnTimestamps: true,
  maxNewTokens: 448,
  chunkLengthS: 30,
  strideLengthS: 5,
};

// =============================================================================
// Model Status Types
// =============================================================================

/**
 * Model loading status
 */
export type ModelLoadingStatus =
  | 'not_loaded'
  | 'downloading'
  | 'loading'
  | 'ready'
  | 'error'
  | 'unloading';

/**
 * Model loading progress
 */
export interface ModelLoadingProgress {
  /** Current status */
  status: ModelLoadingStatus;
  /** Progress percentage (0-100) */
  progress: number;
  /** Downloaded bytes */
  downloadedBytes?: number | undefined;
  /** Total bytes */
  totalBytes?: number | undefined;
  /** Current file being downloaded */
  currentFile?: string | undefined;
  /** Error message if status is 'error' */
  error?: string | undefined;
}

/**
 * Model download event
 */
export interface ModelDownloadEvent {
  /** File being downloaded */
  file: string;
  /** Progress percentage */
  progress: number;
  /** Loaded bytes */
  loaded: number;
  /** Total bytes */
  total: number;
}

// =============================================================================
// Utility Functions
// =============================================================================

/**
 * Get recommended model for given languages
 */
export function getRecommendedModel(languages: LanguageCode[]): WhisperModelId {
  // If only English, use English-only model for better performance
  if (languages.length === 1 && languages[0] === 'en') {
    return 'Xenova/whisper-base.en';
  }
  // For Indian languages, use multilingual base model
  return 'Xenova/whisper-base';
}

/**
 * Check if model supports all required languages
 */
export function modelSupportsLanguages(
  modelId: WhisperModelId,
  languages: LanguageCode[]
): boolean {
  const config = WHISPER_MODELS[modelId];
  if (config.supportedLanguages === 'all') {
    return true;
  }
  return languages.every((lang) =>
    (config.supportedLanguages as LanguageCode[]).includes(lang)
  );
}

/**
 * Get estimated download time for model (assuming 10 Mbps connection)
 */
export function getEstimatedDownloadTime(modelId: WhisperModelId): number {
  const config = WHISPER_MODELS[modelId];
  const bytesPerSecond = 10 * 1024 * 1024 / 8; // 10 Mbps
  return Math.ceil((config.sizeInMB * 1024 * 1024) / bytesPerSecond);
}

/**
 * Format bytes to human readable string
 */
export function formatBytes(bytes: number): string {
  if (bytes === 0) {return '0 B';}
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}
