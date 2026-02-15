# ShudhVaani Implementation Checklist

> Quick reference checklist for tracking implementation progress

---

## Phase 0: Foundation & Setup
**Status: ✅ Completed**

### Repository Setup
- [x] P0.1.1 Create GitHub repository with MIT license
- [x] P0.1.2 Setup branch protection rules (CODEOWNERS)
- [x] P0.1.3 Create issue templates (bug, feature, word list)
- [x] P0.1.4 Create PR template with checklist
- [x] P0.1.5 Setup CODEOWNERS file
- [x] P0.1.6 Add CODE_OF_CONDUCT.md
- [x] P0.1.7 Add CONTRIBUTING.md
- [x] P0.1.8 Add SECURITY.md

**Memory:** Created GitHub templates (.github/ISSUE_TEMPLATE/), PR template, CODEOWNERS, LICENSE (MIT), CODE_OF_CONDUCT.md, CONTRIBUTING.md, SECURITY.md

### Project Structure
- [x] P0.2.1 Initialize npm project (package.json)
- [x] P0.2.2 Setup TypeScript (tsconfig.json strict mode)
- [x] P0.2.3 Setup Vite build system
- [x] P0.2.4 Setup ESLint with TypeScript rules
- [x] P0.2.5 Setup Prettier
- [x] P0.2.6 Setup Husky pre-commit hooks (commitlint)
- [x] P0.2.7 Create complete folder structure

**Memory:** Created package.json with all dependencies (Preact, idb, typescript-eslint, vitest, playwright), tsconfig.json with strict mode and path aliases, vite.config.ts with multi-entry build, eslint.config.js flat config, .prettierrc, commitlint.config.js, full folder structure (src/background, content, offscreen, popup, options, shared, detection, models, wordlists)

### CI/CD Setup
- [x] P0.3.1 Create CI workflow (build, lint, test)
- [x] P0.3.2 Create release workflow
- [x] P0.3.3 Setup CodeQL security scanning
- [x] P0.3.4 Setup Dependabot
- [x] P0.3.5 Create build artifacts workflow

**Memory:** Created .github/workflows/ci.yml (full pipeline with lint, test, build, e2e, security), release.yml (automated releases), codeql.yml (security scanning), dependabot.yml (weekly updates)

### Documentation
- [x] P0.4.1 Write README.md
- [x] P0.4.2 Write DEVELOPMENT.md
- [x] P0.4.3 Write ARCHITECTURE.md
- [x] P0.4.4 Write WORDLIST_FORMAT.md
- [x] P0.4.5 Write API.md

**Memory:** Created comprehensive README.md with features, installation, usage; docs/DEVELOPMENT.md with setup instructions; docs/ARCHITECTURE.md with system diagrams and component details; docs/WORDLIST_FORMAT.md with JSON schema; docs/API.md with message types and interfaces

**Phase 0 Sign-off:** [x] All checklist items complete

---

## Phase 1: Core Infrastructure
**Status: ✅ Complete**

### Extension Shell ✅
- [x] P1.1.1 Create manifest.json (MV3)
- [x] P1.1.2 Create background service worker
- [x] P1.1.3 Create content script
- [x] P1.1.4 Create popup HTML/JS
- [x] P1.1.5 Create options page
- [x] P1.1.6 Setup offscreen document
- [x] P1.1.7 Create extension icons (all sizes)

**Memory (P1.1.1):** Created public/manifest.json (MV3) with permissions (storage, activeTab, offscreen, alarms), optional tabCapture, host_permissions for streaming sites, CSP for WASM. Created public/_locales/en/messages.json and public/_locales/hi/messages.json for i18n.

**Memory (P1.1.2):** Created src/background/ with index.ts (service worker entry), state-manager.ts (settings, statistics, tab state), message-router.ts (message handling), tab-manager.ts (tab lifecycle), offscreen-manager.ts (offscreen document), alarm-handler.ts (keep-alive, cleanup).

