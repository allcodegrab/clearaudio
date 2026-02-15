/**
 * ShudhVaani - Audio Capture Pipeline
 * Orchestrates the complete audio capture and processing flow
 */

import { logger } from '@/shared/utils/logger';
import { AUDIO_CONFIG } from '@/shared/constants';
import type { CaptureInfo, DetectionResult } from '@/shared/types';
import { AudioCaptureManager, type CaptureState } from './audio-capture-manager';
import { AudioBufferQueue, type BufferStats } from './audio-buffer-queue';
import { AudioProcessor } from './audio-processor';
import { DetectionEngine } from './detection-engine';

const log = logger.child('AudioCapturePipeline');

// =============================================================================
// Types
// =============================================================================

/**
 * Pipeline state
 */
export type PipelineState = 'idle' | 'initializing' | 'running' | 'paused' | 'error';

/**
 * Pipeline statistics
 */
export interface PipelineStats {
  readonly state: PipelineState;
  readonly captureInfo: CaptureInfo | null;
  readonly bufferStats: BufferStats;
  readonly processedChunks: number;
  readonly detections: number;
  readonly averageProcessingTimeMs: number;
  readonly totalAudioDurationMs: number;
}

/**
 * Detection callback
 */
export type DetectionCallback = (result: DetectionResult, timestamp: number) => void;

/**
 * State change callback
 */
export type PipelineStateCallback = (state: PipelineState, error?: string) => void;

/**
 * Pipeline configuration
 */
export interface PipelineConfig {
  readonly bufferDurationMs: number;
  readonly minProcessingDurationMs: number;
  readonly overlapDurationMs: number;
  readonly silenceThreshold: number;
  readonly skipSilentChunks: boolean;
}

// =============================================================================
// Default Configuration
// =============================================================================

const DEFAULT_PIPELINE_CONFIG: PipelineConfig = {
  bufferDurationMs: AUDIO_CONFIG.BUFFER_DURATION,
  minProcessingDurationMs: AUDIO_CONFIG.MIN_AUDIO_DURATION,
  overlapDurationMs: 200,
  silenceThreshold: 0.01,
  skipSilentChunks: true,
};

// =============================================================================
// Audio Capture Pipeline Class
// =============================================================================

/**
 * Orchestrates the complete audio capture and processing flow
 * Connects AudioCaptureManager → AudioBufferQueue → AudioProcessor → DetectionEngine
 */
export class AudioCapturePipeline {
  private captureManager: AudioCaptureManager;
  private bufferQueue: AudioBufferQueue;
  private audioProcessor: AudioProcessor;
  private detectionEngine: DetectionEngine;

  private config: PipelineConfig;
  private state: PipelineState = 'idle';
  private detectionCallback: DetectionCallback | null = null;
  private stateCallback: PipelineStateCallback | null = null;

  // Statistics
  private processedChunks = 0;
  private detectionCount = 0;
  private totalProcessingTimeMs = 0;
  private totalAudioDurationMs = 0;

  constructor(config: Partial<PipelineConfig> = {}) {
    this.config = { ...DEFAULT_PIPELINE_CONFIG, ...config };

    // Initialize components
    this.captureManager = new AudioCaptureManager();
    this.bufferQueue = new AudioBufferQueue({
      minDurationMs: this.config.minProcessingDurationMs,
      maxDurationMs: this.config.bufferDurationMs,
      overlapDurationMs: this.config.overlapDurationMs,
    });
    this.audioProcessor = new AudioProcessor();
    this.detectionEngine = new DetectionEngine();

    // Wire up callbacks
    this.setupCallbacks();

    log.debug('AudioCapturePipeline initialized', { config: this.config });
  }

  /**
   * Get current pipeline state
   */
  getState(): PipelineState {
    return this.state;
  }

