/**
 * ShudhVaani - Options Page Entry Point
 */

import { render } from 'preact';
import { App } from './pages/App';

// Render the app
const container = document.getElementById('app');
if (container) {
  render(<App />, container);
}