**Memory (P1.1.3):** Created src/content/ with index.ts (entry, message handling), media-observer.ts (DOM observation for video/audio), audio-controller.ts (Web Audio API for mute/beep/duck), status-overlay.ts (visual feedback).

**Memory (P1.1.4):** Created src/popup/ with index.html, styles/popup.css, index.tsx, components/App.tsx, Header.tsx, StatusSection.tsx, QuickSettings.tsx, StatsSection.tsx, Footer.tsx. Preact-based UI with toggle, mode selector, language chips, statistics.

**Memory (P1.1.5):** Created src/options/ with index.html, styles/options.css, index.tsx, pages/App.tsx, GeneralSettings.tsx, LanguageSettings.tsx, CategorySettings.tsx, AdvancedSettings.tsx, AboutPage.tsx, components/Sidebar.tsx. Full settings UI with tabs.

**Memory (P1.1.6):** Created src/offscreen/ with index.html, index.ts (message handling), audio-processor.ts (resampling, normalization), detection-engine.ts (placeholder detection pipeline).

**Memory (P1.1.7):** Created public/icons/icon.svg (shield + sound wave design), scripts/generate-icons.js (icon generator), generated placeholder PNGs for 16, 32, 48, 128 sizes.

**Memory (Shared):** Created src/shared/types/index.ts (comprehensive TypeScript types for messages, settings, detection, errors), src/shared/constants/index.ts (languages, categories, defaults, config), src/shared/utils/logger.ts (structured logging), src/shared/utils/storage.ts (Chrome storage wrapper).

### Message Passing
- [x] P1.2.1 Define TypeScript message types
- [x] P1.2.2 Create message router (background)
- [x] P1.2.3 Create messaging utility functions
- [x] P1.2.4 Implement popup ↔ background messaging
- [x] P1.2.5 Implement content ↔ background messaging
- [x] P1.2.6 Implement offscreen ↔ background messaging
- [x] P1.2.7 Add error handling for messages

**Memory (P1.2):** Message types defined in shared/types (MessageType enum, Message, MessageResponse interfaces). Router in background/message-router.ts handles all message types. Messaging implemented in popup, content, offscreen using chrome.runtime.sendMessage. Error handling with ErrorCode enum and ExtensionError interface.

### Storage Layer ✅
- [x] P1.3.1 Setup IndexedDB wrapper class (using idb library)
- [x] P1.3.2 Create database schema (models, wordlists, logs)
- [x] P1.3.3 Setup Chrome Storage wrapper
- [x] P1.3.4 Implement settings storage
- [x] P1.3.5 Implement migration system
- [x] P1.3.6 Add storage quota handling
- [x] P1.3.7 Request persistent storage

**Memory (P1.3):** Created src/shared/utils/database.ts with full IndexedDB schema using idb library. Stores: models (ModelStoreEntry with ArrayBuffer data, indexes by-type/by-lastUsed), wordlists (WordListStoreEntry with WordEntry arrays, indexes by-language/by-category), logs (DetectionLogEntry with auto-increment, indexes by-timestamp/by-category/by-domain/by-sessionId). Created src/shared/utils/migrations.ts with MigrationManager class for schema versioning. Created src/shared/utils/storage-quota.ts with StorageQuotaManager for quota monitoring (500MB max), auto-cleanup, persistent storage requests. Created src/shared/utils/index.ts to export all utilities. Updated background/index.ts to initialize database, run migrations, check quota on startup.

### Basic UI ✅
- [x] P1.4.1 Setup Preact
- [x] P1.4.2 Create design system (colors, typography)
- [x] P1.4.3 Create MainToggle component
- [x] P1.4.4 Create basic popup layout
- [x] P1.4.5 Create status indicator
- [x] P1.4.6 Create loading states
- [x] P1.4.7 Add accessibility (ARIA, keyboard nav)

