/**
 * ShudhVaani - Onboarding App Component
 * Main onboarding flow controller
 */

import { useCallback, useEffect, useState } from 'preact/hooks';
import type { FilterCategory, LanguageCode, UserSettings } from '@/shared/types';
import { MessageType } from '@/shared/types';
import { SUPPORTED_LANGUAGES } from '@/shared/constants';
import { WelcomeStep } from './steps/WelcomeStep';
import { LanguageStep } from './steps/LanguageStep';
import { CategoryStep } from './steps/CategoryStep';
import { PermissionStep } from './steps/PermissionStep';
import { CompletionStep } from './steps/CompletionStep';
import { ProgressIndicator } from './ProgressIndicator';

/**
 * Onboarding steps
 */
type OnboardingStep = 'welcome' | 'languages' | 'categories' | 'permissions' | 'complete';

const STEPS: OnboardingStep[] = ['welcome', 'languages', 'categories', 'permissions', 'complete'];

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
    return response?.success ? response.data : null;
  } catch (error) {
    console.error('Failed to send message:', error);
    return null;
  }
}

/**
 * Detect user's preferred language from browser
 */
function detectBrowserLanguage(): LanguageCode {
  const browserLang = navigator.language.split('-')[0];
  const supportedCodes = Object.keys(SUPPORTED_LANGUAGES) as LanguageCode[];

  if (supportedCodes.includes(browserLang as LanguageCode)) {
    return browserLang as LanguageCode;
  }

  // Default to English
  return 'en';
}

/**
 * Onboarding App Component
 */
export function OnboardingApp(): JSX.Element {
  const [currentStep, setCurrentStep] = useState<OnboardingStep>('welcome');
  const [selectedLanguages, setSelectedLanguages] = useState<LanguageCode[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<FilterCategory[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Detect browser language on mount
  useEffect(() => {
    const detectedLang = detectBrowserLanguage();
    setSelectedLanguages([detectedLang]);

    // Enable all categories by default
    setSelectedCategories(['profanity', 'casteism', 'sexism', 'communalism', 'aggression']);
  }, []);

  /**
   * Get current step index
   */
  const currentStepIndex = STEPS.indexOf(currentStep);

  /**
   * Navigate to next step
   */
  const goToNextStep = useCallback(() => {
    const nextIndex = currentStepIndex + 1;
    const nextStep = STEPS[nextIndex];
    if (nextIndex < STEPS.length && nextStep !== undefined) {
      setCurrentStep(nextStep);
    }
  }, [currentStepIndex]);

  /**
   * Navigate to previous step
   */
  const goToPreviousStep = useCallback(() => {
    const prevIndex = currentStepIndex - 1;
    const prevStep = STEPS[prevIndex];
    if (prevIndex >= 0 && prevStep !== undefined) {
      setCurrentStep(prevStep);
    }
  }, [currentStepIndex]);

  /**
   * Toggle language selection
   */
  const toggleLanguage = useCallback((code: LanguageCode) => {
    setSelectedLanguages((prev) => {
      if (prev.includes(code)) {
        // Don't allow removing the last language
        if (prev.length === 1) {return prev;}
        return prev.filter((c) => c !== code);
      }
      return [...prev, code];
    });
  }, []);

  /**
   * Toggle category selection
   */
  const toggleCategory = useCallback((category: FilterCategory) => {
    setSelectedCategories((prev) => {
      if (prev.includes(category)) {
        // Allow removing all categories
        return prev.filter((c) => c !== category);
      }
      return [...prev, category];
    });
  }, []);

  /**
   * Complete onboarding and save settings
   */
  const completeOnboarding = useCallback(async () => {
    setIsLoading(true);

    try {
      // Build settings object
      const primaryLang = selectedLanguages[0];
      if (!primaryLang) {
        console.error('No language selected');
        return;
      }

      const settings: Partial<UserSettings> = {
        enabled: true,
        enabledLanguages: selectedLanguages,
        primaryLanguage: primaryLang,
        enabledCategories: selectedCategories,
        onboardingCompleted: true,
        firstInstallDate: Date.now(),
      };

      // Save settings via background script
      await sendMessage(MessageType.UPDATE_SETTINGS, settings);

      // Navigate to completion
      goToNextStep();
    } catch (error) {
      console.error('Failed to save settings:', error);
    } finally {
      setIsLoading(false);
    }
  }, [selectedLanguages, selectedCategories, goToNextStep]);

  /**
   * Finish onboarding and close tab
   */
  const finishOnboarding = useCallback(() => {
    // Open the popup or close the tab
    window.close();
  }, []);

  /**
   * Render current step content
   */
  const renderStep = (): JSX.Element => {
    switch (currentStep) {
      case 'welcome':
        return <WelcomeStep onNext={goToNextStep} />;

      case 'languages':
        return (
          <LanguageStep
            selectedLanguages={selectedLanguages}
            onToggle={toggleLanguage}
            onNext={goToNextStep}
            onBack={goToPreviousStep}
          />
        );

      case 'categories':
        return (
          <CategoryStep
            selectedCategories={selectedCategories}
            onToggle={toggleCategory}
            onNext={goToNextStep}
            onBack={goToPreviousStep}
          />
        );

      case 'permissions':
        return (
          <PermissionStep
            onNext={completeOnboarding}
            onBack={goToPreviousStep}
            onSkip={completeOnboarding}
            isLoading={isLoading}
          />
        );

      case 'complete':
        return (
          <CompletionStep
            selectedLanguages={selectedLanguages}
            selectedCategories={selectedCategories}
            onFinish={finishOnboarding}
          />
        );

      default:
        return null;
    }
  };

  return (
    <div class="onboarding" role="main" aria-label="ClearAudio Setup Wizard">
      <header class="onboarding-header">
        <svg
          class="onboarding-header__logo"
          viewBox="0 0 128 128"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" style="stop-color:#6366f1" />
              <stop offset="100%" style="stop-color:#4f46e5" />
            </linearGradient>
          </defs>
          <circle cx="64" cy="64" r="60" fill="url(#gradient)" />
          <path
            d="M64 20 L100 35 L100 65 C100 85 85 100 64 110 C43 100 28 85 28 65 L28 35 Z"
            fill="white"
            fill-opacity="0.95"
          />
          <g transform="translate(64, 62)">
            <circle cx="0" cy="0" r="8" fill="#6366f1" />
            <path
              d="M12 -12 Q20 0 12 12"
              fill="none"
              stroke="#6366f1"
              stroke-width="4"
              stroke-linecap="round"
            />
            <path
              d="M20 -20 Q32 0 20 20"
              fill="none"
              stroke="#6366f1"
              stroke-width="4"
              stroke-linecap="round"
              opacity="0.7"
            />
          </g>
        </svg>

        <h1 class="onboarding-header__title">Welcome to ClearAudio</h1>
        <p class="onboarding-header__subtitle" aria-label="Clean Audio for Everyone">
          Privacy-first audio content filter
        </p>
      </header>

      {currentStep !== 'welcome' && currentStep !== 'complete' && (
        <ProgressIndicator
          steps={STEPS.filter((s) => s !== 'welcome' && s !== 'complete')}
          currentStep={currentStep}
        />
      )}

      <div class="onboarding__content">{renderStep()}</div>
    </div>
  );
}
