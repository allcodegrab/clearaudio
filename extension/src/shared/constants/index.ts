/**
 * ShudhVaani - Shared Constants
 * Central constants used across the extension
 */

import type {
  CategorySettings,
  FilterCategory,
  FilterMode,
  LanguageCode,
  LanguageConfig,
  ModelId,
  Severity,
  UserSettings,
} from '../types';

// =============================================================================
// Language Constants
// =============================================================================

/**
 * Supported languages configuration
 */
export const SUPPORTED_LANGUAGES: Record<LanguageCode, LanguageConfig> = {
  en: {
    code: 'en',
    name: 'English',
    nativeName: 'English',
    script: 'Latin',
    direction: 'ltr',
    supported: true,
  },
  hi: {
    code: 'hi',
    name: 'Hindi',
    nativeName: 'हिन्दी',
    script: 'Devanagari',
    direction: 'ltr',
    supported: true,
  },
  ta: {
    code: 'ta',
    name: 'Tamil',
    nativeName: 'தமிழ்',
    script: 'Tamil',
    direction: 'ltr',
    supported: true,
  },
  te: {
    code: 'te',
    name: 'Telugu',
    nativeName: 'తెలుగు',
    script: 'Telugu',
    direction: 'ltr',
    supported: true,
  },
  bn: {
    code: 'bn',
    name: 'Bengali',
    nativeName: 'বাংলা',
    script: 'Bengali',
    direction: 'ltr',
    supported: true,
  },
  mr: {
    code: 'mr',
    name: 'Marathi',
    nativeName: 'मराठी',
    script: 'Devanagari',
    direction: 'ltr',
    supported: true,
  },
  gu: {
    code: 'gu',
    name: 'Gujarati',
    nativeName: 'ગુજરાતી',
    script: 'Gujarati',
    direction: 'ltr',
    supported: false, // Coming soon
  },
  kn: {
    code: 'kn',
    name: 'Kannada',
    nativeName: 'ಕನ್ನಡ',
    script: 'Kannada',
    direction: 'ltr',
    supported: false, // Coming soon
  },
  ml: {
    code: 'ml',
    name: 'Malayalam',
    nativeName: 'മലയാളം',
    script: 'Malayalam',
    direction: 'ltr',
    supported: false, // Coming soon
  },
  pa: {
    code: 'pa',
    name: 'Punjabi',
    nativeName: 'ਪੰਜਾਬੀ',
    script: 'Gurmukhi',
    direction: 'ltr',
    supported: false, // Coming soon
  },
} as const;

/**
 * Default enabled languages
 */
export const DEFAULT_LANGUAGES: LanguageCode[] = ['hi', 'en'];

// =============================================================================
// Filter Constants
// =============================================================================

/**
 * All filter categories
 */
export const ALL_CATEGORIES: FilterCategory[] = [
  'profanity',
  'casteism',
  'sexism',
  'communalism',
  'aggression',
] as const;

/**
 * Default enabled categories
 */
export const DEFAULT_CATEGORIES: FilterCategory[] = [
  'profanity',
  'casteism',
  'sexism',
  'communalism',
];

/**
 * Category display names (i18n keys)
 */
export const CATEGORY_I18N_KEYS: Record<FilterCategory, string> = {
  profanity: 'categoryProfanity',
  casteism: 'categoryCasteism',
  sexism: 'categorySexism',
  communalism: 'categoryCommunalism',
  aggression: 'categoryAggression',
} as const;

/**
 * Severity levels in order
 */
export const SEVERITY_LEVELS: Severity[] = ['critical', 'high', 'medium', 'low'] as const;

/**
 * Filter mode thresholds
 */
export const FILTER_MODE_THRESHOLDS: Record<FilterMode, number> = {
  strict: 0.3,
  moderate: 0.5,
  light: 0.7,
} as const;

// =============================================================================
// Default Settings
// =============================================================================

/**
 * Default category settings
 */
