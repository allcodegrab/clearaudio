/**
 * ShudhVaani - Word List Validator
 * Validates word list JSON files against the schema
 */

import type { FilterCategory, LanguageCode, Severity } from '@/shared/types';
import { ALL_CATEGORIES as FILTER_CATEGORIES, SUPPORTED_LANGUAGES } from '@/shared/constants';
import type {
  ContextTag,
  ValidationError,
  ValidationResult,
} from './types';

// =============================================================================
// Constants
// =============================================================================

const VALID_SEVERITIES: readonly Severity[] = ['critical', 'high', 'medium', 'low'];

const VALID_CONTEXT_TAGS: readonly ContextTag[] = [
  'standalone',
  'directed',
  'casual',
  'reclaimed',
  'regional',
  'generational',
  'euphemism',
  'compound',
];

const VERSION_REGEX = /^\d+\.\d+\.\d+$/;

// =============================================================================
// Validator Class
// =============================================================================

/**
 * Word List Validator
 * Validates word list files and metadata against the expected schema
 */
export class WordListValidator {
  private errors: ValidationError[] = [];
  private warnings: ValidationError[] = [];

  /**
   * Validate a word list file
   */
  validateWordList(data: unknown): ValidationResult {
    this.errors = [];
    this.warnings = [];

    if (!data || typeof data !== 'object') {
      this.addError('schema_error', 'root', 'Word list must be a valid JSON object');
      return this.buildResult(undefined);
    }

    const wordList = data as Record<string, unknown>;

    // Validate required fields
    this.validateRequiredField(wordList, 'version', 'string');
    this.validateRequiredField(wordList, 'language', 'string');
    this.validateRequiredField(wordList, 'category', 'string');
    this.validateRequiredField(wordList, 'entries', 'array');

    // Validate version format
    if (typeof wordList['version'] === 'string' && !VERSION_REGEX.test(wordList['version'])) {
      this.addError('invalid_value', 'version', 'Version must be in semver format (e.g., 1.0.0)');
    }

    // Validate language code
    if (typeof wordList['language'] === 'string') {
      const langCode = wordList['language'] as LanguageCode;
      const supportedCodes = Object.keys(SUPPORTED_LANGUAGES);
      if (!supportedCodes.includes(langCode)) {
        this.addError('invalid_value', 'language', `Invalid language code: ${langCode}`);
      }
    }

    // Validate category
    if (typeof wordList['category'] === 'string') {
      const category = wordList['category'] as FilterCategory;
      if (!FILTER_CATEGORIES.includes(category)) {
        this.addError('invalid_value', 'category', `Invalid category: ${category}`);
      }
    }

    // Validate entries array
    let stats: ValidationResult['stats'] | undefined;
    if (Array.isArray(wordList['entries'])) {
      stats = this.validateEntries(wordList['entries'] as unknown[]);
    }

    // Validate optional script field
    if ('script' in wordList && wordList['script'] !== undefined) {
      if (wordList['script'] !== 'native' && wordList['script'] !== 'roman') {
        this.addError('invalid_value', 'script', 'Script must be "native" or "roman"');
      }
    }

    return this.buildResult(stats ?? undefined);
  }

