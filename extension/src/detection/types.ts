/**
 * ShudhVaani - Detection Types
 * Type definitions for the content detection system
 */

import type { FilterCategory, LanguageCode, Severity } from '@/shared/types';

// =============================================================================
// Word List Types
// =============================================================================

/**
 * Context tags for word entries
 * Helps the AI classifier understand when a word is likely offensive
 */
export type ContextTag =
  | 'standalone'   // Offensive when used alone
  | 'directed'     // Offensive when directed at someone
  | 'casual'       // Used casually, may not be offensive
  | 'reclaimed'    // Reclaimed by affected community
  | 'regional'     // Specific to certain regions
  | 'generational' // Usage varies by age group
  | 'euphemism'    // Euphemistic form of offensive word
  | 'compound';    // Only offensive in compound phrases

/**
 * Word list file schema - matches WORDLIST_FORMAT.md
 */
export interface WordListFile {
  /** Semantic version of the word list */
  readonly version: string;
  /** ISO 639-1 language code */
  readonly language: LanguageCode;
  /** Filter category */
  readonly category: FilterCategory;
  /** Script type (for Hinglish) */
  readonly script?: 'native' | 'roman';
  /** Array of word entries */
  readonly entries: WordListEntry[];
}

/**
 * Individual word entry in a word list
 */
export interface WordListEntry {
  /** The word or phrase to detect */
  readonly word: string;
  /** Severity level */
  readonly severity: Severity;
  /** Alternative spellings and variations */
  readonly variants?: readonly string[];
  /** Context tags for classification */
  readonly context?: readonly ContextTag[];
  /** Words that sound similar but are innocent */
  readonly falsePositives?: readonly string[];
  /** Regions where this term is used */
  readonly regions?: readonly string[];
  /** Additional notes for reviewers */
  readonly notes?: string;
  /** GitHub username of contributor */
  readonly addedBy?: string;
  /** Date added (ISO format) */
  readonly addedDate?: string;
}

/**
 * Metadata file for each language directory
 */
export interface WordListMetadata {
  /** Language information */
  readonly language: {
    readonly code: LanguageCode;
    readonly name: string;
    readonly nativeName: string;
    readonly script: string;
    readonly direction: 'ltr' | 'rtl';
  };
  /** Version of the word list collection */
  readonly version: string;
  /** Last update date (ISO format) */
  readonly lastUpdated: string;
  /** List of contributors */
  readonly contributors: readonly string[];
  /** Coverage status for each category */
  readonly coverage: Partial<Record<FilterCategory, 'complete' | 'partial' | 'none'>>;
  /** Additional notes */
  readonly notes?: string;
}

// =============================================================================
// Normalized Word Types (for matching)
// =============================================================================

/**
 * Normalized word entry for fast matching
 */
export interface NormalizedWord {
  /** Original word */
  readonly original: string;
  /** Normalized form (lowercase, trimmed) */
  readonly normalized: string;
  /** Language code */
  readonly language: LanguageCode;
  /** Filter category */
  readonly category: FilterCategory;
  /** Severity level */
  readonly severity: Severity;
  /** Context tags */
  readonly context: readonly ContextTag[];
  /** All variants (normalized) */
  readonly variants: readonly string[];
  /** False positive words to ignore */
  readonly falsePositives: readonly string[];
}

/**
 * Compiled word list ready for matching
 */
export interface CompiledWordList {
  /** Language code */
  readonly language: LanguageCode;
  /** Total word count (including variants) */
  readonly totalWords: number;
  /** All normalized words by category */
  readonly wordsByCategory: Map<FilterCategory, NormalizedWord[]>;
  /** All words for quick lookup */
  readonly allWords: Map<string, NormalizedWord>;
  /** Compilation timestamp */
  readonly compiledAt: number;
  /** Version hash */
  readonly hash: string;
}

// =============================================================================
// Keyword Matching Types
// =============================================================================

/**
 * Match result from keyword matching
 */
export interface KeywordMatchResult {
  /** The matched word/phrase */
  readonly matchedWord: string;
  /** Original word from word list */
  readonly originalWord: string;
  /** Start position in text */
  readonly startIndex: number;
  /** End position in text */
  readonly endIndex: number;
  /** Language of the match */
  readonly language: LanguageCode;
  /** Filter category */
  readonly category: FilterCategory;
  /** Severity level */
  readonly severity: Severity;
  /** Context tags */
  readonly context: readonly ContextTag[];
  /** Match confidence (0-1) */
  readonly confidence: number;
  /** Whether this is a variant match */
  readonly isVariant: boolean;
}

/**
 * Keyword matcher configuration
 */
export interface KeywordMatcherConfig {
  /** Enable fuzzy matching */
  readonly enableFuzzy?: boolean;
  /** Fuzzy match threshold (0-1) */
  readonly fuzzyThreshold?: number;
  /** Languages to match */
  readonly languages?: readonly LanguageCode[];
  /** Categories to match */
  readonly categories?: readonly FilterCategory[];
  /** Minimum severity to match */
  readonly minSeverity?: Severity;
  /** Maximum matches to return */
  readonly maxMatches?: number;
}

// =============================================================================
// Trie/Aho-Corasick Types
// =============================================================================

/**
 * Trie node for efficient string matching
 */
export interface TrieNode {
  /** Child nodes by character */
  children: Map<string, TrieNode>;
  /** Is this a complete word? */
  isEndOfWord: boolean;
  /** Word data if this is end of word */
  wordData: NormalizedWord | null;
  /** Failure link for Aho-Corasick */
  failureLink: TrieNode | null;
  /** Output link for Aho-Corasick */
  outputLink: TrieNode | null;
}

// =============================================================================
// Validation Types
// =============================================================================

/**
 * Validation error for word list entries
 */
export interface ValidationError {
  /** Type of error */
  type: 'missing_field' | 'invalid_value' | 'duplicate' | 'schema_error';
  /** Field that caused the error */
  field: string;
  /** Error message */
  message: string;
  /** Entry index (if applicable) */
  entryIndex?: number;
  /** The problematic value */
  value?: unknown;
}

/**
 * Validation result for a word list file
 */
export interface ValidationResult {
  /** Is the word list valid? */
  valid: boolean;
  /** List of errors (if any) */
  errors: ValidationError[];
  /** Warnings (non-blocking issues) */
  warnings: ValidationError[];
  /** Statistics about the word list */
  stats?: {
    totalEntries: number;
    totalVariants: number;
    bySeverity: Record<Severity, number>;
  };
}