export const DEFAULT_CATEGORY_SETTINGS: Record<FilterCategory, CategorySettings> = {
  profanity: { enabled: true, severity: 'medium', action: 'mute' },
  casteism: { enabled: true, severity: 'high', action: 'mute' },
  sexism: { enabled: true, severity: 'high', action: 'mute' },
  communalism: { enabled: true, severity: 'high', action: 'mute' },
  aggression: { enabled: false, severity: 'medium', action: 'duck' },
} as const;

/**
 * Default custom words settings
 */
export const DEFAULT_CUSTOM_WORDS = {
  blockedWords: [] as string[],
  allowedWords: [] as string[],
};

/**
 * Default site management settings
 */
export const DEFAULT_SITE_MANAGEMENT = {
  mode: 'all' as const,
  whitelist: [] as string[],
  blacklist: [] as string[],
};

/**
 * Default user settings
 */
export const DEFAULT_SETTINGS: UserSettings = {
  // General
  enabled: true,
  filterMode: 'moderate',
  filterAction: 'mute',

  // Languages
  enabledLanguages: DEFAULT_LANGUAGES,
  primaryLanguage: 'hi',

  // Categories
  enabledCategories: DEFAULT_CATEGORIES,
  categorySettings: DEFAULT_CATEGORY_SETTINGS,

  // Advanced
  sensitivity: 0.5,
  bufferDuration: 2000, // 2 seconds
  modelQuality: 'balanced',

  // UI
  showOverlay: true,
  overlayPosition: 'top-right',
  soundEnabled: false,

  // Custom Words
  customWords: DEFAULT_CUSTOM_WORDS,

  // Site Management
  siteManagement: DEFAULT_SITE_MANAGEMENT,

  // Onboarding
  onboardingCompleted: false,
  firstInstallDate: 0,
} as const;

// =============================================================================
// Model Constants
// =============================================================================

/**
 * Model configurations
 */
export const MODEL_CONFIG: Record<
  ModelId,
  {
    readonly name: string;
    readonly size: number; // bytes
    readonly url: string;
    readonly version: string;
  }
> = {
  'whisper-tiny': {
    name: 'Whisper Tiny',
    size: 75 * 1024 * 1024, // 75 MB
    url: 'models/whisper-tiny.bin',
    version: '1.0.0',
  },
  'whisper-base': {
    name: 'Whisper Base',
    size: 150 * 1024 * 1024, // 150 MB
    url: 'models/whisper-base.bin',
    version: '1.0.0',
  },
  'whisper-small': {
    name: 'Whisper Small',
    size: 500 * 1024 * 1024, // 500 MB
    url: 'models/whisper-small.bin',
    version: '1.0.0',
  },
  'indic-bert': {
    name: 'IndicBERT',
    size: 50 * 1024 * 1024, // 50 MB
    url: 'models/indic-bert.onnx',
    version: '1.0.0',
  },
  'tone-classifier': {
    name: 'Tone Classifier',
    size: 20 * 1024 * 1024, // 20 MB
    url: 'models/tone-classifier.onnx',
    version: '1.0.0',
  },
} as const;

/**
 * Model quality to model ID mapping
 */
export const MODEL_QUALITY_MAP = {
  fast: 'whisper-tiny',
  balanced: 'whisper-tiny',
  accurate: 'whisper-base',
} as const;

// =============================================================================
// Audio Constants
// =============================================================================

/**
 * Audio processing constants
 */
export const AUDIO_CONFIG = {
  /** Sample rate for Whisper (16kHz) */
  TARGET_SAMPLE_RATE: 16000,

  /** Audio buffer size */
  BUFFER_SIZE: 4096,

  /** Rolling buffer duration in ms */
  BUFFER_DURATION: 2000,

  /** Minimum audio duration to process */
  MIN_AUDIO_DURATION: 500,

  /** Maximum audio duration per chunk */
  MAX_AUDIO_DURATION: 30000,

  /** Beep frequency in Hz */
  BEEP_FREQUENCY: 1000,

  /** Beep duration in ms */
  BEEP_DURATION: 100,

  /** Volume duck level (0-1) */
  DUCK_LEVEL: 0.2,
} as const;

