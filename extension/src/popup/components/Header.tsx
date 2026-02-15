/**
 * ClearAudio - Popup Header Component
 * Accessible header with logo and main toggle
 */

interface HeaderProps {
  enabled: boolean;
  onToggle: () => void;
}

/**
 * Header Component with accessibility support
 */
export function Header({ enabled, onToggle }: HeaderProps): JSX.Element {
  const toggleId = 'main-toggle';
  const statusText = enabled ? 'Extension enabled' : 'Extension disabled';

  /**
   * Handle keyboard events for toggle
   */
  const handleKeyDown = (e: KeyboardEvent): void => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onToggle();
    }
  };

  return (
    <header class="popup-header" role="banner">
      <div class="popup-header__logo">
        <svg
          class="popup-header__icon"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          focusable="false"
        >
          <path
            d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"
            fill="currentColor"
          />
        </svg>
        <div>
          <h1 class="popup-header__title" id="extension-title">ClearAudio</h1>
          <div class="popup-header__subtitle" aria-label="Clean Audio for Everyone">
            Clean Audio
          </div>
        </div>
      </div>

      <label
        class="toggle"
        htmlFor={toggleId}
        aria-label={`Toggle filter: ${statusText}`}
      >
        <input
          id={toggleId}
          type="checkbox"
          class="toggle__input"
          checked={enabled}
          onChange={onToggle}
          onKeyDown={handleKeyDown}
          role="switch"
          aria-checked={enabled}
          aria-describedby="toggle-description"
        />
        <span class="toggle__slider" aria-hidden="true" />
        <span id="toggle-description" class="sr-only">
          {statusText}. Press space or enter to toggle.
        </span>
      </label>
    </header>
  );
}
