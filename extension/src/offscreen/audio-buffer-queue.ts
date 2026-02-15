/**
 * ShudhVaani - Audio Buffer Queue
 * Manages audio chunks for processing with configurable buffering
 */

import { AUDIO_CONFIG } from '@/shared/constants';
import { logger } from '@/shared/utils/logger';

const log = logger.child('AudioBufferQueue');

// =============================================================================
// Types
// =============================================================================

/**
 * Audio chunk with metadata
 */
export interface AudioChunk {
  readonly id: string;
  readonly data: Float32Array;
  readonly sampleRate: number;
  readonly timestamp: number;
  readonly duration: number;
}

/**
 * Buffer statistics
 */
export interface BufferStats {
  readonly totalChunks: number;
  readonly totalSamples: number;
  readonly totalDurationMs: number;
  readonly oldestTimestamp: number;
  readonly newestTimestamp: number;
  readonly memoryUsageBytes: number;
}

/**
 * Ready callback with accumulated audio data
 */
export type BufferReadyCallback = (
  audioData: Float32Array,
  sampleRate: number,
  startTimestamp: number,
  endTimestamp: number
) => void;

/**
 * Buffer configuration
 */
export interface BufferConfig {
  /** Minimum duration in ms before triggering callback */
  readonly minDurationMs: number;
  /** Maximum duration in ms to accumulate */
  readonly maxDurationMs: number;
  /** Overlap duration in ms between processing windows */
  readonly overlapDurationMs: number;
  /** Target sample rate for output */
  readonly targetSampleRate: number;
}

// =============================================================================
// Default Configuration
// =============================================================================

const DEFAULT_CONFIG: BufferConfig = {
  minDurationMs: AUDIO_CONFIG.MIN_AUDIO_DURATION, // 500ms
  maxDurationMs: AUDIO_CONFIG.BUFFER_DURATION, // 2000ms
  overlapDurationMs: 200, // 200ms overlap for context
  targetSampleRate: AUDIO_CONFIG.TARGET_SAMPLE_RATE, // 16kHz
};

// =============================================================================
// Audio Buffer Queue Class
// =============================================================================

/**
 * Manages a queue of audio chunks with configurable buffering
 * Provides accumulated audio data for processing at appropriate intervals
 */
export class AudioBufferQueue {
  private chunks: AudioChunk[] = [];
  private config: BufferConfig;
  private readyCallback: BufferReadyCallback | null = null;
  private overlapBuffer: Float32Array | null = null;
  private chunkIdCounter = 0;
  private isProcessing = false;

  constructor(config: Partial<BufferConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    log.debug('AudioBufferQueue initialized', { config: this.config });
  }

  /**
   * Set the ready callback
   */
  onReady(callback: BufferReadyCallback): void {
    this.readyCallback = callback;
  }

  /**
   * Add audio chunk to the queue
   */
  addChunk(data: Float32Array, sampleRate: number, timestamp: number): void {
    const duration = (data.length / sampleRate) * 1000;

    const chunk: AudioChunk = {
      id: this.generateChunkId(),
      data: data.slice(), // Copy data to prevent mutation
      sampleRate,
      timestamp,
      duration,
    };

    this.chunks.push(chunk);

    // Check if we have enough data to process
    this.checkAndProcess();
  }

  /**
   * Get current buffer statistics
   */
  getStats(): BufferStats {
    if (this.chunks.length === 0) {
      return {
        totalChunks: 0,
        totalSamples: 0,
        totalDurationMs: 0,
        oldestTimestamp: 0,
        newestTimestamp: 0,
        memoryUsageBytes: 0,
      };
    }

    let totalSamples = 0;
    let totalDurationMs = 0;
    let memoryUsageBytes = 0;

    for (const chunk of this.chunks) {
      totalSamples += chunk.data.length;
      totalDurationMs += chunk.duration;
      memoryUsageBytes += chunk.data.byteLength;
    }

    const firstChunk = this.chunks[0];
    const lastChunk = this.chunks[this.chunks.length - 1];

    return {
      totalChunks: this.chunks.length,
      totalSamples,
      totalDurationMs,
      oldestTimestamp: firstChunk?.timestamp ?? 0,
      newestTimestamp: lastChunk?.timestamp ?? 0,
      memoryUsageBytes,
    };
  }

  /**
   * Get total buffered duration in milliseconds
   */
  getBufferedDuration(): number {
    return this.chunks.reduce((sum, chunk) => sum + chunk.duration, 0);
  }

  /**
   * Clear all buffered chunks
   */
  clear(): void {
    this.chunks = [];
    this.overlapBuffer = null;
    log.debug('Buffer cleared');
  }

  /**
   * Force flush current buffer
   */
  flush(): void {
    if (this.chunks.length > 0) {
      this.processBuffer(true);
    }
  }

  /**
   * Update configuration
   */
  updateConfig(config: Partial<BufferConfig>): void {
    this.config = { ...this.config, ...config };
    log.debug('Buffer config updated', { config: this.config });
  }

  /**
   * Dispose of resources
   */
  dispose(): void {
    this.clear();
    this.readyCallback = null;
  }

  // =============================================================================
  // Private Methods
  // =============================================================================

  /**
   * Check if buffer is ready and process
   */
  private checkAndProcess(): void {
    if (this.isProcessing) {return;}

    const duration = this.getBufferedDuration();

    // Process if we have enough data
    if (duration >= this.config.minDurationMs) {
      this.processBuffer(false);
    }

    // Trim if buffer exceeds max duration
    this.trimExcessChunks();
  }

