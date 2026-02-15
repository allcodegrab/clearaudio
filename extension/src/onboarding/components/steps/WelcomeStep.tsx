/**
 * ClearAudio - Welcome Step Component
 * First step of onboarding
 */

interface WelcomeStepProps {
  onNext: () => void;
}

/**
 * Welcome Step Component
 */
export function WelcomeStep({ onNext }: WelcomeStepProps): JSX.Element {
  return (
    <div class="step-container">
      <h2 class="step__title">Filter Audio Content in Your Languages</h2>

      <p class="step__description">
        ClearAudio helps you enjoy streaming content with your family by filtering
        inappropriate audio in real-time. It works completely offline to protect your privacy.
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '32px' }}>
        <div class="feature-badge" style={{ justifyContent: 'flex-start', background: 'white', border: '1px solid #e5e7eb', padding: '16px', borderRadius: '12px' }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M12 22C6.477 22 2 17.523 2 12S6.477 2 12 2s10 4.477 10 10-4.477 10-10 10zm-1-11v6h2v-6h-2zm0-4v2h2V7h-2z" fill="#6366f1" />
          </svg>
          <div style={{ marginLeft: '8px' }}>
            <strong style={{ display: 'block', color: '#1f2937' }}>Multiple Languages</strong>
            <span style={{ fontSize: '14px', color: '#6b7280' }}>
              English, Hindi, Spanish, and more languages
            </span>
          </div>
        </div>

        <div class="feature-badge" style={{ justifyContent: 'flex-start', background: 'white', border: '1px solid #e5e7eb', padding: '16px', borderRadius: '12px' }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 10.99h7c-.53 4.12-3.28 7.79-7 8.94V12H5V6.3l7-3.11v8.8z" fill="#22c55e" />
          </svg>
          <div style={{ marginLeft: '8px' }}>
            <strong style={{ display: 'block', color: '#1f2937' }}>100% Privacy</strong>
            <span style={{ fontSize: '14px', color: '#6b7280' }}>
              All processing happens locally on your device
            </span>
          </div>
        </div>

        <div class="feature-badge" style={{ justifyContent: 'flex-start', background: 'white', border: '1px solid #e5e7eb', padding: '16px', borderRadius: '12px' }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zM9.29 16.29L5.7 12.7c-.39-.39-.39-1.02 0-1.41.39-.39 1.02-.39 1.41 0L10 14.17l6.88-6.88c.39-.39 1.02-.39 1.41 0 .39.39.39 1.02 0 1.41l-7.59 7.59c-.38.39-1.02.39-1.41 0z" fill="#6366f1" />
          </svg>
          <div style={{ marginLeft: '8px' }}>
            <strong style={{ display: 'block', color: '#1f2937' }}>AI-Powered Detection</strong>
            <span style={{ fontSize: '14px', color: '#6b7280' }}>
              Context-aware filtering, not just keyword matching
            </span>
          </div>
        </div>

        <div class="feature-badge" style={{ justifyContent: 'flex-start', background: 'white', border: '1px solid #e5e7eb', padding: '16px', borderRadius: '12px' }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm4.59-12.42L10 14.17l-2.59-2.58L6 13l4 4 8-8-1.41-1.42z" fill="#f59e0b" />
          </svg>
          <div style={{ marginLeft: '8px' }}>
            <strong style={{ display: 'block', color: '#1f2937' }}>Free & Open Source</strong>
            <span style={{ fontSize: '14px', color: '#6b7280' }}>
              Community-driven, no subscription required
            </span>
          </div>
        </div>
      </div>

      <div class="navigation" style={{ borderTop: 'none', paddingTop: '0' }}>
        <div></div>
        <button
          type="button"
          class="btn btn--primary"
          onClick={onNext}
          aria-label="Get started with setup"
        >
          Get Started
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8-8-8z" fill="currentColor" />
          </svg>
        </button>
      </div>
    </div>
  );
}
