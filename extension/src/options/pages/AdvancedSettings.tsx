/**
 * ShudhVaani - Advanced Settings Page
 */

import type { ModelQuality, UserSettings } from '@/shared/types';

interface AdvancedSettingsProps {
  settings: UserSettings;
  onSave: (updates: Partial<UserSettings>) => Promise<void>;
  onReset: () => Promise<void>;
  isSaving: boolean;
}

/**
 * Advanced Settings Component
 */
export function AdvancedSettings({
  settings,
  onSave,
  onReset,
  isSaving,
}: AdvancedSettingsProps): JSX.Element {
  return (
    <div>
      <header class="page-header">
        <h1 class="page-header__title">Advanced Settings</h1>
        <p class="page-header__description">
          Fine-tune detection sensitivity and performance
        </p>
      </header>

      <div class="settings-card">
        <h2 class="settings-card__title">Detection Sensitivity</h2>

        <div class="setting-row">
          <div class="setting-row__info">
            <div class="setting-row__label">Sensitivity Level</div>
            <div class="setting-row__description">
              Higher sensitivity catches more content but may have more false positives
            </div>
          </div>
          <div class="slider-container">
            <input
              type="range"
              class="slider"
              min="0"
              max="100"
              value={settings.sensitivity * 100}
              onChange={(e) =>
                onSave({ sensitivity: parseInt((e.target as HTMLInputElement).value) / 100 })
              }
              disabled={isSaving}
            />
            <div class="slider-value">{Math.round(settings.sensitivity * 100)}%</div>
          </div>
        </div>
      </div>

      <div class="settings-card">
        <h2 class="settings-card__title">Performance</h2>

        <div class="setting-row">
          <div class="setting-row__info">
            <div class="setting-row__label">Model Quality</div>
            <div class="setting-row__description">
              Higher quality uses more memory but provides better accuracy
            </div>
          </div>
          <select
            class="select"
            value={settings.modelQuality}
            onChange={(e) =>
              onSave({ modelQuality: (e.target as HTMLSelectElement).value as ModelQuality })
            }
            disabled={isSaving}
          >
            <option value="fast">Fast (75MB, lower accuracy)</option>
            <option value="balanced">Balanced (75MB, good accuracy)</option>
            <option value="accurate">Accurate (150MB, best accuracy)</option>
          </select>
        </div>

        <div class="setting-row">
          <div class="setting-row__info">
            <div class="setting-row__label">Buffer Duration</div>
            <div class="setting-row__description">
              Longer buffer improves context but increases latency
            </div>
          </div>
          <select
            class="select"
            value={settings.bufferDuration}
            onChange={(e) =>
              onSave({ bufferDuration: parseInt((e.target as HTMLSelectElement).value) })
            }
            disabled={isSaving}
          >
            <option value="1000">1 second (faster)</option>
            <option value="2000">2 seconds (balanced)</option>
            <option value="3000">3 seconds (more context)</option>
          </select>
        </div>
      </div>

      <div class="settings-card">
        <h2 class="settings-card__title">Data Management</h2>

        <div class="setting-row">
          <div class="setting-row__info">
            <div class="setting-row__label">Reset All Settings</div>
            <div class="setting-row__description">
              Restore all settings to their default values
            </div>
          </div>
          <button
            type="button"
            class="button button--danger"
            onClick={onReset}
            disabled={isSaving}
          >
            Reset to Defaults
          </button>
        </div>
      </div>

      <div class="settings-card">
        <h2 class="settings-card__title">Debug Information</h2>

        <div style={{ fontSize: '13px', fontFamily: 'monospace', color: 'var(--color-gray-600)' }}>
          <p>Extension Version: 0.1.0</p>
          <p>Enabled Languages: {settings.enabledLanguages.join(', ')}</p>
          <p>Enabled Categories: {settings.enabledCategories.join(', ')}</p>
          <p>Filter Mode: {settings.filterMode}</p>
          <p>Filter Action: {settings.filterAction}</p>
          <p>Model Quality: {settings.modelQuality}</p>
          <p>Sensitivity: {(settings.sensitivity * 100).toFixed(0)}%</p>
          <p>Buffer Duration: {settings.bufferDuration}ms</p>
        </div>
      </div>
    </div>
  );
}
