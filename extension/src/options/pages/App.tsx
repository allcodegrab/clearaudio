/**
 * ShudhVaani - Options App Component
 */

import { useEffect, useState } from 'preact/hooks';
import type { UserSettings } from '@/shared/types';
import { MessageType } from '@/shared/types';
import { DEFAULT_SETTINGS } from '@/shared/constants';
import { type PageId, Sidebar } from '../components/Sidebar';
import { GeneralSettings } from './GeneralSettings';
import { LanguageSettings } from './LanguageSettings';
import { CategorySettings } from './CategorySettings';
import { CustomWordsSettings } from './CustomWordsSettings';
import { SiteManagement } from './SiteManagement';
import { StatisticsPage } from './StatisticsPage';
import { AdvancedSettings } from './AdvancedSettings';
import { AboutPage } from './AboutPage';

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
 * Main App Component
 */
export function App(): JSX.Element {
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [currentPage, setCurrentPage] = useState<PageId>('general');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // Load initial settings
  useEffect(() => {
    async function loadSettings(): Promise<void> {
      const loadedSettings = await sendMessage<null, UserSettings>(MessageType.GET_SETTINGS);
      if (loadedSettings) {
        setSettings(loadedSettings);
      }
      setIsLoading(false);
    }

    void loadSettings();

    // Check for onboarding query param
    const params = new URLSearchParams(window.location.search);
    if (params.get('onboarding') === 'true') {
      setCurrentPage('languages');
    }
  }, []);

  // Show toast
  const showToast = (message: string, type: 'success' | 'error' = 'success'): void => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  // Save settings
  const saveSettings = async (updates: Partial<UserSettings>): Promise<void> => {
    setIsSaving(true);
    try {
      const result = await sendMessage<Partial<UserSettings>, UserSettings>(
        MessageType.UPDATE_SETTINGS,
        updates
      );
      if (result) {
        setSettings(result);
        showToast('Settings saved');
      }
    } catch (_error) {
      showToast('Failed to save settings', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  // Reset settings
  const resetSettings = async (): Promise<void> => {
    if (!confirm('Are you sure you want to reset all settings to defaults?')) {
      return;
    }

    setIsSaving(true);
    try {
      // Reset to defaults by sending default settings
      const result = await sendMessage<Partial<UserSettings>, UserSettings>(
        MessageType.UPDATE_SETTINGS,
        DEFAULT_SETTINGS
      );
      if (result) {
        setSettings(result);
        showToast('Settings reset to defaults');
      }
    } catch (_error) {
      showToast('Failed to reset settings', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div class="loading">
        <div class="loading__spinner" />
      </div>
    );
  }

  const renderPage = (): JSX.Element => {
    switch (currentPage) {
      case 'general':
        return (
          <GeneralSettings
            settings={settings}
            onSave={saveSettings}
            isSaving={isSaving}
          />
        );
      case 'languages':
        return (
          <LanguageSettings
            settings={settings}
            onSave={saveSettings}
            isSaving={isSaving}
          />
        );
      case 'categories':
        return (
          <CategorySettings
            settings={settings}
            onSave={saveSettings}
            isSaving={isSaving}
          />
        );
      case 'customWords':
        return (
          <CustomWordsSettings
            settings={settings}
            onSave={saveSettings}
            isSaving={isSaving}
          />
        );
      case 'sites':
        return (
          <SiteManagement
            settings={settings}
            onSave={saveSettings}
            isSaving={isSaving}
          />
        );
      case 'statistics':
        return <StatisticsPage />;
      case 'advanced':
        return (
          <AdvancedSettings
            settings={settings}
            onSave={saveSettings}
            onReset={resetSettings}
            isSaving={isSaving}
          />
        );
      case 'about':
        return <AboutPage />;
      default:
        return null;
    }
  };

  return (
    <div class="options-layout">
      <Sidebar currentPage={currentPage} onPageChange={setCurrentPage} />

      <main class="main-content">{renderPage()}</main>

      {toast && <div class={`toast toast--${toast.type}`}>{toast.message}</div>}
    </div>
  );
}
