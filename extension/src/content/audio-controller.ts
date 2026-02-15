/**
 * ShudhVaani - Audio Controller
 * Controls audio output for filtering (mute, beep, duck)
 */

import { AUDIO_CONFIG } from '@/shared/constants';
import { logger } from '@/shared/utils/logger';

const log = logger.child('AudioController');

/**
 * Audio Controller class
 */
export class AudioController {
  private audioContext: AudioContext | null = null;
  private mediaElementSources = new Map<HTMLMediaElement, MediaElementAudioSourceNode>();
  private gainNodes = new Map<HTMLMediaElement, GainNode>();
  private beepOscillator: OscillatorNode | null = null;
  private beepGain: GainNode | null = null;
  private restoreTimeouts = new Map<HTMLMediaElement, ReturnType<typeof setTimeout>>();
  private originalVolumes = new Map<HTMLMediaElement, number>();

  constructor() {
    this.initAudioContext();
  }

  /**
   * Initialize Web Audio API context
   */
  private initAudioContext(): void {
    try {
      this.audioContext = new AudioContext();
      log.info('Audio context initialized', { sampleRate: this.audioContext.sampleRate });
    } catch (error) {
      log.error('Failed to initialize audio context', { error });
    }
  }

  /**
   * Ensure audio context is running
   */
  private async ensureAudioContextRunning(): Promise<void> {
    if (!this.audioContext) {
      this.initAudioContext();
    }

    if (this.audioContext?.state === 'suspended') {
      await this.audioContext.resume();
    }
  }

  /**
   * Attach to a media element for control
   */
  attachToElement(element: HTMLMediaElement): void {
    if (this.mediaElementSources.has(element)) {
      log.warn('Already attached to element');
      return;
    }

    if (!this.audioContext) {
      log.error('No audio context available');
      return;
    }

    try {
      // Store original volume
      this.originalVolumes.set(element, element.volume);

      // Create media element source
      const source = this.audioContext.createMediaElementSource(element);

      // Create gain node for volume control
      const gainNode = this.audioContext.createGain();
      gainNode.gain.value = 1.0;

      // Connect: source -> gain -> destination
      source.connect(gainNode);
      gainNode.connect(this.audioContext.destination);

      this.mediaElementSources.set(element, source);
      this.gainNodes.set(element, gainNode);

      log.info('Attached to media element', { tagName: element.tagName });
    } catch (error) {
      log.error('Failed to attach to media element', { error });

      // If we can't use Web Audio API, fall back to element volume control
      // Store original volume so mute/duck can work via element.volume
      if (!this.originalVolumes.has(element)) {
        this.originalVolumes.set(element, element.volume);
      }
      log.info('Using fallback volume control');
    }
  }

  /**
   * Detach from a media element
   */
  detachFromElement(element: HTMLMediaElement): void {
    // Clear any pending restore timeout
    const timeout = this.restoreTimeouts.get(element);
    if (timeout) {
      clearTimeout(timeout);
      this.restoreTimeouts.delete(element);
    }

    // Restore original volume
    const originalVolume = this.originalVolumes.get(element);
    if (originalVolume !== undefined) {
      element.volume = originalVolume;
      this.originalVolumes.delete(element);
    }

    // Disconnect gain node
    const gainNode = this.gainNodes.get(element);
    if (gainNode) {
      gainNode.disconnect();
      this.gainNodes.delete(element);
    }

    // Note: MediaElementAudioSourceNode cannot be disconnected
    // and reattached, but we remove our reference
    this.mediaElementSources.delete(element);

    log.info('Detached from media element');
  }

  /**
   * Mute audio for specified duration
   */
  mute(duration: number): void {
    log.info('Muting audio', { duration });

    for (const [element, gainNode] of this.gainNodes) {
      // Mute via gain node
      gainNode.gain.setValueAtTime(0, this.audioContext?.currentTime ?? 0);

      // Schedule restore
      this.scheduleRestore(element, duration, () => {
        gainNode.gain.setValueAtTime(1, this.audioContext?.currentTime ?? 0);
      });
    }

    // Fallback for elements without Web Audio
    for (const [element, originalVolume] of this.originalVolumes) {
      if (!this.gainNodes.has(element)) {
        element.volume = 0;

        this.scheduleRestore(element, duration, () => {
          element.volume = originalVolume;
        });
      }
    }
  }

