/**
 * ShudhVaani - Shared Type Definitions
 * Central type definitions used across the extension
 */

// =============================================================================
// Language Types
// =============================================================================

/**
 * Supported language codes (ISO 639-1)
 */
export type LanguageCode = 'en' | 'hi' | 'ta' | 'te' | 'bn' | 'mr' | 'gu' | 'kn' | 'ml' | 'pa';

/**
 * Language configuration
 */
export interface LanguageConfig {
  readonly code: LanguageCode;
  readonly name: string;
  readonly nativeName: string;
  readonly script: string;
  readonly direction: 'ltr' | 'rtl';
  readonly supported: boolean;
}

// =============================================================================
// Filter Types
// =============================================================================

/**
 * Filter categories
 */
export type FilterCategory =
  | 'profanity'
  | 'casteism'
  | 'sexism'
  | 'communalism'
  | 'aggression';

/**
 * Severity levels
 */
export type Severity = 'critical' | 'high' | 'medium' | 'low';

/**
 * Filter modes
 */
export type FilterMode = 'strict' | 'moderate' | 'light';

/**
 * Filter actions
 */
export type FilterAction = 'mute' | 'beep' | 'duck' | 'none';

/**
 * Model quality settings
 */
export type ModelQuality = 'fast' | 'balanced' | 'accurate';

/**
 * Overlay position
 */
export type OverlayPosition = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

// =============================================================================
// Extension State Types
// =============================================================================

/**
 * Extension status
 */
export type ExtensionStatus =
  | 'inactive'
  | 'initializing'
  | 'active'
  | 'processing'
  | 'error';

/**
 * Tab-specific state
 */
export interface TabState {
  readonly tabId: number;
  readonly url: string;
  readonly status: ExtensionStatus;
  readonly isEnabled: boolean;
  readonly hasAudio: boolean;
  readonly lastActivity: number;
  readonly error?: string;
}

/**
 * Global extension state
 */
export interface ExtensionState {
  readonly isInitialized: boolean;
  readonly globalEnabled: boolean;
  readonly activeTabs: Map<number, TabState>;
  readonly modelsLoaded: string[];
  readonly lastError?: ExtensionError;
}

// =============================================================================
// Settings Types
// =============================================================================

/**
 * Category-specific settings
 */
export interface CategorySettings {
  readonly enabled: boolean;
  readonly severity: Severity;
  readonly action: FilterAction;
}

/**
 * Custom words configuration
 */
export interface CustomWordsSettings {
  /** Words to always block (user-added) */
  readonly blockedWords: string[];
  /** Words to never block (whitelist) */
  readonly allowedWords: string[];
}

/**
 * Site management mode
 */
export type SiteManagementMode = 'all' | 'whitelist' | 'blacklist';

/**
 * Site management configuration
 */
export interface SiteManagementSettings {
  /** Mode: filter on all sites, only whitelisted, or except blacklisted */
  readonly mode: SiteManagementMode;
  /** Sites where filtering is enabled (whitelist mode) */
  readonly whitelist: string[];
  /** Sites where filtering is disabled (blacklist mode) */
  readonly blacklist: string[];
}

/**
 * User settings
 */
export interface UserSettings {
  // General
  readonly enabled: boolean;
  readonly filterMode: FilterMode;
  readonly filterAction: FilterAction;

  // Languages
  readonly enabledLanguages: LanguageCode[];
  readonly primaryLanguage: LanguageCode;

  // Categories
  readonly enabledCategories: FilterCategory[];
  readonly categorySettings: Record<FilterCategory, CategorySettings>;

  // Advanced
  readonly sensitivity: number; // 0.0 - 1.0
  readonly bufferDuration: number; // milliseconds
  readonly modelQuality: ModelQuality;

  // UI
  readonly showOverlay: boolean;
  readonly overlayPosition: OverlayPosition;
  readonly soundEnabled: boolean;

  // Custom Words
  readonly customWords: CustomWordsSettings;

  // Site Management
  readonly siteManagement: SiteManagementSettings;

  // Onboarding
  readonly onboardingCompleted: boolean;
  readonly firstInstallDate: number;
}

// =============================================================================
// Detection Types
// =============================================================================

/**
 * Detection configuration
 */
export interface DetectionConfig {
  readonly languages: LanguageCode[];
  readonly categories: FilterCategory[];
  readonly mode: FilterMode;
  readonly sensitivity: number;
}

/**
 * Transcription segment
 */
export interface TranscriptionSegment {
  readonly text: string;
  readonly start: number; // milliseconds
  readonly end: number; // milliseconds
  readonly confidence: number;
}

/**
 * Transcription result
 */
export interface TranscriptionResult {
  readonly text: string;
  readonly language: LanguageCode;
  readonly languageConfidence: number;
  readonly segments: TranscriptionSegment[];
  readonly processingTime: number;
}

/**
 * Keyword match result
 */
export interface KeywordMatch {
  readonly word: string;
  readonly position: number;
  readonly category: FilterCategory;
  readonly severity: Severity;
  readonly language: LanguageCode;
}

