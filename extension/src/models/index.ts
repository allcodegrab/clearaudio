/**
 * ShudhVaani - Models Module
 * Re-exports all ML model services and configurations
 */

// Model configuration
export {
  type WhisperModelId,
  type WhisperModelConfig,
  type TranscriptionOptions,
  type TranscriptionTask,
  type ModelLoadingStatus,
  type ModelLoadingProgress,
  type ModelDownloadEvent,
  WHISPER_MODELS,
  DEFAULT_WHISPER_MODEL,
  DEFAULT_TRANSCRIPTION_OPTIONS,
  LANGUAGE_CODE_TO_WHISPER,
  WHISPER_TO_LANGUAGE_CODE,
  getRecommendedModel,
  modelSupportsLanguages,
  getEstimatedDownloadTime,
  formatBytes,
} from './model-config';

// Whisper service
export {
  WhisperService,
  whisperService,
  type WhisperServiceType,
} from './whisper-service';
