/**
 * ShudhVaani - Content Script
 * Injected into web pages to detect and filter audio
 */

import { logger } from '@/shared/utils/logger';
import type { Message, MessageResponse, TabState } from '@/shared/types';
import { ErrorCode, MessageType } from '@/shared/types';
import { MediaObserver } from './media-observer';
import { AudioController } from './audio-controller';
import { StatusOverlay } from './status-overlay';

const log = logger.child('Content');

// =============================================================================
// Global State
// =============================================================================

let isInitialized = false;
let isEnabled = false;
let mediaObserver: MediaObserver | null = null;
let audioController: AudioController | null = null;
let statusOverlay: StatusOverlay | null = null;

// =============================================================================
// Message Helpers
// =============================================================================

/**
 * Send message to background script
 */
async function sendMessage<T, R>(
  type: MessageType,
  payload: T
): Promise<MessageResponse<R>> {
  const message: Message<T> = {
    type,
    payload,
    timestamp: Date.now(),
  };

  try {
    return await chrome.runtime.sendMessage(message);
  } catch (error) {
    log.error('Failed to send message', { type, error });
    throw error;
  }
}

/**
 * Get current tab state from background
 * Note: Reserved for future use (e.g., displaying tab state in status overlay)
 */
// @ts-expect-error - Function kept for future implementation
// eslint-disable-next-line @typescript-eslint/no-unused-vars
async function getTabState(): Promise<TabState | null> {
  const response = await sendMessage<null, TabState | null>(
    MessageType.GET_TAB_STATE,
    null
  );
  return response.success ? (response.data ?? null) : null;
}

/**
 * Request activation from background
 */
async function requestActivation(): Promise<boolean> {
  const response = await sendMessage<{ mediaType: string; url: string }, { activated: boolean }>(
    MessageType.REQUEST_ACTIVATION,
    {
      mediaType: 'video',
      url: window.location.href,
    }
  );
  return response.success && response.data?.activated === true;
}

/**
 * Request deactivation from background
 */
async function requestDeactivation(): Promise<boolean> {
  const response = await sendMessage<null, { deactivated: boolean }>(
    MessageType.REQUEST_DEACTIVATION,
    null
  );
  return response.success && response.data?.deactivated === true;
}

/**
 * Report audio detection to background
 */
async function reportAudioDetected(hasAudio: boolean): Promise<void> {
  await sendMessage(MessageType.AUDIO_DETECTED, { hasAudio });
}

// =============================================================================
// Initialization
// =============================================================================

/**
 * Initialize the content script
 */
async function initialize(): Promise<void> {
  if (isInitialized) {
    log.warn('Content script already initialized');
    return;
  }

  log.info('Initializing content script', { url: window.location.href });

  try {
    // Check if extension is enabled
    const response = await sendMessage<null, { globalEnabled: boolean }>(
      MessageType.GET_STATUS,
      null
    );

    if (!response.success || !response.data?.globalEnabled) {
      log.info('Extension is disabled, not initializing');
      return;
    }

    // Initialize components
    mediaObserver = new MediaObserver({
      onMediaFound: (element: HTMLMediaElement): void => {
        void handleMediaFound(element);
      },
      onMediaRemoved: (element: HTMLMediaElement): void => {
        void handleMediaRemoved(element);
      },
    });

    audioController = new AudioController();
    statusOverlay = new StatusOverlay();

    // Start observing for media elements
    mediaObserver.start();

    // Listen for messages from background
    chrome.runtime.onMessage.addListener(handleBackgroundMessage);

    isInitialized = true;
    log.info('Content script initialized');
  } catch (error) {
    log.error('Failed to initialize content script', { error });
  }
}

/**
 * Handle media element found
 */
async function handleMediaFound(element: HTMLMediaElement): Promise<void> {
  log.info('Media element found', {
    tagName: element.tagName,
    src: element.src?.slice(0, 100),
  });

  // Request activation from background
  const activated = await requestActivation();

  if (activated) {
    isEnabled = true;

    // Setup audio controller for this element
    audioController?.attachToElement(element);

    // Report audio detection
    await reportAudioDetected(true);

    // Show status overlay
    statusOverlay?.show('active');

    log.info('Filtering activated for media element');
  }
}

/**
 * Handle media element removed
 */
async function handleMediaRemoved(element: HTMLMediaElement): Promise<void> {
  log.info('Media element removed');

  // Detach audio controller
  audioController?.detachFromElement(element);

  // Check if any media elements remain
  const hasMedia = mediaObserver?.hasMediaElements() ?? false;

  if (!hasMedia && isEnabled) {
    isEnabled = false;
    await requestDeactivation();
    await reportAudioDetected(false);
    statusOverlay?.hide();
  }
}

/**
 * Handle messages from background script
 */
function handleBackgroundMessage(
  message: Message,
  _sender: chrome.runtime.MessageSender,
  sendResponse: (response: MessageResponse) => void
): boolean {
  switch (message.type) {
    case MessageType.APPLY_FILTER:
      handleApplyFilter(message.payload as { action: string; duration: number });
      sendResponse({ success: true });
      break;

    case MessageType.RESTORE_AUDIO:
      handleRestoreAudio();
      sendResponse({ success: true });
      break;

    case MessageType.UPDATE_STATUS:
      handleUpdateStatus(message.payload as { status: string });
      sendResponse({ success: true });
      break;

    default:
      sendResponse({ success: false, error: { code: ErrorCode.UNKNOWN_ERROR, message: 'Unknown message type' } });
  }

  return true;
}

/**
 * Handle apply filter command
 */
function handleApplyFilter(payload: { action: string; duration: number }): void {
  log.info('Applying filter', payload);

  switch (payload.action) {
    case 'mute':
      audioController?.mute(payload.duration);
      statusOverlay?.showFiltering('mute');
      break;

    case 'beep':
      void audioController?.beep(1000, payload.duration);
      statusOverlay?.showFiltering('beep');
      break;

    case 'duck':
      audioController?.duck(0.2, payload.duration);
      statusOverlay?.showFiltering('duck');
      break;
  }
}

/**
 * Handle restore audio command
 */
function handleRestoreAudio(): void {
  log.info('Restoring audio');
  audioController?.restore();
  statusOverlay?.show('active');
}

/**
 * Handle status update
 */
function handleUpdateStatus(payload: { status: string }): void {
  log.debug('Status update', payload);
  statusOverlay?.show(payload.status as 'active' | 'inactive' | 'processing');
}

// =============================================================================
// Cleanup
// =============================================================================

/**
 * Cleanup content script
 */
function cleanup(): void {
  log.info('Cleaning up content script');

  mediaObserver?.stop();
  audioController?.dispose();
  statusOverlay?.dispose();

  mediaObserver = null;
  audioController = null;
  statusOverlay = null;

  isInitialized = false;
  isEnabled = false;
}

// Cleanup on page unload
window.addEventListener('unload', cleanup);

// =============================================================================
// Self-initialization
// =============================================================================

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    initialize().catch((error) => {
      log.error('Failed to initialize on DOMContentLoaded', { error });
    });
  });
} else {
  initialize().catch((error) => {
    log.error('Failed to initialize', { error });
  });
}