  /**
   * Validate word list entries
   */
  private validateEntries(entries: unknown[]): ValidationResult['stats'] {
    const seenWords = new Set<string>();
    const stats = {
      totalEntries: entries.length,
      totalVariants: 0,
      bySeverity: {
        critical: 0,
        high: 0,
        medium: 0,
        low: 0,
      } as Record<Severity, number>,
    };

    entries.forEach((entry, index) => {
      if (!entry || typeof entry !== 'object') {
        this.addError('schema_error', `entries[${index}]`, 'Entry must be an object');
        return;
      }

      const wordEntry = entry as Record<string, unknown>;

      // Validate required fields
      if (!this.hasField(wordEntry, 'word', 'string', index)) {
        return;
      }

      if (!this.hasField(wordEntry, 'severity', 'string', index)) {
        return;
      }

      const word = wordEntry['word'] as string;
      const severity = wordEntry['severity'] as Severity;

      // Check for empty word
      if (word.trim().length === 0) {
        this.addError('invalid_value', 'word', 'Word cannot be empty', index);
        return;
      }

      // Check for duplicate words
      const normalizedWord = word.toLowerCase().trim();
      if (seenWords.has(normalizedWord)) {
        this.addWarning('duplicate', 'word', `Duplicate word: ${word}`, index);
      } else {
        seenWords.add(normalizedWord);
      }

      // Validate severity
      if (!VALID_SEVERITIES.includes(severity)) {
        this.addError(
          'invalid_value',
          'severity',
          `Invalid severity: ${severity}. Must be one of: ${VALID_SEVERITIES.join(', ')}`,
          index
        );
      } else {
        stats.bySeverity[severity]++;
      }

      // Validate variants (optional)
      if ('variants' in wordEntry && wordEntry['variants'] !== undefined) {
        if (!Array.isArray(wordEntry['variants'])) {
          this.addError('invalid_value', 'variants', 'Variants must be an array', index);
        } else {
          const variants = wordEntry['variants'] as unknown[];
          variants.forEach((v, vIndex) => {
            if (typeof v !== 'string') {
              this.addError(
                'invalid_value',
                `variants[${vIndex}]`,
                'Variant must be a string',
                index
              );
            } else if (v.trim().length === 0) {
              this.addWarning('invalid_value', `variants[${vIndex}]`, 'Empty variant', index);
            }
          });
          stats.totalVariants += variants.length;
        }
      }

      // Validate context tags (optional)
      if ('context' in wordEntry && wordEntry['context'] !== undefined) {
        if (!Array.isArray(wordEntry['context'])) {
          this.addError('invalid_value', 'context', 'Context must be an array', index);
        } else {
          const contexts = wordEntry['context'] as unknown[];
          contexts.forEach((c, cIndex) => {
            if (typeof c !== 'string' || !VALID_CONTEXT_TAGS.includes(c as ContextTag)) {
              this.addError(
                'invalid_value',
                `context[${cIndex}]`,
                `Invalid context tag: ${c}. Must be one of: ${VALID_CONTEXT_TAGS.join(', ')}`,
                index
              );
            }
          });
        }
      }

      // Validate falsePositives (optional)
      if ('falsePositives' in wordEntry && wordEntry['falsePositives'] !== undefined) {
        if (!Array.isArray(wordEntry['falsePositives'])) {
          this.addError('invalid_value', 'falsePositives', 'False positives must be an array', index);
        }
      }

      // Validate regions (optional)
      if ('regions' in wordEntry && wordEntry['regions'] !== undefined) {
        if (!Array.isArray(wordEntry['regions'])) {
          this.addError('invalid_value', 'regions', 'Regions must be an array', index);
        }
      }
    });

    return stats;
  }

