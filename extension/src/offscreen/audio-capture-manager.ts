/**
 * ShudhVaani - Audio Capture Manager
 * Manages chrome.tabCapture and MediaStream handling in offscreen document
 */

import { AUDIO_CONFIG } from '@/shared/constants';
import { logger } from '@/shared/utils/logger';
import type { CaptureInfo } from '@/shared/types';

const log = logger.child('AudioCaptureManager');

// =============================================================================
// Types
// =============================================================================

/**
 * Capture state
 */
export type CaptureState = 'inactive' | 'requesting' | 'active' | 'paused' | 'error';

/**
 * Capture options
 */
export interface CaptureOptions {
  readonly targetTabId: number;
  readonly audio: boolean;
  readonly video: boolean;
}

/**
 * Capture session
 */
export interface CaptureSession {
  readonly id: string;
  readonly tabId: number;
  readonly stream: MediaStream;
  readonly audioContext: AudioContext;
  readonly sourceNode: MediaStreamAudioSourceNode;
  readonly state: CaptureState;
  readonly startTime: number;
}

/**
 * Audio data callback
 */
export type AudioDataCallback = (
  audioData: Float32Array,
  sampleRate: number,
  timestamp: number
) => void;

/**
 * State change callback
 */
export type StateChangeCallback = (state: CaptureState, error?: string) => void;

// =============================================================================
// Audio Capture Manager Class
// =============================================================================

/**
 * Manages audio capture from tabs using chrome.tabCapture API
 * Runs in the offscreen document context
 */
export class AudioCaptureManager {
  private session: CaptureSession | null = null;
  private workletNode: AudioWorkletNode | null = null;
  private gainNode: GainNode | null = null;
  private audioDataCallback: AudioDataCallback | null = null;
  private stateChangeCallback: StateChangeCallback | null = null;
  private isWorkletRegistered = false;

  /**
   * Get current capture state
   */
  get state(): CaptureState {
    return this.session?.state ?? 'inactive';
  }

  /**
   * Get current session info
   */
  get captureInfo(): CaptureInfo | null {
    if (!this.session) {return null;}

    return {
      captureId: this.session.id,
      sourceType: 'tab',
      startTime: this.session.startTime,
      isActive: this.session.state === 'active',
    };
  }

  /**
   * Check if capture is active
   */
  get isCapturing(): boolean {
    return this.session?.state === 'active';
  }

  /**
   * Set audio data callback
   */
  onAudioData(callback: AudioDataCallback): void {
    this.audioDataCallback = callback;
  }

  /**
   * Set state change callback
   */
  onStateChange(callback: StateChangeCallback): void {
    this.stateChangeCallback = callback;
  }

