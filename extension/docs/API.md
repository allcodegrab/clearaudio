# API Documentation

This document describes the internal APIs used by ShudhVaani components.

## Table of Contents

- [Message API](#message-api)
- [Storage API](#storage-api)
- [Detection API](#detection-api)
- [Audio API](#audio-api)
- [Model API](#model-api)
- [Settings API](#settings-api)
- [Events](#events)
- [Error Handling](#error-handling)

---

## Message API

Internal message passing between extension components.

### Message Types

```typescript
// Base message interface
interface Message<T = unknown> {
  type: MessageType;
  payload: T;
  tabId?: number;
  timestamp: number;
  requestId?: string;
}

// Response interface
interface Response<T = unknown> {
  success: boolean;
  data?: T;
  error?: ErrorInfo;
}
```

### Message Type Definitions

```typescript
enum MessageType {
  // Content Script → Background
  AUDIO_DETECTED = 'AUDIO_DETECTED',
  REQUEST_ACTIVATION = 'REQUEST_ACTIVATION',
  REQUEST_DEACTIVATION = 'REQUEST_DEACTIVATION',
  REPORT_ERROR = 'REPORT_ERROR',
  GET_STATUS = 'GET_STATUS',

  // Background → Offscreen
  PROCESS_AUDIO = 'PROCESS_AUDIO',
  LOAD_MODEL = 'LOAD_MODEL',
  UNLOAD_MODEL = 'UNLOAD_MODEL',
  UPDATE_CONFIG = 'UPDATE_CONFIG',

  // Offscreen → Background
  DETECTION_RESULT = 'DETECTION_RESULT',
  MODEL_LOADED = 'MODEL_LOADED',
  MODEL_ERROR = 'MODEL_ERROR',
  PROCESSING_ERROR = 'PROCESSING_ERROR',

  // Background → Content
  APPLY_FILTER = 'APPLY_FILTER',
  RESTORE_AUDIO = 'RESTORE_AUDIO',
  UPDATE_STATUS = 'UPDATE_STATUS',

  // Popup/Options ↔ Background
  GET_SETTINGS = 'GET_SETTINGS',
  UPDATE_SETTINGS = 'UPDATE_SETTINGS',
  GET_STATISTICS = 'GET_STATISTICS',
  RESET_STATISTICS = 'RESET_STATISTICS',
}
```

### Usage Examples

**Sending from Content Script:**

```typescript
// Request activation for current tab
const response = await chrome.runtime.sendMessage<
  Message<ActivationRequest>,
  Response<ActivationResult>
>({
  type: MessageType.REQUEST_ACTIVATION,
  payload: { mediaType: 'video', url: window.location.href },
  timestamp: Date.now(),
});

if (response.success) {
  console.log('Activation successful:', response.data);
}
```

**Handling in Background:**

```typescript
chrome.runtime.onMessage.addListener(
  (message: Message, sender, sendResponse) => {
    switch (message.type) {
      case MessageType.REQUEST_ACTIVATION:
        handleActivation(message.payload, sender.tab?.id)
          .then((result) => sendResponse({ success: true, data: result }))
          .catch((error) => sendResponse({ success: false, error }));
        return true; // Keep channel open for async response

      case MessageType.GET_STATUS:
        sendResponse({ success: true, data: getStatus(sender.tab?.id) });
        break;
    }
  }
);
```

---

## Storage API

Wrapper around Chrome Storage APIs with type safety.

### Storage Interface

```typescript
interface StorageAPI {
  // Local storage (unlimited with permission)
  local: {
    get<T>(key: string): Promise<T | undefined>;
    set<T>(key: string, value: T): Promise<void>;
    remove(key: string): Promise<void>;
    clear(): Promise<void>;
  };

  // Sync storage (synced across devices, 100KB limit)
  sync: {
    get<T>(key: string): Promise<T | undefined>;
    set<T>(key: string, value: T): Promise<void>;
    remove(key: string): Promise<void>;
  };

  // Subscribe to changes
  onChange(callback: StorageChangeCallback): Unsubscribe;
}
```

### Storage Keys

```typescript
// Local storage keys
const LOCAL_KEYS = {
  SETTINGS: 'settings',
  STATISTICS: 'statistics',
  CUSTOM_WORDS: 'customWords',
  MODEL_CACHE: 'modelCache',
  LAST_ERROR: 'lastError',
} as const;

// Sync storage keys
const SYNC_KEYS = {
  ENABLED_LANGUAGES: 'enabledLanguages',
  FILTER_MODE: 'filterMode',
  ENABLED_CATEGORIES: 'enabledCategories',
  FILTER_ACTION: 'filterAction',
} as const;
```

### Usage Examples

```typescript
import { storage } from '@/shared/utils/storage';

// Get settings
const settings = await storage.local.get<UserSettings>('settings');

// Update settings
await storage.local.set('settings', {
  ...settings,
  filterMode: 'strict',
});

// Subscribe to changes
const unsubscribe = storage.onChange((changes) => {
  if (changes.settings) {
    applySettings(changes.settings.newValue);
  }
});

// Cleanup
unsubscribe();
```

---

## Detection API

APIs for the detection engine.

### Detection Interfaces

```typescript
interface DetectionRequest {
  audio: Float32Array;
  sampleRate: number;
  timestamp: number;
  config: DetectionConfig;
}

interface DetectionResult {
  detected: boolean;
  segments: FilterSegment[];
  transcription: TranscriptionResult;
  processingTime: number;
}

interface FilterSegment {
  startTime: number;
  endTime: number;
  category: FilterCategory;
  severity: Severity;
  confidence: number;
  action: FilterAction;
  text?: string;
}

interface DetectionConfig {
  languages: LanguageCode[];
  categories: FilterCategory[];
  mode: FilterMode;
  sensitivity: number; // 0.0 - 1.0
}
```

### Detection Engine API

```typescript
class DetectionEngine {
  /**
   * Initialize the detection engine
   */
  async initialize(config: DetectionConfig): Promise<void>;

  /**
   * Process audio and return detection results
   */
  async detect(request: DetectionRequest): Promise<DetectionResult>;

  /**
   * Update configuration
   */
  updateConfig(config: Partial<DetectionConfig>): void;

  /**
   * Get current status
   */
  getStatus(): DetectionStatus;

  /**
   * Release resources
   */
  dispose(): void;
}

interface DetectionStatus {
  isInitialized: boolean;
  modelsLoaded: string[];
  languagesActive: LanguageCode[];
  memoryUsage: number;
}
```

### Usage Example

```typescript
const engine = new DetectionEngine();

await engine.initialize({
  languages: ['hi', 'en'],
  categories: ['profanity', 'casteism'],
  mode: 'moderate',
  sensitivity: 0.7,
});

const result = await engine.detect({
  audio: audioBuffer,
  sampleRate: 16000,
  timestamp: Date.now(),
  config: engine.config,
});

if (result.detected) {
  for (const segment of result.segments) {
    console.log(`Detected: ${segment.category} at ${segment.startTime}ms`);
  }
}
```

---

## Audio API

APIs for audio capture and processing.

### Audio Capture Interface

```typescript
interface AudioCaptureAPI {
  /**
   * Capture audio from a media element
   */
  captureFromElement(element: HTMLMediaElement): CaptureResult;

  /**
   * Capture audio from current tab
   */
  captureFromTab(): Promise<CaptureResult>;

  /**
   * Stop capturing
   */
  stopCapture(captureId: string): void;

  /**
   * Get active captures
   */
  getActiveCaptures(): CaptureInfo[];
}

interface CaptureResult {
  captureId: string;
  stream: MediaStream;
  source: AudioNode;
  analyser: AnalyserNode;
}

interface CaptureInfo {
  captureId: string;
  sourceType: 'element' | 'tab';
  startTime: number;
  isActive: boolean;
}
```

### Audio Controller Interface

```typescript
interface AudioControllerAPI {
  /**
   * Mute audio for duration
   */
  mute(duration: number): void;

  /**
   * Play beep tone
   */
  beep(frequency: number, duration: number): void;

  /**
   * Reduce volume (duck)
   */
  duck(level: number, duration: number): void;

  /**
   * Restore normal audio
   */
  restore(): void;

  /**
   * Get current state
   */
  getState(): AudioState;
}

interface AudioState {
  isMuted: boolean;
  isBeeping: boolean;
  isDucked: boolean;
  currentVolume: number;
}
```

### Audio Processor Interface

```typescript
interface AudioProcessorAPI {
  /**
   * Process raw audio data
   */
  process(input: Float32Array): ProcessedAudio;

  /**
   * Resample audio to target rate
   */
  resample(audio: Float32Array, fromRate: number, toRate: number): Float32Array;

  /**
   * Extract audio features (MFCC, pitch, etc.)
   */
  extractFeatures(audio: Float32Array): AudioFeatures;
}

interface ProcessedAudio {
  samples: Float32Array;
  sampleRate: number;
  duration: number;
  channels: number;
}

interface AudioFeatures {
  mfcc: number[][];
  pitch: number[];
  energy: number[];
  spectralFlux: number[];
}
```

---

## Model API

APIs for ML model management.

### Model Loader Interface

```typescript
interface ModelLoaderAPI {
  /**
   * Load a model from cache or download
   */
  load(modelId: ModelId): Promise<LoadedModel>;

  /**
   * Check if model is cached
   */
  isCached(modelId: ModelId): Promise<boolean>;

  /**
   * Get cached model info
   */
  getCacheInfo(modelId: ModelId): Promise<ModelCacheInfo | null>;

  /**
   * Clear model cache
   */
  clearCache(modelId?: ModelId): Promise<void>;

  /**
   * Get total cache size
   */
  getCacheSize(): Promise<number>;
}

interface LoadedModel {
  modelId: ModelId;
  instance: unknown;
  memoryUsage: number;
  loadTime: number;
}

interface ModelCacheInfo {
  modelId: ModelId;
  version: string;
  size: number;
  cachedAt: number;
}

type ModelId = 'whisper-tiny' | 'whisper-base' | 'indic-bert' | 'tone-classifier';
```

### Whisper Engine Interface

```typescript
interface WhisperEngineAPI {
  /**
   * Load Whisper model
   */
  load(modelPath: string): Promise<void>;

  /**
   * Transcribe audio
   */
  transcribe(audio: Float32Array, options?: TranscribeOptions): TranscriptionResult;

  /**
   * Check if model is loaded
   */
  isLoaded(): boolean;

  /**
   * Unload model to free memory
   */
  unload(): void;
}

interface TranscribeOptions {
  language?: LanguageCode;
  task?: 'transcribe' | 'translate';
  timestamps?: boolean;
}

interface TranscriptionResult {
  text: string;
  language: LanguageCode;
  languageConfidence: number;
  segments: TranscriptionSegment[];
  processingTime: number;
}

interface TranscriptionSegment {
  text: string;
  start: number;
  end: number;
  confidence: number;
}
```

---

## Settings API

APIs for user settings management.

### Settings Interface

```typescript
interface UserSettings {
  // General
  enabled: boolean;
  filterMode: FilterMode;
  filterAction: FilterAction;

  // Languages
  enabledLanguages: LanguageCode[];
  primaryLanguage: LanguageCode;

  // Categories
  enabledCategories: FilterCategory[];
  categorySettings: Record<FilterCategory, CategorySetting>;

  // Advanced
  sensitivity: number;
  bufferDuration: number;
  modelQuality: ModelQuality;

  // UI
  showOverlay: boolean;
  overlayPosition: OverlayPosition;
  soundEnabled: boolean;
}

type FilterMode = 'strict' | 'moderate' | 'light';
type FilterAction = 'mute' | 'beep' | 'duck';
type ModelQuality = 'fast' | 'balanced' | 'accurate';
type OverlayPosition = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

interface CategorySetting {
  enabled: boolean;
  severity: Severity;
  action: FilterAction;
}
```

### Settings Manager Interface

```typescript
interface SettingsManagerAPI {
  /**
   * Get all settings
   */
  getSettings(): Promise<UserSettings>;

  /**
   * Update settings
   */
  updateSettings(updates: Partial<UserSettings>): Promise<void>;

  /**
   * Reset to defaults
   */
  resetToDefaults(): Promise<void>;

  /**
   * Export settings
   */
  exportSettings(): Promise<string>;

  /**
   * Import settings
   */
  importSettings(json: string): Promise<void>;

  /**
   * Subscribe to settings changes
   */
  onChange(callback: SettingsChangeCallback): Unsubscribe;
}

type SettingsChangeCallback = (
  newSettings: UserSettings,
  changedKeys: (keyof UserSettings)[]
) => void;
```

---

## Events

Custom events emitted by various components.

### Event Types

```typescript
enum EventType {
  // Detection events
  DETECTION_STARTED = 'detection:started',
  DETECTION_RESULT = 'detection:result',
  DETECTION_ERROR = 'detection:error',

  // Filter events
  FILTER_APPLIED = 'filter:applied',
  FILTER_RELEASED = 'filter:released',

  // Model events
  MODEL_LOADING = 'model:loading',
  MODEL_LOADED = 'model:loaded',
  MODEL_ERROR = 'model:error',

  // Status events
  STATUS_CHANGED = 'status:changed',
  ERROR_OCCURRED = 'error:occurred',
}
```

### Event Emitter Interface

```typescript
interface EventEmitter {
  /**
   * Subscribe to an event
   */
  on<T>(event: EventType, callback: EventCallback<T>): Unsubscribe;

  /**
   * Subscribe to an event once
   */
  once<T>(event: EventType, callback: EventCallback<T>): Unsubscribe;

  /**
   * Emit an event
   */
  emit<T>(event: EventType, data: T): void;

  /**
   * Remove all listeners for an event
   */
  off(event: EventType): void;
}

type EventCallback<T> = (data: T) => void;
type Unsubscribe = () => void;
```

### Event Data Types

```typescript
interface DetectionStartedEvent {
  timestamp: number;
  tabId: number;
  config: DetectionConfig;
}

interface DetectionResultEvent {
  timestamp: number;
  tabId: number;
  result: DetectionResult;
}

interface FilterAppliedEvent {
  timestamp: number;
  tabId: number;
  segment: FilterSegment;
  action: FilterAction;
}

interface StatusChangedEvent {
  timestamp: number;
  tabId: number;
  oldStatus: ExtensionStatus;
  newStatus: ExtensionStatus;
}
```

---

## Error Handling

Standardized error handling across the extension.

### Error Types

```typescript
enum ErrorCode {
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
}

interface ExtensionError extends Error {
  code: ErrorCode;
  details?: Record<string, unknown>;
  recoverable: boolean;
  userMessage: string;
}
```

### Error Factory

```typescript
class ErrorFactory {
  static create(
    code: ErrorCode,
    message: string,
    details?: Record<string, unknown>
  ): ExtensionError;

  static fromUnknown(error: unknown): ExtensionError;

  static isRecoverable(code: ErrorCode): boolean;

  static getUserMessage(code: ErrorCode): string;
}
```

### Error Handler

```typescript
interface ErrorHandler {
  /**
   * Handle an error
   */
  handle(error: ExtensionError): void;

  /**
   * Report error for logging
   */
  report(error: ExtensionError): void;

  /**
   * Get recent errors
   */
  getRecentErrors(limit?: number): ExtensionError[];

  /**
   * Clear error history
   */
  clearErrors(): void;
}
```

### Usage Example

```typescript
try {
  await engine.detect(request);
} catch (error) {
  const extError = ErrorFactory.fromUnknown(error);

  if (extError.recoverable) {
    // Retry or fallback
    console.warn('Recoverable error:', extError.userMessage);
  } else {
    // Show error to user
    errorHandler.handle(extError);
  }
}
```

---

## Type Definitions

### Common Types

```typescript
// Language codes (ISO 639-1)
type LanguageCode = 'en' | 'hi' | 'ta' | 'te' | 'bn' | 'mr' | 'gu' | 'kn' | 'ml' | 'pa';

// Filter categories
type FilterCategory = 'profanity' | 'casteism' | 'sexism' | 'communalism' | 'aggression';

// Severity levels
type Severity = 'critical' | 'high' | 'medium' | 'low';

// Extension status
type ExtensionStatus = 'inactive' | 'initializing' | 'active' | 'processing' | 'error';

// Unsubscribe function type
type Unsubscribe = () => void;
```

---

## Related Documentation

- [Architecture Guide](ARCHITECTURE.md)
- [Development Guide](DEVELOPMENT.md)
- [Contributing Guide](../CONTRIBUTING.md)