**Memory (P1.4):** Added comprehensive accessibility to popup/styles/popup.css: :focus-visible styles, .skip-link for keyboard navigation, .sr-only for screen readers, @media (prefers-contrast: high), @media (prefers-reduced-motion: reduce), dark mode with @media (prefers-color-scheme: dark), minimum touch targets (44px). Updated popup components with ARIA: Header.tsx (role="switch", aria-checked, aria-describedby, keyboard handlers), QuickSettings.tsx (role="radiogroup", arrow key navigation), StatusSection.tsx (role="status", aria-live="polite"), StatsSection.tsx (role="list", accessible duration formatting), Footer.tsx (changed from <a> to <button>), App.tsx (skip link, live region for announcements, main landmark).

### Installation & Onboarding ✅
- [x] P1.5.1 Create install handler
- [x] P1.5.2 Initialize default settings
- [x] P1.5.3 Create welcome page
- [x] P1.5.4 Create permission request UI
- [x] P1.5.5 Add language detection

**Memory (P1.5):** Created full onboarding flow in src/onboarding/: index.html, index.tsx, styles/onboarding.css (comprehensive styles with dark mode, accessibility). Components: OnboardingApp.tsx (step controller with language detection from navigator.language), ProgressIndicator.tsx, steps/WelcomeStep.tsx (feature highlights), steps/LanguageStep.tsx (10 language grid with keyboard nav), steps/CategoryStep.tsx (5 category checkboxes), steps/PermissionStep.tsx (tab capture explanation), steps/CompletionStep.tsx (setup summary). Updated vite.config.ts to include onboarding as build entry. Updated background/index.ts to open onboarding.html on first install.

**Phase 1 Sign-off:** [x] Complete - All subphases (1.1-1.5) implemented

---

## Phase 2: Speech Recognition Layer
**Status: 🔄 In Progress**

### Audio Capture ✅
- [x] P2.1.1 Implement chrome.tabCapture
- [x] P2.1.2 Create AudioContext
- [x] P2.1.3 Create audio pipeline (Source→Processor→Destination)
- [x] P2.1.4 Implement audio passthrough
- [x] P2.1.5 Create audio buffer queue
- [x] P2.1.6 Implement resampling to 16kHz
- [x] P2.1.7 Handle audio latency compensation
- [x] P2.1.8 Add capture controls (start/stop/pause)

**Memory (P2.1):** Created complete audio capture system:
- `src/offscreen/audio-capture-manager.ts` - Core audio capture using chrome.tabCapture with AudioWorklet processor (dynamically created as Blob URL), handles MediaStream lifecycle, GainNode for passthrough, state management (idle/starting/running/paused/stopping/error), callbacks for audio data and state changes.
- `src/offscreen/audio-buffer-queue.ts` - Rolling buffer queue for audio chunks (500ms min, 2000ms max duration), 200ms overlap for context, linear interpolation resampling to 16kHz, BufferReadyCallback for accumulated data.
- `src/offscreen/audio-capture-pipeline.ts` - Orchestrates AudioCaptureManager → AudioBufferQueue → AudioProcessor → DetectionEngine, singleton pattern with getAudioCapturePipeline(), onDetection/onStateChange callbacks, statistics tracking.
- `src/background/capture-controller.ts` - Background service worker control for tabCapture API, permission checking, coordinates with offscreen document via messages.
- Updated `src/shared/types/index.ts` with CaptureState, PipelineState, CaptureStatus, StartCapturePayload, new MessageType enums (START_CAPTURE, STOP_CAPTURE, PAUSE_CAPTURE, RESUME_CAPTURE, CAPTURE_STARTED, CAPTURE_STOPPED, CAPTURE_ERROR, CAPTURE_STATE_CHANGED, INITIALIZE_PIPELINE, GET_CAPTURE_STATUS).
- Updated `src/offscreen/index.ts` with capture pipeline message handlers.
- Updated `src/background/message-router.ts` with capture event handlers and control methods.
- Updated `src/background/state-manager.ts` with incrementStatistics() methods.
- Updated `src/background/index.ts` with CaptureController initialization.

