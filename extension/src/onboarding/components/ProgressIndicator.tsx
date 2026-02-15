/**
 * ShudhVaani - Progress Indicator Component
 * Shows onboarding progress
 */

interface ProgressIndicatorProps {
  steps: string[];
  currentStep: string;
}

/**
 * Progress Indicator Component
 */
export function ProgressIndicator({ steps, currentStep }: ProgressIndicatorProps): JSX.Element {
  const currentIndex = steps.indexOf(currentStep);

  return (
    <nav
      class="progress-indicator"
      role="navigation"
      aria-label="Onboarding progress"
    >
      <ol class="sr-only">
        {steps.map((step, index) => (
          <li key={step}>
            Step {index + 1}: {step.charAt(0).toUpperCase() + step.slice(1)}
            {index === currentIndex
              ? ' (current)'
              : index < currentIndex
                ? ' (completed)'
                : ''}
          </li>
        ))}
      </ol>

      {steps.map((step, index) => {
        const isActive = index === currentIndex;
        const isCompleted = index < currentIndex;

        return (
          <div key={step} class="progress-step">
            <div
              class={`progress-step ${isActive ? 'progress-step--active' : ''} ${
                isCompleted ? 'progress-step--completed' : ''
              }`}
            >
              <span
                class="progress-step__dot"
                aria-hidden="true"
              />
            </div>

            {index < steps.length - 1 && (
              <div
                class={`progress-step__line ${isCompleted ? 'progress-step--completed' : ''}`}
                aria-hidden="true"
              />
            )}
          </div>
        );
      })}
    </nav>
  );
}
