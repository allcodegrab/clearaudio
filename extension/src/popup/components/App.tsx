/**
 * ClearAudio - Popup App Component
 * Main application component with accessibility support
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import type { FilterMode, FilterStatistics, UserSettings } from '@/shared/types';
import { MessageType } from '@/shared/types';
import { DEFAULT_SETTINGS } from '@/shared/constants';
import { Header } from './Header';
import { StatusSection } from './StatusSection';
import { QuickSettings } from './QuickSettings';
import { StatsSection } from './StatsSection';
import { Footer } from './Footer';

/**
 * Send message to background script
 */
async function sendMessage<T, R>(type: MessageType, payload?: T): Promise<R | null> {
  try {
    const response = await chrome.runtime.sendMessage({
      type,
      payload: payload ?? null,
      timestamp: Date.now(),
    });
    return response.success ? response.data : null;
  } catch (error) {
    console.error('Failed to send message:', error);
    return null;
  }
}

/**
 * Main App Component with accessibility features
 */
export function App(): JSX.Element {
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [statistics, setStatistics] = useState<FilterStatistics | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState<string>('');
  const mainContentRef = useRef<HTMLElement>(null);

  // Load initial data
  useEffect(() => {
    async function loadData(): Promise<void> {
      try {
        const [loadedSettings, loadedStats] = await Promise.all([
          sendMessage<null, UserSettings>(MessageType.GET_SETTINGS),
          sendMessage<null, FilterStatistics>(MessageType.GET_STATISTICS),
        ]);

        if (loadedSettings) {
          setSettings(loadedSettings);
        }
        if (loadedStats) {
          setStatistics(loadedStats);
        }
      } catch (err) {
        setError('Failed to load settings');
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    }

    void loadData();
  }, []);

  /**
   * Announce message to screen readers
   */
  const announce = (message: string): void => {
    setAnnouncement(message);
    // Clear after announcement is read
    setTimeout(() => setAnnouncement(''), 1000);
  };

  /**
   * Handle toggle enabled
   */
  const handleToggleEnabled = async (): Promise<void> => {
    const result = await sendMessage<null, { enabled: boolean }>(MessageType.TOGGLE_ENABLED);
    if (result) {
      setSettings((prev) => ({ ...prev, enabled: result.enabled }));
      announce(result.enabled ? 'Filter enabled' : 'Filter disabled');
    }
  };

  /**
   * Handle mode change
   */
  const handleModeChange = async (mode: FilterMode): Promise<void> => {
    const result = await sendMessage<Partial<UserSettings>, UserSettings>(
      MessageType.UPDATE_SETTINGS,
      { filterMode: mode }
    );
    if (result) {
      setSettings(result);
      announce(`Filter mode changed to ${mode}`);
    }
  };

  /**
   * Handle open settings
   */
  const handleOpenSettings = (): void => {
    void chrome.runtime.openOptionsPage();
  };

  /**
   * Handle skip to main content
   */
  const handleSkipToMain = (e: Event): void => {
    e.preventDefault();
    mainContentRef.current?.focus();
  };

  if (isLoading) {
    return (
      <div class="loading" role="status" aria-label="Loading extension">
        <div class="loading__spinner" aria-hidden="true" />
        <span class="sr-only">Loading ClearAudio extension...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div class="error-message" role="alert" aria-live="assertive">
        <span class="sr-only">Error:</span>
        {error}
      </div>
    );
  }

  return (
    <div class="popup" role="application" aria-label="ClearAudio Filter">
      {/* Skip link for keyboard users */}
      <a
        href="#main-content"
        class="skip-link"
        onClick={handleSkipToMain}
      >
        Skip to main content
      </a>

      {/* Screen reader announcements */}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        class="sr-only"
      >
        {announcement}
      </div>

      <Header enabled={settings.enabled} onToggle={handleToggleEnabled} />

      <main
        id="main-content"
        ref={mainContentRef}
        tabIndex={-1}
        aria-label="Extension controls"
      >
        <StatusSection enabled={settings.enabled} />

        <QuickSettings
          mode={settings.filterMode}
          onModeChange={handleModeChange}
          languages={settings.enabledLanguages}
        />

        {statistics && <StatsSection statistics={statistics} />}
      </main>

      <Footer onOpenSettings={handleOpenSettings} />
    </div>
  );
}
