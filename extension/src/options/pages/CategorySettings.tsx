/**
 * ShudhVaani - Category Settings Page
 */

import type { FilterCategory, UserSettings } from '@/shared/types';
import { ALL_CATEGORIES, CATEGORY_I18N_KEYS } from '@/shared/constants';

interface CategorySettingsProps {
  settings: UserSettings;
  onSave: (updates: Partial<UserSettings>) => Promise<void>;
  isSaving: boolean;
}

const CATEGORY_DESCRIPTIONS: Record<FilterCategory, string> = {
  profanity: 'General abusive language, swear words, and vulgar expressions',
  casteism: 'Caste-based slurs, discrimination, and derogatory terms',
  sexism: 'Gender-based harassment, objectification, and slurs',
  communalism: 'Religious hate speech, communal slurs, and discrimination',
  aggression: 'Aggressive tone detection even without explicit words',
};

/**
 * Category Settings Component
 */
export function CategorySettings({ settings, onSave, isSaving }: CategorySettingsProps): JSX.Element {
  const toggleCategory = (category: FilterCategory): void => {
    const current = settings.enabledCategories;
    let updated: FilterCategory[];

    if (current.includes(category)) {
      updated = current.filter((c) => c !== category);
    } else {
      updated = [...current, category];
    }

    void onSave({ enabledCategories: updated });
  };

  return (
    <div>
      <header class="page-header">
        <h1 class="page-header__title">Category Settings</h1>
        <p class="page-header__description">
          Choose which types of content to filter
        </p>
      </header>

      <div class="settings-card">
        <h2 class="settings-card__title">Filter Categories</h2>
        <p class="setting-row__description" style={{ marginBottom: '16px' }}>
          Enable or disable specific categories of content filtering.
        </p>

        {ALL_CATEGORIES.map((category) => {
          const isEnabled = settings.enabledCategories.includes(category);
          const categoryName = CATEGORY_I18N_KEYS[category].replace('category', '');
          const displayName = categoryName.charAt(0).toUpperCase() + categoryName.slice(1);

          return (
            <div key={category} class="setting-row">
              <div class="setting-row__info">
                <div class="setting-row__label">{displayName}</div>
                <div class="setting-row__description">
                  {CATEGORY_DESCRIPTIONS[category]}
                </div>
              </div>
              <label class="toggle">
                <input
                  type="checkbox"
                  class="toggle__input"
                  checked={isEnabled}
                  onChange={() => toggleCategory(category)}
                  disabled={isSaving}
                />
                <span class="toggle__slider" />
              </label>
            </div>
          );
        })}
      </div>

      <div class="settings-card">
        <h2 class="settings-card__title">About Categories</h2>

        <div style={{ fontSize: '14px', color: 'var(--color-gray-600)', lineHeight: '1.6' }}>
          <p style={{ marginBottom: '12px' }}>
            <strong>Profanity:</strong> Detects common swear words and crude language across
            all enabled languages.
          </p>
          <p style={{ marginBottom: '12px' }}>
            <strong>Casteism:</strong> Specifically designed for Indian context - detects
            caste-based slurs and discriminatory language.
          </p>
          <p style={{ marginBottom: '12px' }}>
            <strong>Sexism:</strong> Identifies gender-based harassment, objectification,
            and misogynistic language.
          </p>
          <p style={{ marginBottom: '12px' }}>
            <strong>Communalism:</strong> Detects religious hate speech and communal slurs
            targeting any religious community.
          </p>
          <p>
            <strong>Aggression:</strong> Uses tone analysis to detect aggressive speech
            patterns even when no explicit words are used. This is an experimental feature.
          </p>
        </div>
      </div>
    </div>
  );
}
