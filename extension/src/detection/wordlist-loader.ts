/**
 * ShudhVaani - Word List Loader
 * Loads, normalizes, and compiles word lists for fast matching
 */

import type { FilterCategory, LanguageCode } from '@/shared/types';
import { database, type WordEntry, type WordListStoreEntry } from '@/shared/utils/database';
import { logger } from '@/shared/utils/logger';
import type {
  CompiledWordList,
  NormalizedWord,
  WordListFile,
} from './types';
import { validateWordList } from './wordlist-validator';

const log = logger.child('WordListLoader');

// =============================================================================
// Constants
// =============================================================================

/**
 * Word list file paths by language
 * These are bundled with the extension
 */
const BUNDLED_WORDLIST_PATHS: Record<LanguageCode, Record<string, string>> = {
  en: {
    profanity: '/wordlists/english/profanity.json',
  },
  hi: {
    profanity: '/wordlists/hindi/profanity.json',
    casteism: '/wordlists/hindi/casteism.json',
    sexism: '/wordlists/hindi/sexism.json',
    hinglish: '/wordlists/hindi/hinglish.json',
  },
  ta: {
    profanity: '/wordlists/tamil/profanity.json',
  },
  te: {
    profanity: '/wordlists/telugu/profanity.json',
  },
  bn: {
    profanity: '/wordlists/bengali/profanity.json',
  },
  mr: {
    profanity: '/wordlists/marathi/profanity.json',
  },
  gu: {},
  kn: {},
  ml: {},
  pa: {},
};

// =============================================================================
// Word Normalizer
// =============================================================================

/**
 * Normalize a word for matching
 * Handles Unicode normalization, case folding, and whitespace
 */
export function normalizeWord(word: string): string {
  return word
    .normalize('NFC') // Unicode normalization
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' '); // Collapse multiple spaces
}

/**
 * Generate hash for word list integrity checking
 */