/**
 * Context classification result
 */
export interface ContextResult {
  readonly isOffensive: boolean;
  readonly category: FilterCategory;
  readonly confidence: number;
}

/**
 * Tone analysis result
 */
export interface ToneResult {
  readonly isAggressive: boolean;
  readonly emotionScores: {
    readonly anger: number;
    readonly neutral: number;
    readonly other: number;
  };
  readonly confidence: number;
}

/**
 * Filter segment (what to filter)
 */
export interface FilterSegment {
  readonly startTime: number;
  readonly endTime: number;
  readonly category: FilterCategory;
  readonly severity: Severity;
  readonly confidence: number;
  readonly action: FilterAction;
  readonly text?: string;
}

/**
 * Detection result
 */
export interface DetectionResult {
  readonly detected: boolean;
  readonly segments: FilterSegment[];
  readonly transcription: TranscriptionResult;
  readonly processingTime: number;
}

// =============================================================================
// Statistics Types
// =============================================================================

/**
 * Filter statistics
 */
export interface FilterStatistics {
  readonly totalDetections: number;
  readonly totalFiltered: number;
  readonly byCategory: Record<FilterCategory, number>;
  readonly byLanguage: Record<LanguageCode, number>;
  readonly audioProcessedMs: number;
  readonly sessionStart: number;
  readonly lastUpdated: number;
}

// =============================================================================
// Message Types
// =============================================================================

/**
 * Message types for inter-component communication
 */
export enum MessageType {
  // Content Script → Background
  AUDIO_DETECTED = 'AUDIO_DETECTED',
  REQUEST_ACTIVATION = 'REQUEST_ACTIVATION',
  REQUEST_DEACTIVATION = 'REQUEST_DEACTIVATION',
  REPORT_ERROR = 'REPORT_ERROR',
  GET_STATUS = 'GET_STATUS',
  GET_TAB_STATE = 'GET_TAB_STATE',

  // Background → Offscreen (Audio Processing)
  PROCESS_AUDIO = 'PROCESS_AUDIO',
  LOAD_MODEL = 'LOAD_MODEL',
  UNLOAD_MODEL = 'UNLOAD_MODEL',
  UPDATE_CONFIG = 'UPDATE_CONFIG',
  GET_MODEL_STATUS = 'GET_MODEL_STATUS',
  INITIALIZE_DETECTION_ENGINE = 'INITIALIZE_DETECTION_ENGINE',

  // Background → Offscreen (Audio Capture Control)
  START_CAPTURE = 'START_CAPTURE',
  STOP_CAPTURE = 'STOP_CAPTURE',
  PAUSE_CAPTURE = 'PAUSE_CAPTURE',
  RESUME_CAPTURE = 'RESUME_CAPTURE',
  GET_CAPTURE_STATUS = 'GET_CAPTURE_STATUS',
  INITIALIZE_PIPELINE = 'INITIALIZE_PIPELINE',

  // Offscreen → Background
  DETECTION_RESULT = 'DETECTION_RESULT',
  MODEL_LOADED = 'MODEL_LOADED',
  MODEL_ERROR = 'MODEL_ERROR',
  MODEL_LOADING_PROGRESS = 'MODEL_LOADING_PROGRESS',
  MODEL_STATUS = 'MODEL_STATUS',
  PROCESSING_ERROR = 'PROCESSING_ERROR',
  CAPTURE_STARTED = 'CAPTURE_STARTED',
  CAPTURE_STOPPED = 'CAPTURE_STOPPED',
  CAPTURE_ERROR = 'CAPTURE_ERROR',
  CAPTURE_STATE_CHANGED = 'CAPTURE_STATE_CHANGED',
  DETECTION_ENGINE_READY = 'DETECTION_ENGINE_READY',

  // Background → Content
  APPLY_FILTER = 'APPLY_FILTER',
  RESTORE_AUDIO = 'RESTORE_AUDIO',
  UPDATE_STATUS = 'UPDATE_STATUS',

  // Popup/Options ↔ Background
  GET_SETTINGS = 'GET_SETTINGS',
  UPDATE_SETTINGS = 'UPDATE_SETTINGS',
  GET_STATISTICS = 'GET_STATISTICS',
  RESET_STATISTICS = 'RESET_STATISTICS',
  TOGGLE_ENABLED = 'TOGGLE_ENABLED',
}

/**
 * Base message interface
 */
export interface Message<T = unknown> {
  readonly type: MessageType;
  readonly payload: T;
  readonly tabId?: number;
  readonly timestamp: number;
  readonly requestId?: string;
}

/**
 * Response interface
 */
export interface MessageResponse<T = unknown> {
  readonly success: boolean;
  readonly data?: T;
  readonly error?: ErrorInfo;
}

// =============================================================================
// Error Types
// =============================================================================

/**
 * Error codes
 */
export enum ErrorCode {
  // General errors
  UNKNOWN_ERROR = 'UNKNOWN_ERROR',
  INVALID_ARGUMENT = 'INVALID_ARGUMENT',