  /**
   * Start capturing audio from a tab
   * Must be called from offscreen document with tabCapture permission
   */
  async startCapture(streamId: string, tabId: number): Promise<boolean> {
    if (this.session) {
      log.warn('Capture already active, stopping previous session');
      await this.stopCapture();
    }

    this.updateState('requesting');
    log.info('Starting audio capture', { streamId, tabId });

    try {
      // Use getDisplayMedia with the streamId from tabCapture
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          mandatory: {
            chromeMediaSource: 'tab',
            chromeMediaSourceId: streamId,
          },
        } as MediaTrackConstraints,
        video: false,
      });

      // Create audio context
      const audioContext = new AudioContext({
        sampleRate: AUDIO_CONFIG.TARGET_SAMPLE_RATE,
        latencyHint: 'interactive',
      });

      // Ensure audio context is running
      if (audioContext.state === 'suspended') {
        await audioContext.resume();
      }

      // Create source from stream
      const sourceNode = audioContext.createMediaStreamSource(stream);

      // Create session
      const session: CaptureSession = {
        id: this.generateSessionId(),
        tabId,
        stream,
        audioContext,
        sourceNode,
        state: 'active',
        startTime: Date.now(),
      };

      this.session = session;

      // Setup audio processing pipeline
      await this.setupAudioPipeline(audioContext, sourceNode);

      this.updateState('active');
      log.info('Audio capture started successfully', {
        sessionId: session.id,
        sampleRate: audioContext.sampleRate,
      });

      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      log.error('Failed to start capture', { error: message });
      this.updateState('error', message);
      return false;
    }
  }

  /**
   * Stop capturing audio
   */
  async stopCapture(): Promise<void> {
    if (!this.session) {
      log.warn('No active capture session');
      return;
    }

    log.info('Stopping audio capture', { sessionId: this.session.id });

    try {
      // Stop worklet
      if (this.workletNode) {
        this.workletNode.disconnect();
        this.workletNode = null;
      }

      // Disconnect gain
      if (this.gainNode) {
        this.gainNode.disconnect();
        this.gainNode = null;
      }

      // Stop all tracks
      this.session.stream.getTracks().forEach((track) => {
        track.stop();
      });

      // Close audio context
      await this.session.audioContext.close();

      this.session = null;
      this.updateState('inactive');

      log.info('Audio capture stopped');
    } catch (error) {
      log.error('Error stopping capture', { error });
      this.session = null;
      this.updateState('inactive');
    }
  }

  /**
   * Pause capture (mute processing, keep stream alive)
   */
  pauseCapture(): void {
    if (this.session?.state !== 'active') {
      return;
    }

    if (this.workletNode) {
      this.workletNode.port.postMessage({ type: 'pause' });
    }

    this.session = { ...this.session, state: 'paused' };
    this.updateState('paused');
    log.info('Audio capture paused');
  }

  /**
   * Resume capture
   */
  resumeCapture(): void {
    if (this.session?.state !== 'paused') {
      return;
    }

    if (this.workletNode) {
      this.workletNode.port.postMessage({ type: 'resume' });
    }

    this.session = { ...this.session, state: 'active' };
    this.updateState('active');
    log.info('Audio capture resumed');
  }

  /**
   * Get current audio context sample rate
   */
  getSampleRate(): number {
    return this.session?.audioContext.sampleRate ?? AUDIO_CONFIG.TARGET_SAMPLE_RATE;
  }

  /**
   * Dispose of all resources
   */
  async dispose(): Promise<void> {
    await this.stopCapture();
    this.audioDataCallback = null;
    this.stateChangeCallback = null;
  }

  // =============================================================================
  // Private Methods
  // =============================================================================

  /**
   * Setup audio processing pipeline
   */
  private async setupAudioPipeline(
    audioContext: AudioContext,
    sourceNode: MediaStreamAudioSourceNode
  ): Promise<void> {
    // Register AudioWorklet if not already done
    if (!this.isWorkletRegistered) {
      await this.registerWorklet(audioContext);
    }

    // Create AudioWorkletNode
    this.workletNode = new AudioWorkletNode(audioContext, 'audio-capture-processor', {
      numberOfInputs: 1,
      numberOfOutputs: 1,
      outputChannelCount: [1], // Mono output
      processorOptions: {
        bufferSize: AUDIO_CONFIG.BUFFER_SIZE,
        targetSampleRate: AUDIO_CONFIG.TARGET_SAMPLE_RATE,
      },
    });

    // Create gain node for passthrough (so audio still plays)
    this.gainNode = audioContext.createGain();
    this.gainNode.gain.value = 1.0;

    // Connect: source → worklet → gain → destination
    sourceNode.connect(this.workletNode);
    this.workletNode.connect(this.gainNode);
    this.gainNode.connect(audioContext.destination);

    // Handle audio data from worklet
    this.workletNode.port.onmessage = (event) => {
      this.handleWorkletMessage(event.data);
    };

    log.debug('Audio pipeline setup complete');
  }

  /**
   * Register the AudioWorklet processor
   */
  private async registerWorklet(audioContext: AudioContext): Promise<void> {
    try {
      // Create the worklet processor code as a blob URL
      const processorCode = this.getAudioWorkletProcessorCode();
      const blob = new Blob([processorCode], { type: 'application/javascript' });
      const url = URL.createObjectURL(blob);

      await audioContext.audioWorklet.addModule(url);
      URL.revokeObjectURL(url);

      this.isWorkletRegistered = true;
      log.debug('AudioWorklet processor registered');
    } catch (error) {
      log.error('Failed to register AudioWorklet', { error });
      throw error;
    }
  }

  /**
   * Get the AudioWorklet processor code
   * This runs in a separate thread for low-latency audio processing
   */
  private getAudioWorkletProcessorCode(): string {
    return `
      class AudioCaptureProcessor extends AudioWorkletProcessor {
        constructor(options) {
          super();

          this.bufferSize = options.processorOptions?.bufferSize || 4096;
          this.targetSampleRate = options.processorOptions?.targetSampleRate || 16000;
          this.buffer = new Float32Array(this.bufferSize);
          this.bufferIndex = 0;
          this.isPaused = false;
          this.sampleCount = 0;

          this.port.onmessage = (event) => {
            if (event.data.type === 'pause') {
              this.isPaused = true;
            } else if (event.data.type === 'resume') {
              this.isPaused = false;
            }
          };
        }

        process(inputs, outputs, parameters) {
          const input = inputs[0];
          const output = outputs[0];

          // Passthrough audio to output
          if (input.length > 0 && output.length > 0) {
            for (let channel = 0; channel < output.length; channel++) {
              const inputChannel = input[Math.min(channel, input.length - 1)];
              const outputChannel = output[channel];

              for (let i = 0; i < outputChannel.length; i++) {
                outputChannel[i] = inputChannel[i];
              }
            }
          }

          // Process audio data if not paused
          if (!this.isPaused && input.length > 0 && input[0].length > 0) {
            // Mix to mono if stereo
            const monoData = this.mixToMono(input);

            // Add to buffer
            for (let i = 0; i < monoData.length; i++) {
              this.buffer[this.bufferIndex++] = monoData[i];
              this.sampleCount++;

              // Send buffer when full
              if (this.bufferIndex >= this.bufferSize) {
                this.port.postMessage({
                  type: 'audioData',
                  audioData: this.buffer.slice(0),
                  sampleRate: sampleRate,
                  timestamp: currentTime * 1000,
                  sampleCount: this.sampleCount
                });

                this.bufferIndex = 0;
              }
            }
          }

          return true; // Keep processor alive
        }

        mixToMono(input) {
          if (input.length === 1) {
            return input[0];
          }

          // Average channels for mono
          const length = input[0].length;
          const mono = new Float32Array(length);
          const numChannels = input.length;

          for (let i = 0; i < length; i++) {
            let sum = 0;
            for (let ch = 0; ch < numChannels; ch++) {
              sum += input[ch][i];
            }
            mono[i] = sum / numChannels;
          }

          return mono;
        }
      }

      registerProcessor('audio-capture-processor', AudioCaptureProcessor);
    `;
  }

  /**
   * Handle messages from AudioWorklet
   */
  private handleWorkletMessage(data: {
    type: string;
    audioData?: Float32Array;
    sampleRate?: number;
    timestamp?: number;
  }): void {
    if (data.type === 'audioData' && this.audioDataCallback && data.audioData && data.sampleRate !== undefined && data.timestamp !== undefined) {
      this.audioDataCallback(
        data.audioData,
        data.sampleRate,
        data.timestamp
      );
    }
  }

  /**
   * Update state and notify callback
   */
  private updateState(state: CaptureState, error?: string): void {
    if (this.stateChangeCallback) {
      this.stateChangeCallback(state, error);
    }
  }

  /**
   * Generate unique session ID
   */
  private generateSessionId(): string {
    return `capture_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}

/**
 * Singleton instance for use in offscreen document
 */
export const audioCaptureManager = new AudioCaptureManager();
