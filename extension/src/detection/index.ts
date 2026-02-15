/**
 * ShudhVaani - Detection Module
 * Content detection system for filtering offensive audio content
 *
 * @module detection
 */

// Types
export type {
  ContextTag,
  WordListFile,
  WordListEntry,
  WordListMetadata,
  NormalizedWord,
  CompiledWordList,
  KeywordMatchResult,
  KeywordMatcherConfig,
  TrieNode,
  ValidationError,
  ValidationResult,
} from './types';

// Validation
export { validateWordList, WordListValidator } from './wordlist-validator';

// Word List Loading
export { normalizeWord, WordListLoader, wordListLoader } from './wordlist-loader';

// Keyword Matching (Aho-Corasick)
export { KeywordMatcher, createKeywordMatcher } from './keyword-matcher';

// Context Classification (AI-powered)
export {
  ContextClassifier,
  createContextClassifier,
  contextClassifier,
  CLASSIFIER_MODELS,
  DEFAULT_CLASSIFIER_MODEL,
} from './context-classifier';
export type {
  ClassifierModelId,
  ClassifierModelConfig,
  ContextClassificationResult,
  ClassificationLabel,
  ContextClassifierConfig,
  ClassifierLoadingProgress,
  ClassifierProgressCallback,
} from './context-classifier';

// Tone Analysis (Audio-based aggression detection)
export { ToneAnalyzer, createToneAnalyzer, toneAnalyzer } from './tone-analyzer';
export type {
  AudioFeatures,
  ToneAnalysisResult,
  EmotionCategory,
  ToneAnalyzerConfig,
} from './tone-analyzer';
