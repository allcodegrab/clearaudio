/**
 * ShudhVaani - Tone Analyzer Unit Tests
 *
 * Tests for the audio feature extraction and aggression detection implementation
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
  ToneAnalyzer,
  createToneAnalyzer,
  toneAnalyzer,
} from '@/detection/tone-analyzer';
import type { EmotionCategory } from '@/detection/tone-analyzer';

// =============================================================================
// Test Fixtures
// =============================================================================

/**
 * Create a sine wave audio buffer for testing
 */
function createSineWave(
  frequency: number,
  duration: number,
  sampleRate: number,
  amplitude: number = 0.5
): Float32Array {
  const samples = Math.floor(duration * sampleRate);
  const buffer = new Float32Array(samples);

  for (let i = 0; i < samples; i++) {
    buffer[i] = amplitude * Math.sin(2 * Math.PI * frequency * i / sampleRate);
  }

  return buffer;
}

/**
 * Create white noise audio buffer for testing
 */
function createWhiteNoise(
  duration: number,
  sampleRate: number,
  amplitude: number = 0.5
): Float32Array {
  const samples = Math.floor(duration * sampleRate);
  const buffer = new Float32Array(samples);

  for (let i = 0; i < samples; i++) {
    buffer[i] = amplitude * (Math.random() * 2 - 1);
  }

  return buffer;
}

/**
 * Create silent audio buffer
 */
function createSilence(duration: number, sampleRate: number): Float32Array {
  const samples = Math.floor(duration * sampleRate);
  return new Float32Array(samples);
}

/**
 * Create audio that simulates aggressive speech characteristics
 * High amplitude, high frequency modulation, variable
 */
function createAggressiveAudio(
  duration: number,
  sampleRate: number
): Float32Array {
  const samples = Math.floor(duration * sampleRate);
  const buffer = new Float32Array(samples);

  // High amplitude, varying frequency to simulate shouting
  for (let i = 0; i < samples; i++) {
    const t = i / sampleRate;
    // Base frequency around 300Hz (raised voice)
    const freq = 300 + 50 * Math.sin(2 * Math.PI * 3 * t);
    // High amplitude with variations
    const amp = 0.7 + 0.2 * Math.sin(2 * Math.PI * 5 * t);
    const baseSignal = amp * Math.sin(2 * Math.PI * freq * t);
    // Add some noise/harshness
    buffer[i] = baseSignal + 0.1 * (Math.random() * 2 - 1);
  }

  return buffer;
}

/**
 * Create audio that simulates calm speech characteristics
 */
function createCalmAudio(
  duration: number,
  sampleRate: number
): Float32Array {
  const samples = Math.floor(duration * sampleRate);
  const buffer = new Float32Array(samples);

  // Lower amplitude, stable frequency
  for (let i = 0; i < samples; i++) {
    const t = i / sampleRate;
    // Lower frequency around 150Hz (normal male voice)
    const freq = 150 + 10 * Math.sin(2 * Math.PI * 1 * t);
    // Moderate amplitude
    const amp = 0.2;
    buffer[i] = amp * Math.sin(2 * Math.PI * freq * t);
  }

  return buffer;
}

// =============================================================================
// ToneAnalyzer Tests
// =============================================================================

