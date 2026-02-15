# ShudhVaani (शुद्ध वाणी) - Research & Planning

> **Project:** Privacy-First Audio Content Filter for Indian Families
> **Codename:** ShudhVaani (Pure Voice)
> **Status:** Planning Phase

---

## 📁 Folder Contents

| File | Description |
|------|-------------|
| [ENTERPRISE_IMPLEMENTATION_PLAN.md](./ENTERPRISE_IMPLEMENTATION_PLAN.md) | Complete implementation blueprint with all phases, tasks, and technical specifications |
| [IMPLEMENTATION_CHECKLIST.md](./IMPLEMENTATION_CHECKLIST.md) | Quick reference checklist for tracking progress |
| [QUICK_START.md](./QUICK_START.md) | Getting started guide for developers |

---

## 🎯 Project Summary

### Problem
Indian families increasingly consume digital content together, but modern content often contains:
- Abusive language
- Casteist slurs
- Sexist remarks
- Aggressive tones

Current solutions are English-only, cloud-dependent, and expensive.

### Solution
**ShudhVaani** is a free, open-source, privacy-first browser extension that:
- Runs **100% offline** (no data leaves device)
- Supports **10+ Indian languages** (Hindi, Tamil, Telugu, Bengali, Marathi, etc.)
- Uses **AI-powered context detection** (not just keywords)
- Detects **aggressive tone** through audio analysis
- Addresses **India-specific harms** (casteism, communalism, sexism)

---

## 🏗️ Architecture Overview

```
Browser Tab Audio
       ↓
┌──────────────────────────────────────────┐
│  Layer 1: Speech Recognition (Whisper)   │
│  Layer 2: Keyword Detection (Trie/AC)    │
│  Layer 3: Context Classification (BERT)  │
│  Layer 4: Tone Analysis (Audio Features) │
│  Layer 5: Positive Reinforcement         │
└──────────────────────────────────────────┘
       ↓
   Filter Action (Mute/Beep/Duck)
```

---

## 📊 Implementation Phases

| Phase | Name | Duration | Status |
|-------|------|----------|--------|
| 0 | Foundation & Setup | 1-2 weeks | ⬜ Not Started |
| 1 | Core Infrastructure | 2-3 weeks | ⬜ Not Started |
| 2 | Speech Recognition | 3-4 weeks | ⬜ Not Started |
| 3 | Content Detection | 3-4 weeks | ⬜ Not Started |
| 4 | Audio Processing | 2-3 weeks | ⬜ Not Started |
| 5 | AI/ML Enhancement | 3-4 weeks | ⬜ Not Started |
| 6 | User Interface | 2-3 weeks | ⬜ Not Started |
| 7 | Testing & QA | 2-3 weeks | ⬜ Not Started |
| 8 | Deployment | 2-3 weeks | ⬜ Not Started |
| 9 | Post-Launch | Ongoing | ⬜ Not Started |

**Total Estimated Duration:** 20-28 weeks

---

## 🛠️ Technology Stack

| Component | Technology |
|-----------|------------|
| Extension | Chrome Manifest V3 |
| Build | Vite + TypeScript |
| Speech Recognition | Whisper.cpp (WASM) |
| ML Inference | Transformers.js + ONNX |
| Audio Processing | Web Audio API |
| UI | Preact |
| Testing | Vitest + Playwright |

---

## 🌟 Unique Features

1. **First Indian Language Audio Filter** - Hindi, Tamil, Telugu, Bengali, Marathi
2. **Caste Slur Detection** - First tool to address caste-based abuse
3. **Tone/Aggression Detection** - Not just words, but how they're said
4. **100% Offline** - Complete privacy, no cloud dependency
5. **Free & Open Source** - Accessible to all

---

## 📚 Key Research Sources

- [Whisper.cpp WASM](https://github.com/ggml-org/whisper.cpp)
- [Transformers.js](https://huggingface.co/docs/transformers.js)
- [AI4Bharat IndicBERT](https://github.com/AI4Bharat/indic-bert)
- [Hindi Abusive MuRIL](https://huggingface.co/Hate-speech-CNERG/hindi-abusive-MuRIL)
- [Chrome Extension MV3](https://developer.chrome.com/docs/extensions/develop/migrate/what-is-mv3)

---

## 🚀 Next Steps

1. **Review** the [ENTERPRISE_IMPLEMENTATION_PLAN.md](./ENTERPRISE_IMPLEMENTATION_PLAN.md)
2. **Start tracking** with [IMPLEMENTATION_CHECKLIST.md](./IMPLEMENTATION_CHECKLIST.md)
3. **Begin Phase 0** - Repository & Project Setup

---

*Created: February 2026*
