/**
 * ClearAudio - About Page
 */

/**
 * About Page Component
 */
export function AboutPage(): JSX.Element {
  const version = '0.1.0';
  const year = new Date().getFullYear();

  return (
    <div>
      <header class="page-header">
        <h1 class="page-header__title">About ClearAudio</h1>
        <p class="page-header__description">
          Privacy-first audio content filter for families worldwide
        </p>
      </header>

      <div class="settings-card">
        <h2 class="settings-card__title">Version Information</h2>

        <div class="about-info">
          <div class="about-info__item">
            <span class="about-info__label">Version</span>
            <span class="about-info__value">{version}</span>
          </div>
          <div class="about-info__item">
            <span class="about-info__label">License</span>
            <span class="about-info__value">MIT License</span>
          </div>
          <div class="about-info__item">
            <span class="about-info__label">GitHub</span>
            <a
              class="about-info__link"
              href="https://github.com/shudhvaani/shudhvaani"
              target="_blank"
              rel="noopener noreferrer"
            >
              github.com/shudhvaani/shudhvaani
            </a>
          </div>
        </div>
      </div>

      <div class="settings-card">
        <h2 class="settings-card__title">Privacy</h2>

        <div style={{ fontSize: '14px', color: 'var(--color-gray-600)', lineHeight: '1.6' }}>
          <p style={{ marginBottom: '12px' }}>
            <strong>Your privacy is our top priority.</strong>
          </p>
          <ul style={{ paddingLeft: '20px' }}>
            <li>All audio processing happens locally on your device</li>
            <li>No audio is ever recorded or stored</li>
            <li>No data is sent to any server</li>
            <li>No analytics or tracking</li>
            <li>Works completely offline after setup</li>
          </ul>
        </div>
      </div>

      <div class="settings-card">
        <h2 class="settings-card__title">Credits</h2>

        <div style={{ fontSize: '14px', color: 'var(--color-gray-600)', lineHeight: '1.8' }}>
          <p>
            <strong>Speech Recognition:</strong>{' '}
            <a
              class="about-info__link"
              href="https://github.com/ggml-org/whisper.cpp"
              target="_blank"
              rel="noopener noreferrer"
            >
              Whisper.cpp
            </a>
          </p>
          <p>
            <strong>ML Inference:</strong>{' '}
            <a
              class="about-info__link"
              href="https://huggingface.co/docs/transformers.js"
              target="_blank"
              rel="noopener noreferrer"
            >
              Transformers.js
            </a>
          </p>
          <p>
            <strong>Indian Language Models:</strong>{' '}
            <a
              class="about-info__link"
              href="https://ai4bharat.iitm.ac.in/"
              target="_blank"
              rel="noopener noreferrer"
            >
              AI4Bharat
            </a>
          </p>
          <p>
            <strong>Multilingual BERT:</strong>{' '}
            <a
              class="about-info__link"
              href="https://huggingface.co/ai4bharat/indic-bert"
              target="_blank"
              rel="noopener noreferrer"
            >
              IndicBERT
            </a>
          </p>
        </div>
      </div>

      <div class="settings-card">
        <h2 class="settings-card__title">Support</h2>

        <div class="about-info">
          <div class="about-info__item">
            <span class="about-info__label">Documentation</span>
            <a
              class="about-info__link"
              href="https://github.com/shudhvaani/shudhvaani/docs"
              target="_blank"
              rel="noopener noreferrer"
            >
              View Documentation
            </a>
          </div>
          <div class="about-info__item">
            <span class="about-info__label">Report Bug</span>
            <a
              class="about-info__link"
              href="https://github.com/shudhvaani/shudhvaani/issues/new?template=bug_report.yml"
              target="_blank"
              rel="noopener noreferrer"
            >
              Open Issue
            </a>
          </div>
          <div class="about-info__item">
            <span class="about-info__label">Feature Request</span>
            <a
              class="about-info__link"
              href="https://github.com/shudhvaani/shudhvaani/issues/new?template=feature_request.yml"
              target="_blank"
              rel="noopener noreferrer"
            >
              Request Feature
            </a>
          </div>
          <div class="about-info__item">
            <span class="about-info__label">Discussions</span>
            <a
              class="about-info__link"
              href="https://github.com/shudhvaani/shudhvaani/discussions"
              target="_blank"
              rel="noopener noreferrer"
            >
              Join Community
            </a>
          </div>
        </div>
      </div>

      <div style={{ textAlign: 'center', color: 'var(--color-gray-500)', marginTop: '32px' }}>
        <p>Made with care for families worldwide</p>
        <p style={{ fontSize: '12px', marginTop: '8px' }}>
          &copy; {year} ClearAudio Team. All rights reserved.
        </p>
      </div>
    </div>
  );
}