describe('ToneAnalyzer', () => {
  let analyzer: ToneAnalyzer;
  const sampleRate = 16000;

  beforeEach(() => {
    analyzer = new ToneAnalyzer();
  });

  // ---------------------------------------------------------------------------
  // Initialization Tests
  // ---------------------------------------------------------------------------

  describe('initialization', () => {
    it('should create a new instance', () => {
      expect(analyzer).toBeInstanceOf(ToneAnalyzer);
    });

    it('should create instance with default config', () => {
      const config = analyzer.getConfig();
      expect(config.fftSize).toBe(2048);
      expect(config.melFilterCount).toBe(26);
      expect(config.mfccCoeffCount).toBe(13);
      expect(config.frameSize).toBe(1024);
      expect(config.hopSize).toBe(512);
      expect(config.aggressionThreshold).toBe(0.6);
    });

    it('should create instance with custom config', () => {
      const customAnalyzer = new ToneAnalyzer({
        fftSize: 4096,
        aggressionThreshold: 0.7,
        minPitch: 80,
        maxPitch: 400,
      });

      const config = customAnalyzer.getConfig();
      expect(config.fftSize).toBe(4096);
      expect(config.aggressionThreshold).toBe(0.7);
      expect(config.minPitch).toBe(80);
      expect(config.maxPitch).toBe(400);
    });
  });

  // ---------------------------------------------------------------------------
  // Feature Extraction Tests
  // ---------------------------------------------------------------------------

  describe('feature extraction', () => {
    it('should extract features from sine wave', async () => {
      const audio = createSineWave(440, 0.5, sampleRate);
      const result = await analyzer.analyze(audio, sampleRate);

      expect(result.features).toBeDefined();
      expect(result.features.pitch).toBeGreaterThan(0);
      expect(result.features.rms).toBeGreaterThan(0);
      expect(result.features.mfcc.length).toBeGreaterThan(0);
    });

    it('should detect pitch of pure tone', async () => {
      // 200Hz tone should be detected
      const audio = createSineWave(200, 0.5, sampleRate);
      const result = await analyzer.analyze(audio, sampleRate);

      // Pitch should be close to 200Hz (within tolerance)
      expect(result.features.pitch).toBeGreaterThan(150);
      expect(result.features.pitch).toBeLessThan(250);
    });

    it('should extract RMS energy', async () => {
      const loudAudio = createSineWave(200, 0.5, sampleRate, 0.8);
      const quietAudio = createSineWave(200, 0.5, sampleRate, 0.1);

      const loudResult = await analyzer.analyze(loudAudio, sampleRate);
      const quietResult = await analyzer.analyze(quietAudio, sampleRate);

      expect(loudResult.features.rms).toBeGreaterThan(quietResult.features.rms);
    });

    it('should extract MFCC coefficients', async () => {
      const audio = createSineWave(300, 0.5, sampleRate);
      const result = await analyzer.analyze(audio, sampleRate);

      expect(result.features.mfcc).toBeInstanceOf(Array);
      expect(result.features.mfcc.length).toBeGreaterThan(0);
    });

    it('should calculate spectral flux', async () => {
      const audio = createWhiteNoise(0.5, sampleRate);
      const result = await analyzer.analyze(audio, sampleRate);

      // Noise should have positive spectral flux
      expect(result.features.spectralFlux).toBeGreaterThanOrEqual(0);
    });

    it('should calculate zero crossing rate', async () => {
      const audio = createWhiteNoise(0.5, sampleRate);
      const result = await analyzer.analyze(audio, sampleRate);

      // Noise has high ZCR
      expect(result.features.zeroCrossingRate).toBeGreaterThan(0);
    });
  });

  // ---------------------------------------------------------------------------
  // Aggression Detection Tests
  // ---------------------------------------------------------------------------

  describe('aggression detection', () => {
    it('should return aggression score between 0 and 1', async () => {
      const audio = createWhiteNoise(0.5, sampleRate);
      const result = await analyzer.analyze(audio, sampleRate);

      expect(result.aggressionScore).toBeGreaterThanOrEqual(0);
      expect(result.aggressionScore).toBeLessThanOrEqual(1);
    });

    it('should detect aggressive audio as aggressive', async () => {
      const aggressiveAudio = createAggressiveAudio(1.0, sampleRate);
      const result = await analyzer.analyze(aggressiveAudio, sampleRate);

      // Should have high aggression score
      expect(result.aggressionScore).toBeGreaterThan(0.4);
    });

    it('should detect calm audio as non-aggressive', async () => {
      const calmAudio = createCalmAudio(1.0, sampleRate);
      const result = await analyzer.analyze(calmAudio, sampleRate);

      // Should have lower aggression score
      expect(result.aggressionScore).toBeLessThan(0.5);
    });

    it('should detect silence as non-aggressive', async () => {
      const silentAudio = createSilence(0.5, sampleRate);
      const result = await analyzer.analyze(silentAudio, sampleRate);

      expect(result.isAggressive).toBe(false);
      expect(result.aggressionScore).toBeLessThan(0.3);
    });
  });

  // ---------------------------------------------------------------------------
  // Emotion Classification Tests
  // ---------------------------------------------------------------------------

  describe('emotion classification', () => {
    it('should classify silent audio as quiet', async () => {
      const silentAudio = createSilence(0.5, sampleRate);
      const result = await analyzer.analyze(silentAudio, sampleRate);

      expect(result.emotion).toBe('quiet');
    });

    it('should return valid emotion category', async () => {
      const audio = createSineWave(200, 0.5, sampleRate);
      const result = await analyzer.analyze(audio, sampleRate);

      const validEmotions: EmotionCategory[] = ['angry', 'excited', 'neutral', 'sad', 'quiet'];
      expect(validEmotions).toContain(result.emotion);
    });

    it('should calculate emotion scores summing to 1', async () => {
      const audio = createWhiteNoise(0.5, sampleRate);
      const result = await analyzer.analyze(audio, sampleRate);

      const total = result.emotionScores.anger + result.emotionScores.neutral + result.emotionScores.other;
      expect(total).toBeCloseTo(1, 2);
    });
  });

  // ---------------------------------------------------------------------------
  // Confidence Tests
  // ---------------------------------------------------------------------------

  describe('confidence calculation', () => {
    it('should return confidence between 0 and 1', async () => {
      const audio = createSineWave(200, 0.5, sampleRate);
      const result = await analyzer.analyze(audio, sampleRate);

      expect(result.confidence).toBeGreaterThanOrEqual(0);
      expect(result.confidence).toBeLessThanOrEqual(1);
    });

    it('should have low confidence for very short audio', async () => {
      const shortAudio = createSineWave(200, 0.05, sampleRate);
      const result = await analyzer.analyze(shortAudio, sampleRate);

      // Short audio should have low-moderate confidence
      expect(result.confidence).toBeLessThanOrEqual(0.7);
    });

    it('should have higher confidence for longer audio', async () => {
      const shortAudio = createSineWave(200, 0.2, sampleRate);
      const longAudio = createSineWave(200, 1.0, sampleRate);

      const shortResult = await analyzer.analyze(shortAudio, sampleRate);
      const longResult = await analyzer.analyze(longAudio, sampleRate);

      expect(longResult.confidence).toBeGreaterThan(shortResult.confidence);
    });
  });

  // ---------------------------------------------------------------------------
  // Quick Aggression Check Tests
  // ---------------------------------------------------------------------------

  describe('quickAggressionCheck', () => {
    it('should return aggression score between 0 and 1', () => {
      const audio = createWhiteNoise(0.5, sampleRate);
      const score = analyzer.quickAggressionCheck(audio, sampleRate);

      expect(score).toBeGreaterThanOrEqual(0);
      expect(score).toBeLessThanOrEqual(1);
    });

    it('should be faster than full analysis', async () => {
      const audio = createWhiteNoise(1.0, sampleRate);

      const quickStart = performance.now();
      analyzer.quickAggressionCheck(audio, sampleRate);
      const quickTime = performance.now() - quickStart;

      const fullStart = performance.now();
      await analyzer.analyze(audio, sampleRate);
      const fullTime = performance.now() - fullStart;

      // Quick check should be faster
      expect(quickTime).toBeLessThan(fullTime);
    });

    it('should detect loud audio as more aggressive', () => {
      const loudAudio = createSineWave(300, 0.5, sampleRate, 0.8);
      const quietAudio = createSineWave(300, 0.5, sampleRate, 0.1);

      const loudScore = analyzer.quickAggressionCheck(loudAudio, sampleRate);
      const quietScore = analyzer.quickAggressionCheck(quietAudio, sampleRate);

      expect(loudScore).toBeGreaterThan(quietScore);
    });
  });

  // ---------------------------------------------------------------------------
  // Edge Cases Tests
  // ---------------------------------------------------------------------------

  describe('edge cases', () => {
    it('should handle empty audio buffer', async () => {
      const emptyAudio = new Float32Array(0);
      const result = await analyzer.analyze(emptyAudio, sampleRate);

      expect(result.isAggressive).toBe(false);
      expect(result.confidence).toBe(0);
      expect(result.emotion).toBe('quiet');
    });

    it('should handle very short audio', async () => {
      const shortAudio = createSineWave(200, 0.01, sampleRate);
      const result = await analyzer.analyze(shortAudio, sampleRate);

      expect(result).toBeDefined();
      expect(result.processingTime).toBeGreaterThanOrEqual(0);
    });

    it('should handle different sample rates', async () => {
      const audio8k = createSineWave(200, 0.5, 8000);
      const audio44k = createSineWave(200, 0.5, 44100);

      const result8k = await analyzer.analyze(audio8k, 8000);
      const result44k = await analyzer.analyze(audio44k, 44100);

      // Both should return valid results
      expect(result8k.features.rms).toBeGreaterThan(0);
      expect(result44k.features.rms).toBeGreaterThan(0);
    });

    it('should handle clipped audio', async () => {
      const clippedAudio = createSineWave(200, 0.5, sampleRate, 2.0);
      // Clip values to [-1, 1]
      for (let i = 0; i < clippedAudio.length; i++) {
        clippedAudio[i] = Math.max(-1, Math.min(1, clippedAudio[i] ?? 0));
      }

      const result = await analyzer.analyze(clippedAudio, sampleRate);
      expect(result).toBeDefined();
      expect(result.features.rms).toBeGreaterThan(0);
    });

    it('should handle DC offset audio', async () => {
      const audio = createSineWave(200, 0.5, sampleRate);
      // Add DC offset
      for (let i = 0; i < audio.length; i++) {
        audio[i] = (audio[i] ?? 0) + 0.3;
      }

      const result = await analyzer.analyze(audio, sampleRate);
      expect(result).toBeDefined();
    });
  });

  // ---------------------------------------------------------------------------
  // Processing Time Tests
  // ---------------------------------------------------------------------------

  describe('processing time', () => {
    it('should include processing time in result', async () => {
      const audio = createSineWave(200, 0.5, sampleRate);
      const result = await analyzer.analyze(audio, sampleRate);

      expect(result.processingTime).toBeGreaterThan(0);
    });

    it('should process 1 second audio in reasonable time', async () => {
      const audio = createWhiteNoise(1.0, sampleRate);
      const result = await analyzer.analyze(audio, sampleRate);

      // Should process in less than 2000ms for 1 second audio (allowing for CI variability)
      expect(result.processingTime).toBeLessThan(2000);
    });
  });
});