### Whisper.cpp WASM
- [ ] P2.2.1 Download Whisper WASM files
- [ ] P2.2.2 Create TypeScript Whisper wrapper
- [ ] P2.2.3 Implement model loading
- [ ] P2.2.4 Implement transcription
- [ ] P2.2.5 Add language detection
- [ ] P2.2.6 Implement streaming mode
- [ ] P2.2.7 Handle WASM memory management
- [ ] P2.2.8 Add error recovery

### Model Management
- [ ] P2.3.1 Create model manager
- [ ] P2.3.2 Implement download UI with progress
- [ ] P2.3.3 Implement model selection
- [ ] P2.3.4 Add model verification
- [ ] P2.3.5 Implement model cleanup
- [ ] P2.3.6 Add offline detection

### Real-time Processing
- [ ] P2.4.1 Implement chunked processing (5-10s)
- [ ] P2.4.2 Add voice activity detection
- [ ] P2.4.3 Implement overlap handling
- [ ] P2.4.4 Add transcript streaming
- [ ] P2.4.5 Implement transcript queue
- [ ] P2.4.6 Add performance monitoring

**Phase 2 Sign-off:** [ ] Not Started

---

## Phase 3: Content Detection Engine
**Status: ⬜ Not Started**

### Word List Management
- [ ] P3.1.1 Define word list JSON schema
- [ ] P3.1.2 Create English word list (500+ words)
- [ ] P3.1.3 Create Hindi word list (500+ words)
- [ ] P3.1.4 Create Hinglish word list (300+ words)
- [ ] P3.1.5 Create Tamil word list (200+ words)
- [ ] P3.1.6 Create Telugu word list (200+ words)
- [ ] P3.1.7 Create Bengali word list (200+ words)
- [ ] P3.1.8 Create Marathi word list (200+ words)
- [ ] P3.1.9 Implement word list loader
- [ ] P3.1.10 Add word list validation
- [ ] P3.1.11 Implement hot reload

### Fast Keyword Matching
- [ ] P3.2.1 Implement Trie data structure
- [ ] P3.2.2 Implement Aho-Corasick algorithm
- [ ] P3.2.3 Add Unicode normalization
- [ ] P3.2.4 Add fuzzy matching
- [ ] P3.2.5 Implement word boundary detection
- [ ] P3.2.6 Add whitelist support
- [ ] P3.2.7 Benchmark performance (< 1ms)

### Context Classifier
- [ ] P3.3.1 Integrate Transformers.js
- [ ] P3.3.2 Load IndicBERT/multilingual model
- [ ] P3.3.3 Implement text classification
- [ ] P3.3.4 Add context window support
- [ ] P3.3.5 Implement batch processing
- [ ] P3.3.6 Add confidence thresholds
- [ ] P3.3.7 Implement WebGPU acceleration

### Detection Pipeline
- [ ] P3.4.1 Create detection orchestrator
- [ ] P3.4.2 Implement parallel processing
- [ ] P3.4.3 Implement result fusion
- [ ] P3.4.4 Add caching layer
- [ ] P3.4.5 Implement rate limiting
- [ ] P3.4.6 Add detection logging

**Phase 3 Sign-off:** [ ] Not Started

---

## Phase 4: Audio Processing & Filtering
**Status: ⬜ Not Started**

### Tone & Emotion Analysis
- [ ] P4.1.1 Extract MFCC features
- [ ] P4.1.2 Extract pitch (F0)
- [ ] P4.1.3 Extract RMS energy
- [ ] P4.1.4 Calculate spectral flux
- [ ] P4.1.5 Implement aggression model
- [ ] P4.1.6 Add calibration support

### Filter Actions
- [ ] P4.2.1 Implement mute action
- [ ] P4.2.2 Implement beep action
- [ ] P4.2.3 Implement duck action
- [ ] P4.2.4 Add smooth transitions (fade in/out)
- [ ] P4.2.5 Implement timing synchronization
- [ ] P4.2.6 Add action queue