  // Audio errors
  AUDIO_CAPTURE_FAILED = 'AUDIO_CAPTURE_FAILED',
  AUDIO_PROCESSING_FAILED = 'AUDIO_PROCESSING_FAILED',
  NO_AUDIO_DETECTED = 'NO_AUDIO_DETECTED',

  // Model errors
  MODEL_LOAD_FAILED = 'MODEL_LOAD_FAILED',
  MODEL_NOT_FOUND = 'MODEL_NOT_FOUND',
  MODEL_INFERENCE_FAILED = 'MODEL_INFERENCE_FAILED',

  // Storage errors
  STORAGE_QUOTA_EXCEEDED = 'STORAGE_QUOTA_EXCEEDED',
  STORAGE_READ_FAILED = 'STORAGE_READ_FAILED',
  STORAGE_WRITE_FAILED = 'STORAGE_WRITE_FAILED',

  // Permission errors
  PERMISSION_DENIED = 'PERMISSION_DENIED',
  TAB_CAPTURE_DENIED = 'TAB_CAPTURE_DENIED',

  // Offscreen errors
  OFFSCREEN_CREATE_FAILED = 'OFFSCREEN_CREATE_FAILED',
  OFFSCREEN_COMMUNICATION_FAILED = 'OFFSCREEN_COMMUNICATION_FAILED',
}

/**
 * Error info for messages
 */
export interface ErrorInfo {
  readonly code: ErrorCode;
  readonly message: string;
  readonly details?: Record<string, unknown>;
}

/**
 * Extension error
 */
export interface ExtensionError extends Error {
  readonly code: ErrorCode;
  readonly details?: Record<string, unknown>;
  readonly recoverable: boolean;
  readonly userMessage: string;
}

// =============================================================================
// Model Types
// =============================================================================

/**
 * Model identifiers
 */
export type ModelId =
  | 'whisper-tiny'
  | 'whisper-base'
  | 'whisper-small'
  | 'indic-bert'
  | 'tone-classifier';

/**
 * Model cache info
 */
export interface ModelCacheInfo {
  readonly modelId: ModelId;
  readonly version: string;
  readonly size: number;
  readonly cachedAt: number;
}

/**
 * Model status
 */
export interface ModelStatus {
  readonly modelId: ModelId;
  readonly isLoaded: boolean;
  readonly isCached: boolean;
  readonly loadProgress?: number;
  readonly memoryUsage?: number;
}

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
 * Model loading progress payload
 */
export interface ModelLoadingProgressPayload {
  readonly status: ModelLoadingStatus;
  readonly progress: number;
  readonly downloadedBytes?: number | undefined;
  readonly totalBytes?: number | undefined;
  readonly currentFile?: string | undefined;
  readonly error?: string | undefined;
}

/**
 * Load model request payload
 */
export interface LoadModelPayload {
  readonly modelId: string;
  readonly quality?: ModelQuality;
}

/**
 * Model loaded event payload
 */
export interface ModelLoadedPayload {
  readonly modelId: string;
  readonly success: boolean;
  readonly error?: string;
}

// =============================================================================
// Audio Types
// =============================================================================

/**
 * Audio capture info
 */
export interface CaptureInfo {
  readonly captureId: string;
  readonly sourceType: 'element' | 'tab';
  readonly startTime: number;
  readonly isActive: boolean;
}

/**
 * Capture state
 */
export type CaptureState = 'inactive' | 'requesting' | 'active' | 'paused' | 'error';

/**
 * Pipeline state
 */
export type PipelineState = 'idle' | 'initializing' | 'running' | 'paused' | 'error';

/**
 * Capture status for messages
 */
export interface CaptureStatus {
  readonly state: CaptureState;
  readonly pipelineState: PipelineState;
  readonly tabId: number | null;
  readonly isCapturing: boolean;
  readonly processedChunks: number;
  readonly detections: number;
  readonly averageProcessingTimeMs: number;
  readonly totalAudioDurationMs: number;
}

/**
 * Start capture payload
 */
export interface StartCapturePayload {
  readonly streamId: string;
  readonly tabId: number;
}

/**
 * Capture result payload
 */
export interface CaptureResultPayload {
  readonly success: boolean;
  readonly tabId: number;
  readonly error?: string;
}

/**
 * Audio state
 */
export interface AudioState {
  readonly isMuted: boolean;
  readonly isBeeping: boolean;
  readonly isDucked: boolean;
  readonly currentVolume: number;
}

/**
 * Processed audio
 */
export interface ProcessedAudio {
  readonly samples: Float32Array;
  readonly sampleRate: number;
  readonly duration: number;
  readonly channels: number;
}

// =============================================================================
// Utility Types
// =============================================================================

/**
 * Unsubscribe function type
 */
export type Unsubscribe = () => void;

/**
 * Deep readonly type
 */
export type DeepReadonly<T> = {
  readonly [P in keyof T]: T[P] extends object ? DeepReadonly<T[P]> : T[P];
};

/**
 * Partial deep type
 */
export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};