  /**
   * Get pipeline statistics
   */
  getStats(): PipelineStats {
    return {
      state: this.state,
      captureInfo: this.captureManager.captureInfo,
      bufferStats: this.bufferQueue.getStats(),
      processedChunks: this.processedChunks,
      detections: this.detectionCount,
      averageProcessingTimeMs: this.processedChunks > 0
        ? this.totalProcessingTimeMs / this.processedChunks
        : 0,
      totalAudioDurationMs: this.totalAudioDurationMs,
    };
  }

  /**
   * Check if pipeline is running
   */
  isRunning(): boolean {
    return this.state === 'running';
  }

  /**
   * Set detection callback
   */
  onDetection(callback: DetectionCallback): void {
    this.detectionCallback = callback;
  }

  /**
   * Set state change callback
   */
  onStateChange(callback: PipelineStateCallback): void {
    this.stateCallback = callback;
  }

  /**
   * Initialize the pipeline (load models, etc.)
   */
  async initialize(): Promise<boolean> {
    if (this.state !== 'idle') {
      log.warn('Pipeline already initialized');
      return true;
    }

    this.updateState('initializing');
    log.info('Initializing audio capture pipeline');

    try {
      // Initialize detection engine (loads models)
      await this.detectionEngine.initialize();

      this.updateState('idle');
      log.info('Pipeline initialization complete');
      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      log.error('Pipeline initialization failed', { error: message });
      this.updateState('error', message);
      return false;
    }
  }

  /**
   * Start the capture pipeline
   * @param streamId - MediaStream ID from chrome.tabCapture
   * @param tabId - Tab ID being captured
   */
  async start(streamId: string, tabId: number): Promise<boolean> {
    if (this.state === 'running') {
      log.warn('Pipeline already running');
      return true;
    }

    if (this.state === 'error') {
      // Try to recover from error state
      this.updateState('idle');
    }

    log.info('Starting capture pipeline', { streamId, tabId });

    try {
      // Start audio capture
      const captureStarted = await this.captureManager.startCapture(streamId, tabId);

      if (!captureStarted) {
        throw new Error('Failed to start audio capture');
      }

      // Reset statistics
      this.resetStats();

      this.updateState('running');
      log.info('Capture pipeline started successfully');
      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      log.error('Failed to start capture pipeline', { error: message });
      this.updateState('error', message);
      return false;
    }
  }

  /**
   * Stop the capture pipeline
   */
  async stop(): Promise<void> {
    if (this.state === 'idle') {
      return;
    }

    log.info('Stopping capture pipeline');

    try {
      // Flush any remaining audio in buffer
      this.bufferQueue.flush();

      // Stop capture
      await this.captureManager.stopCapture();

      this.updateState('idle');
      log.info('Capture pipeline stopped', { stats: this.getStats() });
    } catch (error) {
      log.error('Error stopping pipeline', { error });
      this.updateState('idle');
    }
  }

  /**
   * Pause the capture pipeline
   */
  pause(): void {
    if (this.state !== 'running') {
      return;
    }

    this.captureManager.pauseCapture();
    this.updateState('paused');
    log.info('Capture pipeline paused');
  }

  /**
   * Resume the capture pipeline
   */
  resume(): void {
    if (this.state !== 'paused') {
      return;
    }

    this.captureManager.resumeCapture();
    this.updateState('running');
    log.info('Capture pipeline resumed');
  }

  /**
   * Update pipeline configuration
   */
  updateConfig(config: Partial<PipelineConfig>): void {
    this.config = { ...this.config, ...config };

    // Update buffer queue config
    this.bufferQueue.updateConfig({
      minDurationMs: this.config.minProcessingDurationMs,
      maxDurationMs: this.config.bufferDurationMs,
      overlapDurationMs: this.config.overlapDurationMs,
    });

    log.debug('Pipeline config updated', { config: this.config });
  }

  /**
   * Dispose of all resources
   */
  async dispose(): Promise<void> {
    await this.stop();

    await this.captureManager.dispose();
    this.bufferQueue.dispose();

    this.detectionCallback = null;
    this.stateCallback = null;

    log.info('Pipeline disposed');
  }