### Visual Feedback
- [ ] P4.3.1 Create filter indicator
- [ ] P4.3.2 Add subtle notification
- [ ] P4.3.3 Implement real-time counter
- [ ] P4.3.4 Add extension badge updates

**Phase 4 Sign-off:** [ ] Not Started

---

## Phase 5: AI/ML Enhancement
**Status: ⬜ Not Started**

### IndicBERT Integration
- [ ] P5.1.1 Convert IndicBERT to ONNX
- [ ] P5.1.2 Quantize model (< 100MB)
- [ ] P5.1.3 Integrate with Transformers.js
- [ ] P5.1.4 Fine-tune for abuse detection
- [ ] P5.1.5 Implement model switching

### Specialized Detectors
- [ ] P5.2.1 Caste slur detector
- [ ] P5.2.2 Sexism detector
- [ ] P5.2.3 Communal hate detector
- [ ] P5.2.4 Code-mixing handler

### Continuous Learning
- [ ] P5.3.1 User feedback collection
- [ ] P5.3.2 Local learning pipeline
- [ ] P5.3.3 Privacy-preserving updates

**Phase 5 Sign-off:** [ ] Not Started

---

## Phase 6: User Interface & Experience
**Status: ⬜ Not Started (Basic UI in Phase 1)**

### Popup UI
- [x] P6.1.1 Main toggle
- [x] P6.1.2 Quick settings
- [x] P6.1.3 Current status display
- [x] P6.1.4 Session statistics
- [ ] P6.1.5 Quick actions
- [ ] P6.1.6 Site-specific toggle

### Options Page
- [x] P6.2.1 General settings
- [x] P6.2.2 Language settings
- [x] P6.2.3 Category settings
- [ ] P6.2.4 Custom word lists
- [ ] P6.2.5 Site management
- [ ] P6.2.6 Statistics dashboard
- [ ] P6.2.7 Model management
- [x] P6.2.8 Advanced settings
- [ ] P6.2.9 Import/export settings

### Accessibility
- [ ] P6.3.1 Keyboard navigation
- [ ] P6.3.2 Screen reader support
- [ ] P6.3.3 High contrast mode
- [ ] P6.3.4 Responsive design

**Phase 6 Sign-off:** [ ] Partially Complete

---

## Phase 7: Testing & QA
**Status: ⬜ Not Started**

### Unit Tests
- [ ] Keyword matcher tests (95% coverage)
- [ ] Detection pipeline tests (90% coverage)
- [ ] Storage utilities tests (90% coverage)
- [ ] Message handlers tests (85% coverage)
- [ ] Audio processing tests (80% coverage)
- [ ] UI component tests (80% coverage)

### Integration Tests
- [ ] Speech → Detection flow
- [ ] Detection → Filter flow
- [ ] Settings sync
- [ ] Model loading

### E2E Tests
- [ ] Extension install flow
- [ ] Basic filtering on YouTube
- [ ] Settings change persistence
- [ ] Netflix filtering
- [ ] Hotstar filtering
- [ ] Multi-language detection
- [ ] Performance benchmarks

### Quality Assurance
- [ ] Performance benchmarks met
- [ ] Memory leak tests passing
- [ ] Cross-browser tests
- [ ] Accessibility audit
- [ ] Security audit

**Phase 7 Sign-off:** [ ] Not Started

---

## Phase 8: Deployment & Distribution
**Status: ⬜ Not Started**

### Pre-release
- [ ] P8.1.1 Final security audit
- [ ] P8.1.2 Privacy policy created
- [ ] P8.1.3 Terms of service created
- [ ] P8.1.4 Store assets ready
- [ ] P8.1.5 Promotional video created
- [ ] P8.1.6 Landing page live

### Chrome Web Store
- [ ] P8.2.1 Developer account created
- [ ] P8.2.2 Submission prepared
- [ ] P8.2.3 Submitted for review
- [ ] P8.2.4 Review feedback addressed
- [ ] P8.2.5 Published on Chrome Web Store