  /**
   * Process the buffered audio
   */
  private processBuffer(forceProcess: boolean): void {
    if (this.chunks.length === 0) {return;}
    if (this.isProcessing) {return;}

    const totalDuration = this.getBufferedDuration();

    // Only process if we have minimum duration (unless forced)
    if (!forceProcess && totalDuration < this.config.minDurationMs) {
      return;
    }

    this.isProcessing = true;

    try {
      // Combine all chunks into single buffer
      const combinedAudio = this.combineChunks();

      const firstChunk = this.chunks[0];
      const lastChunk = this.chunks[this.chunks.length - 1];
      if (combinedAudio && this.readyCallback && firstChunk && lastChunk) {
        const startTimestamp = firstChunk.timestamp;
        const endTimestamp = lastChunk.timestamp + lastChunk.duration;

        // Add overlap from previous processing if available
        let audioWithOverlap = combinedAudio;
        if (this.overlapBuffer) {
          audioWithOverlap = this.prependOverlap(combinedAudio);
        }

        // Store overlap for next processing
        this.storeOverlap(combinedAudio);

        // Clear processed chunks (except those needed for overlap)
        this.clearProcessedChunks();

        // Trigger callback
        this.readyCallback(
          audioWithOverlap,
          this.config.targetSampleRate,
          startTimestamp,
          endTimestamp
        );
      }
    } catch (error) {
      log.error('Error processing buffer', { error });
    } finally {
      this.isProcessing = false;
    }
  }

  /**
   * Combine all chunks into a single Float32Array
   */
  private combineChunks(): Float32Array | null {
    if (this.chunks.length === 0) {return null;}

    // Calculate total length needed
    let totalSamples = 0;
    for (const chunk of this.chunks) {
      // Account for potential resampling
      const resampledLength = this.calculateResampledLength(
        chunk.data.length,
        chunk.sampleRate,
        this.config.targetSampleRate
      );
      totalSamples += resampledLength;
    }

    const combined = new Float32Array(totalSamples);
    let offset = 0;

    for (const chunk of this.chunks) {
      // Resample if needed
      let samples = chunk.data;
      if (chunk.sampleRate !== this.config.targetSampleRate) {
        samples = this.resample(
          chunk.data,
          chunk.sampleRate,
          this.config.targetSampleRate
        );
      }

      combined.set(samples, offset);
      offset += samples.length;
    }

    return combined;
  }

  /**
   * Calculate length after resampling
   */
  private calculateResampledLength(
    originalLength: number,
    fromRate: number,
    toRate: number
  ): number {
    if (fromRate === toRate) {return originalLength;}
    return Math.round(originalLength * (toRate / fromRate));
  }

  /**
   * Resample audio to target sample rate (linear interpolation)
   */
  private resample(
    audioData: Float32Array,
    fromRate: number,
    toRate: number
  ): Float32Array {
    if (fromRate === toRate) {return audioData;}

    const ratio = fromRate / toRate;
    const newLength = Math.round(audioData.length / ratio);
    const result = new Float32Array(newLength);

    for (let i = 0; i < newLength; i++) {
      const srcIndex = i * ratio;
      const srcIndexFloor = Math.floor(srcIndex);
      const srcIndexCeil = Math.min(srcIndexFloor + 1, audioData.length - 1);
      const t = srcIndex - srcIndexFloor;

      // Linear interpolation (with safe array access)
      const floorVal = audioData[srcIndexFloor] ?? 0;
      const ceilVal = audioData[srcIndexCeil] ?? 0;
      result[i] = floorVal * (1 - t) + ceilVal * t;
    }

    return result;
  }

  /**
   * Prepend overlap buffer to current audio
   */
  private prependOverlap(audio: Float32Array): Float32Array {
    if (!this.overlapBuffer) {return audio;}

    const combined = new Float32Array(this.overlapBuffer.length + audio.length);
    combined.set(this.overlapBuffer, 0);
    combined.set(audio, this.overlapBuffer.length);

    return combined;
  }

  /**
   * Store overlap samples for next processing window
   */
  private storeOverlap(audio: Float32Array): void {
    const overlapSamples = Math.floor(
      (this.config.overlapDurationMs / 1000) * this.config.targetSampleRate
    );

    if (overlapSamples > 0 && audio.length > overlapSamples) {
      this.overlapBuffer = audio.slice(-overlapSamples);
    }
  }

  /**
   * Clear processed chunks
   */
  private clearProcessedChunks(): void {
    // Keep chunks that might be needed for overlap context
    const overlapDuration = this.config.overlapDurationMs;
    let keptDuration = 0;
    let keepIndex = this.chunks.length;

    // Find how many chunks to keep for overlap
    for (let i = this.chunks.length - 1; i >= 0; i--) {
      const chunk = this.chunks[i];
      if (chunk) {
        keptDuration += chunk.duration;
        if (keptDuration >= overlapDuration) {
          keepIndex = i;
          break;
        }
      }
    }

    this.chunks = this.chunks.slice(keepIndex);
  }

  /**
   * Trim chunks that exceed max duration
   */
  private trimExcessChunks(): void {
    const maxDuration = this.config.maxDurationMs;
    let currentDuration = this.getBufferedDuration();

    while (this.chunks.length > 1 && currentDuration > maxDuration) {
      const removed = this.chunks.shift();
      if (removed) {
        currentDuration -= removed.duration;
      }
    }
  }

  /**
   * Generate unique chunk ID
   */
  private generateChunkId(): string {
    return `chunk_${++this.chunkIdCounter}`;
  }
}

/**
 * Factory function to create configured buffer queue
 */
export function createAudioBufferQueue(config?: Partial<BufferConfig>): AudioBufferQueue {
  return new AudioBufferQueue(config);
}
