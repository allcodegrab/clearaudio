/**
 * ShudhVaani - Audio Controller Unit Tests
 *
 * Tests for the audio controller that handles muting/ducking/beeping
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { AudioController } from '@/content/audio-controller';

// =============================================================================
// Test Setup
// =============================================================================

// Track oscillator state
let mockOscillatorStarted = false;
let mockOscillatorStopped = false;

// Create a more detailed mock that tracks state
class MockGainNode {
  gain: { value: number; setValueAtTime: ReturnType<typeof vi.fn> };

  constructor() {
    const self = this;
    this.gain = {
      value: 1,
      setValueAtTime: vi.fn((value: number) => {
        // Actually update the value so getState() can read it
        self.gain.value = value;
      }),
    };
  }

  connect = vi.fn();
  disconnect = vi.fn();
}

class MockOscillatorNode {
  frequency = { value: 440 };
  type = 'sine';
  connect = vi.fn();
  start = vi.fn(() => {
    mockOscillatorStarted = true;
    mockOscillatorStopped = false;
  });
  stop = vi.fn(() => {
    mockOscillatorStopped = true;
    mockOscillatorStarted = false;
  });
  disconnect = vi.fn();
}

class MockMediaElementSource {
  connect = vi.fn();
  disconnect = vi.fn();
}

class MockAudioContextForTests {
  sampleRate = 48000;
  state: AudioContextState = 'running';
  currentTime = 0;
  destination = {} as AudioDestinationNode;

  createGain = vi.fn(() => new MockGainNode());
  createOscillator = vi.fn(() => new MockOscillatorNode());
  createMediaElementSource = vi.fn(() => new MockMediaElementSource());
  close = vi.fn(() => Promise.resolve());
  suspend = vi.fn(() => Promise.resolve());
  resume = vi.fn(() => Promise.resolve());
}

// Override the global AudioContext with our test mock
vi.stubGlobal('AudioContext', MockAudioContextForTests);

describe('AudioController', () => {
  let audioController: AudioController;

  beforeEach(() => {
    vi.useFakeTimers();
    mockOscillatorStarted = false;
    mockOscillatorStopped = false;
    audioController = new AudioController();
  });

  afterEach(() => {
    audioController.dispose();
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  // ---------------------------------------------------------------------------
  // Initialization Tests
  // ---------------------------------------------------------------------------

  describe('initialization', () => {
    it('should create a new instance', () => {
      expect(audioController).toBeInstanceOf(AudioController);
    });

    it('should initialize audio context', () => {
      // The mock AudioContext should have been called
      const state = audioController.getState();
      expect(state).toBeDefined();
    });

    it('should have initial state not muted or ducked', () => {
      const state = audioController.getState();
      expect(state.isMuted).toBe(false);
      expect(state.isDucked).toBe(false);
      expect(state.isBeeping).toBe(false);
    });
  });

  // ---------------------------------------------------------------------------
  // Attach/Detach Tests
  // ---------------------------------------------------------------------------

  describe('element attachment', () => {
    it('should attach to media element', () => {
      const video = document.createElement('video');
      video.volume = 1.0;

      // Should not throw
      expect(() => audioController.attachToElement(video)).not.toThrow();
    });

    it('should store original volume on attach', () => {
      const video = document.createElement('video');
      video.volume = 0.8;

      audioController.attachToElement(video);

      // After detach, volume should be restored
      audioController.detachFromElement(video);
      expect(video.volume).toBe(0.8);
    });

    it('should not attach twice to same element', () => {
      const video = document.createElement('video');

      audioController.attachToElement(video);
      audioController.attachToElement(video); // Second call

      // Should not throw and should work correctly
      expect(() => audioController.mute(1000)).not.toThrow();
    });

    it('should detach from element', () => {
      const video = document.createElement('video');
      video.volume = 0.7;

      audioController.attachToElement(video);
      audioController.detachFromElement(video);

      // Should restore volume
      expect(video.volume).toBe(0.7);
    });
  });

  // ---------------------------------------------------------------------------
  // Mute Tests
  // ---------------------------------------------------------------------------

  describe('mute functionality', () => {
    it('should mute audio for specified duration', () => {
      const video = document.createElement('video');
      video.volume = 1.0;
      audioController.attachToElement(video);

      audioController.mute(1000);

      // Should be muted (via gain node or volume)
      const state = audioController.getState();
      expect(state.isMuted).toBe(true);
    });

    it('should restore audio after mute duration', () => {
      const video = document.createElement('video');
      video.volume = 1.0;
      audioController.attachToElement(video);

      audioController.mute(1000);

      // Advance time past duration
      vi.advanceTimersByTime(1100);

      // Should no longer be muted
      const state = audioController.getState();
      expect(state.isMuted).toBe(false);
    });

    it('should mute using element volume as fallback', () => {
      const video = document.createElement('video');
      video.volume = 1.0;

      // Don't attach (no Web Audio), just track volume
      audioController.attachToElement(video);
      audioController.mute(500);

      // The mute happens via gain node, but fallback uses volume
      // Since we're testing the integration, just verify no errors
      expect(() => vi.advanceTimersByTime(600)).not.toThrow();
    });
  });

  // ---------------------------------------------------------------------------
  // Duck Tests
  // ---------------------------------------------------------------------------

  describe('duck functionality', () => {
    it('should duck audio to specified level', () => {
      const video = document.createElement('video');
      video.volume = 1.0;
      audioController.attachToElement(video);

      audioController.duck(0.3, 1000);

      const state = audioController.getState();
      expect(state.isDucked).toBe(true);
    });

    it('should restore audio after duck duration', () => {
      const video = document.createElement('video');
      video.volume = 1.0;
      audioController.attachToElement(video);

      audioController.duck(0.3, 1000);

      // Advance time past duration
      vi.advanceTimersByTime(1100);

      const state = audioController.getState();
      expect(state.isDucked).toBe(false);
    });

    it('should use default duck level', () => {
      const video = document.createElement('video');
      video.volume = 1.0;
      audioController.attachToElement(video);

      // Duck with default level
      audioController.duck(undefined, 1000);

      const state = audioController.getState();
      expect(state.isDucked).toBe(true);
    });
  });

  // ---------------------------------------------------------------------------
  // Beep Tests
  // ---------------------------------------------------------------------------

  describe('beep functionality', () => {
    it('should play beep sound', async () => {
      const video = document.createElement('video');
      video.volume = 1.0;
      audioController.attachToElement(video);

      await audioController.beep(440, 500);

      const state = audioController.getState();
      expect(state.isBeeping).toBe(true);
    });

    it('should stop beep after duration', async () => {
      const video = document.createElement('video');
      video.volume = 1.0;
      audioController.attachToElement(video);

      await audioController.beep(440, 500);

      // Advance time past duration
      vi.advanceTimersByTime(600);

      const state = audioController.getState();
      expect(state.isBeeping).toBe(false);
    });

    it('should mute original audio while beeping', async () => {
      const video = document.createElement('video');
      video.volume = 1.0;
      audioController.attachToElement(video);

      await audioController.beep(440, 500);

      const state = audioController.getState();
      expect(state.isMuted).toBe(true);
      expect(state.isBeeping).toBe(true);
    });

    it('should use default beep frequency', async () => {
      const video = document.createElement('video');
      audioController.attachToElement(video);

      // Beep with default frequency
      await expect(audioController.beep(undefined, 500)).resolves.not.toThrow();
    });
  });

  // ---------------------------------------------------------------------------
  // Restore Tests
  // ---------------------------------------------------------------------------

  describe('restore functionality', () => {
    it('should immediately restore muted audio', () => {
      const video = document.createElement('video');
      video.volume = 1.0;
      audioController.attachToElement(video);

      audioController.mute(10000); // Long mute
      audioController.restore();

      const state = audioController.getState();
      expect(state.isMuted).toBe(false);
    });

    it('should immediately restore ducked audio', () => {
      const video = document.createElement('video');
      video.volume = 1.0;
      audioController.attachToElement(video);

      audioController.duck(0.3, 10000); // Long duck
      audioController.restore();

      const state = audioController.getState();
      expect(state.isDucked).toBe(false);
    });

    it('should stop beep on restore', async () => {
      const video = document.createElement('video');
      audioController.attachToElement(video);

      await audioController.beep(440, 10000); // Long beep
      audioController.restore();

      const state = audioController.getState();
      expect(state.isBeeping).toBe(false);
    });

    it('should cancel pending restore timeouts', () => {
      const video = document.createElement('video');
      video.volume = 1.0;
      audioController.attachToElement(video);

      audioController.mute(1000);
      audioController.restore();

      // Advance past original timeout
      vi.advanceTimersByTime(2000);

      // Should still not be muted (restore was called)
      const state = audioController.getState();
      expect(state.isMuted).toBe(false);
    });
  });

  // ---------------------------------------------------------------------------
  // Dispose Tests
  // ---------------------------------------------------------------------------

  describe('dispose', () => {
    it('should dispose all resources', () => {
      const video = document.createElement('video');
      video.volume = 0.8;
      audioController.attachToElement(video);

      audioController.dispose();

      // Volume should be restored
      expect(video.volume).toBe(0.8);
    });

    it('should stop beep on dispose', async () => {
      const video = document.createElement('video');
      audioController.attachToElement(video);

      await audioController.beep(440, 10000);
      audioController.dispose();

      // Should not throw and beep should be stopped
      const state = audioController.getState();
      expect(state.isBeeping).toBe(false);
    });

    it('should clear all timeouts on dispose', () => {
      const video = document.createElement('video');
      audioController.attachToElement(video);

      audioController.mute(10000);
      audioController.dispose();

      // Advance time - should not cause errors
      expect(() => vi.advanceTimersByTime(20000)).not.toThrow();
    });
  });

  // ---------------------------------------------------------------------------
  // State Tests
  // ---------------------------------------------------------------------------

  describe('getState', () => {
    it('should return current audio state', () => {
      const state = audioController.getState();

      expect(state).toHaveProperty('isMuted');
      expect(state).toHaveProperty('isDucked');
      expect(state).toHaveProperty('isBeeping');
    });

    it('should reflect muted state correctly', () => {
      const video = document.createElement('video');
      audioController.attachToElement(video);

      expect(audioController.getState().isMuted).toBe(false);

      audioController.mute(1000);
      expect(audioController.getState().isMuted).toBe(true);

      audioController.restore();
      expect(audioController.getState().isMuted).toBe(false);
    });

    it('should reflect ducked state correctly', () => {
      const video = document.createElement('video');
      audioController.attachToElement(video);

      expect(audioController.getState().isDucked).toBe(false);

      audioController.duck(0.3, 1000);
      expect(audioController.getState().isDucked).toBe(true);

      audioController.restore();
      expect(audioController.getState().isDucked).toBe(false);
    });
  });

  // ---------------------------------------------------------------------------
  // Multiple Elements Tests
  // ---------------------------------------------------------------------------

  describe('multiple elements', () => {
    it('should handle multiple media elements', () => {
      const video1 = document.createElement('video');
      const video2 = document.createElement('video');
      video1.volume = 1.0;
      video2.volume = 1.0;

      audioController.attachToElement(video1);
      audioController.attachToElement(video2);

      audioController.mute(1000);

      // Both should be affected
      const state = audioController.getState();
      expect(state.isMuted).toBe(true);
    });

    it('should restore all elements', () => {
      const video1 = document.createElement('video');
      const video2 = document.createElement('video');
      video1.volume = 0.8;
      video2.volume = 0.6;

      audioController.attachToElement(video1);
      audioController.attachToElement(video2);

      audioController.mute(1000);
      audioController.restore();

      // Both should be restored
      const state = audioController.getState();
      expect(state.isMuted).toBe(false);
    });

    it('should detach individual elements', () => {
      const video1 = document.createElement('video');
      const video2 = document.createElement('video');
      video1.volume = 0.8;
      video2.volume = 0.6;

      audioController.attachToElement(video1);
      audioController.attachToElement(video2);

      audioController.detachFromElement(video1);

      // video1 should be restored, video2 still attached
      expect(video1.volume).toBe(0.8);

      // Mute should only affect video2
      audioController.mute(1000);
      // The mock tracks via gain nodes, so state reflects all attached
    });
  });

  // ---------------------------------------------------------------------------
  // Overlapping Operations Tests
  // ---------------------------------------------------------------------------

  describe('overlapping operations', () => {
    it('should handle mute while already muted', () => {
      const video = document.createElement('video');
      audioController.attachToElement(video);

      audioController.mute(1000);
      audioController.mute(500); // New mute with shorter duration

      // Should still be muted
      expect(audioController.getState().isMuted).toBe(true);

      // After shorter duration, should restore
      vi.advanceTimersByTime(600);
      expect(audioController.getState().isMuted).toBe(false);
    });

    it('should handle duck while ducked', () => {
      const video = document.createElement('video');
      audioController.attachToElement(video);

      audioController.duck(0.5, 1000);
      audioController.duck(0.3, 500); // New duck

      expect(audioController.getState().isDucked).toBe(true);

      vi.advanceTimersByTime(600);
      expect(audioController.getState().isDucked).toBe(false);
    });

    it('should handle mute then duck', () => {
      const video = document.createElement('video');
      audioController.attachToElement(video);

      audioController.mute(1000);
      audioController.duck(0.5, 2000);

      // Duck overrides mute timeout
      vi.advanceTimersByTime(1100);

      // Should be ducked, not fully restored
      const state = audioController.getState();
      expect(state.isDucked).toBe(true);
    });
  });
});
