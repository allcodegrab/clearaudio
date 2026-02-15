# ShudhVaani Privacy Policy

**Last Updated:** February 2026
**Effective Date:** February 2026

## Overview

ShudhVaani ("we", "our", or "the extension") is committed to protecting your privacy. This Privacy Policy explains how we handle information when you use our browser extension.

**Key Privacy Principle:** ShudhVaani operates entirely offline and does not collect, transmit, or store any personal data on external servers.

---

## 1. Information We DO NOT Collect

ShudhVaani is designed with privacy as a core principle. We **do not** collect:

- **Audio or video content** from any website you visit
- **Transcriptions** of spoken content
- **Browsing history** or URLs you visit
- **Personal information** such as name, email, or contact details
- **Usage analytics** or telemetry data
- **Device identifiers** or fingerprinting data
- **Location data**
- **Any data transmitted to external servers**

---

## 2. How the Extension Works

### 2.1 Local Processing Only

All content filtering and detection happens **entirely on your device**:

1. **Audio Analysis**: Audio from media players is processed locally using on-device machine learning models
2. **Speech Recognition**: If enabled, speech-to-text processing occurs locally using offline models
3. **Content Detection**: All content filtering uses locally stored word lists and models
4. **Audio Filtering**: Muting, beeping, or volume ducking happens directly in your browser

**No audio, text, or any processed data ever leaves your device.**

### 2.2 Data Stored Locally

The extension stores the following data **only on your device** using browser storage APIs:

| Data Type | Purpose | Storage Location |
|-----------|---------|------------------|
| User Preferences | Remember your filter settings | Chrome Storage (local) |
| Filter Statistics | Show filtering activity counts | Chrome Storage (local) |
| Custom Word Lists | Store your custom filter words | IndexedDB (local) |
| ML Models | Enable offline content detection | IndexedDB (local) |

This data:
- **Never leaves your device**
- **Is not synced to any cloud service** (unless you enable Chrome Sync for settings)
- **Can be deleted at any time** through extension settings or browser data clearing

---

## 3. Permissions Explained

ShudhVaani requests the following browser permissions:

| Permission | Why We Need It | What We Do With It |
|------------|----------------|-------------------|
| `activeTab` | Access current tab's media | Process audio locally for filtering |
| `storage` | Save your preferences | Store settings on your device only |
| `tabs` | Manage extension state | Track which tabs have filtering active |
| `offscreen` | Process audio in background | Enable real-time audio processing |
| `host_permissions` | Access media on websites | Inject content script for media detection |

**We use the minimum permissions necessary for functionality.**

---

## 4. Third-Party Services

### 4.1 No External Services

ShudhVaani does not use:
- Cloud APIs for speech recognition
- External servers for content analysis
- Analytics or tracking services
- Advertising networks
- Any third-party data processors

### 4.2 Machine Learning Models

The ML models used by ShudhVaani are:
- **Downloaded once** during installation (or on first use)
- **Stored locally** on your device
- **Run entirely offline** after download
- Based on open-source models (Whisper for speech recognition)

---

## 5. Data Security

### 5.1 Local Storage Security

- All data is stored using browser-native storage APIs
- Data is isolated to the extension and cannot be accessed by websites
- Data is protected by your browser's security model
- Clearing browser data removes all extension data

### 5.2 No Network Transmission

- The extension does not make any network requests after initial model download
- No data is ever transmitted to our servers or any third party
- You can verify this by monitoring network activity in browser developer tools

---

## 6. Children's Privacy

ShudhVaani does not knowingly collect any personal information from anyone, including children under 13 years of age. Since no personal data is collected, COPPA compliance is inherently maintained.

---

## 7. Your Rights

You have the right to:

### 7.1 Access Your Data
- View all stored settings in the extension's options page
- View statistics in the extension popup

### 7.2 Delete Your Data
- Use "Reset to Defaults" in settings to clear preferences
- Use "Clear Statistics" to reset filtering counts
- Clear browser data to remove all extension data

### 7.3 Export Your Data
- Settings can be viewed in browser developer tools (chrome.storage)
- No personal data exists to export

### 7.4 Opt-Out
- Disable the extension at any time
- Uninstall to remove all extension data

---

## 8. Changes to This Policy

We may update this Privacy Policy occasionally. Changes will be:
- Posted on this page with updated date
- Noted in extension update release notes

Since we don't collect personal data, policy changes do not affect any stored information about you.

---

## 9. Open Source Transparency

ShudhVaani is **open source** software. You can:
- Review our code on GitHub
- Verify our privacy claims by examining the source
- Build the extension yourself from source

Repository: [github.com/shudhvaani/shudhvaani](https://github.com/shudhvaani/shudhvaani)

---

## 10. Contact Information

For questions about this Privacy Policy or the extension:

- **GitHub Issues**: [github.com/shudhvaani/shudhvaani/issues](https://github.com/shudhvaani/shudhvaani/issues)
- **Email**: privacy@shudhvaani.org

---

## 11. Summary

| Question | Answer |
|----------|--------|
| Do you collect personal data? | **No** |
| Do you track users? | **No** |
| Do you share data with third parties? | **No** |
| Does data leave my device? | **No** |
| Can I delete all my data? | **Yes** |
| Is the code open source? | **Yes** |

---

**ShudhVaani is built on the principle that content filtering should not require sacrificing privacy.**
