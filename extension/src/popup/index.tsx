/**
 * ShudhVaani - Popup Entry Point
 */

import { render } from 'preact';
import { App } from './components/App';

// Render the app
const container = document.getElementById('app');
if (container) {
  render(<App />, container);
}