function generateHash(words: NormalizedWord[]): string {
  const content = words
    .map((w) => `${w.normalized}:${w.severity}:${w.category}`)
    .sort()
    .join('|');

  // Simple hash function
  let hash = 0;
  for (let i = 0; i < content.length; i++) {
    const char = content.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return Math.abs(hash).toString(16).padStart(8, '0');
}

// =============================================================================
// Word List Loader Class
// =============================================================================

/**
 * Word List Loader
 * Loads word lists from bundled files or IndexedDB
 */
export class WordListLoader {
  private compiledLists = new Map<LanguageCode, CompiledWordList>();
  private isInitialized = false;
  private initPromise: Promise<void> | null = null;

  /**
   * Initialize the word list loader
   * Loads all bundled word lists and compiles them for matching
   */
  async initialize(languages?: LanguageCode[]): Promise<void> {
    if (this.initPromise) {
      return this.initPromise;
    }

    if (this.isInitialized) {
      return;
    }

    this.initPromise = this.doInitialize(languages);

    try {
      await this.initPromise;
    } finally {
      this.initPromise = null;
    }
  }

  private async doInitialize(languages?: LanguageCode[]): Promise<void> {
    log.info('Initializing word list loader', { languages });

    // Ensure database is ready
    await database.initialize();

    // Load word lists for each language
    const targetLanguages = languages ?? (['en', 'hi'] as LanguageCode[]);

    for (const lang of targetLanguages) {
      try {
        await this.loadLanguageWordLists(lang);
      } catch (error) {
        log.error('Failed to load word lists for language', {
          language: lang,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    this.isInitialized = true;
    log.info('Word list loader initialized', {
      languages: targetLanguages,
      totalLists: this.compiledLists.size,
    });
  }

  /**
   * Load all word lists for a language
   */
  async loadLanguageWordLists(language: LanguageCode): Promise<void> {
    const paths = BUNDLED_WORDLIST_PATHS[language];
    if (!paths || Object.keys(paths).length === 0) {
      log.debug('No bundled word lists for language', { language });
      return;
    }

    const allWords: NormalizedWord[] = [];
    const wordsByCategory = new Map<FilterCategory, NormalizedWord[]>();

    for (const [, path] of Object.entries(paths)) {
      try {
        const wordListFile = await this.loadWordListFile(path);
        if (!wordListFile) {continue;}

        const normalized = this.normalizeWordList(wordListFile);
        allWords.push(...normalized);

        // Group by category
        const category = wordListFile.category;
        const existing = wordsByCategory.get(category) ?? [];
        wordsByCategory.set(category, [...existing, ...normalized]);

        // Store in database for persistence
        await this.storeInDatabase(wordListFile, language);
      } catch (error) {
        log.warn('Failed to load word list', {
          language,
          path,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    // Compile the word list
    if (allWords.length > 0) {
      const compiled = this.compileWordList(language, allWords, wordsByCategory);
      this.compiledLists.set(language, compiled);

      log.info('Compiled word list for language', {
        language,
        totalWords: compiled.totalWords,
        categories: Array.from(wordsByCategory.keys()),
      });
    }
  }

  /**
   * Load a word list file
   */
  private async loadWordListFile(path: string): Promise<WordListFile | null> {
    try {
      // In extension context, use chrome.runtime.getURL
      const url = typeof chrome !== 'undefined' && chrome.runtime
        ? chrome.runtime.getURL(path)
        : path;

      const response = await fetch(url);
      if (!response.ok) {
        log.debug('Word list file not found', { path });
        return null;
      }

      const data = await response.json();

      // Validate the word list
      const validation = validateWordList(data);
      if (!validation.valid) {
        log.error('Invalid word list file', {
          path,
          errors: validation.errors,
        });
        return null;
      }

      return data as WordListFile;
    } catch (error) {
      log.error('Error loading word list file', {
        path,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      return null;
    }
  }

  /**
   * Normalize a word list file into NormalizedWord entries
   */
  private normalizeWordList(wordList: WordListFile): NormalizedWord[] {
    return wordList.entries.map((entry) => ({
      original: entry.word,
      normalized: normalizeWord(entry.word),
      language: wordList.language,
      category: wordList.category,
      severity: entry.severity,
      context: entry.context ?? [],
      variants: (entry.variants ?? []).map(normalizeWord),
      falsePositives: (entry.falsePositives ?? []).map(normalizeWord),
    }));
  }

  /**
   * Compile word list for fast matching
   */
  private compileWordList(
    language: LanguageCode,
    allWords: NormalizedWord[],
    wordsByCategory: Map<FilterCategory, NormalizedWord[]>
  ): CompiledWordList {
    // Build lookup map including variants
    const allWordsMap = new Map<string, NormalizedWord>();

    for (const word of allWords) {
      // Add main word
      allWordsMap.set(word.normalized, word);

      // Add variants
      for (const variant of word.variants) {
        if (!allWordsMap.has(variant)) {
          allWordsMap.set(variant, word);
        }
      }
    }

    // Count total words including variants
    const totalWords = allWordsMap.size;

    return {
      language,
      totalWords,
      wordsByCategory,
      allWords: allWordsMap,
      compiledAt: Date.now(),
      hash: generateHash(allWords),
    };
  }

  /**
   * Store word list in IndexedDB for persistence
   */
  private async storeInDatabase(
    wordList: WordListFile,
    language: LanguageCode
  ): Promise<void> {
    const id = `${language}-${wordList.category}-v${wordList.version}`;

    const words: WordEntry[] = wordList.entries.map((entry) => {
      const wordEntry: WordEntry = {
        word: entry.word,
        normalized: normalizeWord(entry.word),
        severity: entry.severity,
      };
      if (entry.variants && entry.variants.length > 0) {
        wordEntry.variants = [...entry.variants];
      }
      if (entry.context && entry.context.length > 0) {
        wordEntry.contextHints = [...entry.context] as string[];
      }
      return wordEntry;
    });

    const storeEntry: WordListStoreEntry = {
      id,
      language,
      category: wordList.category,
      version: wordList.version,
      words,
      updatedAt: Date.now(),
      source: 'bundled',
      wordCount: words.length,
      hash: generateHash(this.normalizeWordList(wordList)),
    };

    await database.saveWordList(storeEntry);
  }

  // ===========================================================================
  // Query Methods
  // ===========================================================================

  /**
   * Get compiled word list for a language
   */
  getCompiledWordList(language: LanguageCode): CompiledWordList | undefined {
    return this.compiledLists.get(language);
  }

  /**
   * Check if a word exists in any loaded word list
   */
  lookupWord(word: string, language?: LanguageCode): NormalizedWord | undefined {
    const normalized = normalizeWord(word);

    if (language) {
      const compiled = this.compiledLists.get(language);
      return compiled?.allWords.get(normalized);
    }

    // Search all languages
    for (const compiled of this.compiledLists.values()) {
      const found = compiled.allWords.get(normalized);
      if (found) {return found;}
    }

    return undefined;
  }

  /**
   * Get all words for a specific category
   */
  getWordsByCategory(
    language: LanguageCode,
    category: FilterCategory
  ): NormalizedWord[] {
    const compiled = this.compiledLists.get(language);
    return compiled?.wordsByCategory.get(category) ?? [];
  }

  /**
   * Get all loaded languages
   */
  getLoadedLanguages(): LanguageCode[] {
    return Array.from(this.compiledLists.keys());
  }

  /**
   * Get statistics about loaded word lists
   */
  getStatistics(): {
    totalLanguages: number;
    totalWords: number;
    byLanguage: Record<LanguageCode, number>;
  } {
    const stats = {
      totalLanguages: this.compiledLists.size,
      totalWords: 0,
      byLanguage: {} as Record<LanguageCode, number>,
    };

    for (const [lang, compiled] of this.compiledLists) {
      stats.totalWords += compiled.totalWords;
      stats.byLanguage[lang] = compiled.totalWords;
    }

    return stats;
  }

  /**
   * Check if loader is ready
   */
  isReady(): boolean {
    return this.isInitialized;
  }

  /**
   * Reload word lists
   */
  async reload(languages?: LanguageCode[]): Promise<void> {
    this.compiledLists.clear();
    this.isInitialized = false;
    await this.initialize(languages);
  }
}

// =============================================================================
// Singleton Instance
// =============================================================================

/**
 * Singleton word list loader instance
 */
export const wordListLoader = new WordListLoader();
