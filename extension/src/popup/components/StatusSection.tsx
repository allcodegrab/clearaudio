/**
 * ClearAudio - Status Section Component
 * Accessible status display with live region
 */

interface StatusSectionProps {
  enabled: boolean;
}

/**
 * Status Section Component with accessibility support
 */
export function StatusSection({ enabled }: StatusSectionProps): JSX.Element {
  const status = enabled ? 'active' : 'inactive';
  const label = enabled ? 'Active' : 'Inactive';
  const description = enabled
    ? 'ClearAudio is currently monitoring audio content'
    : 'ClearAudio is currently disabled';

  return (
    <section
      class="status-section"
      aria-labelledby="status-heading"
      aria-describedby="status-description"
    >
      <h2 id="status-heading" class="sr-only">
        Extension Status
      </h2>

      <div
        class={`status-badge status-badge--${status}`}
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        <span class="status-badge__dot" aria-hidden="true" />
        <span>{label}</span>
      </div>

      <p id="status-description" class="sr-only">
        {description}
      </p>
    </section>
  );
}