  /**
   * Validate metadata file
   */
  validateMetadata(data: unknown): ValidationResult {
    this.errors = [];
    this.warnings = [];

    if (!data || typeof data !== 'object') {
      this.addError('schema_error', 'root', 'Metadata must be a valid JSON object');
      return this.buildResult(undefined);
    }

    const metadata = data as Record<string, unknown>;

    // Validate language object
    if (!('language' in metadata) || !metadata['language'] || typeof metadata['language'] !== 'object') {
      this.addError('missing_field', 'language', 'Language object is required');
    } else {
      const lang = metadata['language'] as Record<string, unknown>;
      this.validateRequiredField(lang, 'code', 'string', 'language.');
      this.validateRequiredField(lang, 'name', 'string', 'language.');
      this.validateRequiredField(lang, 'nativeName', 'string', 'language.');
      this.validateRequiredField(lang, 'script', 'string', 'language.');
      this.validateRequiredField(lang, 'direction', 'string', 'language.');

      if (lang['direction'] !== 'ltr' && lang['direction'] !== 'rtl') {
        this.addError('invalid_value', 'language.direction', 'Direction must be "ltr" or "rtl"');
      }
    }

    // Validate version
    this.validateRequiredField(metadata, 'version', 'string');
    if (typeof metadata['version'] === 'string' && !VERSION_REGEX.test(metadata['version'])) {
      this.addError('invalid_value', 'version', 'Version must be in semver format');
    }

    // Validate lastUpdated
    this.validateRequiredField(metadata, 'lastUpdated', 'string');

    // Validate contributors
    this.validateRequiredField(metadata, 'contributors', 'array');

    // Validate coverage
    if ('coverage' in metadata && metadata['coverage']) {
      const coverage = metadata['coverage'] as Record<string, unknown>;
      Object.entries(coverage).forEach(([category, status]) => {
        if (!FILTER_CATEGORIES.includes(category as FilterCategory)) {
          this.addWarning('invalid_value', `coverage.${category}`, 'Unknown category');
        }
        if (status !== 'complete' && status !== 'partial' && status !== 'none') {
          this.addError(
            'invalid_value',
            `coverage.${category}`,
            'Status must be "complete", "partial", or "none"'
          );
        }
      });
    }

    return this.buildResult(undefined);
  }

  // ===========================================================================
  // Helper Methods
  // ===========================================================================

  private validateRequiredField(
    obj: Record<string, unknown>,
    field: string,
    expectedType: 'string' | 'array' | 'object',
    prefix = ''
  ): boolean {
    const fullField = prefix + field;

    if (!(field in obj) || obj[field] === undefined || obj[field] === null) {
      this.addError('missing_field', fullField, `Required field "${fullField}" is missing`);
      return false;
    }

    const value = obj[field];
    if (expectedType === 'array') {
      if (!Array.isArray(value)) {
        this.addError('invalid_value', fullField, `Field "${fullField}" must be an array`);
        return false;
      }
    } else if (typeof value !== expectedType) {
      this.addError('invalid_value', fullField, `Field "${fullField}" must be a ${expectedType}`);
      return false;
    }

    return true;
  }

  private hasField(
    obj: Record<string, unknown>,
    field: string,
    expectedType: string,
    entryIndex: number
  ): boolean {
    if (!(field in obj) || obj[field] === undefined || obj[field] === null) {
      this.addError('missing_field', field, `Required field "${field}" is missing`, entryIndex);
      return false;
    }

    if (typeof obj[field] !== expectedType) {
      this.addError('invalid_value', field, `Field "${field}" must be a ${expectedType}`, entryIndex);
      return false;
    }

    return true;
  }

  private addError(
    type: ValidationError['type'],
    field: string,
    message: string,
    entryIndex?: number
  ): void {
    const error: ValidationError = { type, field, message };
    if (entryIndex !== undefined) {
      error.entryIndex = entryIndex;
    }
    this.errors.push(error);
  }

  private addWarning(
    type: ValidationError['type'],
    field: string,
    message: string,
    entryIndex?: number
  ): void {
    const warning: ValidationError = { type, field, message };
    if (entryIndex !== undefined) {
      warning.entryIndex = entryIndex;
    }
    this.warnings.push(warning);
  }

  private buildResult(stats: ValidationResult['stats'] | undefined): ValidationResult {
    const result: ValidationResult = {
      valid: this.errors.length === 0,
      errors: [...this.errors],
      warnings: [...this.warnings],
    };
    if (stats) {
      result.stats = stats;
    }
    return result;
  }
}

// =============================================================================
// Singleton Instance
// =============================================================================

/**
 * Singleton validator instance
 */
export const wordListValidator = new WordListValidator();

/**
 * Quick validation function
 */
export function validateWordList(data: unknown): ValidationResult {
  return wordListValidator.validateWordList(data);
}

/**
 * Quick metadata validation function
 */
export function validateMetadata(data: unknown): ValidationResult {
  return wordListValidator.validateMetadata(data);
}