  // =============================================================================
  // Private Methods
  // =============================================================================

  /**
   * Setup internal callbacks
   */
  private setupCallbacks(): void {
    // Audio capture → buffer queue
    this.captureManager.onAudioData((audioData, sampleRate, timestamp) => {
      this.handleAudioData(audioData, sampleRate, timestamp);
    });

    // Capture state changes
    this.captureManager.onStateChange((state, error) => {
      this.handleCaptureStateChange(state, error);
    });

    // Buffer ready → processing
    this.bufferQueue.onReady((audioData, sampleRate, startTs, endTs) => {
      void this.processAudioBuffer(audioData, sampleRate, startTs, endTs);
    });
  }

  /**
   * Handle incoming audio data from capture
   */
  private handleAudioData(
    audioData: Float32Array,
    sampleRate: number,
    timestamp: number
  ): void {
    // Check for silence if configured
    if (this.config.skipSilentChunks) {
      const rms = this.audioProcessor.calculateRMS(audioData);
      if (rms < this.config.silenceThreshold) {
        // Skip silent chunks
        return;
      }
    }

    // Add to buffer queue
    this.bufferQueue.addChunk(audioData, sampleRate, timestamp);
  }

  /**
   * Handle capture state changes
   */
  private handleCaptureStateChange(state: CaptureState, error?: string): void {
    log.debug('Capture state changed', { state, error });

    if (state === 'error') {
      this.updateState('error', error);
    }
  }

  /**
   * Process accumulated audio buffer
   */
  private async processAudioBuffer(
    audioData: Float32Array,
    sampleRate: number,
    startTimestamp: number,
    endTimestamp: number
  ): Promise<void> {
    if (this.state !== 'running') {
      return;
    }

    const startTime = performance.now();
    const audioDuration = endTimestamp - startTimestamp;

    log.debug('Processing audio buffer', {
      samples: audioData.length,
      sampleRate,
      durationMs: audioDuration,
    });

    try {
      // Process audio (normalize, etc.)
      const processed = this.audioProcessor.process(audioData, sampleRate);

      // Run detection
      const result = await this.detectionEngine.detect(processed);

      // Update statistics
      const processingTime = performance.now() - startTime;
      this.processedChunks++;
      this.totalProcessingTimeMs += processingTime;
      this.totalAudioDurationMs += audioDuration;

      if (result.detected) {
        this.detectionCount += result.segments.length;
      }

      // Notify callback
      if (this.detectionCallback) {
        this.detectionCallback(result, startTimestamp);
      }

      log.debug('Audio processing complete', {
        processingTimeMs: processingTime.toFixed(2),
        detected: result.detected,
        segments: result.segments.length,
      });
    } catch (error) {
      log.error('Error processing audio buffer', { error });
    }
  }

  /**
   * Reset statistics
   */
  private resetStats(): void {
    this.processedChunks = 0;
    this.detectionCount = 0;
    this.totalProcessingTimeMs = 0;
    this.totalAudioDurationMs = 0;
  }

  /**
   * Update pipeline state
   */
  private updateState(state: PipelineState, error?: string): void {
    this.state = state;

    if (this.stateCallback) {
      this.stateCallback(state, error);
    }
  }
}

/**
 * Singleton instance for offscreen document
 */
let pipelineInstance: AudioCapturePipeline | null = null;

/**
 * Get or create the singleton pipeline instance
 */
export function getAudioCapturePipeline(): AudioCapturePipeline {
  pipelineInstance ??= new AudioCapturePipeline();
  return pipelineInstance;
}

/**
 * Dispose the singleton instance
 */
export async function disposeAudioCapturePipeline(): Promise<void> {
  if (pipelineInstance) {
    await pipelineInstance.dispose();
    pipelineInstance = null;
  }
}
