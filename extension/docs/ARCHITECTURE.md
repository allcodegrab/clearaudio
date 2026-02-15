# Architecture Guide

This document describes the technical architecture of ShudhVaani, a privacy-first audio content filter for Indian families.

## Table of Contents

- [Overview](#overview)
- [Design Principles](#design-principles)
- [System Architecture](#system-architecture)
- [Component Details](#component-details)
- [Data Flow](#data-flow)
- [Detection Pipeline](#detection-pipeline)
- [Storage Architecture](#storage-architecture)
- [Performance Considerations](#performance-considerations)
- [Security Model](#security-model)

---

## Overview

ShudhVaani is a Chrome extension (Manifest V3) that filters inappropriate audio content in real-time. It runs entirely offline after initial setup, ensuring complete privacy.

### Key Characteristics

| Aspect | Implementation |
|--------|----------------|
| Runtime | Browser extension (Chrome MV3) |
| Processing | 100% client-side |
| ML Inference | WebAssembly + WebGPU |
| Privacy | Zero data transmission |
| Latency Target | < 500ms end-to-end |

---

## Design Principles

### 1. Privacy First
- All processing happens locally
- No audio data leaves the device
- No analytics or telemetry

### 2. Offline Capable
- Models cached in IndexedDB
- Works without internet after setup
- No dependency on external services

### 3. Minimal Permissions
- Only request necessary permissions
- Use least-privilege principle
- Sandboxed processing contexts

### 4. Performance Optimized
- Sub-500ms detection latency
- Efficient memory usage (< 500MB)
- Minimal CPU impact (< 30%)

### 5. Modular Design
- Loosely coupled components
- Easy to extend and maintain
- Clear separation of concerns

---

## System Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                           BROWSER TAB                                │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │                    Video/Audio Element                        │   │
│  │              (YouTube, Netflix, Hotstar, etc.)               │   │
│  └──────────────────────────┬──────────────────────────────────┘   │
│                              │                                       │
│                              ▼                                       │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │                     CONTENT SCRIPT                            │   │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐  │   │
│  │  │   Audio     │  │   Media     │  │     UI Overlay      │  │   │
│  │  │  Capture    │  │  Observer   │  │   (Filter Status)   │  │   │
│  │  └──────┬──────┘  └─────────────┘  └─────────────────────┘  │   │
│  └─────────┼───────────────────────────────────────────────────┘   │
└────────────┼───────────────────────────────────────────────────────┘
             │
             │ Audio Stream (MediaStream)
             │ Messages (chrome.runtime)
             ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      BACKGROUND SERVICE WORKER                       │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌───────────┐  │
│  │   Message   │  │    State    │  │   Tab       │  │  Alarm    │  │
│  │   Router    │  │   Manager   │  │  Manager    │  │  Handler  │  │
│  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘  └───────────┘  │
│         │                │                │                          │
│         └────────────────┼────────────────┘                          │
│                          │                                           │
└──────────────────────────┼───────────────────────────────────────────┘
                           │
                           │ Audio Data + Commands
                           │ Messages (chrome.runtime)
                           ▼
┌─────────────────────────────────────────────────────────────────────┐
│                       OFFSCREEN DOCUMENT                             │
│                    (Audio Processing Pipeline)                       │
│                                                                      │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │                    AUDIO PROCESSOR                            │   │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐  │   │
│  │  │   Audio     │  │   Buffer    │  │     Resampler       │  │   │
│  │  │  Worklet    │  │   Manager   │  │    (16kHz mono)     │  │   │
│  │  └──────┬──────┘  └──────┬──────┘  └──────────┬──────────┘  │   │
│  └─────────┼────────────────┼────────────────────┼──────────────┘   │
│            │                │                    │                   │
│            ▼                ▼                    ▼                   │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │                 DETECTION ENGINE                              │   │
│  │                                                               │   │
│  │  ┌─────────────────────────────────────────────────────┐    │   │
│  │  │              WHISPER.CPP (WASM)                      │    │   │
│  │  │         Speech-to-Text Transcription                 │    │   │
│  │  │      (Hindi, Tamil, Telugu, Bengali, Marathi, EN)    │    │   │
│  │  └──────────────────────┬──────────────────────────────┘    │   │
│  │                         │ Transcribed Text                   │   │
│  │                         ▼                                    │   │
│  │  ┌─────────────────────────────────────────────────────┐    │   │
│  │  │              KEYWORD MATCHER                         │    │   │
│  │  │         Aho-Corasick / Trie-based                    │    │   │
│  │  │            Fast pattern matching                     │    │   │
│  │  └──────────────────────┬──────────────────────────────┘    │   │
│  │                         │ Candidate Matches                  │   │
│  │                         ▼                                    │   │
│  │  ┌─────────────────────────────────────────────────────┐    │   │
│  │  │           CONTEXT CLASSIFIER                         │    │   │
│  │  │       Transformers.js + IndicBERT/MuRIL              │    │   │
│  │  │         Context-aware classification                 │    │   │
│  │  └──────────────────────┬──────────────────────────────┘    │   │
│  │                         │ Classification Result              │   │
│  │                         ▼                                    │   │
│  │  ┌─────────────────────────────────────────────────────┐    │   │
│  │  │             TONE ANALYZER                            │    │   │
│  │  │        MFCC, Pitch, Energy Analysis                  │    │   │
│  │  │         Aggression/emotion detection                 │    │   │
│  │  └──────────────────────┬──────────────────────────────┘    │   │
│  │                         │ Final Decision                     │   │
│  │                         ▼                                    │   │
│  │  ┌─────────────────────────────────────────────────────┐    │   │
│  │  │              FILTER ENGINE                           │    │   │
│  │  │       Mute / Beep / Volume Duck Actions              │    │   │
│  │  └─────────────────────────────────────────────────────┘    │   │
│  └──────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────┘
             │
             │ Filter Commands
             ▼
┌─────────────────────────────────────────────────────────────────────┐
│                         CONTENT SCRIPT                               │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │                    AUDIO CONTROLLER                          │   │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐  │   │
│  │  │   GainNode  │  │   Beep      │  │     Volume          │  │   │
│  │  │   (Mute)    │  │  Generator  │  │    Restore          │  │   │
│  │  └─────────────┘  └─────────────┘  └─────────────────────┘  │   │
│  └──────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────┘
```

---

## Component Details

### 1. Content Script

**Location**: `src/content/`

**Responsibilities**:
- Detect media elements on the page
- Capture audio stream using Web Audio API
- Apply filter actions (mute/beep/duck)
- Display status overlay

**Key Classes**:

```typescript
// Audio capture from media elements
class AudioCapture {
  captureFromElement(element: HTMLMediaElement): MediaStream;
  captureFromTab(): Promise<MediaStream>;
}

// Filter action execution
class AudioController {
  mute(duration: number): void;
  beep(frequency: number, duration: number): void;
  duck(level: number, duration: number): void;
  restore(): void;
}

// Status overlay UI
class StatusOverlay {
  show(status: FilterStatus): void;
  hide(): void;
  update(stats: FilterStats): void;
}
```

### 2. Background Service Worker

**Location**: `src/background/`

**Responsibilities**:
- Coordinate between components
- Manage extension state
- Handle tab lifecycle
- Process alarms and events

**Key Classes**:

```typescript
// Central message routing
class MessageRouter {
  registerHandler(type: string, handler: MessageHandler): void;
  dispatch(message: Message): Promise<Response>;
}

// Extension state management
class StateManager {
  getState(): ExtensionState;
  setState(update: Partial<ExtensionState>): void;
  subscribe(listener: StateListener): Unsubscribe;
}

// Tab-specific management
class TabManager {
  activateTab(tabId: number): void;
  deactivateTab(tabId: number): void;
  getTabState(tabId: number): TabState;
}
```

### 3. Offscreen Document

**Location**: `src/offscreen/`

**Responsibilities**:
- Run audio processing pipeline
- Execute ML models (Whisper, IndicBERT)
- Perform detection logic
- Return filter decisions

**Why Offscreen?**
- Service workers can't access Web Audio API
- Need long-running audio processing
- Isolate heavy computation from UI

**Key Classes**:

```typescript
// Audio processing pipeline
class AudioProcessor {
  process(audioData: Float32Array): ProcessedAudio;
  resample(audio: Float32Array, targetRate: number): Float32Array;
}

// Whisper speech recognition
class WhisperEngine {
  async load(modelPath: string): Promise<void>;
  transcribe(audio: Float32Array): TranscriptionResult;
}

// Detection orchestration
class DetectionEngine {
  async detect(audio: Float32Array): Promise<DetectionResult>;
}
```

### 4. Popup UI

**Location**: `src/popup/`

**Responsibilities**:
- Quick toggle on/off
- Show current status
- Display filter statistics
- Language selection

**Framework**: Preact (3KB React-compatible)

### 5. Options Page

**Location**: `src/options/`

**Responsibilities**:
- Full settings configuration
- Category management
- Word list customization
- Model management

**Framework**: Preact with TailwindCSS

---

## Data Flow

### Audio Processing Flow

```
1. Media Plays        → Audio element emits sound
2. Audio Capture      → Content script captures MediaStream
3. Stream Transfer    → Audio sent to offscreen document
4. Buffer Management  → 2-second rolling buffer created
5. Resampling         → Convert to 16kHz mono for Whisper
6. Transcription      → Whisper.cpp produces text
7. Keyword Match      → Fast Aho-Corasick matching
8. Context Check      → IndicBERT verifies context
9. Tone Analysis      → MFCC/pitch analysis for aggression
10. Decision          → Combine scores, apply threshold
11. Filter Action     → Send mute/beep command to content
12. Audio Modified    → GainNode mutes, oscillator beeps
```

### Message Flow

```typescript
// Content → Background
interface ContentMessage {
  type: 'AUDIO_DETECTED' | 'REQUEST_ACTIVATION' | 'REPORT_ERROR';
  tabId: number;
  payload: unknown;
}

// Background → Offscreen
interface OffscreenMessage {
  type: 'PROCESS_AUDIO' | 'LOAD_MODEL' | 'UPDATE_CONFIG';
  payload: unknown;
}

// Offscreen → Background
interface DetectionMessage {
  type: 'DETECTION_RESULT' | 'MODEL_LOADED' | 'ERROR';
  payload: DetectionResult | Error;
}

// Background → Content
interface FilterMessage {
  type: 'APPLY_FILTER' | 'UPDATE_STATUS' | 'RESTORE_AUDIO';
  payload: FilterAction;
}
```

---

## Detection Pipeline

### Layer 1: Speech Transcription

**Engine**: Whisper.cpp (WebAssembly)

```typescript
interface TranscriptionResult {
  text: string;
  language: LanguageCode;
  segments: Array<{
    text: string;
    start: number;  // milliseconds
    end: number;
    confidence: number;
  }>;
}
```

**Model Selection**:
| Model | Size | Languages | Accuracy | Speed |
|-------|------|-----------|----------|-------|
| tiny | 75MB | 99 | Good | Fast |
| base | 150MB | 99 | Better | Medium |
| small | 500MB | 99 | Best | Slow |

### Layer 2: Keyword Matching

**Algorithm**: Aho-Corasick automaton

```typescript
interface KeywordMatch {
  word: string;
  position: number;
  category: FilterCategory;
  severity: Severity;
  language: LanguageCode;
}

class KeywordMatcher {
  // O(n) matching where n = text length
  match(text: string): KeywordMatch[];
}
```

**Performance**: < 1ms for 10,000+ patterns

### Layer 3: Context Classification

**Engine**: Transformers.js + IndicBERT

```typescript
interface ContextResult {
  isOffensive: boolean;
  category: FilterCategory;
  confidence: number;
  reasoning: string;
}

class ContextClassifier {
  // Verify keyword matches in context
  classify(text: string, matches: KeywordMatch[]): ContextResult;
}
```

### Layer 4: Tone Analysis

**Features**: MFCC, Pitch, Energy, Spectral Flux

```typescript
interface ToneResult {
  isAggressive: boolean;
  emotionScores: {
    anger: number;
    neutral: number;
    other: number;
  };
  confidence: number;
}

class ToneAnalyzer {
  analyze(audio: Float32Array): ToneResult;
}
```

### Layer 5: Decision Engine

```typescript
interface FilterDecision {
  shouldFilter: boolean;
  action: 'mute' | 'beep' | 'duck' | 'none';
  startTime: number;
  duration: number;
  reason: {
    category: FilterCategory;
    confidence: number;
    source: 'keyword' | 'context' | 'tone';
  };
}

class DecisionEngine {
  decide(
    keywords: KeywordMatch[],
    context: ContextResult,
    tone: ToneResult,
    config: FilterConfig
  ): FilterDecision;
}
```

---

## Storage Architecture

### IndexedDB Schema

```typescript
// Database: shudhvaani_db

// Store: models
interface ModelStore {
  key: string;        // 'whisper-tiny', 'indic-bert'
  data: ArrayBuffer;  // Model binary
  version: string;
  downloadedAt: number;
  size: number;
}

// Store: wordlists
interface WordlistStore {
  key: string;        // 'hindi-profanity', 'tamil-casteism'
  words: string[];
  metadata: WordlistMetadata;
  version: string;
  updatedAt: number;
}

// Store: cache
interface CacheStore {
  key: string;
  value: unknown;
  expiresAt: number;
}
```

### Chrome Storage

```typescript
// chrome.storage.local (unlimited with permission)
interface LocalStorage {
  settings: UserSettings;
  statistics: FilterStatistics;
  customWords: CustomWordlist;
}

// chrome.storage.sync (100KB limit, synced)
interface SyncStorage {
  enabledLanguages: LanguageCode[];
  filterMode: FilterMode;
  enabledCategories: FilterCategory[];
}
```

---

## Performance Considerations

### Memory Budget

| Component | Budget | Strategy |
|-----------|--------|----------|
| Whisper model | 75-150MB | Lazy load, unload when idle |
| IndicBERT | 50MB | Lazy load, cache in memory |
| Audio buffer | 10MB | Rolling 2-second window |
| Word lists | 5MB | Trie structure, lazy load |
| UI components | 10MB | Minimal Preact footprint |
| **Total** | **< 500MB** | |

### CPU Optimization

1. **Web Workers** for heavy computation
2. **AudioWorklet** for real-time processing
3. **Debouncing** for UI updates
4. **Batch processing** for transcription

### Latency Budget

| Stage | Target | Actual |
|-------|--------|--------|
| Audio capture | 10ms | ~5ms |
| Buffering | 100ms | 100ms |
| Transcription | 200ms | ~180ms |
| Detection | 50ms | ~30ms |
| Filter action | 10ms | ~5ms |
| **Total** | **< 500ms** | **~320ms** |

---

## Security Model

### Threat Model

| Threat | Mitigation |
|--------|------------|
| Audio exfiltration | No network access after model download |
| XSS attacks | Strict CSP, no eval |
| Model tampering | Integrity verification |
| Privilege escalation | Minimal permissions |

### Permission Justification

| Permission | Reason | Risk Level |
|------------|--------|------------|
| `tabCapture` | Capture tab audio | Medium |
| `storage` | Save settings | Low |
| `offscreen` | Audio processing | Low |
| `activeTab` | Page interaction | Low |

### Content Security Policy

```json
{
  "content_security_policy": {
    "extension_pages": "script-src 'self' 'wasm-unsafe-eval'; object-src 'self'"
  }
}
```

---

## Extensibility

### Adding Languages

1. Add word lists to `src/wordlists/<language>/`
2. Register language in `SUPPORTED_LANGUAGES`
3. Add i18n strings
4. Test with sample audio

### Adding Detection Categories

1. Define category in `FilterCategory` enum
2. Add word lists for category
3. Train/fine-tune classifier if needed
4. Update UI to show category

### Adding Filter Actions

1. Implement action in `AudioController`
2. Add action type to `FilterAction`
3. Update decision engine
4. Add UI controls

---

## Related Documentation

- [Development Guide](DEVELOPMENT.md)
- [API Documentation](API.md)
- [Word List Format](WORDLIST_FORMAT.md)
