# ShudhVaani Internal API Documentation

> Version: 1.0.0
> Last Updated: February 2026

This document describes the internal APIs used for communication between ShudhVaani extension components.

---

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Message Passing System](#message-passing-system)
3. [Message Types](#message-types)
4. [Component APIs](#component-apis)
5. [Type Definitions](#type-definitions)
6. [Error Handling](#error-handling)
7. [Best Practices](#best-practices)

---

## Architecture Overview

ShudhVaani uses Chrome Extension Manifest V3 architecture with these components:

```
┌─────────────────────────────────────────────────────────────┐
│                      Browser Tab                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │              Content Script (content.js)             │   │
│  │  - Media detection                                   │   │
│  │  - Audio control                                     │   │
│  │  - Status overlay                                    │   │
│  └────────────────────────┬────────────────────────────┘   │
└───────────────────────────┼─────────────────────────────────┘
                            │ chrome.runtime.sendMessage
                            ▼
┌─────────────────────────────────────────────────────────────┐
│              Service Worker (background.js)                  │
│  - State management                                         │
│  - Settings storage                                         │
│  - Tab management                                           │
│  - Statistics                                               │
│  - Message routing                                          │
└────────────────────────────┬────────────────────────────────┘
                            │ chrome.runtime.sendMessage
                            ▼
┌─────────────────────────────────────────────────────────────┐
│              Offscreen Document (offscreen.html)             │
│  - Audio capture                                            │
│  - ML model inference                                       │
│  - Speech recognition                                       │
│  - Detection pipeline                                       │
└─────────────────────────────────────────────────────────────┘
```

---

## Message Passing System

All inter-component communication uses the Chrome Extension messaging API with a standardized message format.

### Message Format

```typescript
interface Message<T = unknown> {
  readonly type: MessageType;    // Message type enum
  readonly payload: T;           // Type-specific payload
  readonly tabId?: number;       // Optional tab identifier
  readonly timestamp: number;    // Unix timestamp (ms)
  readonly requestId?: string;   // Optional correlation ID
}
```

### Response Format

```typescript
interface MessageResponse<T = unknown> {
  readonly success: boolean;     // Operation success status
  readonly data?: T;             // Response data (if success)
  readonly error?: ErrorInfo;    // Error details (if failure)
}
```

### Sending Messages

```typescript
// From Content Script to Background
const response = await chrome.runtime.sendMessage({
  type: MessageType.GET_STATUS,
  payload: null,
  timestamp: Date.now()
});

// From Background to Content Script
await chrome.tabs.sendMessage(tabId, {
  type: MessageType.APPLY_FILTER,
  payload: { action: 'mute', duration: 500 },
  timestamp: Date.now()
});

// From Background to Offscreen
await chrome.runtime.sendMessage({
  type: MessageType.PROCESS_AUDIO,
  payload: { samples: audioData, sampleRate: 16000 },
  timestamp: Date.now()
});
```

---

## Message Types

### Content Script → Background

| Message Type | Payload | Response | Description |
|--------------|---------|----------|-------------|
| `AUDIO_DETECTED` | `{ hasAudio: boolean }` | `{ success: true }` | Report audio presence |
| `REQUEST_ACTIVATION` | `{ mediaType: string, url: string }` | `{ activated: boolean }` | Request filter activation |
| `REQUEST_DEACTIVATION` | `null` | `{ deactivated: boolean }` | Request filter deactivation |
| `REPORT_ERROR` | `ErrorInfo` | `{ success: true }` | Report error from content |
| `GET_STATUS` | `null` | `ExtensionStatus` | Get extension status |
| `GET_TAB_STATE` | `null` | `TabState` | Get current tab state |

### Background → Offscreen (Audio Processing)

| Message Type | Payload | Response | Description |
|--------------|---------|----------|-------------|
| `PROCESS_AUDIO` | `ProcessedAudio` | `DetectionResult` | Process audio chunk |
| `LOAD_MODEL` | `LoadModelPayload` | `ModelLoadedPayload` | Load ML model |
| `UNLOAD_MODEL` | `{ modelId: string }` | `{ success: true }` | Unload ML model |
| `UPDATE_CONFIG` | `DetectionConfig` | `{ success: true }` | Update detection config |
| `GET_MODEL_STATUS` | `null` | `ModelStatus[]` | Get loaded model status |
| `INITIALIZE_DETECTION_ENGINE` | `DetectionConfig` | `{ ready: true }` | Initialize detection |

### Background → Offscreen (Capture Control)

| Message Type | Payload | Response | Description |
|--------------|---------|----------|-------------|
| `START_CAPTURE` | `StartCapturePayload` | `CaptureResultPayload` | Start audio capture |
| `STOP_CAPTURE` | `null` | `{ success: true }` | Stop audio capture |
| `PAUSE_CAPTURE` | `null` | `{ success: true }` | Pause capture |
| `RESUME_CAPTURE` | `null` | `{ success: true }` | Resume capture |
| `GET_CAPTURE_STATUS` | `null` | `CaptureStatus` | Get capture status |
| `INITIALIZE_PIPELINE` | `null` | `{ ready: true }` | Initialize pipeline |

### Offscreen → Background

| Message Type | Payload | Description |
|--------------|---------|-------------|
| `DETECTION_RESULT` | `DetectionResult` | Detection completed |
| `MODEL_LOADED` | `ModelLoadedPayload` | Model loaded successfully |
| `MODEL_ERROR` | `{ modelId: string, error: string }` | Model loading failed |
| `MODEL_LOADING_PROGRESS` | `ModelLoadingProgressPayload` | Loading progress update |
| `MODEL_STATUS` | `ModelStatus` | Model status update |
| `PROCESSING_ERROR` | `ErrorInfo` | Processing error occurred |
| `CAPTURE_STARTED` | `{ tabId: number }` | Capture started |
| `CAPTURE_STOPPED` | `{ tabId: number }` | Capture stopped |
| `CAPTURE_ERROR` | `{ tabId: number, error: string }` | Capture error |
| `CAPTURE_STATE_CHANGED` | `CaptureStatus` | Capture state changed |
| `DETECTION_ENGINE_READY` | `{ ready: true }` | Detection engine ready |

### Background → Content Script

| Message Type | Payload | Description |
|--------------|---------|-------------|
| `APPLY_FILTER` | `{ action: string, duration: number }` | Apply audio filter |
| `RESTORE_AUDIO` | `null` | Restore normal audio |
| `UPDATE_STATUS` | `{ status: string }` | Update status overlay |

### Popup/Options ↔ Background

| Message Type | Payload | Response | Description |
|--------------|---------|----------|-------------|
| `GET_SETTINGS` | `null` | `UserSettings` | Get user settings |
| `UPDATE_SETTINGS` | `Partial<UserSettings>` | `UserSettings` | Update settings |
| `GET_STATISTICS` | `null` | `FilterStatistics` | Get filter statistics |
| `RESET_STATISTICS` | `null` | `{ success: true }` | Reset statistics |
| `TOGGLE_ENABLED` | `null` | `{ enabled: boolean }` | Toggle extension |

---

## Component APIs

### StateManager (Background)

Manages global extension state.

```typescript
interface StateManager {
  // State access
  getState(): ExtensionState;
  getTabState(tabId: number): TabState | undefined;

  // State mutations
  setGlobalEnabled(enabled: boolean): void;
  updateTabState(tabId: number, updates: Partial<TabState>): void;
  removeTabState(tabId: number): void;

  // Subscriptions
  subscribe(callback: (state: ExtensionState) => void): Unsubscribe;
}
```

### SettingsManager (Background)

Manages user settings with Chrome Storage sync.

```typescript
interface SettingsManager {
  // Get settings
  getSettings(): Promise<UserSettings>;

  // Update settings
  updateSettings(updates: Partial<UserSettings>): Promise<UserSettings>;

  // Reset to defaults
  resetSettings(): Promise<UserSettings>;

  // Subscriptions
  subscribe(callback: (settings: UserSettings) => void): Unsubscribe;
}
```

### TabManager (Background)

Manages tab lifecycle and state.

```typescript
interface TabManager {
  // Tab operations
  activateTab(tabId: number): Promise<void>;
  deactivateTab(tabId: number): Promise<void>;

  // Status
  isTabActive(tabId: number): boolean;
  getActiveTabs(): number[];
}
```

### AudioController (Content)

Controls audio filtering on media elements.

```typescript
interface AudioController {
  // Attach to media
  attachToElement(element: HTMLMediaElement): void;
  detachFromElement(element: HTMLMediaElement): void;

  // Filter actions
  mute(duration: number): void;
  beep(frequency: number, duration: number): void;
  duck(level: number, duration: number): void;
  restore(): void;

  // Cleanup
  dispose(): void;
}
```

### MediaObserver (Content)

Observes DOM for media elements.

```typescript
interface MediaObserver {
  // Lifecycle
  start(): void;
  stop(): void;

  // Status
  hasMediaElements(): boolean;
  getMediaElements(): HTMLMediaElement[];
  getPrimaryMediaElement(): HTMLMediaElement | null;
}
```

### DetectionEngine (Offscreen)

Runs ML inference for content detection.

```typescript
interface DetectionEngine {
  // Initialization
  initialize(config: DetectionConfig): Promise<void>;

  // Processing
  processAudio(audio: ProcessedAudio): Promise<DetectionResult>;

  // Model management
  loadModel(modelId: ModelId): Promise<void>;
  unloadModel(modelId: ModelId): Promise<void>;
  getModelStatus(): ModelStatus[];

  // Cleanup
  dispose(): void;
}
```

---

## Type Definitions

### Core Types

```typescript
// Language codes (ISO 639-1)
type LanguageCode = 'en' | 'hi' | 'ta' | 'te' | 'bn' | 'mr' | 'gu' | 'kn' | 'ml' | 'pa';

// Filter categories
type FilterCategory = 'profanity' | 'casteism' | 'sexism' | 'communalism' | 'aggression';

// Severity levels
type Severity = 'critical' | 'high' | 'medium' | 'low';

// Filter modes
type FilterMode = 'strict' | 'moderate' | 'light';

// Filter actions
type FilterAction = 'mute' | 'beep' | 'duck' | 'none';

// Model quality
type ModelQuality = 'fast' | 'balanced' | 'accurate';
```

### Detection Types

```typescript
// Transcription result
interface TranscriptionResult {
  readonly text: string;
  readonly language: LanguageCode;
  readonly languageConfidence: number;
  readonly segments: TranscriptionSegment[];
  readonly processingTime: number;
}

// Keyword match
interface KeywordMatch {
  readonly word: string;
  readonly position: number;
  readonly category: FilterCategory;
  readonly severity: Severity;
  readonly language: LanguageCode;
}

// Filter segment
interface FilterSegment {
  readonly startTime: number;
  readonly endTime: number;
  readonly category: FilterCategory;
  readonly severity: Severity;
  readonly confidence: number;
  readonly action: FilterAction;
  readonly text?: string;
}

// Detection result
interface DetectionResult {
  readonly detected: boolean;
  readonly segments: FilterSegment[];
  readonly transcription: TranscriptionResult;
  readonly processingTime: number;
}
```

### Settings Types

```typescript
// User settings
interface UserSettings {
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
  readonly sensitivity: number;
  readonly bufferDuration: number;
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
```

---

## Error Handling

### Error Codes

```typescript
enum ErrorCode {
  // General
  UNKNOWN_ERROR = 'UNKNOWN_ERROR',
  INVALID_ARGUMENT = 'INVALID_ARGUMENT',

  // Audio
  AUDIO_CAPTURE_FAILED = 'AUDIO_CAPTURE_FAILED',
  AUDIO_PROCESSING_FAILED = 'AUDIO_PROCESSING_FAILED',
  NO_AUDIO_DETECTED = 'NO_AUDIO_DETECTED',

  // Model
  MODEL_LOAD_FAILED = 'MODEL_LOAD_FAILED',
  MODEL_NOT_FOUND = 'MODEL_NOT_FOUND',
  MODEL_INFERENCE_FAILED = 'MODEL_INFERENCE_FAILED',

  // Storage
  STORAGE_QUOTA_EXCEEDED = 'STORAGE_QUOTA_EXCEEDED',
  STORAGE_READ_FAILED = 'STORAGE_READ_FAILED',
  STORAGE_WRITE_FAILED = 'STORAGE_WRITE_FAILED',

  // Permission
  PERMISSION_DENIED = 'PERMISSION_DENIED',
  TAB_CAPTURE_DENIED = 'TAB_CAPTURE_DENIED',

  // Offscreen
  OFFSCREEN_CREATE_FAILED = 'OFFSCREEN_CREATE_FAILED',
  OFFSCREEN_COMMUNICATION_FAILED = 'OFFSCREEN_COMMUNICATION_FAILED',
}
```

### Error Response Format

```typescript
interface ErrorInfo {
  readonly code: ErrorCode;
  readonly message: string;
  readonly details?: Record<string, unknown>;
}

// Example error response
const errorResponse: MessageResponse = {
  success: false,
  error: {
    code: ErrorCode.MODEL_LOAD_FAILED,
    message: 'Failed to load whisper-tiny model',
    details: {
      modelId: 'whisper-tiny',
      reason: 'Network timeout'
    }
  }
};
```

### Error Handling Pattern

```typescript
async function sendMessage<T, R>(type: MessageType, payload: T): Promise<R> {
  const message: Message<T> = {
    type,
    payload,
    timestamp: Date.now()
  };

  try {
    const response: MessageResponse<R> = await chrome.runtime.sendMessage(message);

    if (!response.success) {
      throw new Error(response.error?.message ?? 'Unknown error');
    }

    return response.data as R;
  } catch (error) {
    console.error('Message failed:', type, error);
    throw error;
  }
}
```

---

## Best Practices

### Message Passing

1. **Always include timestamp** - Helps with debugging and ordering
2. **Use typed payloads** - Define interfaces for all message payloads
3. **Handle errors gracefully** - Always check `success` field
4. **Use request IDs** - For tracking async operations

### State Management

1. **Immutable updates** - Never mutate state directly
2. **Subscribe to changes** - Use reactive patterns
3. **Persist important state** - Use Chrome Storage for settings
4. **Clean up on unload** - Remove tab state when tab closes

### Performance

1. **Batch messages** - Combine related updates
2. **Throttle audio processing** - Don't process every frame
3. **Lazy load models** - Load only when needed
4. **Use offscreen document** - For heavy processing

### Security

1. **Validate all inputs** - Check message types and payloads
2. **Use strict CSP** - Content Security Policy
3. **No eval()** - Never execute dynamic code
4. **Sanitize URLs** - Validate site management patterns

---

## Related Documentation

- [WORDLIST_FORMAT.md](./WORDLIST_FORMAT.md) - Word list format specification
- [CONTRIBUTING.md](../extension/CONTRIBUTING.md) - Contribution guidelines
- [README.md](../README.md) - Project overview
- [Types Source](../extension/src/shared/types/index.ts) - Full type definitions
