/**
 * ShudhVaani - Tone Analyzer
 *
 * Audio feature extraction and aggression detection for tone-based filtering.
 * Uses signal processing techniques to extract:
 * - MFCC (Mel-Frequency Cepstral Coefficients)
 * - Pitch (F0) via autocorrelation
 * - RMS Energy
 * - Spectral Flux
 * - Speech Rate estimation
 *
 * @module detection/tone-analyzer
 */

// =============================================================================
// Types & Interfaces
// =============================================================================

/**
 * Extracted audio features
 */
export interface AudioFeatures {
  /** Fundamental frequency in Hz */
  readonly pitch: number;
  /** Root Mean Square energy (0-1 normalized) */
  readonly rms: number;
  /** Mel-Frequency Cepstral Coefficients (13 coefficients) */
  readonly mfcc: readonly number[];
  /** Spectral flux (rate of spectral change) */
  readonly spectralFlux: number;
  /** Estimated speech rate in syllables per second */
  readonly speechRate: number;
  /** Zero crossing rate (voice quality indicator) */
  readonly zeroCrossingRate: number;
  /** Spectral centroid (brightness of sound) */
  readonly spectralCentroid: number;
}

/**
 * Tone analysis result
 */
export interface ToneAnalysisResult {
  /** Whether the tone is detected as aggressive */
  readonly isAggressive: boolean;
  /** Emotion scores (normalized to 0-1) */
  readonly emotionScores: {
    readonly anger: number;
    readonly neutral: number;
    readonly other: number;
  };
  /** Overall confidence in the analysis (0-1) */
  readonly confidence: number;
  /** Detailed audio features */
  readonly features: AudioFeatures;
  /** Aggression score (0-1) */
  readonly aggressionScore: number;
  /** Classified emotion category */
  readonly emotion: EmotionCategory;
  /** Processing time in milliseconds */
  readonly processingTime: number;
}

/**
 * Emotion categories
 */
export type EmotionCategory = 'angry' | 'excited' | 'neutral' | 'sad' | 'quiet';

/**
 * Tone analyzer configuration
 */
export interface ToneAnalyzerConfig {
  /** FFT size for spectral analysis (default: 2048) */
  readonly fftSize: number;
  /** Number of Mel filter banks (default: 26) */
  readonly melFilterCount: number;
  /** Number of MFCC coefficients to extract (default: 13) */
  readonly mfccCoeffCount: number;
  /** Frame size in samples for spectral analysis (default: 1024) */
  readonly frameSize: number;
  /** Hop size in samples between frames (default: 512) */
  readonly hopSize: number;
  /** Aggression threshold (0-1, default: 0.6) */
  readonly aggressionThreshold: number;
  /** Minimum pitch for voice detection in Hz (default: 50) */
  readonly minPitch: number;
  /** Maximum pitch for voice detection in Hz (default: 500) */
  readonly maxPitch: number;
}

/**
 * Default configuration
 */
const DEFAULT_CONFIG: ToneAnalyzerConfig = {
  fftSize: 2048,
  melFilterCount: 26,
  mfccCoeffCount: 13,
  frameSize: 1024,
  hopSize: 512,
  aggressionThreshold: 0.6,
  minPitch: 50,
  maxPitch: 500,
};

// =============================================================================
// ToneAnalyzer Class
// =============================================================================

/**
 * Tone Analyzer for aggression and emotion detection from audio
 *
 * Uses signal processing techniques to extract audio features and
 * classify emotional tone, particularly detecting aggressive speech.
 *
 * @example
 * ```typescript
 * const analyzer = new ToneAnalyzer();
 * const result = await analyzer.analyze(audioSamples, 16000);
 * if (result.isAggressive) {
 *   console.log('Aggressive tone detected:', result.aggressionScore);
 * }
 * ```
 */
export class ToneAnalyzer {
  private readonly config: ToneAnalyzerConfig;
  private melFilterBank: Float32Array[] | null = null;

