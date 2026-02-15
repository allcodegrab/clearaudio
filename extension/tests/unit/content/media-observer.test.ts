/**
 * ShudhVaani - Media Observer Unit Tests
 *
 * Tests for the media element observer in content scripts
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { MediaObserver } from '@/content/media-observer';

// =============================================================================
// Mock Setup
// =============================================================================

// Mock MutationObserver
class MockMutationObserver {
  private callback: MutationCallback;
  private isObserving = false;

  constructor(callback: MutationCallback) {
    this.callback = callback;
  }

  observe(_target: Node, _options?: MutationObserverInit): void {
    this.isObserving = true;
  }

  disconnect(): void {
    this.isObserving = false;
  }

  // Test helper to trigger mutations
  trigger(mutations: MutationRecord[]): void {
    if (this.isObserving) {
      this.callback(mutations, this as unknown as MutationObserver);
    }
  }

  takeRecords(): MutationRecord[] {
    return [];
  }
}

// Store the mock instance for testing
let mockObserverInstance: MockMutationObserver | null = null;

vi.stubGlobal('MutationObserver', class extends MockMutationObserver {
  constructor(callback: MutationCallback) {
    super(callback);
    mockObserverInstance = this;
  }
});

// =============================================================================
// Test Setup
// =============================================================================

describe('MediaObserver', () => {
  let mediaObserver: MediaObserver;
  let callbacks: {
    onMediaFound: ReturnType<typeof vi.fn>;
    onMediaRemoved: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    // Reset DOM
    document.body.innerHTML = '';
    mockObserverInstance = null;

    // Create callbacks
    callbacks = {
      onMediaFound: vi.fn(),
      onMediaRemoved: vi.fn(),
    };

    mediaObserver = new MediaObserver(callbacks);
  });

  afterEach(() => {
    mediaObserver.stop();
    vi.clearAllMocks();
  });

  // ---------------------------------------------------------------------------
  // Initialization Tests
  // ---------------------------------------------------------------------------

  describe('initialization', () => {
    it('should create a new instance', () => {
      expect(mediaObserver).toBeInstanceOf(MediaObserver);
    });

    it('should not be observing before start', () => {
      expect(mediaObserver.hasMediaElements()).toBe(false);
    });

    it('should start MutationObserver on start', () => {
      mediaObserver.start();
      expect(mockObserverInstance).not.toBeNull();
    });

    it('should not start twice', () => {
      mediaObserver.start();
      const firstInstance = mockObserverInstance;
      mediaObserver.start(); // Second call should be ignored
      expect(mockObserverInstance).toBe(firstInstance);
    });
  });

  // ---------------------------------------------------------------------------
  // Existing Media Detection Tests
  // ---------------------------------------------------------------------------

  describe('existing media detection', () => {
    it('should find existing video elements', () => {
      // Add video to DOM before starting
      const video = document.createElement('video');
      Object.defineProperty(video, 'videoWidth', { value: 1920 });
      Object.defineProperty(video, 'videoHeight', { value: 1080 });
      document.body.appendChild(video);

      mediaObserver.start();

      expect(callbacks.onMediaFound).toHaveBeenCalledTimes(1);
      expect(callbacks.onMediaFound).toHaveBeenCalledWith(video);
    });

    it('should find existing audio elements', () => {
      // Add audio to DOM before starting
      const audio = document.createElement('audio');
      document.body.appendChild(audio);

      mediaObserver.start();

      expect(callbacks.onMediaFound).toHaveBeenCalledTimes(1);
      expect(callbacks.onMediaFound).toHaveBeenCalledWith(audio);
    });

    it('should find multiple media elements', () => {
      const video = document.createElement('video');
      Object.defineProperty(video, 'videoWidth', { value: 1920 });
      Object.defineProperty(video, 'videoHeight', { value: 1080 });
      const audio = document.createElement('audio');
      document.body.appendChild(video);
      document.body.appendChild(audio);

      mediaObserver.start();

      expect(callbacks.onMediaFound).toHaveBeenCalledTimes(2);
    });

    it('should report hasMediaElements correctly', () => {
      const video = document.createElement('video');
      Object.defineProperty(video, 'videoWidth', { value: 1920 });
      Object.defineProperty(video, 'videoHeight', { value: 1080 });
      document.body.appendChild(video);

      mediaObserver.start();

      expect(mediaObserver.hasMediaElements()).toBe(true);
    });
  });

  // ---------------------------------------------------------------------------
  // Dynamic Media Detection Tests
  // ---------------------------------------------------------------------------

  describe('dynamic media detection', () => {
    it('should detect dynamically added video', () => {
      mediaObserver.start();

      // Create video
      const video = document.createElement('video');
      Object.defineProperty(video, 'videoWidth', { value: 1920 });
      Object.defineProperty(video, 'videoHeight', { value: 1080 });

      // Simulate mutation
      const mutation: Partial<MutationRecord> = {
        addedNodes: [video] as unknown as NodeList,
        removedNodes: [] as unknown as NodeList,
        type: 'childList',
        target: document.body,
        previousSibling: null,
        nextSibling: null,
        attributeName: null,
        attributeNamespace: null,
        oldValue: null,
      };

      mockObserverInstance?.trigger([mutation as MutationRecord]);

      expect(callbacks.onMediaFound).toHaveBeenCalledWith(video);
    });

    it('should detect video nested in added element', () => {
      mediaObserver.start();

      // Create container with nested video
      const container = document.createElement('div');
      const video = document.createElement('video');
      Object.defineProperty(video, 'videoWidth', { value: 1920 });
      Object.defineProperty(video, 'videoHeight', { value: 1080 });
      container.appendChild(video);

      // Simulate mutation
      const mutation: Partial<MutationRecord> = {
        addedNodes: [container] as unknown as NodeList,
        removedNodes: [] as unknown as NodeList,
        type: 'childList',
        target: document.body,
        previousSibling: null,
        nextSibling: null,
        attributeName: null,
        attributeNamespace: null,
        oldValue: null,
      };

      mockObserverInstance?.trigger([mutation as MutationRecord]);

      expect(callbacks.onMediaFound).toHaveBeenCalledWith(video);
    });

    it('should not duplicate media elements', () => {
      const video = document.createElement('video');
      Object.defineProperty(video, 'videoWidth', { value: 1920 });
      Object.defineProperty(video, 'videoHeight', { value: 1080 });
      document.body.appendChild(video);

      mediaObserver.start();

      // Try adding same video again
      const mutation: Partial<MutationRecord> = {
        addedNodes: [video] as unknown as NodeList,
        removedNodes: [] as unknown as NodeList,
        type: 'childList',
        target: document.body,
        previousSibling: null,
        nextSibling: null,
        attributeName: null,
        attributeNamespace: null,
        oldValue: null,
      };

      mockObserverInstance?.trigger([mutation as MutationRecord]);

      expect(callbacks.onMediaFound).toHaveBeenCalledTimes(1);
    });
  });

  // ---------------------------------------------------------------------------
  // Media Removal Tests
  // ---------------------------------------------------------------------------

  describe('media removal detection', () => {
    it('should detect removed video', () => {
      const video = document.createElement('video');
      Object.defineProperty(video, 'videoWidth', { value: 1920 });
      Object.defineProperty(video, 'videoHeight', { value: 1080 });
      document.body.appendChild(video);

      mediaObserver.start();

      // Simulate removal
      const mutation: Partial<MutationRecord> = {
        addedNodes: [] as unknown as NodeList,
        removedNodes: [video] as unknown as NodeList,
        type: 'childList',
        target: document.body,
        previousSibling: null,
        nextSibling: null,
        attributeName: null,
        attributeNamespace: null,
        oldValue: null,
      };

      mockObserverInstance?.trigger([mutation as MutationRecord]);

      expect(callbacks.onMediaRemoved).toHaveBeenCalledWith(video);
    });

    it('should detect video removed via parent removal', () => {
      const container = document.createElement('div');
      const video = document.createElement('video');
      Object.defineProperty(video, 'videoWidth', { value: 1920 });
      Object.defineProperty(video, 'videoHeight', { value: 1080 });
      container.appendChild(video);
      document.body.appendChild(container);

      mediaObserver.start();

      // Simulate container removal
      const mutation: Partial<MutationRecord> = {
        addedNodes: [] as unknown as NodeList,
        removedNodes: [container] as unknown as NodeList,
        type: 'childList',
        target: document.body,
        previousSibling: null,
        nextSibling: null,
        attributeName: null,
        attributeNamespace: null,
        oldValue: null,
      };

      mockObserverInstance?.trigger([mutation as MutationRecord]);

      expect(callbacks.onMediaRemoved).toHaveBeenCalledWith(video);
    });

    it('should update hasMediaElements after removal', () => {
      const video = document.createElement('video');
      Object.defineProperty(video, 'videoWidth', { value: 1920 });
      Object.defineProperty(video, 'videoHeight', { value: 1080 });
      document.body.appendChild(video);

      mediaObserver.start();

      expect(mediaObserver.hasMediaElements()).toBe(true);

      // Simulate removal
      const mutation: Partial<MutationRecord> = {
        addedNodes: [] as unknown as NodeList,
        removedNodes: [video] as unknown as NodeList,
        type: 'childList',
        target: document.body,
        previousSibling: null,
        nextSibling: null,
        attributeName: null,
        attributeNamespace: null,
        oldValue: null,
      };

      mockObserverInstance?.trigger([mutation as MutationRecord]);

      expect(mediaObserver.hasMediaElements()).toBe(false);
    });
  });

  // ---------------------------------------------------------------------------
  // Media Element Retrieval Tests
  // ---------------------------------------------------------------------------

  describe('media element retrieval', () => {
    it('should return all tracked media elements', () => {
      const video = document.createElement('video');
      Object.defineProperty(video, 'videoWidth', { value: 1920 });
      Object.defineProperty(video, 'videoHeight', { value: 1080 });
      const audio = document.createElement('audio');
      document.body.appendChild(video);
      document.body.appendChild(audio);

      mediaObserver.start();

      const elements = mediaObserver.getMediaElements();
      expect(elements).toHaveLength(2);
      expect(elements).toContain(video);
      expect(elements).toContain(audio);
    });

    it('should return primary media element (largest video)', () => {
      const smallVideo = document.createElement('video');
      Object.defineProperty(smallVideo, 'videoWidth', { value: 320 });
      Object.defineProperty(smallVideo, 'videoHeight', { value: 240 });

      const largeVideo = document.createElement('video');
      Object.defineProperty(largeVideo, 'videoWidth', { value: 1920 });
      Object.defineProperty(largeVideo, 'videoHeight', { value: 1080 });

      document.body.appendChild(smallVideo);
      document.body.appendChild(largeVideo);

      mediaObserver.start();

      const primary = mediaObserver.getPrimaryMediaElement();
      expect(primary).toBe(largeVideo);
    });

    it('should return audio as primary if no video', () => {
      const audio = document.createElement('audio');
      document.body.appendChild(audio);

      mediaObserver.start();

      const primary = mediaObserver.getPrimaryMediaElement();
      expect(primary).toBe(audio);
    });

    it('should return null if no media elements', () => {
      mediaObserver.start();

      const primary = mediaObserver.getPrimaryMediaElement();
      expect(primary).toBeNull();
    });
  });

  // ---------------------------------------------------------------------------
  // Stop/Cleanup Tests
  // ---------------------------------------------------------------------------

  describe('stop and cleanup', () => {
    it('should stop observing on stop', () => {
      mediaObserver.start();
      mediaObserver.stop();

      // Should not detect new elements
      const video = document.createElement('video');
      Object.defineProperty(video, 'videoWidth', { value: 1920 });
      Object.defineProperty(video, 'videoHeight', { value: 1080 });

      const mutation: Partial<MutationRecord> = {
        addedNodes: [video] as unknown as NodeList,
        removedNodes: [] as unknown as NodeList,
        type: 'childList',
        target: document.body,
        previousSibling: null,
        nextSibling: null,
        attributeName: null,
        attributeNamespace: null,
        oldValue: null,
      };

      mockObserverInstance?.trigger([mutation as MutationRecord]);

      expect(callbacks.onMediaFound).not.toHaveBeenCalled();
    });

    it('should clear tracked elements on stop', () => {
      const video = document.createElement('video');
      Object.defineProperty(video, 'videoWidth', { value: 1920 });
      Object.defineProperty(video, 'videoHeight', { value: 1080 });
      document.body.appendChild(video);

      mediaObserver.start();
      expect(mediaObserver.hasMediaElements()).toBe(true);

      mediaObserver.stop();
      expect(mediaObserver.hasMediaElements()).toBe(false);
    });

    it('should be able to restart after stop', () => {
      const video = document.createElement('video');
      Object.defineProperty(video, 'videoWidth', { value: 1920 });
      Object.defineProperty(video, 'videoHeight', { value: 1080 });
      document.body.appendChild(video);

      mediaObserver.start();
      mediaObserver.stop();
      mediaObserver.start();

      expect(mediaObserver.hasMediaElements()).toBe(true);
      expect(callbacks.onMediaFound).toHaveBeenCalledTimes(2); // Once per start
    });
  });

  // ---------------------------------------------------------------------------
  // Small Video Filtering Tests
  // ---------------------------------------------------------------------------

  describe('small video filtering', () => {
    it('should ignore very small videos', () => {
      const tinyVideo = document.createElement('video');
      Object.defineProperty(tinyVideo, 'videoWidth', { value: 50 });
      Object.defineProperty(tinyVideo, 'videoHeight', { value: 50 });
      document.body.appendChild(tinyVideo);

      mediaObserver.start();

      // Should not be immediately tracked due to small size
      // (will wait for loadedmetadata event)
      expect(mediaObserver.getMediaElements()).toHaveLength(0);
    });

    it('should track video after loadedmetadata if large enough', () => {
      const video = document.createElement('video');
      // Start small
      Object.defineProperty(video, 'videoWidth', { value: 0, writable: true });
      Object.defineProperty(video, 'videoHeight', { value: 0, writable: true });
      document.body.appendChild(video);

      mediaObserver.start();

      // Simulate loadedmetadata with larger size
      Object.defineProperty(video, 'videoWidth', { value: 1920 });
      Object.defineProperty(video, 'videoHeight', { value: 1080 });

      const event = new Event('loadedmetadata');
      video.dispatchEvent(event);

      expect(callbacks.onMediaFound).toHaveBeenCalledWith(video);
    });
  });
});
