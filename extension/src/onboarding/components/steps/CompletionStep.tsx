/**
 * ShudhVaani - Completion Step
 * Setup complete confirmation
 */

import type { FilterCategory, LanguageCode } from '@/shared/types';
import { SUPPORTED_LANGUAGES } from '@/shared/constants';

interface CompletionStepProps {
  selectedLanguages: LanguageCode[];
  selectedCategories: FilterCategory[];
  onFinish: () => void;
}

/**
 * Completion Step Component
 */
export function CompletionStep({
  selectedLanguages,
  selectedCategories,
  onFinish,
}: CompletionStepProps): JSX.Element {
  return (
    <div class="step-container">
      <div class="completion">
        <svg
          class="completion__icon"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"
            fill="currentColor"
          />
        </svg>

        <h2 class="completion__title">You're All Set!</h2>

        <p class="completion__description">
          ClearAudio is ready to protect your family's viewing experience.
          Click the extension icon when watching content to start filtering.
        </p>

        <div class="completion__features">
          {selectedLanguages.slice(0, 4).map((code) => {
            const lang = SUPPORTED_LANGUAGES[code];
            return (
              <div key={code} class="feature-badge">
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M12.87 15.07l-2.54-2.51.03-.03A17.52 17.52 0 0014.07 6H17V4h-7V2H8v2H1v1.99h11.17C11.5 7.92 10.44 9.75 9 11.35 8.07 10.32 7.3 9.19 6.69 8h-2c.73 1.63 1.73 3.17 2.98 4.56l-5.09 5.02L4 19l5-5 3.11 3.11.76-2.04zM18.5 10h-2L12 22h2l1.12-3h4.75L21 22h2l-4.5-12zm-2.62 7l1.62-4.33L19.12 17h-3.24z"
                    fill="currentColor"
                  />
                </svg>
                <span lang={code}>{lang?.nativeName || code}</span>
              </div>
            );
          })}
          {selectedLanguages.length > 4 && (
            <div class="feature-badge">
              <span>+{selectedLanguages.length - 4} more</span>
            </div>
          )}
        </div>

        <div class="completion__features" style={{ marginTop: '-8px' }}>
          <div class="feature-badge">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"
                fill="currentColor"
              />
            </svg>
            <span>{selectedCategories.length} categories enabled</span>
          </div>

          <div class="feature-badge">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z"
                fill="currentColor"
              />
            </svg>
            <span>Privacy protected</span>
          </div>

          <div class="feature-badge">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"
                fill="currentColor"
              />
            </svg>
            <span>Works offline</span>
          </div>
        </div>

        <div style={{ marginTop: '32px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '16px', color: '#374151' }}>
            Quick Start:
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', textAlign: 'left', maxWidth: '400px', margin: '0 auto' }}>
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
              <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: '#eef2ff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6366f1', fontWeight: '600', flexShrink: 0 }}>1</div>
              <span style={{ color: '#6b7280', fontSize: '14px' }}>Visit YouTube, Netflix, or any streaming site</span>
            </div>

            <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
              <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: '#eef2ff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6366f1', fontWeight: '600', flexShrink: 0 }}>2</div>
              <span style={{ color: '#6b7280', fontSize: '14px' }}>Click the ClearAudio icon in your browser toolbar</span>
            </div>

            <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
              <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: '#eef2ff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6366f1', fontWeight: '600', flexShrink: 0 }}>3</div>
              <span style={{ color: '#6b7280', fontSize: '14px' }}>Toggle the switch to start filtering</span>
            </div>
          </div>
        </div>

        <div class="navigation" style={{ justifyContent: 'center', borderTop: 'none', paddingTop: '32px' }}>
          <button
            type="button"
            class="btn btn--primary"
            onClick={onFinish}
            style={{ minWidth: '200px' }}
            aria-label="Close setup and start using ClearAudio"
          >
            Start Using ClearAudio
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8-8-8z"
                fill="currentColor"
              />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
