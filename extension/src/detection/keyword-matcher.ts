/**
 * ShudhVaani - Keyword Matcher
 * Aho-Corasick algorithm implementation for fast multi-pattern matching
 *
 * This implementation provides O(n + m + z) time complexity where:
 * - n = length of text
 * - m = total length of all patterns
 * - z = number of matches found
 */

import type { Severity } from '@/shared/types';
import { logger } from '@/shared/utils/logger';
import type {
  KeywordMatcherConfig,
  KeywordMatchResult,
  NormalizedWord,
  TrieNode,
} from './types';
import { normalizeWord } from './wordlist-loader';

const log = logger.child('KeywordMatcher');

// =============================================================================
// Constants
// =============================================================================

const DEFAULT_CONFIG: Required<KeywordMatcherConfig> = {
  enableFuzzy: false,
  fuzzyThreshold: 0.8,
  languages: [],
  categories: [],
  minSeverity: 'low',
  maxMatches: 100,
};

const SEVERITY_ORDER: Record<Severity, number> = {
  low: 1,
  medium: 2,
  high: 3,
  critical: 4,
};

// =============================================================================
// Trie Node Implementation
// =============================================================================

/**
 * Create a new Trie node
 */
function createTrieNode(): TrieNode {
  return {
    children: new Map(),
    isEndOfWord: false,
    wordData: null,
    failureLink: null,
    outputLink: null,
  };
}

// =============================================================================
// Keyword Matcher Class
// =============================================================================

/**
 * Aho-Corasick based keyword matcher
 *
 * Provides efficient multi-pattern string matching with:
 * - O(n + m + z) matching time
 * - Support for Unicode text
 * - Configurable filtering by language, category, severity
 * - Fuzzy matching option (Levenshtein distance)
 */
export class KeywordMatcher {
  private root: TrieNode;
  private isBuilt = false;
  private patternCount = 0;
  private config: Required<KeywordMatcherConfig>;

