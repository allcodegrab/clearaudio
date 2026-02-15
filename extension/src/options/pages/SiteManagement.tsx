/**
 * ShudhVaani - Site Management Settings Page
 *
 * Allows users to manage site-specific filtering:
 * - All sites mode: Filter on all websites
 * - Whitelist mode: Only filter on specific sites
 * - Blacklist mode: Filter everywhere except specific sites
 */

import { useState } from 'preact/hooks';
import type { SiteManagementMode, SiteManagementSettings, UserSettings } from '@/shared/types';

interface SiteManagementProps {
  settings: UserSettings;
  onSave: (updates: Partial<UserSettings>) => Promise<void>;
  isSaving: boolean;
}

/**
 * Validate URL/domain format
 */
function isValidDomain(domain: string): boolean {
  // Simple domain validation - allows domain.com, subdomain.domain.com, etc.
  const domainPattern = /^([a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$/;
  return domainPattern.test(domain);
}

/**
 * Extract domain from URL or domain string
 */
function extractDomain(input: string): string {
  let domain = input.trim().toLowerCase();

  // Remove protocol if present
  domain = domain.replace(/^https?:\/\//, '');

  // Remove path if present
  const pathParts = domain.split('/');
  domain = pathParts[0] ?? '';

  // Remove port if present
  const portParts = domain.split(':');
  domain = portParts[0] ?? '';

  // Remove www. prefix for consistency
  domain = domain.replace(/^www\./, '');

  return domain;
}

/**
 * Site list editor component
 */
function SiteListEditor({
  title,
  description,
  sites,
  onAdd,
  onRemove,
  placeholder,
  isSaving,
  emptyMessage,
}: {
  title: string;
  description: string;
  sites: readonly string[];
  onAdd: (site: string) => void;
  onRemove: (site: string) => void;
  placeholder: string;
  isSaving: boolean;
  emptyMessage: string;
}): JSX.Element {
  const [newSite, setNewSite] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleAdd = (): void => {
    const domain = extractDomain(newSite);

    if (!domain) {
      setError('Please enter a website');
      return;
    }

    if (!isValidDomain(domain)) {
      setError('Please enter a valid domain (e.g., youtube.com)');
      return;
    }

    if (sites.includes(domain)) {
      setError('Site already in the list');
      return;
    }

    onAdd(domain);
    setNewSite('');
    setError(null);
  };

  const handleKeyPress = (e: KeyboardEvent): void => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAdd();
    }
  };

  return (
    <div class="settings-card">
      <h2 class="settings-card__title">{title}</h2>
      <p class="settings-card__description">{description}</p>

      <div class="word-input-row">
        <input
          type="text"
          class={`input ${error ? 'input--error' : ''}`}
          value={newSite}
          onInput={(e) => {
            setNewSite((e.target as HTMLInputElement).value);
            setError(null);
          }}
          onKeyPress={handleKeyPress}
          placeholder={placeholder}
          disabled={isSaving}
        />
        <button
          type="button"
          class="button button--primary"
          onClick={handleAdd}
          disabled={isSaving || !newSite.trim()}
        >
          Add
        </button>
      </div>

      {error && <div class="input-error">{error}</div>}

      {sites.length === 0 ? (
        <div class="empty-list">{emptyMessage}</div>
      ) : (
        <div class="site-list">
          {sites.map((site) => (
            <div key={site} class="site-tag">
              <span class="site-tag__icon">
                <svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z" />
                </svg>
              </span>
              <span class="site-tag__text">{site}</span>
              <button
                type="button"
                class="site-tag__remove"
                onClick={() => onRemove(site)}
                disabled={isSaving}
                aria-label={`Remove ${site}`}
              >
                <svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16">
                  <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
                </svg>
              </button>
            </div>
          ))}
        </div>
      )}

      {sites.length > 0 && (
        <div class="word-count">
          {sites.length} site{sites.length !== 1 ? 's' : ''}
        </div>
      )}
    </div>
  );
}

/**
 * Site Management Component
 */
export function SiteManagement({ settings, onSave, isSaving }: SiteManagementProps): JSX.Element {
  const { siteManagement } = settings;

  const updateSiteManagement = async (updates: Partial<SiteManagementSettings>): Promise<void> => {
    await onSave({
      siteManagement: {
        ...siteManagement,
        ...updates,
      },
    });
  };

  const handleModeChange = (mode: SiteManagementMode): void => {
    void updateSiteManagement({ mode });
  };

  const addToWhitelist = (site: string): void => {
    // Remove from blacklist if present
    const newBlacklist = siteManagement.blacklist.filter((s) => s !== site);
    void updateSiteManagement({
      whitelist: [...siteManagement.whitelist, site],
      blacklist: newBlacklist,
    });
  };

  const removeFromWhitelist = (site: string): void => {
    void updateSiteManagement({
      whitelist: siteManagement.whitelist.filter((s) => s !== site),
    });
  };

  const addToBlacklist = (site: string): void => {
    // Remove from whitelist if present
    const newWhitelist = siteManagement.whitelist.filter((s) => s !== site);
    void updateSiteManagement({
      blacklist: [...siteManagement.blacklist, site],
      whitelist: newWhitelist,
    });
  };

  const removeFromBlacklist = (site: string): void => {
    void updateSiteManagement({
      blacklist: siteManagement.blacklist.filter((s) => s !== site),
    });
  };

  const modeDescriptions: Record<SiteManagementMode, string> = {
    all: 'Filter content on all websites',
    whitelist: 'Only filter content on sites you specify',
    blacklist: 'Filter everywhere except sites you specify',
  };

  return (
    <div>
      <header class="page-header">
        <h1 class="page-header__title">Site Management</h1>
        <p class="page-header__description">
          Control which websites ClearAudio filters audio on
        </p>
      </header>

      <div class="settings-card">
        <h2 class="settings-card__title">Filter Mode</h2>
        <p class="settings-card__description">
          Choose how filtering is applied across websites
        </p>

        <div class="radio-group">
          <label class={`radio-option ${siteManagement.mode === 'all' ? 'radio-option--selected' : ''}`}>
            <input
              type="radio"
              name="siteMode"
              value="all"
              checked={siteManagement.mode === 'all'}
              onChange={() => handleModeChange('all')}
              disabled={isSaving}
            />
            <div class="radio-option__content">
              <span class="radio-option__title">All Sites</span>
              <span class="radio-option__description">{modeDescriptions.all}</span>
            </div>
          </label>

          <label class={`radio-option ${siteManagement.mode === 'whitelist' ? 'radio-option--selected' : ''}`}>
            <input
              type="radio"
              name="siteMode"
              value="whitelist"
              checked={siteManagement.mode === 'whitelist'}
              onChange={() => handleModeChange('whitelist')}
              disabled={isSaving}
            />
            <div class="radio-option__content">
              <span class="radio-option__title">Whitelist Only</span>
              <span class="radio-option__description">{modeDescriptions.whitelist}</span>
            </div>
          </label>

          <label class={`radio-option ${siteManagement.mode === 'blacklist' ? 'radio-option--selected' : ''}`}>
            <input
              type="radio"
              name="siteMode"
              value="blacklist"
              checked={siteManagement.mode === 'blacklist'}
              onChange={() => handleModeChange('blacklist')}
              disabled={isSaving}
            />
            <div class="radio-option__content">
              <span class="radio-option__title">Blacklist Exclusion</span>
              <span class="radio-option__description">{modeDescriptions.blacklist}</span>
            </div>
          </label>
        </div>
      </div>

      {siteManagement.mode === 'whitelist' && (
        <SiteListEditor
          title="Whitelisted Sites"
          description="Filtering will ONLY be active on these sites"
          sites={siteManagement.whitelist}
          onAdd={addToWhitelist}
          onRemove={removeFromWhitelist}
          placeholder="Enter website (e.g., youtube.com)"
          isSaving={isSaving}
          emptyMessage="No sites whitelisted. Add sites to enable filtering on them."
        />
      )}

      {siteManagement.mode === 'blacklist' && (
        <SiteListEditor
          title="Blacklisted Sites"
          description="Filtering will be DISABLED on these sites"
          sites={siteManagement.blacklist}
          onAdd={addToBlacklist}
          onRemove={removeFromBlacklist}
          placeholder="Enter website (e.g., example.com)"
          isSaving={isSaving}
          emptyMessage="No sites blacklisted. Add sites to disable filtering on them."
        />
      )}

      {siteManagement.mode === 'all' && (
        <div class="settings-card settings-card--info">
          <h3 class="settings-card__subtitle">All Sites Mode</h3>
          <p>
            ClearAudio will filter content on all websites that play audio. This is the
            recommended setting for comprehensive protection.
          </p>
        </div>
      )}

      <div class="settings-card settings-card--info">
        <h3 class="settings-card__subtitle">Supported Streaming Platforms</h3>
        <p class="mb-2">ClearAudio works best with these platforms:</p>
        <div class="platform-grid">
          <span class="platform-tag">YouTube</span>
          <span class="platform-tag">Netflix</span>
          <span class="platform-tag">Disney+ Hotstar</span>
          <span class="platform-tag">Amazon Prime Video</span>
          <span class="platform-tag">SonyLIV</span>
          <span class="platform-tag">ZEE5</span>
          <span class="platform-tag">JioCinema</span>
        </div>
      </div>
    </div>
  );
}