// =============================================================================
// Factory Function Tests
// =============================================================================

describe('createToneAnalyzer', () => {
  it('should create a ToneAnalyzer instance', () => {
    const analyzer = createToneAnalyzer();
    expect(analyzer).toBeInstanceOf(ToneAnalyzer);
  });

  it('should create instance with config', () => {
    const analyzer = createToneAnalyzer({
      fftSize: 4096,
      aggressionThreshold: 0.8,
    });

    const config = analyzer.getConfig();
    expect(config.fftSize).toBe(4096);
    expect(config.aggressionThreshold).toBe(0.8);
  });
});

// =============================================================================
// Singleton Tests
// =============================================================================

describe('toneAnalyzer singleton', () => {
  it('should export a default instance', () => {
    expect(toneAnalyzer).toBeInstanceOf(ToneAnalyzer);
  });

  it('should have default configuration', () => {
    const config = toneAnalyzer.getConfig();
    expect(config.fftSize).toBe(2048);
    expect(config.melFilterCount).toBe(26);
  });
});

// =============================================================================
// Result Structure Tests
// =============================================================================

describe('ToneAnalysisResult structure', () => {
  it('should have all required fields', async () => {
    const analyzer = new ToneAnalyzer();
    const audio = createSineWave(200, 0.5, 16000);
    const result = await analyzer.analyze(audio, 16000);

    // Check all required fields
    expect(result).toHaveProperty('isAggressive');
    expect(result).toHaveProperty('emotionScores');
    expect(result).toHaveProperty('confidence');
    expect(result).toHaveProperty('features');
    expect(result).toHaveProperty('aggressionScore');
    expect(result).toHaveProperty('emotion');
    expect(result).toHaveProperty('processingTime');

    // Check emotion scores structure
    expect(result.emotionScores).toHaveProperty('anger');
    expect(result.emotionScores).toHaveProperty('neutral');
    expect(result.emotionScores).toHaveProperty('other');

    // Check features structure
    expect(result.features).toHaveProperty('pitch');
    expect(result.features).toHaveProperty('rms');
    expect(result.features).toHaveProperty('mfcc');
    expect(result.features).toHaveProperty('spectralFlux');
    expect(result.features).toHaveProperty('speechRate');
    expect(result.features).toHaveProperty('zeroCrossingRate');
    expect(result.features).toHaveProperty('spectralCentroid');
  });
});

// =============================================================================
// AudioFeatures Type Tests
// =============================================================================

describe('AudioFeatures structure', () => {
  it('should have correct types', async () => {
    const analyzer = new ToneAnalyzer();
    const audio = createSineWave(200, 0.5, 16000);
    const result = await analyzer.analyze(audio, 16000);

    expect(typeof result.features.pitch).toBe('number');
    expect(typeof result.features.rms).toBe('number');
    expect(Array.isArray(result.features.mfcc)).toBe(true);
    expect(typeof result.features.spectralFlux).toBe('number');
    expect(typeof result.features.speechRate).toBe('number');
    expect(typeof result.features.zeroCrossingRate).toBe('number');
    expect(typeof result.features.spectralCentroid).toBe('number');
  });
});
