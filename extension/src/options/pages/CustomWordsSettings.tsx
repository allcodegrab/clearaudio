/**
 * ShudhVaani - Custom Words Settings Page
 *
 * Allows users to manage custom blocked and allowed words.
 * - Blocked words: Additional words to filter (user-specific needs)
 * - Allowed words: Override built-in detection (false positive handling)
 */

import { useState } from 'preact/hooks';
import type { CustomWordsSettings as CustomWordsConfig, UserSettings } from '@/shared/types';

interface CustomWordsSettingsProps {
  settings: UserSettings;
  onSave: (updates: Partial<UserSettings>) => Promise<void>;
  isSaving: boolean;
}

/**
 * Word list editor component
 */
function WordListEditor({
  title,
  description,
  words,
  onAdd,
  onRemove,
  placeholder,
  isSaving,
}: {
  title: string;
  description: string;
  words: readonly string[];
  onAdd: (word: string) => void;
  onRemove: (word: string) => void;
  placeholder: string;
  isSaving: boolean;
}): JSX.Element {
  const [newWord, setNewWord] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleAdd = (): void => {
    const trimmedWord = newWord.trim().toLowerCase();

    if (!trimmedWord) {
      setError('Please enter a word');
      return;
    }

    if (trimmedWord.length < 2) {
      setError('Word must be at least 2 characters');
      return;
    }

    if (trimmedWord.length > 50) {
      setError('Word must be less than 50 characters');
      return;
    }

    if (words.includes(trimmedWord)) {
      setError('Word already exists');
      return;
    }

    onAdd(trimmedWord);
    setNewWord('');
    setError(null);
  };

  const handleKeyPress = (e: KeyboardEvent): void => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAdd();
    }
  };

  return (
    <div class="settings-card">
      <h2 class="settings-card__title">{title}</h2>
      <p class="settings-card__description">{description}</p>

      <div class="word-input-row">
        <input
          type="text"
          class={`input ${error ? 'input--error' : ''}`}
          value={newWord}
          onInput={(e) => {
            setNewWord((e.target as HTMLInputElement).value);
            setError(null);
          }}
          onKeyPress={handleKeyPress}
          placeholder={placeholder}
          disabled={isSaving}
          maxLength={50}
        />
        <button
          type="button"
          class="button button--primary"
          onClick={handleAdd}
          disabled={isSaving || !newWord.trim()}
        >
          Add
        </button>
      </div>

      {error && <div class="input-error">{error}</div>}

      {words.length === 0 ? (
        <div class="empty-list">No words added yet</div>
      ) : (
        <div class="word-list">
          {words.map((word) => (
            <div key={word} class="word-tag">
              <span class="word-tag__text">{word}</span>
              <button
                type="button"
                class="word-tag__remove"
                onClick={() => onRemove(word)}
                disabled={isSaving}
                aria-label={`Remove ${word}`}
              >
                <svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16">
                  <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
                </svg>
              </button>
            </div>
          ))}
        </div>
      )}

      {words.length > 0 && (
        <div class="word-count">
          {words.length} word{words.length !== 1 ? 's' : ''}
        </div>
      )}
    </div>
  );
}

/**
 * Custom Words Settings Component
 */
export function CustomWordsSettings({ settings, onSave, isSaving }: CustomWordsSettingsProps): JSX.Element {
  const { customWords } = settings;

  const updateCustomWords = async (updates: Partial<CustomWordsConfig>): Promise<void> => {
    await onSave({
      customWords: {
        ...customWords,
        ...updates,
      },
    });
  };

  const addBlockedWord = (word: string): void => {
    // Also remove from allowed list if present (can't be both)
    const newAllowed = customWords.allowedWords.filter((w) => w !== word);
    void updateCustomWords({
      blockedWords: [...customWords.blockedWords, word],
      allowedWords: newAllowed,
    });
  };

  const removeBlockedWord = (word: string): void => {
    void updateCustomWords({
      blockedWords: customWords.blockedWords.filter((w) => w !== word),
    });
  };

  const addAllowedWord = (word: string): void => {
    // Also remove from blocked list if present (can't be both)
    const newBlocked = customWords.blockedWords.filter((w) => w !== word);
    void updateCustomWords({
      allowedWords: [...customWords.allowedWords, word],
      blockedWords: newBlocked,
    });
  };

  const removeAllowedWord = (word: string): void => {
    void updateCustomWords({
      allowedWords: customWords.allowedWords.filter((w) => w !== word),
    });
  };

  const clearAllBlockedWords = async (): Promise<void> => {
    if (confirm('Are you sure you want to remove all blocked words?')) {
      await updateCustomWords({ blockedWords: [] });
    }
  };

  const clearAllAllowedWords = async (): Promise<void> => {
    if (confirm('Are you sure you want to remove all allowed words?')) {
      await updateCustomWords({ allowedWords: [] });
    }
  };

  return (
    <div>
      <header class="page-header">
        <h1 class="page-header__title">Custom Words</h1>
        <p class="page-header__description">
          Add your own words to block or allow. Custom blocked words will be filtered in addition
          to the built-in detection. Allowed words will never be filtered.
        </p>
      </header>

      <WordListEditor
        title="Blocked Words"
        description="Words you want to always filter, even if not in our detection system"
        words={customWords.blockedWords}
        onAdd={addBlockedWord}
        onRemove={removeBlockedWord}
        placeholder="Enter word to block..."
        isSaving={isSaving}
      />

      {customWords.blockedWords.length > 0 && (
        <div class="action-row">
          <button
            type="button"
            class="button button--text button--danger"
            onClick={clearAllBlockedWords}
            disabled={isSaving}
          >
            Clear all blocked words
          </button>
        </div>
      )}

      <WordListEditor
        title="Allowed Words"
        description="Words that should never be filtered (override false positives)"
        words={customWords.allowedWords}
        onAdd={addAllowedWord}
        onRemove={removeAllowedWord}
        placeholder="Enter word to allow..."
        isSaving={isSaving}
      />

      {customWords.allowedWords.length > 0 && (
        <div class="action-row">
          <button
            type="button"
            class="button button--text button--danger"
            onClick={clearAllAllowedWords}
            disabled={isSaving}
          >
            Clear all allowed words
          </button>
        </div>
      )}

      <div class="settings-card settings-card--info">
        <h3 class="settings-card__subtitle">How custom words work</h3>
        <ul class="info-list">
          <li>
            <strong>Blocked words:</strong> Will be filtered whenever detected in audio, regardless
            of context
          </li>
          <li>
            <strong>Allowed words:</strong> Will never be filtered, even if our system thinks they
            might be inappropriate
          </li>
          <li>Words are matched case-insensitively</li>
          <li>A word cannot be in both lists simultaneously</li>
        </ul>
      </div>
    </div>
  );
}
