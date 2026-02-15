/**
 * ClearAudio - General Settings Page
 */

import type { FilterAction, FilterMode, UserSettings } from '@/shared/types';

interface GeneralSettingsProps {
  settings: UserSettings;
  onSave: (updates: Partial<UserSettings>) => Promise<void>;
  isSaving: boolean;
}

/**
 * General Settings Component
 */
export function GeneralSettings({ settings, onSave, isSaving }: GeneralSettingsProps): JSX.Element {
  return (
    <div>
      <header class="page-header">
        <h1 class="page-header__title">General Settings</h1>
        <p class="page-header__description">
          Configure the basic behavior of ClearAudio
        </p>
      </header>

      <div class="settings-card">
        <h2 class="settings-card__title">Filter Status</h2>

        <div class="setting-row">
          <div class="setting-row__info">
            <div class="setting-row__label">Enable Filter</div>
            <div class="setting-row__description">
              Turn audio content filtering on or off globally
            </div>
          </div>
          <label class="toggle">
            <input
              type="checkbox"
              class="toggle__input"
              checked={settings.enabled}
              onChange={(e) => onSave({ enabled: (e.target as HTMLInputElement).checked })}
              disabled={isSaving}
            />
            <span class="toggle__slider" />
          </label>
        </div>
      </div>

      <div class="settings-card">
        <h2 class="settings-card__title">Filter Mode</h2>

        <div class="setting-row">
          <div class="setting-row__info">
            <div class="setting-row__label">Strictness Level</div>
            <div class="setting-row__description">
              How aggressively should content be filtered
            </div>
          </div>
          <select
            class="select"
            value={settings.filterMode}
            onChange={(e) =>
              onSave({ filterMode: (e.target as HTMLSelectElement).value as FilterMode })
            }
            disabled={isSaving}
          >
            <option value="strict">Strict</option>
            <option value="moderate">Moderate</option>
            <option value="light">Light</option>
          </select>
        </div>

        <div class="setting-row">
          <div class="setting-row__info">
            <div class="setting-row__label">Filter Action</div>
            <div class="setting-row__description">
              What happens when inappropriate content is detected
            </div>
          </div>
          <select
            class="select"
            value={settings.filterAction}
            onChange={(e) =>
              onSave({ filterAction: (e.target as HTMLSelectElement).value as FilterAction })
            }
            disabled={isSaving}
          >
            <option value="mute">Mute audio</option>
            <option value="beep">Play beep tone</option>
            <option value="duck">Lower volume</option>
          </select>
        </div>
      </div>

      <div class="settings-card">
        <h2 class="settings-card__title">Display</h2>

        <div class="setting-row">
          <div class="setting-row__info">
            <div class="setting-row__label">Show Overlay</div>
            <div class="setting-row__description">
              Display status indicator on video players
            </div>
          </div>
          <label class="toggle">
            <input
              type="checkbox"
              class="toggle__input"
              checked={settings.showOverlay}
              onChange={(e) => onSave({ showOverlay: (e.target as HTMLInputElement).checked })}
              disabled={isSaving}
            />
            <span class="toggle__slider" />
          </label>
        </div>

        <div class="setting-row">
          <div class="setting-row__info">
            <div class="setting-row__label">Overlay Position</div>
            <div class="setting-row__description">
              Where to show the status overlay
            </div>
          </div>
          <select
            class="select"
            value={settings.overlayPosition}
            onChange={(e) =>
              onSave({
                overlayPosition: (e.target as HTMLSelectElement).value as UserSettings['overlayPosition'],
              })
            }
            disabled={isSaving}
          >
            <option value="top-right">Top Right</option>
            <option value="top-left">Top Left</option>
            <option value="bottom-right">Bottom Right</option>
            <option value="bottom-left">Bottom Left</option>
          </select>
        </div>

        <div class="setting-row">
          <div class="setting-row__info">
            <div class="setting-row__label">Sound Effects</div>
            <div class="setting-row__description">
              Play sound when content is filtered
            </div>
          </div>
          <label class="toggle">
            <input
              type="checkbox"
              class="toggle__input"
              checked={settings.soundEnabled}
              onChange={(e) => onSave({ soundEnabled: (e.target as HTMLInputElement).checked })}
              disabled={isSaving}
            />
            <span class="toggle__slider" />
          </label>
        </div>
      </div>
    </div>
  );
}
