# Development Guide

This guide covers everything you need to know to develop and contribute to ShudhVaani.

## Table of Contents

- [Prerequisites](#prerequisites)
- [Environment Setup](#environment-setup)
- [Project Structure](#project-structure)
- [Development Workflow](#development-workflow)
- [Building](#building)
- [Testing](#testing)
- [Debugging](#debugging)
- [Common Tasks](#common-tasks)
- [Troubleshooting](#troubleshooting)

---

## Prerequisites

### Required Software

| Software | Version | Purpose |
|----------|---------|---------|
| Node.js | 20.0+ | JavaScript runtime |
| npm | 10.0+ | Package manager |
| Git | 2.40+ | Version control |
| Chrome/Edge | Latest | Testing browser |

### Recommended Tools

| Tool | Purpose |
|------|---------|
| VS Code | IDE with excellent TypeScript support |
| Chrome DevTools | Extension debugging |
| React DevTools | Preact component debugging |

### VS Code Extensions

```json
{
  "recommendations": [
    "dbaeumer.vscode-eslint",
    "esbenp.prettier-vscode",
    "bradlc.vscode-tailwindcss",
    "vitest.explorer",
    "ms-playwright.playwright"
  ]
}
```

---

## Environment Setup

### 1. Clone the Repository

```bash
# Fork first, then clone your fork
git clone https://github.com/YOUR_USERNAME/shudhvaani.git
cd shudhvaani

# Add upstream remote
git remote add upstream https://github.com/shudhvaani/shudhvaani.git
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Setup Git Hooks

```bash
# Husky hooks are installed automatically via prepare script
npm run prepare
```

### 4. Verify Setup

```bash
# Run all checks
npm run lint
npm run test
npm run build
```

---

## Project Structure

```
shudhvaani/
├── src/
│   ├── background/           # Service worker (MV3)
│   │   ├── index.ts          # Main entry point
│   │   ├── message-handler.ts
│   │   └── state-manager.ts
│   │
│   ├── content/              # Content scripts
│   │   ├── index.ts          # Main entry point
│   │   ├── audio-capture.ts
│   │   └── ui-overlay.ts
│   │
│   ├── offscreen/            # Offscreen document (audio processing)
│   │   ├── index.html
│   │   ├── index.ts
│   │   ├── whisper-worker.ts
│   │   └── audio-processor.ts
│   │
│   ├── popup/                # Browser action popup
│   │   ├── index.html
│   │   ├── index.tsx
│   │   ├── components/
│   │   └── styles/
│   │
│   ├── options/              # Options/settings page
│   │   ├── index.html
│   │   ├── index.tsx
│   │   ├── pages/
│   │   └── styles/
│   │
│   ├── shared/               # Shared code
│   │   ├── types/            # TypeScript interfaces
│   │   ├── utils/            # Utility functions
│   │   ├── constants/        # Constants and enums
│   │   └── i18n/             # Internationalization
│   │
│   ├── detection/            # Detection engine
│   │   ├── keyword-matcher.ts
│   │   ├── context-classifier.ts
│   │   ├── tone-analyzer.ts
│   │   └── filter-engine.ts
│   │
│   ├── models/               # ML model wrappers
│   │   ├── whisper.ts
│   │   ├── indic-bert.ts
│   │   └── model-loader.ts
│   │
│   └── wordlists/            # Word list data
│       ├── english/
│       ├── hindi/
│       ├── tamil/
│       ├── telugu/
│       ├── bengali/
│       └── marathi/
│
├── public/
│   ├── manifest.json         # Extension manifest
│   ├── icons/                # Extension icons
│   └── _locales/             # i18n messages
│
├── tests/
│   ├── unit/                 # Unit tests
│   ├── integration/          # Integration tests
│   ├── e2e/                  # End-to-end tests
│   ├── fixtures/             # Test fixtures
│   └── mocks/                # Test mocks
│
├── scripts/                  # Build and utility scripts
├── docs/                     # Documentation
└── dist/                     # Build output (gitignored)
```

---

## Development Workflow

### Starting Development

```bash
# Start development build with watch mode
npm run dev
```

This will:
1. Build the extension to `dist/`
2. Watch for file changes
3. Rebuild automatically on changes

### Loading in Chrome

1. Open `chrome://extensions`
2. Enable **Developer mode** (toggle in top right)
3. Click **Load unpacked**
4. Select the `dist` folder
5. The extension should appear in your toolbar

### Reloading Changes

- **Background script changes**: Click the reload icon on the extension card
- **Content script changes**: Refresh the tab
- **Popup/Options changes**: Close and reopen the popup/options

### Branch Workflow

```bash
# Create a feature branch
git checkout -b feat/my-feature

# Make changes and commit
git add .
git commit -m "feat(scope): description"

# Push and create PR
git push origin feat/my-feature
```

---

## Building

### Development Build

```bash
npm run dev
```

- Source maps enabled
- No minification
- Watch mode active

### Production Build

```bash
npm run build
```

- Minified and optimized
- No source maps
- Ready for distribution

### Build Output

```
dist/
├── manifest.json
├── background.js
├── content.js
├── popup/
│   ├── index.html
│   └── index.js
├── options/
│   ├── index.html
│   └── index.js
├── offscreen/
│   ├── index.html
│   └── index.js
├── icons/
└── _locales/
```

---

## Testing

### Unit Tests

```bash
# Run once
npm run test

# Watch mode
npm run test:watch

# With coverage
npm run test:coverage
```

Unit tests use **Vitest** and are located in `tests/unit/`.

### Integration Tests

```bash
npm run test:integration
```

Integration tests verify component interactions.

### E2E Tests

```bash
# Run E2E tests
npm run test:e2e

# With UI mode
npm run test:e2e:ui

# Debug mode
npm run test:e2e:debug
```

E2E tests use **Playwright** and test real browser interactions.

### Writing Tests

```typescript
// tests/unit/detection/keyword-matcher.test.ts
import { describe, it, expect } from 'vitest';
import { KeywordMatcher } from '@/detection/keyword-matcher';

describe('KeywordMatcher', () => {
  it('should detect exact matches', () => {
    const matcher = new KeywordMatcher(['word1', 'word2']);
    const result = matcher.match('this contains word1');

    expect(result.detected).toBe(true);
    expect(result.matches).toContain('word1');
  });
});
```

---

## Debugging

### Background Service Worker

1. Go to `chrome://extensions`
2. Find ShudhVaani
3. Click **Inspect views: service worker**
4. DevTools opens for background script

### Content Scripts

1. Open DevTools on any page (F12)
2. Go to **Sources** tab
3. Find `content-scripts` in the file tree
4. Set breakpoints as needed

### Popup

1. Right-click the extension icon
2. Select **Inspect popup**
3. DevTools opens for popup

### Offscreen Document

1. Go to `chrome://extensions`
2. Find ShudhVaani
3. Click **Inspect views: offscreen.html**

### Logging

```typescript
// Use structured logging
import { logger } from '@/shared/utils/logger';

logger.debug('Processing audio chunk', { size: chunk.length });
logger.info('Filter activated', { category: 'profanity' });
logger.error('Model load failed', { error: err.message });
```

---

## Common Tasks

### Adding a New Language

1. Create word list directory:
   ```bash
   mkdir -p src/wordlists/new-language
   ```

2. Add word list files (see [WORDLIST_FORMAT.md](WORDLIST_FORMAT.md))

3. Register in language config:
   ```typescript
   // src/shared/constants/languages.ts
   export const SUPPORTED_LANGUAGES = {
     // ...existing
     'new-lang': {
       code: 'new-lang',
       name: 'New Language',
       nativeName: 'नई भाषा',
       script: 'Devanagari',
     },
   };
   ```

4. Add i18n strings in `public/_locales/`

### Adding a Detection Category

1. Update types:
   ```typescript
   // src/shared/types/detection.ts
   export type FilterCategory =
     | 'profanity'
     | 'casteism'
     | 'sexism'
     | 'communalism'
     | 'aggression'
     | 'new-category';  // Add here
   ```

2. Add word lists for the category

3. Update UI to show new category

### Updating Models

1. Download new model files
2. Update model loader:
   ```typescript
   // src/models/model-loader.ts
   export const MODEL_VERSIONS = {
     whisper: '1.0.0',
     indicBert: '1.0.0',  // Update version
   };
   ```

3. Update model initialization

---

## Troubleshooting

### Extension Not Loading

1. Check for errors in `chrome://extensions`
2. Verify `manifest.json` is valid
3. Check console for errors

### Build Errors

```bash
# Clear node_modules and reinstall
rm -rf node_modules
npm install

# Clear build cache
rm -rf dist
npm run build
```

### Test Failures

```bash
# Update test snapshots
npm run test -- --update

# Run specific test file
npm run test -- tests/unit/detection/keyword-matcher.test.ts
```

### Type Errors

```bash
# Check types
npx tsc --noEmit

# Generate fresh types
npm run build
```

### Memory Issues

If you encounter memory issues during build:

```bash
# Increase Node.js memory limit
NODE_OPTIONS="--max-old-space-size=4096" npm run build
```

---

## Getting Help

- 📖 [Architecture Guide](ARCHITECTURE.md)
- 📖 [API Documentation](API.md)
- 💬 [GitHub Discussions](https://github.com/shudhvaani/shudhvaani/discussions)
- 🐛 [Issue Tracker](https://github.com/shudhvaani/shudhvaani/issues)