  constructor(config: Partial<ToneAnalyzerConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  // ===========================================================================
  // Public API
  // ===========================================================================

  /**
   * Analyze audio buffer for tone and emotion
   *
   * @param audioBuffer - Float32Array of audio samples (normalized -1 to 1)
   * @param sampleRate - Sample rate in Hz
   * @returns Tone analysis result with features and classification
   */
  async analyze(audioBuffer: Float32Array, sampleRate: number): Promise<ToneAnalysisResult> {
    const startTime = performance.now();

    // Validate input
    if (audioBuffer.length === 0) {
      return this.createEmptyResult(0);
    }

    // Extract all audio features
    const features = await this.extractFeatures(audioBuffer, sampleRate);

    // Calculate aggression score from features
    const aggressionScore = this.calculateAggressionScore(features);

    // Classify emotion
    const emotion = this.classifyEmotion(aggressionScore, features);

    // Determine if aggressive
    const isAggressive = aggressionScore >= this.config.aggressionThreshold;

    // Calculate emotion scores
    const emotionScores = this.calculateEmotionScores(aggressionScore, features);

    // Calculate confidence based on audio quality
    const confidence = this.calculateConfidence(features, audioBuffer.length, sampleRate);

    const processingTime = performance.now() - startTime;

    return {
      isAggressive,
      emotionScores,
      confidence,
      features,
      aggressionScore,
      emotion,
      processingTime,
    };
  }

  /**
   * Quick aggression check without full analysis
   * Useful for real-time processing where speed is critical
   *
   * @param audioBuffer - Float32Array of audio samples
   * @param sampleRate - Sample rate in Hz
   * @returns Quick aggression score (0-1)
   */
  quickAggressionCheck(audioBuffer: Float32Array, sampleRate: number): number {
    // Extract only essential features for quick check
    const rms = this.extractRMS(audioBuffer);
    const pitch = this.extractPitch(audioBuffer, sampleRate);
    const zcr = this.extractZeroCrossingRate(audioBuffer, sampleRate);

    // Quick scoring based on key indicators
    const rmsNorm = Math.min(rms / 0.4, 1);
    const pitchNorm = pitch > 0 ? Math.min(pitch / 350, 1) : 0;
    const zcrNorm = Math.min(zcr / 0.15, 1);

    return rmsNorm * 0.4 + pitchNorm * 0.35 + zcrNorm * 0.25;
  }

  /**
   * Get current configuration
   */
  getConfig(): Readonly<ToneAnalyzerConfig> {
    return this.config;
  }

  // ===========================================================================
  // Feature Extraction Methods
  // ===========================================================================

  /**
   * Extract all audio features
   */
  private async extractFeatures(audioBuffer: Float32Array, sampleRate: number): Promise<AudioFeatures> {
    // Extract features in parallel where possible
    const [pitch, rms, spectralFlux, zeroCrossingRate, spectralCentroid] = await Promise.all([
      Promise.resolve(this.extractPitch(audioBuffer, sampleRate)),
      Promise.resolve(this.extractRMS(audioBuffer)),
      Promise.resolve(this.extractSpectralFlux(audioBuffer)),
      Promise.resolve(this.extractZeroCrossingRate(audioBuffer, sampleRate)),
      Promise.resolve(this.extractSpectralCentroid(audioBuffer, sampleRate)),
    ]);

    // MFCC and speech rate require more processing
    const mfcc = this.extractMFCC(audioBuffer, sampleRate);
    const speechRate = this.estimateSpeechRate(audioBuffer, sampleRate);

    return {
      pitch,
      rms,
      mfcc,
      spectralFlux,
      speechRate,
      zeroCrossingRate,
      spectralCentroid,
    };
  }

  /**
   * Extract pitch (fundamental frequency F0) using autocorrelation
   *
   * @param audioBuffer - Audio samples
   * @param sampleRate - Sample rate in Hz
   * @returns Estimated pitch in Hz, or 0 if no clear pitch
   */
  private extractPitch(audioBuffer: Float32Array, sampleRate: number): number {
    // Define period range based on pitch limits
    const minPeriod = Math.floor(sampleRate / this.config.maxPitch);
    const maxPeriod = Math.floor(sampleRate / this.config.minPitch);

    // Use a window of analysis
    const windowSize = Math.min(audioBuffer.length, maxPeriod * 2);
    if (windowSize < minPeriod * 2) {
      return 0; // Not enough samples
    }

    let bestCorrelation = 0;
    let bestPeriod = 0;

    // Autocorrelation to find pitch period
    for (let period = minPeriod; period <= maxPeriod; period++) {
      let correlation = 0;
      let energy = 0;

      for (let i = 0; i < windowSize - period; i++) {
        const sample1 = audioBuffer[i] ?? 0;
        const sample2 = audioBuffer[i + period] ?? 0;
        correlation += sample1 * sample2;
        energy += sample1 * sample1;
      }

      // Normalize correlation
      if (energy > 0) {
        correlation /= Math.sqrt(energy);
      }

      if (correlation > bestCorrelation) {
        bestCorrelation = correlation;
        bestPeriod = period;
      }
    }

    // Check if correlation is strong enough to indicate voiced speech
    if (bestCorrelation < 0.3 || bestPeriod === 0) {
      return 0; // Unvoiced or no clear pitch
    }

    return sampleRate / bestPeriod;
  }

  /**
   * Extract RMS (Root Mean Square) energy
   *
   * @param audioBuffer - Audio samples
   * @returns RMS value (0-1 for normalized audio)
   */
  private extractRMS(audioBuffer: Float32Array): number {
    let sumSquares = 0;

    for (const sample of audioBuffer) {
      sumSquares += sample * sample;
    }

    return Math.sqrt(sumSquares / audioBuffer.length);
  }

  /**
   * Extract MFCC (Mel-Frequency Cepstral Coefficients)
   *
   * @param audioBuffer - Audio samples
   * @param sampleRate - Sample rate in Hz
   * @returns Array of MFCC coefficients
   */
  private extractMFCC(audioBuffer: Float32Array, sampleRate: number): number[] {
    // Initialize Mel filter bank if needed
    this.melFilterBank ??= this.createMelFilterBank(sampleRate);

    // Apply pre-emphasis filter
    const emphasized = this.applyPreEmphasis(audioBuffer, 0.97);

    // Compute FFT magnitude spectrum
    const spectrum = this.computeFFTMagnitude(emphasized);

    // Apply Mel filter bank
    const melSpectrum = this.applyMelFilterBank(spectrum);

    // Take log of Mel spectrum
    const logMelSpectrum = melSpectrum.map((x) => Math.log(x + 1e-10));

    // Apply DCT to get MFCCs
    const mfcc = this.computeDCT(logMelSpectrum);

    // Return first N coefficients (excluding c0 which is just energy)
    return Array.from(mfcc.slice(1, this.config.mfccCoeffCount + 1));
  }

  /**
   * Extract spectral flux (rate of spectral change)
   *
   * @param audioBuffer - Audio samples
   * @returns Spectral flux value
   */
  private extractSpectralFlux(audioBuffer: Float32Array): number {
    const { frameSize, hopSize } = this.config;
    let totalFlux = 0;
    let frameCount = 0;
    let prevSpectrum: number[] = [];

    for (let i = 0; i <= audioBuffer.length - frameSize; i += hopSize) {
      const frame = audioBuffer.slice(i, i + frameSize);
      const spectrum = this.computeFFTMagnitude(frame);

      if (prevSpectrum.length > 0) {
        // Calculate spectral flux (sum of positive differences)
        let flux = 0;
        for (let j = 0; j < spectrum.length; j++) {
          const diff = (spectrum[j] ?? 0) - (prevSpectrum[j] ?? 0);
          flux += Math.max(0, diff); // Only positive differences (onset detection)
        }
        totalFlux += flux;
        frameCount++;
      }

      prevSpectrum = Array.from(spectrum);
    }

    return frameCount > 0 ? totalFlux / frameCount : 0;
  }

  /**
   * Extract zero crossing rate
   *
   * @param audioBuffer - Audio samples
   * @param sampleRate - Sample rate in Hz
   * @returns Zero crossing rate per second
   */
  private extractZeroCrossingRate(audioBuffer: Float32Array, sampleRate: number): number {
    let crossings = 0;

    for (let i = 1; i < audioBuffer.length; i++) {
      const prev = audioBuffer[i - 1] ?? 0;
      const curr = audioBuffer[i] ?? 0;
      if ((prev >= 0 && curr < 0) || (prev < 0 && curr >= 0)) {
        crossings++;
      }
    }

    // Convert to rate per second
    const durationSeconds = audioBuffer.length / sampleRate;
    return durationSeconds > 0 ? crossings / durationSeconds : 0;
  }

  /**
   * Extract spectral centroid (center of mass of spectrum)
   *
   * @param audioBuffer - Audio samples
   * @param sampleRate - Sample rate in Hz
   * @returns Spectral centroid in Hz
   */
  private extractSpectralCentroid(audioBuffer: Float32Array, sampleRate: number): number {
    const spectrum = this.computeFFTMagnitude(audioBuffer);
    const binWidth = sampleRate / (this.config.fftSize * 2);

    let weightedSum = 0;
    let totalMagnitude = 0;

    for (let i = 0; i < spectrum.length; i++) {
      const magnitude = spectrum[i] ?? 0;
      const frequency = i * binWidth;
      weightedSum += frequency * magnitude;
      totalMagnitude += magnitude;
    }

    return totalMagnitude > 0 ? weightedSum / totalMagnitude : 0;
  }

  /**
   * Estimate speech rate based on energy envelope
   *
   * @param audioBuffer - Audio samples
   * @param sampleRate - Sample rate in Hz
   * @returns Estimated syllables per second
   */
  private estimateSpeechRate(audioBuffer: Float32Array, sampleRate: number): number {
    // Calculate energy envelope with smoothing
    const frameSize = Math.floor(sampleRate * 0.025); // 25ms frames
    const hopSize = Math.floor(sampleRate * 0.01); // 10ms hop
    const envelope: number[] = [];

    for (let i = 0; i <= audioBuffer.length - frameSize; i += hopSize) {
      let energy = 0;
      for (let j = 0; j < frameSize; j++) {
        const sample = audioBuffer[i + j] ?? 0;
        energy += sample * sample;
      }
      envelope.push(Math.sqrt(energy / frameSize));
    }

    // Apply smoothing
    const smoothed = this.smoothArray(envelope, 3);

    // Count peaks (syllable nuclei)
    const peaks = this.countPeaks(smoothed);

    // Convert to rate per second
    const durationSeconds = audioBuffer.length / sampleRate;
    return durationSeconds > 0 ? peaks / durationSeconds : 0;
  }

  // ===========================================================================
  // Aggression & Emotion Classification
  // ===========================================================================

  /**
   * Calculate aggression score from audio features
   *
   * High aggression is indicated by:
   * - High pitch (raised voice)
   * - High energy (loud)
   * - High spectral flux (voice strain)
   * - Fast speech rate
   * - High zero crossing rate (harsh sounds)
   */
  private calculateAggressionScore(features: AudioFeatures): number {
    // Normalize features to 0-1 range based on research values
    const pitchNorm = features.pitch > 0 ? Math.min(features.pitch / 400, 1) : 0;
    const rmsNorm = Math.min(features.rms / 0.4, 1);
    const fluxNorm = Math.min(features.spectralFlux / 0.3, 1);
    const rateNorm = Math.min(features.speechRate / 6, 1);
    const zcrNorm = Math.min(features.zeroCrossingRate / 3000, 1);
    const centroidNorm = Math.min(features.spectralCentroid / 3000, 1);

    // MFCC-based features (if available)
    let mfccScore = 0;
    if (features.mfcc.length >= 3) {
      // Higher MFCC variance often indicates more expressive/aggressive speech
      const mfccVariance = this.variance(features.mfcc.slice(0, 5));
      mfccScore = Math.min(mfccVariance / 50, 1);
    }

    // Weighted combination based on speech emotion research
    // References: Schuller et al., 2011; Eyben et al., 2016
    const score =
      pitchNorm * 0.2 + // Raised pitch
      rmsNorm * 0.25 + // Loud voice
      fluxNorm * 0.15 + // Voice strain
      rateNorm * 0.15 + // Fast speech
      zcrNorm * 0.1 + // Harsh sounds
      centroidNorm * 0.1 + // Bright/harsh tone
      mfccScore * 0.05; // Expressiveness

    return Math.min(1, Math.max(0, score));
  }

  /**
   * Classify emotion based on features
   */
  private classifyEmotion(aggressionScore: number, features: AudioFeatures): EmotionCategory {
    // Very quiet audio
    if (features.rms < 0.05) {
      return 'quiet';
    }

    // High aggression indicates anger
    if (aggressionScore >= 0.7) {
      return 'angry';
    }

    // High energy + high pitch but not necessarily aggressive
    if (aggressionScore >= 0.4 && features.pitch > 250 && features.speechRate > 3) {
      return 'excited';
    }

    // Low pitch + low energy
    if (features.pitch > 0 && features.pitch < 150 && features.rms < 0.15) {
      return 'sad';
    }

    return 'neutral';
  }

  /**
   * Calculate detailed emotion scores
   */
  private calculateEmotionScores(
    aggressionScore: number,
    features: AudioFeatures
  ): { anger: number; neutral: number; other: number } {
    // Calculate anger score (closely related to aggression)
    const anger = Math.min(1, aggressionScore * 1.2);

    // Calculate neutral score (inverse of emotional intensity)
    const emotionalIntensity = Math.abs(aggressionScore - 0.3) + Math.abs(features.rms - 0.2);
    const neutral = Math.max(0, 1 - emotionalIntensity);

    // Other emotions
    const other = Math.max(0, 1 - anger - neutral);

    // Normalize to sum to 1
    const total = anger + neutral + other;
    if (total > 0) {
      return {
        anger: anger / total,
        neutral: neutral / total,
        other: other / total,
      };
    }

    return { anger: 0, neutral: 1, other: 0 };
  }

  /**
   * Calculate confidence based on audio quality and duration
   */
  private calculateConfidence(features: AudioFeatures, sampleCount: number, sampleRate: number): number {
    const durationSeconds = sampleCount / sampleRate;

    // Confidence factors:
    // 1. Audio duration (longer is more reliable)
    const durationFactor = Math.min(durationSeconds / 1.0, 1); // Max at 1 second

    // 2. Audio energy (very quiet audio is unreliable)
    const energyFactor = Math.min(features.rms / 0.05, 1);

    // 3. Pitch clarity (presence of clear fundamental)
    const pitchFactor = features.pitch > 0 ? 0.8 : 0.5;

    return durationFactor * 0.4 + energyFactor * 0.4 + pitchFactor * 0.2;
  }

  // ===========================================================================
  // DSP Helper Methods
  // ===========================================================================

  /**
   * Apply pre-emphasis filter to boost high frequencies
   */
  private applyPreEmphasis(audioBuffer: Float32Array, coeff: number): Float32Array {
    const result = new Float32Array(audioBuffer.length);
    result[0] = audioBuffer[0] ?? 0;

    for (let i = 1; i < audioBuffer.length; i++) {
      const curr = audioBuffer[i] ?? 0;
      const prev = audioBuffer[i - 1] ?? 0;
      result[i] = curr - coeff * prev;
    }

    return result;
  }

  /**
   * Compute FFT magnitude spectrum using simplified DFT
   * Note: For production, consider using a proper FFT library
   */
  private computeFFTMagnitude(audioBuffer: Float32Array): Float32Array {
    const N = this.config.fftSize;
    const windowedInput = this.applyHammingWindow(audioBuffer, N);
    const magnitudes = new Float32Array(N / 2);

    // Simplified DFT (for production, use optimized FFT)
    for (let k = 0; k < N / 2; k++) {
      let real = 0;
      let imag = 0;

      for (let n = 0; n < N; n++) {
        const angle = (-2 * Math.PI * k * n) / N;
        const sample = windowedInput[n] ?? 0;
        real += sample * Math.cos(angle);
        imag += sample * Math.sin(angle);
      }

      magnitudes[k] = Math.sqrt(real * real + imag * imag) / N;
    }

    return magnitudes;
  }

  /**
   * Apply Hamming window to audio frame
   */
  private applyHammingWindow(audioBuffer: Float32Array, size: number): Float32Array {
    const windowed = new Float32Array(size);
    const actualSize = Math.min(audioBuffer.length, size);

    for (let i = 0; i < actualSize; i++) {
      const window = 0.54 - 0.46 * Math.cos((2 * Math.PI * i) / (actualSize - 1));
      windowed[i] = (audioBuffer[i] ?? 0) * window;
    }

    // Zero pad if necessary
    for (let i = actualSize; i < size; i++) {
      windowed[i] = 0;
    }

    return windowed;
  }

  /**
   * Create Mel filter bank
   */
  private createMelFilterBank(sampleRate: number): Float32Array[] {
    const { melFilterCount, fftSize } = this.config;
    const filterBank: Float32Array[] = [];

    // Mel scale conversion
    const freqToMel = (f: number): number => 2595 * Math.log10(1 + f / 700);
    const melToFreq = (m: number): number => 700 * (Math.pow(10, m / 2595) - 1);

    // Calculate mel points
    const lowMel = freqToMel(0);
    const highMel = freqToMel(sampleRate / 2);
    const melPoints: number[] = [];

    for (let i = 0; i <= melFilterCount + 1; i++) {
      melPoints.push(lowMel + (i * (highMel - lowMel)) / (melFilterCount + 1));
    }

    // Convert back to frequency and then to FFT bins
    const binPoints = melPoints.map((m) => {
      const freq = melToFreq(m);
      return Math.floor(((fftSize + 1) * freq) / sampleRate);
    });

    // Create triangular filters
    const numBins = fftSize / 2;
    for (let i = 0; i < melFilterCount; i++) {
      const filter = new Float32Array(numBins);
      const startBin = binPoints[i] ?? 0;
      const centerBin = binPoints[i + 1] ?? 0;
      const endBin = binPoints[i + 2] ?? 0;

      // Rising slope
      for (let j = startBin; j < centerBin; j++) {
        if (j < numBins) {
          filter[j] = (j - startBin) / (centerBin - startBin);
        }
      }

      // Falling slope
      for (let j = centerBin; j < endBin; j++) {
        if (j < numBins) {
          filter[j] = (endBin - j) / (endBin - centerBin);
        }
      }

      filterBank.push(filter);
    }

    return filterBank;
  }

  /**
   * Apply Mel filter bank to spectrum
   */
  private applyMelFilterBank(spectrum: Float32Array): number[] {
    if (!this.melFilterBank) {
      return [];
    }

    return this.melFilterBank.map((filter) => {
      let energy = 0;
      const length = Math.min(filter.length, spectrum.length);
      for (let i = 0; i < length; i++) {
        energy += (spectrum[i] ?? 0) * (filter[i] ?? 0);
      }
      return energy;
    });
  }

  /**
   * Compute DCT (Discrete Cosine Transform) Type-II
   */
  private computeDCT(input: number[]): Float32Array {
    const N = input.length;
    const output = new Float32Array(N);

    for (let k = 0; k < N; k++) {
      let sum = 0;
      for (let n = 0; n < N; n++) {
        sum += (input[n] ?? 0) * Math.cos((Math.PI * k * (2 * n + 1)) / (2 * N));
      }
      output[k] = sum * Math.sqrt(2 / N);
    }

    return output;
  }

  /**
   * Smooth array using moving average
   */
  private smoothArray(arr: number[], windowSize: number): number[] {
    const result: number[] = [];
    const halfWindow = Math.floor(windowSize / 2);

    for (let i = 0; i < arr.length; i++) {
      let sum = 0;
      let count = 0;

      for (let j = Math.max(0, i - halfWindow); j <= Math.min(arr.length - 1, i + halfWindow); j++) {
        sum += arr[j] ?? 0;
        count++;
      }

      result.push(sum / count);
    }

    return result;
  }

  /**
   * Count peaks in array (for syllable detection)
   */
  private countPeaks(arr: number[]): number {
    let peaks = 0;
    const threshold = this.mean(arr) * 1.2;

    for (let i = 1; i < arr.length - 1; i++) {
      const prev = arr[i - 1] ?? 0;
      const curr = arr[i] ?? 0;
      const next = arr[i + 1] ?? 0;

      if (curr > prev && curr > next && curr > threshold) {
        peaks++;
      }
    }

    return peaks;
  }

  /**
   * Calculate mean of array
   */
  private mean(arr: readonly number[]): number {
    if (arr.length === 0) {return 0;}
    return arr.reduce((sum, val) => sum + val, 0) / arr.length;
  }

  /**
   * Calculate variance of array
   */
  private variance(arr: readonly number[]): number {
    if (arr.length === 0) {return 0;}
    const avg = this.mean(arr);
    return arr.reduce((sum, val) => sum + (val - avg) ** 2, 0) / arr.length;
  }

  /**
   * Create empty result for edge cases
   */
  private createEmptyResult(processingTime: number): ToneAnalysisResult {
    return {
      isAggressive: false,
      emotionScores: { anger: 0, neutral: 1, other: 0 },
      confidence: 0,
      features: {
        pitch: 0,
        rms: 0,
        mfcc: [],
        spectralFlux: 0,
        speechRate: 0,
        zeroCrossingRate: 0,
        spectralCentroid: 0,
      },
      aggressionScore: 0,
      emotion: 'quiet',
      processingTime,
    };
  }
}

// =============================================================================
// Factory Function & Singleton
// =============================================================================

/**
 * Create a new ToneAnalyzer instance
 */
export function createToneAnalyzer(config?: Partial<ToneAnalyzerConfig>): ToneAnalyzer {
  return new ToneAnalyzer(config);
}

/**
 * Default singleton instance
 */
export const toneAnalyzer = new ToneAnalyzer();