  constructor(config: KeywordMatcherConfig = {}) {
    this.root = createTrieNode();
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  // ===========================================================================
  // Pattern Building
  // ===========================================================================

  /**
   * Add a word pattern to the matcher
   */
  addPattern(word: NormalizedWord): void {
    const pattern = word.normalized;
    if (!pattern || pattern.length === 0) {return;}

    let current = this.root;

    // Insert each character into the trie
    for (const char of pattern) {
      let next = current.children.get(char);
      if (!next) {
        next = createTrieNode();
        current.children.set(char, next);
      }
      current = next;
    }

    // Mark end of word and store data
    current.isEndOfWord = true;
    current.wordData = word;
    this.patternCount++;

    // Also add variants
    for (const variant of word.variants) {
      this.addVariantPattern(variant, word);
    }

    // Invalidate build
    this.isBuilt = false;
  }

  /**
   * Add a variant pattern pointing to the original word
   */
  private addVariantPattern(variant: string, originalWord: NormalizedWord): void {
    if (!variant || variant.length === 0) {return;}

    let current = this.root;

    for (const char of variant) {
      let next = current.children.get(char);
      if (!next) {
        next = createTrieNode();
        current.children.set(char, next);
      }
      current = next;
    }

    // Only set if not already a word (original takes precedence)
    if (!current.isEndOfWord) {
      current.isEndOfWord = true;
      current.wordData = originalWord;
      this.patternCount++;
    }
  }

  /**
   * Add multiple patterns at once
   */
  addPatterns(words: NormalizedWord[]): void {
    for (const word of words) {
      this.addPattern(word);
    }
  }

  /**
   * Build failure links for Aho-Corasick algorithm
   * Must be called after adding all patterns and before matching
   */
  build(): void {
    if (this.isBuilt) {return;}

    log.debug('Building Aho-Corasick automaton', { patternCount: this.patternCount });

    // BFS to build failure links
    const queue: TrieNode[] = [];

    // Initialize failure links for depth-1 nodes to root
    for (const child of this.root.children.values()) {
      child.failureLink = this.root;
      queue.push(child);
    }

    // Process remaining nodes using BFS
    while (queue.length > 0) {
      const current = queue.shift();
      if (!current) { continue; }

      for (const [char, child] of current.children) {
        queue.push(child);

        // Find failure link
        let failure = current.failureLink;
        while (failure !== null && !failure.children.has(char)) {
          failure = failure.failureLink;
        }

        child.failureLink = failure?.children.get(char) ?? this.root;

        // Ensure we don't link to self
        if (child.failureLink === child) {
          child.failureLink = this.root;
        }

        // Build output link for overlapping patterns
        child.outputLink = child.failureLink.isEndOfWord
          ? child.failureLink
          : child.failureLink.outputLink;
      }
    }

    this.isBuilt = true;
    log.debug('Aho-Corasick automaton built successfully');
  }

  // ===========================================================================
  // Pattern Matching
  // ===========================================================================

  /**
   * Find all matches in the given text
   */
  match(text: string): KeywordMatchResult[] {
    if (!this.isBuilt) {
      this.build();
    }

    const normalizedText = normalizeWord(text);
    const matches: KeywordMatchResult[] = [];
    let current = this.root;

    for (let i = 0; i < normalizedText.length; i++) {
      const char = normalizedText[i];
      if (char === undefined) { continue; }

      // Follow failure links until we find a match or reach root
      while (current !== this.root && !current.children.has(char)) {
        current = current.failureLink ?? this.root;
      }

      current = current.children.get(char) ?? this.root;

      // Check for matches at this position
      let temp: TrieNode | null = current;
      while (temp !== null && temp !== this.root) {
        if (temp.isEndOfWord && temp.wordData) {
          const matchResult = this.createMatchResult(
            temp.wordData,
            normalizedText,
            i - temp.wordData.normalized.length + 1,
            i + 1
          );

          if (this.shouldIncludeMatch(matchResult, temp.wordData)) {
            matches.push(matchResult);

            // Check max matches limit
            if (matches.length >= this.config.maxMatches) {
              return matches;
            }
          }
        }
        temp = temp.outputLink;
      }
    }

    return matches;
  }

  /**
   * Find matches with word boundary checking
   */
  matchWordBoundary(text: string): KeywordMatchResult[] {
    const allMatches = this.match(text);
    const normalizedText = normalizeWord(text);

    // Filter to only matches at word boundaries
    return allMatches.filter((match) => {
      const beforeChar = normalizedText[match.startIndex - 1];
      const afterChar = normalizedText[match.endIndex];

      const isStartBoundary =
        match.startIndex === 0 || this.isWordBoundary(beforeChar);
      const isEndBoundary =
        match.endIndex >= normalizedText.length || this.isWordBoundary(afterChar);

      return isStartBoundary && isEndBoundary;
    });
  }

  /**
   * Check if character is a word boundary
   */
  private isWordBoundary(char: string | undefined): boolean {
    if (!char) {return true;}
    // Word boundary: whitespace, punctuation, or non-alphanumeric
    return /[\s\p{P}\p{S}]/u.test(char);
  }

  /**
   * Create a match result object
   */
  private createMatchResult(
    word: NormalizedWord,
    text: string,
    startIndex: number,
    endIndex: number
  ): KeywordMatchResult {
    const matchedWord = text.slice(startIndex, endIndex);
    const isVariant = matchedWord !== word.normalized;

    return {
      matchedWord,
      originalWord: word.original,
      startIndex,
      endIndex,
      language: word.language,
      category: word.category,
      severity: word.severity,
      context: word.context,
      confidence: isVariant ? 0.85 : 1.0,
      isVariant,
    };
  }

  /**
   * Check if a match should be included based on config and false positives
   */
  private shouldIncludeMatch(
    match: KeywordMatchResult,
    _wordData: NormalizedWord
  ): boolean {
    // Check language filter
    if (
      this.config.languages.length > 0 &&
      !this.config.languages.includes(match.language)
    ) {
      return false;
    }

    // Check category filter
    if (
      this.config.categories.length > 0 &&
      !this.config.categories.includes(match.category)
    ) {
      return false;
    }

    // Check minimum severity
    if (
      SEVERITY_ORDER[match.severity] < SEVERITY_ORDER[this.config.minSeverity]
    ) {
      return false;
    }

    // Check false positives
    // Note: We can't check context here without the full text,
    // but the isFalsePositive check would need the original text
    // For now, we rely on word boundary matching

    return true;
  }

  // ===========================================================================
  // Fuzzy Matching
  // ===========================================================================

  /**
   * Find fuzzy matches using Levenshtein distance
   * Only used when enableFuzzy is true
   */
  fuzzyMatch(text: string): KeywordMatchResult[] {
    if (!this.config.enableFuzzy) {
      return this.match(text);
    }

    const normalizedText = normalizeWord(text);
    const words = normalizedText.split(/\s+/);
    const matches: KeywordMatchResult[] = [];
    let currentPosition = 0;

    for (const word of words) {
      const fuzzyMatches = this.findFuzzyMatches(word, currentPosition);
      matches.push(...fuzzyMatches);
      currentPosition += word.length + 1; // +1 for space
    }

    return matches.slice(0, this.config.maxMatches);
  }

  /**
   * Find fuzzy matches for a single word
   */
  private findFuzzyMatches(
    inputWord: string,
    position: number
  ): KeywordMatchResult[] {
    const matches: KeywordMatchResult[] = [];

    // Collect all patterns from trie
    const patterns = this.collectPatterns(this.root, '');

    for (const [pattern, wordData] of patterns) {
      const similarity = this.calculateSimilarity(inputWord, pattern);

      if (similarity >= this.config.fuzzyThreshold) {
        const matchResult: KeywordMatchResult = {
          ...this.createMatchResult(
            wordData,
            inputWord,
            position,
            position + inputWord.length
          ),
          confidence: similarity,
        };
        matches.push(matchResult);
      }
    }

    return matches;
  }

  /**
   * Collect all patterns from the trie
   */
  private collectPatterns(
    node: TrieNode,
    prefix: string
  ): [string, NormalizedWord][] {
    const patterns: [string, NormalizedWord][] = [];

    if (node.isEndOfWord && node.wordData) {
      patterns.push([prefix, node.wordData]);
    }

    for (const [char, child] of node.children) {
      patterns.push(...this.collectPatterns(child, prefix + char));
    }

    return patterns;
  }

  /**
   * Calculate similarity between two strings using Levenshtein distance
   */
  private calculateSimilarity(a: string, b: string): number {
    if (a === b) {return 1.0;}
    if (a.length === 0 || b.length === 0) {return 0.0;}

    const distance = this.levenshteinDistance(a, b);
    const maxLength = Math.max(a.length, b.length);
    return 1 - distance / maxLength;
  }

  /**
   * Calculate Levenshtein distance between two strings
   */
  private levenshteinDistance(a: string, b: string): number {
    // Create and initialize matrix
    const matrix: number[][] = Array.from({ length: a.length + 1 }, (_, i) =>
      Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
    );

    // Fill in the rest of the matrix
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        const row = matrix[i];
        const prevRow = matrix[i - 1];
        if (row && prevRow) {
          row[j] = Math.min(
            (prevRow[j] ?? 0) + 1, // deletion
            (row[j - 1] ?? 0) + 1, // insertion
            (prevRow[j - 1] ?? 0) + cost // substitution
          );
        }
      }
    }

