/**
 * ShudhVaani - Quick Settings Component
 * Accessible quick settings with ARIA support
 */

import { useCallback, useRef } from 'preact/hooks';
import type { FilterMode, LanguageCode } from '@/shared/types';
import { SUPPORTED_LANGUAGES } from '@/shared/constants';

interface QuickSettingsProps {
  mode: FilterMode;
  onModeChange: (mode: FilterMode) => void;
  languages: LanguageCode[];
}

const MODES: { value: FilterMode; label: string; description: string }[] = [
  { value: 'strict', label: 'Strict', description: 'Maximum filtering, blocks most content' },
  { value: 'moderate', label: 'Moderate', description: 'Balanced filtering for everyday use' },
  { value: 'light', label: 'Light', description: 'Minimal filtering, only explicit content' },
];

/**
 * Quick Settings Component with keyboard navigation
 */
export function QuickSettings({ mode, onModeChange, languages }: QuickSettingsProps): JSX.Element {
  const modeGroupRef = useRef<HTMLDivElement>(null);

  /**
   * Handle keyboard navigation in mode selector
   */
  const handleModeKeyDown = useCallback(
    (e: KeyboardEvent, currentMode: FilterMode) => {
      const currentIndex = MODES.findIndex((m) => m.value === currentMode);
      let newIndex = currentIndex;

      switch (e.key) {
        case 'ArrowRight':
        case 'ArrowDown':
          e.preventDefault();
          newIndex = (currentIndex + 1) % MODES.length;
          break;
        case 'ArrowLeft':
        case 'ArrowUp':
          e.preventDefault();
          newIndex = (currentIndex - 1 + MODES.length) % MODES.length;
          break;
        case 'Home':
          e.preventDefault();
          newIndex = 0;
          break;
        case 'End':
          e.preventDefault();
          newIndex = MODES.length - 1;
          break;
        default:
          return;
      }

      if (newIndex !== currentIndex) {
        const newMode = MODES[newIndex];
        if (newMode) {
          onModeChange(newMode.value);
          // Focus the new button
          const buttons = modeGroupRef.current?.querySelectorAll('button');
          (buttons?.[newIndex] as HTMLButtonElement | undefined)?.focus();
        }
      }
    },
    [onModeChange]
  );

  return (
    <section class="quick-settings" aria-labelledby="quick-settings-title">
      <h2 id="filter-mode-title" class="quick-settings__title">
        Filter Mode
      </h2>

      <div
        ref={modeGroupRef}
        class="mode-selector"
        role="radiogroup"
        aria-labelledby="filter-mode-title"
        aria-describedby="mode-description"
      >
        {MODES.map((m) => {
          const isSelected = mode === m.value;
          return (
            <button
              key={m.value}
              type="button"
              role="radio"
              aria-checked={isSelected}
              tabIndex={isSelected ? 0 : -1}
              class={`mode-selector__button ${isSelected ? 'mode-selector__button--active' : ''}`}
              onClick={() => onModeChange(m.value)}
              onKeyDown={(e) => handleModeKeyDown(e, m.value)}
              aria-describedby={`mode-desc-${m.value}`}
            >
              {m.label}
              <span id={`mode-desc-${m.value}`} class="sr-only">
                {m.description}
              </span>
            </button>
          );
        })}
      </div>
      <p id="mode-description" class="sr-only">
        Use arrow keys to change filter mode
      </p>

      <h2 id="languages-title" class="quick-settings__title" style={{ marginTop: '16px' }}>
        Active Languages
      </h2>

      <div
        class="language-chips"
        role="list"
        aria-labelledby="languages-title"
        aria-describedby="languages-description"
      >
        {languages.map((code) => {
          const lang = SUPPORTED_LANGUAGES[code];
          const nativeName = lang?.nativeName || code;
          const englishName = lang?.name || code;

          return (
            <span
              key={code}
              role="listitem"
              class="language-chip language-chip--active"
              aria-label={`${englishName} (${nativeName})`}
            >
              {nativeName}
            </span>
          );
        })}
      </div>
      <p id="languages-description" class="sr-only">
        Languages currently being monitored. Change in settings.
      </p>
    </section>
  );
}
