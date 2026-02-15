/**
 * ShudhVaani - Status Overlay
 * Shows filter status on the video player
 */

import { logger } from '@/shared/utils/logger';

const log = logger.child('StatusOverlay');

type OverlayStatus = 'active' | 'inactive' | 'processing' | 'filtering';
type FilterAction = 'mute' | 'beep' | 'duck';

/**
 * Status Overlay class
 */
export class StatusOverlay {
  private container: HTMLDivElement | null = null;
  private statusElement: HTMLDivElement | null = null;
  private filterIndicator: HTMLDivElement | null = null;
  private hideTimeout: ReturnType<typeof setTimeout> | null = null;
  private currentStatus: OverlayStatus = 'inactive';

  constructor() {
    this.createOverlay();
  }

  /**
   * Create the overlay DOM elements
   */
  private createOverlay(): void {
    // Create container
    this.container = document.createElement('div');
    this.container.id = 'shudhvaani-overlay';
    this.container.style.cssText = `
      position: fixed;
      top: 16px;
      right: 16px;
      z-index: 2147483647;
      pointer-events: none;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      transition: opacity 0.3s ease;
      opacity: 0;
    `;

    // Create status badge
    this.statusElement = document.createElement('div');
    this.statusElement.style.cssText = `
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 12px;
      border-radius: 8px;
      background: rgba(0, 0, 0, 0.8);
      color: white;
      font-size: 13px;
      font-weight: 500;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
      backdrop-filter: blur(8px);
    `;

    // Create status indicator dot
    const dot = document.createElement('div');
    dot.className = 'shudhvaani-dot';
    dot.style.cssText = `
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #1a1a1a;
    `;

    // Create status text
    const text = document.createElement('span');
    text.textContent = 'ClearAudio';

    this.statusElement.appendChild(dot);
    this.statusElement.appendChild(text);

    // Create filter indicator (shown when filtering)
    this.filterIndicator = document.createElement('div');
    this.filterIndicator.style.cssText = `
      display: none;
      margin-top: 8px;
      padding: 6px 12px;
      border-radius: 6px;
      background: rgba(26, 26, 26, 0.9);
      color: white;
      font-size: 12px;
      text-align: center;
    `;

    this.container.appendChild(this.statusElement);
    this.container.appendChild(this.filterIndicator);

    // Append to body
    document.body.appendChild(this.container);

    log.debug('Overlay created');
  }

  /**
   * Show the overlay with a status
   */
  show(status: OverlayStatus): void {
    if (!this.container || !this.statusElement) {return;}

    this.currentStatus = status;

    // Update dot color based on status
    const dot = this.statusElement.querySelector('.shudhvaani-dot') as HTMLDivElement;
    if (dot) {
      switch (status) {
        case 'active':
          dot.style.background = '#1a1a1a'; // Black
          break;
        case 'inactive':
          dot.style.background = '#a8a49c'; // Warm gray
          break;
        case 'processing':
          dot.style.background = '#5c5850'; // Dark warm gray
          break;
        case 'filtering':
          dot.style.background = '#252320'; // Near black
          break;
      }
    }

    // Show container
    this.container.style.opacity = '1';

    // Hide filter indicator if not filtering
    if (status !== 'filtering' && this.filterIndicator) {
      this.filterIndicator.style.display = 'none';
    }

    // Auto-hide after 3 seconds (except when processing/filtering)
    if (status === 'active' || status === 'inactive') {
      this.scheduleHide(3000);
    }
  }

  /**
   * Show filtering indicator
   */
  showFiltering(action: FilterAction): void {
    if (!this.filterIndicator || !this.container) {return;}

    let text = '';
    switch (action) {
      case 'mute':
        text = '🔇 Muted';
        break;
      case 'beep':
        text = '🔔 Censored';
        break;
      case 'duck':
        text = '🔉 Volume Lowered';
        break;
    }

    this.filterIndicator.textContent = text;
    this.filterIndicator.style.display = 'block';

    this.show('filtering');

    // Hide after 2 seconds
    this.scheduleHide(2000);
  }

  /**
   * Hide the overlay
   */
  hide(): void {
    if (!this.container) {return;}

    this.container.style.opacity = '0';

    if (this.hideTimeout) {
      clearTimeout(this.hideTimeout);
      this.hideTimeout = null;
    }
  }

  /**
   * Schedule auto-hide
   */
  private scheduleHide(delay: number): void {
    if (this.hideTimeout) {
      clearTimeout(this.hideTimeout);
    }

    this.hideTimeout = setTimeout(() => {
      this.hide();
      this.hideTimeout = null;
    }, delay);
  }

  /**
   * Update position based on video element
   */
  updatePosition(position: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'): void {
    if (!this.container) {return;}

    const positions = {
      'top-left': { top: '16px', right: 'auto', bottom: 'auto', left: '16px' },
      'top-right': { top: '16px', right: '16px', bottom: 'auto', left: 'auto' },
      'bottom-left': { top: 'auto', right: 'auto', bottom: '16px', left: '16px' },
      'bottom-right': { top: 'auto', right: '16px', bottom: '16px', left: 'auto' },
    };

    const pos = positions[position];
    this.container.style.top = pos.top;
    this.container.style.right = pos.right;
    this.container.style.bottom = pos.bottom;
    this.container.style.left = pos.left;
  }

  /**
   * Get current status
   */
  getStatus(): OverlayStatus {
    return this.currentStatus;
  }

  /**
   * Dispose of the overlay
   */
  dispose(): void {
    if (this.hideTimeout) {
      clearTimeout(this.hideTimeout);
      this.hideTimeout = null;
    }

    if (this.container?.parentNode) {
      this.container.parentNode.removeChild(this.container);
    }

    this.container = null;
    this.statusElement = null;
    this.filterIndicator = null;

    log.debug('Overlay disposed');
  }
}
