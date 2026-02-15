/**
 * ShudhVaani - Language Settings Page
 */

import type { LanguageCode, UserSettings } from '@/shared/types';
import { SUPPORTED_LANGUAGES } from '@/shared/constants';

interface LanguageSettingsProps {
  settings: UserSettings;
  onSave: (updates: Partial<UserSettings>) => Promise<void>;
  isSaving: boolean;
}

/**
 * Language Settings Component
 */
export function LanguageSettings({ settings, onSave, isSaving }: LanguageSettingsProps): JSX.Element {
  const toggleLanguage = (code: LanguageCode): void => {
    const current = settings.enabledLanguages;
    let updated: LanguageCode[];

    if (current.includes(code)) {
      // Don't allow removing the last language
      if (current.length === 1) {return;}
      updated = current.filter((c) => c !== code);
    } else {
      updated = [...current, code];
    }

    void onSave({ enabledLanguages: updated });
  };

  const languages = Object.values(SUPPORTED_LANGUAGES);
  const supportedLanguages = languages.filter((l) => l.supported);
  const comingSoonLanguages = languages.filter((l) => !l.supported);

  return (
    <div>
      <header class="page-header">
        <h1 class="page-header__title">Language Settings</h1>
        <p class="page-header__description">
          Select languages for content detection
        </p>
      </header>

      <div class="settings-card">
        <h2 class="settings-card__title">Primary Language</h2>

        <div class="setting-row">
          <div class="setting-row__info">
            <div class="setting-row__label">Main Language</div>
            <div class="setting-row__description">
              Primary language for detection (used when language cannot be determined)
            </div>
          </div>
          <select
            class="select"
            value={settings.primaryLanguage}
            onChange={(e) =>
              onSave({ primaryLanguage: (e.target as HTMLSelectElement).value as LanguageCode })
            }
            disabled={isSaving}
          >
            {settings.enabledLanguages.map((code) => {
              const lang = SUPPORTED_LANGUAGES[code];
              return (
                <option key={code} value={code}>
                  {lang.name} ({lang.nativeName})
                </option>
              );
            })}
          </select>
        </div>
      </div>

      <div class="settings-card">
        <h2 class="settings-card__title">Supported Languages</h2>
        <p class="setting-row__description" style={{ marginBottom: '16px' }}>
          Select languages to enable content detection. At least one language must be enabled.
        </p>

        <div class="checkbox-grid">
          {supportedLanguages.map((lang) => {
            const isChecked = settings.enabledLanguages.includes(lang.code);
            return (
              <label
                key={lang.code}
                class={`checkbox-item ${isChecked ? 'checkbox-item--checked' : ''}`}
              >
                <input
                  type="checkbox"
                  class="checkbox-item__input"
                  checked={isChecked}
                  onChange={() => toggleLanguage(lang.code)}
                  disabled={isSaving || (isChecked && settings.enabledLanguages.length === 1)}
                />
                <div>
                  <div class="checkbox-item__label">{lang.name}</div>
                  <div class="checkbox-item__native-name">{lang.nativeName}</div>
                </div>
              </label>
            );
          })}
        </div>
      </div>

      <div class="settings-card">
        <h2 class="settings-card__title">Coming Soon</h2>
        <p class="setting-row__description" style={{ marginBottom: '16px' }}>
          These languages will be supported in future updates.
        </p>

        <div class="checkbox-grid">
          {comingSoonLanguages.map((lang) => (
            <label key={lang.code} class="checkbox-item" style={{ opacity: 0.5 }}>
              <input type="checkbox" class="checkbox-item__input" disabled />
              <div>
                <div class="checkbox-item__label">{lang.name}</div>
                <div class="checkbox-item__native-name">{lang.nativeName}</div>
              </div>
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}