    return matrix[a.length]?.[b.length] ?? 0;
  }

  // ===========================================================================
  // Utility Methods
  // ===========================================================================

  /**
   * Get the number of patterns in the matcher
   */
  getPatternCount(): number {
    return this.patternCount;
  }

  /**
   * Check if the automaton is built
   */
  isBuildComplete(): boolean {
    return this.isBuilt;
  }

  /**
   * Clear all patterns
   */
  clear(): void {
    this.root = createTrieNode();
    this.isBuilt = false;
    this.patternCount = 0;
  }

  /**
   * Update configuration
   */
  updateConfig(config: Partial<KeywordMatcherConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Get current configuration
   */
  getConfig(): Required<KeywordMatcherConfig> {
    return { ...this.config };
  }

  /**
   * Check if a specific word exists in the matcher
   */
  hasPattern(word: string): boolean {
    const normalized = normalizeWord(word);
    let current = this.root;

    for (const char of normalized) {
      const next = current.children.get(char);
      if (!next) {
        return false;
      }
      current = next;
    }

    return current.isEndOfWord;
  }

  /**
   * Get word data for a specific pattern
   */
  getPatternData(word: string): NormalizedWord | null {
    const normalized = normalizeWord(word);
    let current = this.root;

    for (const char of normalized) {
      const next = current.children.get(char);
      if (!next) {
        return null;
      }
      current = next;
    }

    return current.isEndOfWord ? current.wordData : null;
  }
}

// =============================================================================
// Factory Function
// =============================================================================

/**
 * Create a new keyword matcher with optional configuration
 */
export function createKeywordMatcher(
  config?: KeywordMatcherConfig
): KeywordMatcher {
  return new KeywordMatcher(config);
}
