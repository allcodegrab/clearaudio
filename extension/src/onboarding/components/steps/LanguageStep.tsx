/**
 * ClearAudio - Language Selection Step
 * Select languages to monitor
 */

import type { LanguageCode } from '@/shared/types';
import { SUPPORTED_LANGUAGES } from '@/shared/constants';

interface LanguageStepProps {
  selectedLanguages: LanguageCode[];
  onToggle: (code: LanguageCode) => void;
  onNext: () => void;
  onBack: () => void;
}

/**
 * Check icon SVG
 */
function CheckIcon(): JSX.Element {
  return (
    <svg
      class="language-option__check"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z"
        fill="currentColor"
      />
    </svg>
  );
}

/**
 * Language Selection Step Component
 */
export function LanguageStep({
  selectedLanguages,
  onToggle,
  onNext,
  onBack,
}: LanguageStepProps): JSX.Element {
  const languages = Object.entries(SUPPORTED_LANGUAGES) as [
    LanguageCode,
    (typeof SUPPORTED_LANGUAGES)[LanguageCode],
  ][];

  /**
   * Handle keyboard navigation
   */
  const handleKeyDown = (e: KeyboardEvent, code: LanguageCode): void => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onToggle(code);
    }
  };

  return (
    <div class="step-container">
      <h2 class="step__title">Select Your Languages</h2>

      <p class="step__description">
        Choose the languages you want ClearAudio to monitor. You can select multiple languages.
        Your browser language has been pre-selected.
      </p>

      <div
        class="language-grid"
        role="group"
        aria-labelledby="language-group-label"
      >
        <span id="language-group-label" class="sr-only">
          Available languages. Press space or enter to toggle selection.
        </span>

        {languages.map(([code, config]) => {
          const isSelected = selectedLanguages.includes(code);

          return (
            <button
              key={code}
              type="button"
              role="checkbox"
              aria-checked={isSelected}
              class={`language-option ${isSelected ? 'language-option--selected' : ''}`}
              onClick={() => onToggle(code)}
              onKeyDown={(e) => handleKeyDown(e, code)}
            >
              <span class="language-option__native" lang={code}>
                {config.nativeName}
              </span>
              <span class="language-option__name">{config.name}</span>
              <CheckIcon />
            </button>
          );
        })}
      </div>

      <p
        class="step__description"
        style={{ fontSize: '14px', color: '#6b7280' }}
      >
        Selected: {selectedLanguages.length}{' '}
        {selectedLanguages.length === 1 ? 'language' : 'languages'}
      </p>

      <div class="navigation">
        <button
          type="button"
          class="btn btn--ghost"
          onClick={onBack}
          aria-label="Go back to welcome screen"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"
              fill="currentColor"
            />
          </svg>
          Back
        </button>

        <button
          type="button"
          class={`btn btn--primary ${selectedLanguages.length === 0 ? 'btn--disabled' : ''}`}
          onClick={onNext}
          disabled={selectedLanguages.length === 0}
          aria-label="Continue to category selection"
        >
          Continue
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8-8-8z"
              fill="currentColor"
            />
          </svg>
        </button>
      </div>
    </div>
  );
}
