# ShudhVaani - Quick Start Guide

> Get started with ShudhVaani development in 30 minutes

---

## Prerequisites

Before starting, ensure you have:

- [ ] **Node.js 20+** - [Download](https://nodejs.org/)
- [ ] **Git** - [Download](https://git-scm.com/)
- [ ] **VS Code** (recommended) - [Download](https://code.visualstudio.com/)
- [ ] **Chrome Browser** - For extension testing

---

## Phase 0: Quick Setup (First 30 Minutes)

### Step 1: Create Repository

```bash
# Create project directory
mkdir shudhvaani && cd shudhvaani

# Initialize git
git init

# Initialize npm
npm init -y

# Install core dependencies
npm install -D typescript vite @types/chrome vitest
npm install -D eslint prettier husky lint-staged
npm install -D @preact/preset-vite preact

# Initialize TypeScript
npx tsc --init
```

### Step 2: Create Basic Structure

```bash
# Create folder structure
mkdir -p src/{background,content,offscreen,popup,options,shared,detection,models,wordlists}
mkdir -p public/icons tests/{unit,integration,e2e} docs scripts

# Create essential files
touch src/background/index.ts
touch src/content/index.ts
touch src/popup/{index.html,index.tsx}
touch public/manifest.json
```

### Step 3: Create Manifest

Create `public/manifest.json`:

```json
{
  "manifest_version": 3,
  "name": "ShudhVaani - Audio Content Filter",
  "version": "0.1.0",
  "description": "Privacy-first audio content filter for Indian families",
  "permissions": [
    "tabCapture",
    "activeTab",
    "storage",
    "offscreen"
  ],
  "background": {
    "service_worker": "background.js",
    "type": "module"
  },
  "action": {
    "default_popup": "popup.html",
    "default_icon": {
      "16": "icons/icon16.png",
      "48": "icons/icon48.png",
      "128": "icons/icon128.png"
    }
  },
  "content_scripts": [
    {
      "matches": ["<all_urls>"],
      "js": ["content.js"]
    }
  ]
}
```

### Step 4: Create Vite Config

Create `vite.config.ts`:

```typescript
import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { resolve } from 'path';

export default defineConfig({
  plugins: [preact()],
  build: {
    rollupOptions: {
      input: {
        popup: resolve(__dirname, 'src/popup/index.html'),
        background: resolve(__dirname, 'src/background/index.ts'),
        content: resolve(__dirname, 'src/content/index.ts'),
      },
      output: {
        entryFileNames: '[name].js',
      },
    },
    outDir: 'dist',
  },
});
```

### Step 5: Create Basic Background Script

Create `src/background/index.ts`:

```typescript
console.log('ShudhVaani background script loaded');

chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    console.log('Extension installed');
    // Initialize default settings
    chrome.storage.local.set({
      enabled: true,
      filterMode: 'moderate',
      languages: { hindi: true, english: true }
    });
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('Message received:', message);
  sendResponse({ success: true });
  return true;
});
```

### Step 6: Create Basic Popup

Create `src/popup/index.html`:

```html
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body {
      width: 300px;
      padding: 16px;
      font-family: system-ui, sans-serif;
    }
    h1 { font-size: 18px; margin: 0 0 16px; }
    .toggle {
      display: flex;
      align-items: center;
      gap: 8px;
    }
  </style>
</head>
<body>
  <h1>🛡️ ShudhVaani</h1>
  <div class="toggle">
    <input type="checkbox" id="enabled" checked>
    <label for="enabled">Enable filtering</label>
  </div>
  <p id="status">Ready</p>
  <script type="module" src="./index.tsx"></script>
</body>
</html>
```

Create `src/popup/index.tsx`:

```typescript
const checkbox = document.getElementById('enabled') as HTMLInputElement;
const status = document.getElementById('status')!;

// Load saved state
chrome.storage.local.get(['enabled'], (result) => {
  checkbox.checked = result.enabled ?? true;
});

// Save state on change
checkbox.addEventListener('change', () => {
  const enabled = checkbox.checked;
  chrome.storage.local.set({ enabled });
  status.textContent = enabled ? 'Filtering enabled' : 'Filtering disabled';
});
```

### Step 7: Build and Load Extension

```bash
# Build the extension
npm run build

# The built extension will be in dist/
# Load it in Chrome:
# 1. Open chrome://extensions
# 2. Enable "Developer mode"
# 3. Click "Load unpacked"
# 4. Select the dist/ folder
```

---

## Verification Checklist

After completing Quick Start, verify:

- [ ] Extension loads in Chrome without errors
- [ ] Popup opens when clicking extension icon
- [ ] Toggle switch works and persists
- [ ] Background script logs appear in service worker console
- [ ] No console errors

---

## Next Steps

1. **Continue with Phase 1** in [IMPLEMENTATION_CHECKLIST.md](./IMPLEMENTATION_CHECKLIST.md)
2. **Set up CI/CD** following the plan
3. **Create word lists** for Hindi/English

---

## Common Issues

### Extension won't load
- Check manifest.json syntax
- Ensure all referenced files exist
- Check Chrome console for errors

### Service worker not running
- Check background script syntax
- Look at chrome://extensions → Service Worker status

### Popup not rendering
- Check popup HTML path in manifest
- Ensure build output is correct

---

## Development Tips

1. **Use Chrome DevTools** - Right-click popup → Inspect
2. **Reload extension** - Click refresh icon in chrome://extensions
3. **Check service worker** - Click "Service Worker" link in extension details
4. **Test on YouTube** - Best site for testing audio capture

---

## Resources

- [Chrome Extension Docs](https://developer.chrome.com/docs/extensions/)
- [Vite Build Tool](https://vitejs.dev/)
- [Preact Documentation](https://preactjs.com/)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)

---

*Happy Building! 🚀*