// =============================================================================
// Performance Constants
// =============================================================================

/**
 * Performance targets
 */
export const PERFORMANCE_TARGETS = {
  /** Max extension load time */
  EXTENSION_LOAD_MS: 500,

  /** Max model load time (cached) */
  MODEL_LOAD_CACHED_MS: 500,

  /** Max detection latency */
  DETECTION_LATENCY_MS: 500,

  /** Max memory usage */
  MEMORY_USAGE_MB: 500,

  /** Max CPU usage percentage */
  CPU_USAGE_PERCENT: 30,
} as const;

// =============================================================================
// Storage Keys
// =============================================================================

/**
 * Chrome storage local keys
 */
export const STORAGE_KEYS = {
  SETTINGS: 'settings',
  STATISTICS: 'statistics',
  CUSTOM_WORDS: 'customWords',
  MODEL_CACHE: 'modelCache',
  LAST_ERROR: 'lastError',
  ONBOARDING_STATE: 'onboardingState',
} as const;

/**
 * Chrome storage sync keys
 */
export const SYNC_STORAGE_KEYS = {
  ENABLED_LANGUAGES: 'enabledLanguages',
  FILTER_MODE: 'filterMode',
  ENABLED_CATEGORIES: 'enabledCategories',
  FILTER_ACTION: 'filterAction',
} as const;

// =============================================================================
// Supported Platforms
// =============================================================================

/**
 * Supported streaming platforms with URL patterns
 */
export const SUPPORTED_PLATFORMS = {
  youtube: {
    name: 'YouTube',
    patterns: ['*://www.youtube.com/*', '*://youtube.com/*'],
    supported: true,
  },
  netflix: {
    name: 'Netflix',
    patterns: ['*://www.netflix.com/*'],
    supported: true,
  },
  hotstar: {
    name: 'Disney+ Hotstar',
    patterns: ['*://www.hotstar.com/*'],
    supported: true,
  },
  primevideo: {
    name: 'Amazon Prime Video',
    patterns: ['*://www.primevideo.com/*', '*://www.amazon.com/gp/video/*'],
    supported: true,
  },
  sonyliv: {
    name: 'SonyLIV',
    patterns: ['*://www.sonyliv.com/*'],
    supported: true,
  },
  zee5: {
    name: 'ZEE5',
    patterns: ['*://www.zee5.com/*'],
    supported: true,
  },
  jiocinema: {
    name: 'JioCinema',
    patterns: ['*://www.jiocinema.com/*'],
    supported: true,
  },
} as const;

// =============================================================================
// Offscreen Document
// =============================================================================

/**
 * Offscreen document reasons
 */
export const OFFSCREEN_REASONS = {
  AUDIO_PLAYBACK: 'AUDIO_PLAYBACK',
  WORKERS: 'WORKERS',
} as const;

/**
 * Offscreen document path
 */
export const OFFSCREEN_DOCUMENT_PATH = 'src/offscreen/index.html';

// =============================================================================
// Timeouts and Intervals
// =============================================================================

/**
 * Timeout configurations
 */
export const TIMEOUTS = {
  /** Model load timeout */
  MODEL_LOAD_MS: 30000,

  /** Audio processing timeout */
  AUDIO_PROCESS_MS: 5000,

  /** Message response timeout */
  MESSAGE_RESPONSE_MS: 10000,

  /** Idle timeout before unloading models */
  IDLE_UNLOAD_MS: 5 * 60 * 1000, // 5 minutes

  /** Debounce for settings save */
  SETTINGS_SAVE_DEBOUNCE_MS: 500,
} as const;

/**
 * Interval configurations
 */
export const INTERVALS = {
  /** Statistics update interval */
  STATS_UPDATE_MS: 1000,

  /** Status check interval */
  STATUS_CHECK_MS: 5000,

  /** Keep-alive ping interval */
  KEEP_ALIVE_MS: 20000,
} as const;
