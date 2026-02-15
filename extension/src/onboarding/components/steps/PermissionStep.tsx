/**
 * ClearAudio - Permission Request Step
 * Request necessary permissions
 */

interface PermissionStepProps {
  onNext: () => void;
  onBack: () => void;
  onSkip: () => void;
  isLoading: boolean;
}

/**
 * Permission Request Step Component
 */
export function PermissionStep({
  onNext,
  onBack,
  onSkip,
  isLoading,
}: PermissionStepProps): JSX.Element {
  return (
    <div class="step-container">
      <h2 class="step__title">Enable Audio Capture</h2>

      <p class="step__description">
        ClearAudio needs access to tab audio to analyze and filter content.
        This permission is only used when you activate the extension.
      </p>

      <div class="permission-card">
        <svg
          class="permission-card__icon"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm-1-9c0-.55.45-1 1-1s1 .45 1 1v6c0 .55-.45 1-1 1s-1-.45-1-1V5z"
            fill="currentColor"
          />
          <path
            d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z"
            fill="currentColor"
          />
        </svg>

        <h3 class="permission-card__title">Tab Audio Capture</h3>

        <p class="permission-card__description">
          When you click the extension icon on a streaming site, ClearAudio will ask
          for permission to capture audio from that tab.
        </p>

        <div class="permission-card__note">
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 10.99h7c-.53 4.12-3.28 7.79-7 8.94V12H5V6.3l7-3.11v8.8z"
              fill="currentColor"
            />
          </svg>
          <span>Audio is processed locally - nothing is sent to any server</span>
        </div>
      </div>

      <div style={{ marginTop: '24px' }}>
        <h3 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '16px', color: '#3d3a34' }}>
          How it works:
        </h3>

        <ol style={{ listStyle: 'decimal', paddingLeft: '24px', color: '#78746c', fontSize: '14px', lineHeight: '1.8' }}>
          <li>Visit a streaming site like YouTube or Netflix</li>
          <li>Click the ClearAudio icon in your browser toolbar</li>
          <li>Enable filtering - browser will ask for audio permission</li>
          <li>ClearAudio starts monitoring and filtering in real-time</li>
        </ol>
      </div>

      <div class="navigation">
        <button
          type="button"
          class="btn btn--ghost"
          onClick={onBack}
          aria-label="Go back to category selection"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"
              fill="currentColor"
            />
          </svg>
          Back
        </button>

        <div style={{ display: 'flex', gap: '12px' }}>
          <button
            type="button"
            class="btn btn--secondary"
            onClick={onSkip}
            disabled={isLoading}
            aria-label="Skip and complete setup later"
          >
            Skip for Now
          </button>

          <button
            type="button"
            class={`btn btn--primary ${isLoading ? 'btn--disabled' : ''}`}
            onClick={onNext}
            disabled={isLoading}
            aria-label="Complete setup"
          >
            {isLoading ? 'Setting up...' : 'Complete Setup'}
            {!isLoading && (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z"
                  fill="currentColor"
                />
              </svg>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
