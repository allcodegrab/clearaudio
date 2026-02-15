/**
 * ShudhVaani - Onboarding Entry Point
 * Welcome and setup flow for new users
 */

import { render } from 'preact';
import { OnboardingApp } from './components/OnboardingApp';
import './styles/onboarding.css';

const rootElement = document.getElementById('app');

if (rootElement) {
  render(<OnboardingApp />, rootElement);
} else {
  console.error('Root element not found');
}
