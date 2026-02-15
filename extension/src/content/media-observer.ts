/**
 * ShudhVaani - Media Observer
 * Observes DOM for media elements (video/audio)
 */

import { logger } from '@/shared/utils/logger';

const log = logger.child('MediaObserver');

/**
 * Media observer callbacks
 */
interface MediaObserverCallbacks {
  onMediaFound: (element: HTMLMediaElement) => void;
  onMediaRemoved: (element: HTMLMediaElement) => void;
}

/**
 * Media Observer class
 */
export class MediaObserver {
  private callbacks: MediaObserverCallbacks;
  private observer: MutationObserver | null = null;
  private mediaElements = new Set<HTMLMediaElement>();
  private isRunning = false;

  constructor(callbacks: MediaObserverCallbacks) {
    this.callbacks = callbacks;
  }

  /**
   * Start observing for media elements
   */
  start(): void {
    if (this.isRunning) {
      log.warn('MediaObserver already running');
      return;
    }

    log.info('Starting media observer');

    // Find existing media elements
    this.findExistingMedia();

    // Create mutation observer for dynamically added media
    this.observer = new MutationObserver((mutations) => {
      this.handleMutations(mutations);
    });

    // Observe the entire document
    this.observer.observe(document.body, {
      childList: true,
      subtree: true,
    });

    this.isRunning = true;
    log.info('Media observer started', { existingMedia: this.mediaElements.size });
  }

  /**
   * Stop observing
   */
  stop(): void {
    if (!this.isRunning) {
      return;
    }

    log.info('Stopping media observer');

    this.observer?.disconnect();
    this.observer = null;
    this.mediaElements.clear();
    this.isRunning = false;
  }

  /**
   * Find existing media elements in the DOM
   */
  private findExistingMedia(): void {
    const videoElements = document.querySelectorAll('video');
    const audioElements = document.querySelectorAll('audio');

    videoElements.forEach((element) => this.addMediaElement(element));
    audioElements.forEach((element) => this.addMediaElement(element));
  }

  /**
   * Handle DOM mutations
   */
  private handleMutations(mutations: MutationRecord[]): void {
    for (const mutation of mutations) {
      // Check added nodes
      for (const node of mutation.addedNodes) {
        if (node instanceof HTMLElement) {
          this.checkElementForMedia(node);
        }
      }

      // Check removed nodes
      for (const node of mutation.removedNodes) {
        if (node instanceof HTMLElement) {
          this.checkRemovedElement(node);
        }
      }
    }
  }

  /**
   * Check element and its descendants for media
   */
  private checkElementForMedia(element: HTMLElement): void {
    // Check if the element itself is media
    if (element instanceof HTMLVideoElement || element instanceof HTMLAudioElement) {
      this.addMediaElement(element);
      return;
    }

    // Check descendants
    const videos = element.querySelectorAll('video');
    const audios = element.querySelectorAll('audio');

    videos.forEach((video) => this.addMediaElement(video));
    audios.forEach((audio) => this.addMediaElement(audio));
  }

  /**
   * Check removed element for media
   */
  private checkRemovedElement(element: HTMLElement): void {
    if (element instanceof HTMLVideoElement || element instanceof HTMLAudioElement) {
      this.removeMediaElement(element);
      return;
    }

    // Check if any tracked elements are descendants
    for (const media of this.mediaElements) {
      if (element.contains(media)) {
        this.removeMediaElement(media);
      }
    }
  }

  /**
   * Add a media element to tracking
   */
  private addMediaElement(element: HTMLMediaElement): void {
    if (this.mediaElements.has(element)) {
      return;
    }

    // Ignore very small elements (likely hidden or placeholder)
    if (element instanceof HTMLVideoElement) {
      if (element.videoWidth < 100 || element.videoHeight < 100) {
        // Wait for metadata to load
        element.addEventListener('loadedmetadata', () => {
          if (element.videoWidth >= 100 && element.videoHeight >= 100) {
            this.trackMediaElement(element);
          }
        }, { once: true });
        return;
      }
    }

    this.trackMediaElement(element);
  }

  /**
   * Track a media element
   */
  private trackMediaElement(element: HTMLMediaElement): void {
    if (this.mediaElements.has(element)) {
      return;
    }

    this.mediaElements.add(element);

    log.info('Media element added', {
      tagName: element.tagName,
      src: element.src?.slice(0, 50),
      width: element instanceof HTMLVideoElement ? element.videoWidth : undefined,
      height: element instanceof HTMLVideoElement ? element.videoHeight : undefined,
    });

    // Add event listeners
    element.addEventListener('play', () => this.handleMediaPlay(element));
    element.addEventListener('pause', () => this.handleMediaPause(element));
    element.addEventListener('ended', () => this.handleMediaEnded(element));

    // Notify callback
    this.callbacks.onMediaFound(element);
  }

  /**
   * Remove a media element from tracking
   */
  private removeMediaElement(element: HTMLMediaElement): void {
    if (!this.mediaElements.has(element)) {
      return;
    }

    this.mediaElements.delete(element);

    log.info('Media element removed', { tagName: element.tagName });

    // Notify callback
    this.callbacks.onMediaRemoved(element);
  }

  /**
   * Handle media play event
   */
  private handleMediaPlay(element: HTMLMediaElement): void {
    log.debug('Media playing', { tagName: element.tagName });
  }

  /**
   * Handle media pause event
   */
  private handleMediaPause(element: HTMLMediaElement): void {
    log.debug('Media paused', { tagName: element.tagName });
  }

  /**
   * Handle media ended event
   */
  private handleMediaEnded(element: HTMLMediaElement): void {
    log.debug('Media ended', { tagName: element.tagName });
  }

  /**
   * Check if any media elements are being tracked
   */
  hasMediaElements(): boolean {
    return this.mediaElements.size > 0;
  }

  /**
   * Get all tracked media elements
   */
  getMediaElements(): HTMLMediaElement[] {
    return Array.from(this.mediaElements);
  }

  /**
   * Get the primary media element (largest video or first audio)
   */
  getPrimaryMediaElement(): HTMLMediaElement | null {
    let primary: HTMLMediaElement | null = null;
    let maxArea = 0;

    for (const element of this.mediaElements) {
      if (element instanceof HTMLVideoElement) {
        const area = element.videoWidth * element.videoHeight;
        if (area > maxArea) {
          maxArea = area;
          primary = element;
        }
      } else {
        primary ??= element;
      }
    }

    return primary;
  }
}
