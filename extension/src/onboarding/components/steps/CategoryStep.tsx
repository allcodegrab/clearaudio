/**
 * ShudhVaani - Category Selection Step
 * Select content categories to filter
 */

import type { FilterCategory } from '@/shared/types';

interface CategoryStepProps {
  selectedCategories: FilterCategory[];
  onToggle: (category: FilterCategory) => void;
  onNext: () => void;
  onBack: () => void;
}

/**
 * Category descriptions for better understanding
 */
const CATEGORY_DETAILS: Record<
  FilterCategory,
  { title: string; description: string; icon: string }
> = {
  profanity: {
    title: 'Profanity & Swearing',
    description: 'General abusive language, curse words, and profanity in all languages',
    icon: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z',
  },
  casteism: {
    title: 'Caste-based Slurs',
    description: 'Casteist remarks, slurs targeting specific communities',
    icon: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.42 0-8-3.58-8-8 0-1.85.63-3.55 1.69-4.9L16.9 18.31C15.55 19.37 13.85 20 12 20zm6.31-3.1L7.1 5.69C8.45 4.63 10.15 4 12 4c4.42 0 8 3.58 8 8 0 1.85-.63 3.55-1.69 4.9z',
  },
  sexism: {
    title: 'Sexist & Misogynistic',
    description: 'Gender-based slurs, objectification, and misogynistic content',
    icon: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm-1-4h2v-2h-2v2zm0-4h2V6h-2v6z',
  },
  communalism: {
    title: 'Religious & Communal Hate',
    description: 'Religious slurs, communal hate speech, and sectarian abuse',
    icon: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm-1-4h2v-2h-2v2zm0-4h2V6h-2v6z',
  },
  aggression: {
    title: 'Aggressive Tone',
    description: 'Audio-based detection of aggressive, shouting, or threatening tones',
    icon: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm-1-4h2v-2h-2v2zm0-4h2V6h-2v6z',
  },
};

/**
 * Check icon SVG
 */
function CheckIcon(): JSX.Element {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z"
        fill="currentColor"
      />
    </svg>
  );
}

/**
 * Category Selection Step Component
 */
export function CategoryStep({
  selectedCategories,
  onToggle,
  onNext,
  onBack,
}: CategoryStepProps): JSX.Element {
  const categories = Object.entries(CATEGORY_DETAILS) as [
    FilterCategory,
    (typeof CATEGORY_DETAILS)[FilterCategory],
  ][];

  /**
   * Handle keyboard navigation
   */
  const handleKeyDown = (e: KeyboardEvent, category: FilterCategory): void => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onToggle(category);
    }
  };

  return (
    <div class="step-container">
      <h2 class="step__title">Choose Content Categories</h2>

      <p class="step__description">
        Select the types of content you want to filter. All categories are enabled by default
        for maximum protection.
      </p>

      <div
        class="category-list"
        role="group"
        aria-labelledby="category-group-label"
      >
        <span id="category-group-label" class="sr-only">
          Available content categories. Press space or enter to toggle selection.
        </span>

        {categories.map(([category, details]) => {
          const isSelected = selectedCategories.includes(category);

          return (
            <button
              key={category}
              type="button"
              role="checkbox"
              aria-checked={isSelected}
              class={`category-option ${isSelected ? 'category-option--selected' : ''}`}
              onClick={() => onToggle(category)}
              onKeyDown={(e) => handleKeyDown(e, category)}
            >
              <div class="category-option__checkbox">
                <CheckIcon />
              </div>

              <div class="category-option__content">
                <div class="category-option__title">{details.title}</div>
                <div class="category-option__description">{details.description}</div>
              </div>
            </button>
          );
        })}
      </div>

      <p
        class="step__description"
        style={{ fontSize: '14px', color: '#6b7280' }}
      >
        Selected: {selectedCategories.length} of {categories.length} categories
      </p>

      <div class="navigation">
        <button
          type="button"
          class="btn btn--ghost"
          onClick={onBack}
          aria-label="Go back to language selection"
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
          class="btn btn--primary"
          onClick={onNext}
          aria-label="Continue to permissions"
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