  /**
   * Play beep tone for specified duration
   */
  async beep(frequency: number = AUDIO_CONFIG.BEEP_FREQUENCY, duration: number): Promise<void> {
    log.info('Playing beep', { frequency, duration });

    await this.ensureAudioContextRunning();

    if (!this.audioContext) {
      log.error('No audio context for beep');
      return;
    }

    // Stop any existing beep
    this.stopBeep();

    // Create oscillator for beep
    this.beepOscillator = this.audioContext.createOscillator();
    this.beepOscillator.type = 'sine';
    this.beepOscillator.frequency.value = frequency;

    // Create gain for beep volume
    this.beepGain = this.audioContext.createGain();
    this.beepGain.gain.value = 0.3; // 30% volume for beep

    // Connect: oscillator -> gain -> destination
    this.beepOscillator.connect(this.beepGain);
    this.beepGain.connect(this.audioContext.destination);

    // Start beep
    this.beepOscillator.start();

    // Also mute the original audio
    this.mute(duration);

    // Stop beep after duration
    setTimeout(() => {
      this.stopBeep();
    }, duration);
  }

  /**
   * Stop beep tone
   */
  private stopBeep(): void {
    if (this.beepOscillator) {
      try {
        this.beepOscillator.stop();
        this.beepOscillator.disconnect();
      } catch {
        // Ignore errors if already stopped
      }
      this.beepOscillator = null;
    }

    if (this.beepGain) {
      this.beepGain.disconnect();
      this.beepGain = null;
    }
  }

  /**
   * Duck (lower) volume for specified duration
   */
  duck(level: number = AUDIO_CONFIG.DUCK_LEVEL, duration: number): void {
    log.info('Ducking audio', { level, duration });

    for (const [element, gainNode] of this.gainNodes) {
      // Lower volume via gain node
      gainNode.gain.setValueAtTime(level, this.audioContext?.currentTime ?? 0);

      // Schedule restore
      this.scheduleRestore(element, duration, () => {
        gainNode.gain.setValueAtTime(1, this.audioContext?.currentTime ?? 0);
      });
    }

    // Fallback for elements without Web Audio
    for (const [element, originalVolume] of this.originalVolumes) {
      if (!this.gainNodes.has(element)) {
        element.volume = originalVolume * level;

        this.scheduleRestore(element, duration, () => {
          element.volume = originalVolume;
        });
      }
    }
  }

  /**
   * Restore audio immediately
   */
  restore(): void {
    log.info('Restoring audio');

    // Stop any beep
    this.stopBeep();

    // Clear all restore timeouts
    for (const timeout of this.restoreTimeouts.values()) {
      clearTimeout(timeout);
    }
    this.restoreTimeouts.clear();

    // Restore all gain nodes
    for (const gainNode of this.gainNodes.values()) {
      gainNode.gain.setValueAtTime(1, this.audioContext?.currentTime ?? 0);
    }

    // Restore fallback volumes
    for (const [element, originalVolume] of this.originalVolumes) {
      if (!this.gainNodes.has(element)) {
        element.volume = originalVolume;
      }
    }
  }

  /**
   * Schedule a restore operation
   */
  private scheduleRestore(
    element: HTMLMediaElement,
    duration: number,
    restoreCallback: () => void
  ): void {
    // Clear any existing timeout
    const existingTimeout = this.restoreTimeouts.get(element);
    if (existingTimeout) {
      clearTimeout(existingTimeout);
    }

    // Schedule restore
    const timeout = setTimeout(() => {
      restoreCallback();
      this.restoreTimeouts.delete(element);
    }, duration);

    this.restoreTimeouts.set(element, timeout);
  }

  /**
   * Get current audio state
   */
  getState(): { isMuted: boolean; isDucked: boolean; isBeeping: boolean } {
    let isMuted = false;
    let isDucked = false;

    for (const gainNode of this.gainNodes.values()) {
      const value = gainNode.gain.value;
      if (value === 0) {isMuted = true;}
      else if (value < 1) {isDucked = true;}
    }

    return {
      isMuted,
      isDucked,
      isBeeping: this.beepOscillator !== null,
    };
  }

  /**
   * Dispose of all resources
   */
  dispose(): void {
    log.info('Disposing audio controller');

    // Stop beep
    this.stopBeep();

    // Clear timeouts
    for (const timeout of this.restoreTimeouts.values()) {
      clearTimeout(timeout);
    }
    this.restoreTimeouts.clear();

    // Restore volumes
    for (const [element, originalVolume] of this.originalVolumes) {
      element.volume = originalVolume;
    }

    // Disconnect all
    for (const gainNode of this.gainNodes.values()) {
      gainNode.disconnect();
    }

    // Close audio context
    if (this.audioContext) {
      this.audioContext.close().catch((error) => {
        log.error('Failed to close audio context', { error });
      });
      this.audioContext = null;
    }

    this.mediaElementSources.clear();
    this.gainNodes.clear();
    this.originalVolumes.clear();
  }
}