### Other Stores
- [ ] P8.3.1 Edge Add-ons published
- [ ] P8.3.2 Firefox Add-ons published
- [ ] P8.3.3 Opera Add-ons published

**Phase 8 Sign-off:** [ ] Not Started

---

## Phase 9: Post-Launch (Ongoing)
**Status: ⬜ Not Started**

### Monitoring
- [ ] Error tracking setup (Sentry)
- [ ] Performance monitoring
- [ ] User feedback review process
- [ ] Security scanning schedule

### Community
- [ ] Word list contribution process
- [ ] Bug reporting process
- [ ] Feature request process
- [ ] Translation process (Crowdin)

---

## Summary Progress

| Phase | Status | Completion |
|-------|--------|------------|
| Phase 0: Foundation | ✅ Complete | 100% |
| Phase 1: Core Infrastructure | ✅ Complete | 100% |
| Phase 2: Speech Recognition | ⬜ Not Started | 0% |
| Phase 3: Content Detection | ⬜ Not Started | 0% |
| Phase 4: Audio Processing | ⬜ Not Started | 0% |
| Phase 5: AI/ML Enhancement | ⬜ Not Started | 0% |
| Phase 6: User Interface | 🔄 In Progress | 50% |
| Phase 7: Testing & QA | ⬜ Not Started | 0% |
| Phase 8: Deployment | ⬜ Not Started | 0% |
| Phase 9: Post-Launch | ⬜ Not Started | 0% |

**Overall Progress: ~28%**

---

## Status Legend

- ⬜ Not Started
- 🔄 In Progress
- ✅ Completed
- ⏸️ Blocked
- ❌ Cancelled

---

## Files Created Summary

### Phase 0
- `extension/LICENSE` - MIT License
- `extension/.gitignore` - Git ignore rules
- `extension/README.md` - Project documentation
- `extension/CONTRIBUTING.md` - Contribution guidelines
- `extension/SECURITY.md` - Security policy
- `extension/CODE_OF_CONDUCT.md` - Community guidelines
- `extension/.github/CODEOWNERS` - Code ownership
- `extension/.github/dependabot.yml` - Dependency updates
- `extension/.github/PULL_REQUEST_TEMPLATE.md` - PR template
- `extension/.github/ISSUE_TEMPLATE/bug_report.yml` - Bug report template
- `extension/.github/ISSUE_TEMPLATE/feature_request.yml` - Feature request template
- `extension/.github/ISSUE_TEMPLATE/word_list_contribution.yml` - Word list template
- `extension/.github/workflows/ci.yml` - CI pipeline
- `extension/.github/workflows/release.yml` - Release automation
- `extension/.github/workflows/codeql.yml` - Security scanning
- `extension/package.json` - NPM configuration
- `extension/tsconfig.json` - TypeScript config
- `extension/tsconfig.node.json` - Node TypeScript config
- `extension/vite.config.ts` - Vite build config
- `extension/vitest.config.ts` - Vitest test config
- `extension/eslint.config.js` - ESLint config
- `extension/.prettierrc` - Prettier config
- `extension/.prettierignore` - Prettier ignore
- `extension/commitlint.config.js` - Commit lint config
- `extension/playwright.config.ts` - Playwright config
- `extension/tests/setup.ts` - Test setup with Chrome mocks
- `extension/tests/e2e/global-setup.ts` - E2E setup
- `extension/tests/e2e/global-teardown.ts` - E2E teardown
- `extension/docs/DEVELOPMENT.md` - Development guide
- `extension/docs/ARCHITECTURE.md` - Architecture documentation
- `extension/docs/WORDLIST_FORMAT.md` - Word list format guide
- `extension/docs/API.md` - API documentation

