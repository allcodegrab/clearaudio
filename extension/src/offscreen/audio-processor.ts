/**
 * ShudhVaani - Audio Processor
 * Handles audio resampling and preprocessing
 */

import { AUDIO_CONFIG } from '@/shared/constants';
import { logger } from '@/shared/utils/logger';

const log = logger.child('AudioProcessor');

/**
 * Processed audio data
 */
interface ProcessedAudio {
  samples: Float32Array;
  sampleRate: number;
  duration: number;
}

/**
 * Audio Processor class
 */
export class AudioProcessor {
  private targetSampleRate: number;

  constructor() {
    this.targetSampleRate = AUDIO_CONFIG.TARGET_SAMPLE_RATE;
  }

  /**
   * Process raw audio data
   */
  process(audioData: Float32Array, inputSampleRate: number): ProcessedAudio {
    // Resample to target sample rate if needed
    let samples = audioData;
    if (inputSampleRate !== this.targetSampleRate) {
      samples = this.resample(audioData, inputSampleRate, this.targetSampleRate);
    }

    // Normalize audio
    samples = this.normalize(samples);

    const duration = (samples.length / this.targetSampleRate) * 1000;

    return {
      samples,
      sampleRate: this.targetSampleRate,
      duration,
    };
  }

  /**
   * Resample audio to target sample rate
   */
  resample(audioData: Float32Array, fromRate: number, toRate: number): Float32Array {
    if (fromRate === toRate) {
      return audioData;
    }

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

    log.debug('Resampled audio', { fromRate, toRate, fromLength: audioData.length, toLength: newLength });

    return result;
  }

  /**
   * Normalize audio to [-1, 1] range
   */
  normalize(audioData: Float32Array): Float32Array {
    let maxAbs = 0;
    for (const val of audioData) {
      const abs = Math.abs(val);
      if (abs > maxAbs) {
        maxAbs = abs;
      }
    }

    // If audio is silent or already normalized, return as is
    if (maxAbs === 0 || maxAbs <= 1) {
      return audioData;
    }

    const result = new Float32Array(audioData.length);
    const scale = 1 / maxAbs;

    for (let i = 0; i < audioData.length; i++) {
      result[i] = (audioData[i] ?? 0) * scale;
    }

    return result;
  }

  /**
   * Convert stereo to mono
   */
  stereoToMono(leftChannel: Float32Array, rightChannel: Float32Array): Float32Array {
    const length = Math.min(leftChannel.length, rightChannel.length);
    const mono = new Float32Array(length);

    for (let i = 0; i < length; i++) {
      mono[i] = ((leftChannel[i] ?? 0) + (rightChannel[i] ?? 0)) / 2;
    }

    return mono;
  }

  /**
   * Calculate RMS (Root Mean Square) of audio
   */
  calculateRMS(audioData: Float32Array): number {
    let sumSquares = 0;
    for (const val of audioData) {
      sumSquares += val * val;
    }
    return Math.sqrt(sumSquares / audioData.length);
  }

  /**
   * Check if audio contains silence
   */
  isSilent(audioData: Float32Array, threshold = 0.01): boolean {
    const rms = this.calculateRMS(audioData);
    return rms < threshold;
  }

  /**
   * Split audio into chunks
   */
  splitIntoChunks(audioData: Float32Array, chunkDurationMs: number): Float32Array[] {
    const samplesPerChunk = Math.floor((this.targetSampleRate * chunkDurationMs) / 1000);
    const chunks: Float32Array[] = [];

    for (let i = 0; i < audioData.length; i += samplesPerChunk) {
      const end = Math.min(i + samplesPerChunk, audioData.length);
      chunks.push(audioData.slice(i, end));
    }

    return chunks;
  }

  /**
   * Get target sample rate
   */
  getTargetSampleRate(): number {
    return this.targetSampleRate;
  }
}