### Phase 1
- `extension/public/manifest.json` - Extension manifest (MV3)
- `extension/public/_locales/en/messages.json` - English i18n
- `extension/public/_locales/hi/messages.json` - Hindi i18n
- `extension/public/icons/icon.svg` - Icon source
- `extension/public/icons/icon-16.png` - 16x16 icon
- `extension/public/icons/icon-32.png` - 32x32 icon
- `extension/public/icons/icon-48.png` - 48x48 icon
- `extension/public/icons/icon-128.png` - 128x128 icon
- `extension/scripts/generate-icons.js` - Icon generator script
- `extension/src/shared/types/index.ts` - Type definitions
- `extension/src/shared/constants/index.ts` - Constants
- `extension/src/shared/utils/logger.ts` - Logging utility
- `extension/src/shared/utils/storage.ts` - Storage wrapper
- `extension/src/background/index.ts` - Service worker entry
- `extension/src/background/state-manager.ts` - State management
- `extension/src/background/message-router.ts` - Message handling
- `extension/src/background/tab-manager.ts` - Tab management
- `extension/src/background/offscreen-manager.ts` - Offscreen management
- `extension/src/background/alarm-handler.ts` - Alarm handling
- `extension/src/content/index.ts` - Content script entry
- `extension/src/content/media-observer.ts` - Media element observer
- `extension/src/content/audio-controller.ts` - Audio control
- `extension/src/content/status-overlay.ts` - Status overlay UI
- `extension/src/popup/index.html` - Popup HTML
- `extension/src/popup/index.tsx` - Popup entry
- `extension/src/popup/styles/popup.css` - Popup styles
- `extension/src/popup/components/App.tsx` - Popup main component
- `extension/src/popup/components/Header.tsx` - Header component
- `extension/src/popup/components/StatusSection.tsx` - Status component
- `extension/src/popup/components/QuickSettings.tsx` - Settings component
- `extension/src/popup/components/StatsSection.tsx` - Stats component
- `extension/src/popup/components/Footer.tsx` - Footer component
- `extension/src/options/index.html` - Options HTML
- `extension/src/options/index.tsx` - Options entry
- `extension/src/options/styles/options.css` - Options styles
- `extension/src/options/pages/App.tsx` - Options main component
- `extension/src/options/pages/GeneralSettings.tsx` - General settings
- `extension/src/options/pages/LanguageSettings.tsx` - Language settings
- `extension/src/options/pages/CategorySettings.tsx` - Category settings
- `extension/src/options/pages/AdvancedSettings.tsx` - Advanced settings
- `extension/src/options/pages/AboutPage.tsx` - About page
- `extension/src/options/components/Sidebar.tsx` - Sidebar navigation
- `extension/src/offscreen/index.html` - Offscreen HTML
- `extension/src/offscreen/index.ts` - Offscreen entry
- `extension/src/offscreen/audio-processor.ts` - Audio processing
- `extension/src/offscreen/detection-engine.ts` - Detection engine

### Phase 1 (Continued - Storage, Accessibility, Onboarding)
- `extension/src/shared/utils/index.ts` - Utilities export
- `extension/src/shared/utils/database.ts` - IndexedDB wrapper with idb
- `extension/src/shared/utils/migrations.ts` - Database migration system
- `extension/src/shared/utils/storage-quota.ts` - Storage quota management
- `extension/src/onboarding/index.html` - Onboarding HTML
- `extension/src/onboarding/index.tsx` - Onboarding entry
- `extension/src/onboarding/styles/onboarding.css` - Onboarding styles
- `extension/src/onboarding/components/OnboardingApp.tsx` - Main onboarding controller
- `extension/src/onboarding/components/ProgressIndicator.tsx` - Step progress
- `extension/src/onboarding/components/steps/WelcomeStep.tsx` - Welcome screen
- `extension/src/onboarding/components/steps/LanguageStep.tsx` - Language selection
- `extension/src/onboarding/components/steps/CategoryStep.tsx` - Category selection
- `extension/src/onboarding/components/steps/PermissionStep.tsx` - Permission request
- `extension/src/onboarding/components/steps/CompletionStep.tsx` - Setup complete

---

*Last Updated: 2026-02-13*
