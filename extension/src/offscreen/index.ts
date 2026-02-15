/**
 * ClearAudio - Offscreen Document
 * Handles audio processing, audio capture, and ML inference
 */

// Configure Transformers.js environment BEFORE any imports that use it
// This is required to load WASM files locally instead of from CDN
// (Chrome extension CSP blocks external scripts)
import { env } from '@huggingface/transformers';

// Use bundled local models - no remote downloads needed
env.allowRemoteModels = false; // Don't download from HuggingFace Hub
env.allowLocalModels = true;

// Set local model path to bundled models in extension
env.localModelPath = chrome.runtime.getURL('models/');

// Use local WASM backend files bundled with the extension
// The WASM files are included in the build from node_modules
env.backends.onnx.wasm.wasmPaths = chrome.runtime.getURL('assets/');

import { logger } from '@/shared/utils/logger';
import type {
  CaptureStatus,
  DetectionConfig,
  DetectionResult,
  Message,
  MessageResponse,
  ModelLoadingProgressPayload,
  StartCapturePayload,
} from '@/shared/types';
import { ErrorCode, MessageType } from '@/shared/types';
import { AudioProcessor } from './audio-processor';
import { DetectionEngine, type DetectionEngineOptions } from './detection-engine';
import {
  type AudioCapturePipeline,
  disposeAudioCapturePipeline,
  getAudioCapturePipeline,
} from './audio-capture-pipeline';
import { type ModelLoadingProgress } from '@/models';

const log = logger.child('Offscreen');

// =============================================================================
// Global State
// =============================================================================

let isInitialized = false;
let audioProcessor: AudioProcessor | null = null;
let detectionEngine: DetectionEngine | null = null;
let capturePipeline: AudioCapturePipeline | null = null;
let currentTabId: number | null = null;

// =============================================================================
// Message Handling
// =============================================================================

/**
 * Handle messages from background script
 */
chrome.runtime.onMessage.addListener(
  (
    message: Message,
    _sender: chrome.runtime.MessageSender,
    sendResponse: (response: MessageResponse) => void
  ) => {
    handleMessage(message)
      .then(sendResponse)
      .catch((error) => {
        log.error('Message handler error', { type: message.type, error });
        sendResponse({
          success: false,
          error: {
            code: ErrorCode.UNKNOWN_ERROR,
            message: error instanceof Error ? error.message : 'Unknown error',
          },
        });
      });

    return true; // Keep channel open for async response
  }
);

/**
 * Route messages to handlers
 */
async function handleMessage(message: Message): Promise<MessageResponse> {
  log.debug('Received message', { type: message.type });

  switch (message.type) {
    // Audio Processing Messages
    case MessageType.PROCESS_AUDIO:
      return handleProcessAudio(message.payload as ProcessAudioPayload);

    case MessageType.LOAD_MODEL:
      return handleLoadModel(message.payload as { modelId: string });

    case MessageType.UNLOAD_MODEL:
      return handleUnloadModel(message.payload as { modelId: string });

    case MessageType.UPDATE_CONFIG:
      return handleUpdateConfig(message.payload as Partial<DetectionConfig>);

    case MessageType.GET_MODEL_STATUS:
      return handleGetModelStatus();

    case MessageType.INITIALIZE_DETECTION_ENGINE:
      return handleInitializeDetectionEngine(message.payload as DetectionEngineOptions);

    // Audio Capture Messages
    case MessageType.INITIALIZE_PIPELINE:
      return handleInitializePipeline();

    case MessageType.START_CAPTURE:
      return handleStartCapture(message.payload as StartCapturePayload);

    case MessageType.STOP_CAPTURE:
      return handleStopCapture();

    case MessageType.PAUSE_CAPTURE:
      return handlePauseCapture();

    case MessageType.RESUME_CAPTURE:
      return handleResumeCapture();

    case MessageType.GET_CAPTURE_STATUS:
      return handleGetCaptureStatus();

    default:
      return {
        success: false,
        error: {
          code: ErrorCode.UNKNOWN_ERROR,
          message: `Unknown message type: ${message.type}`,
        },
      };
  }
}

// =============================================================================
// Audio Processing Handlers
// =============================================================================

interface ProcessAudioPayload {
  audio: ArrayBuffer;
  sampleRate: number;
  timestamp: number;
}

/**
 * Process audio data for detection
 */
async function handleProcessAudio(payload: ProcessAudioPayload): Promise<MessageResponse<DetectionResult>> {
  if (!isInitialized) {
    await initialize();
  }

  if (!audioProcessor || !detectionEngine) {
    return {
      success: false,
      error: {
        code: ErrorCode.UNKNOWN_ERROR,
        message: 'Processors not initialized',
      },
    };
  }

  try {
    const startTime = performance.now();

    // Convert ArrayBuffer to Float32Array
    const audioData = new Float32Array(payload.audio);

    // Process audio (resample, normalize)
    const processedAudio = audioProcessor.process(audioData, payload.sampleRate);

    // Run detection
    const result = await detectionEngine.detect(processedAudio);

    const processingTime = performance.now() - startTime;
    log.debug('Audio processed', { processingTime: processingTime.toFixed(2) + 'ms' });

    return {
      success: true,
      data: {
        ...result,
        processingTime,
      },
    };
  } catch (error) {
    log.error('Audio processing failed', { error });
    return {
      success: false,
      error: {
        code: ErrorCode.AUDIO_PROCESSING_FAILED,
        message: error instanceof Error ? error.message : 'Processing failed',
      },
    };
  }
}

/**
 * Load an ML model
 */
async function handleLoadModel(payload: { modelId: string }): Promise<MessageResponse<{ loaded: boolean }>> {
  try {
    log.info('Loading model', { modelId: payload.modelId });

    // Initialize detection engine with the specified model
    const options: DetectionEngineOptions = {
      whisperModelId: payload.modelId as DetectionEngineOptions['whisperModelId'],
      onModelProgress: (progress: ModelLoadingProgress) => {
        void sendModelLoadingProgress(progress);
      },
    };

    detectionEngine ??= new DetectionEngine();

    await detectionEngine.reloadModels(options);

    // Notify background that model is loaded
    await chrome.runtime.sendMessage({
      type: MessageType.MODEL_LOADED,
      payload: { modelId: payload.modelId, success: true },
      timestamp: Date.now(),
    });

    return { success: true, data: { loaded: true } };
  } catch (error) {
    log.error('Model loading failed', { modelId: payload.modelId, error });

    await chrome.runtime.sendMessage({
      type: MessageType.MODEL_ERROR,
      payload: {
        modelId: payload.modelId,
        error: error instanceof Error ? error.message : 'Load failed',
      },
      timestamp: Date.now(),
    });

    return {
      success: false,
      error: {
        code: ErrorCode.MODEL_LOAD_FAILED,
        message: error instanceof Error ? error.message : 'Load failed',
      },
    };
  }
}

/**
 * Initialize the detection engine with specified options
 */
async function handleInitializeDetectionEngine(
  options?: DetectionEngineOptions
): Promise<MessageResponse<{ initialized: boolean }>> {
  try {
    log.info('Initializing detection engine', { options });

    detectionEngine ??= new DetectionEngine();

    const engineOptions: DetectionEngineOptions = {
      ...options,
      onModelProgress: (progress: ModelLoadingProgress) => {
        void sendModelLoadingProgress(progress);
      },
    };

    await detectionEngine.initialize(engineOptions);

    // Notify background that engine is ready
    await chrome.runtime.sendMessage({
      type: MessageType.DETECTION_ENGINE_READY,
      payload: { ready: true },
      timestamp: Date.now(),
    });

    return { success: true, data: { initialized: true } };
  } catch (error) {
    log.error('Detection engine initialization failed', { error });

    await chrome.runtime.sendMessage({
      type: MessageType.MODEL_ERROR,
      payload: {
        error: error instanceof Error ? error.message : 'Initialization failed',
      },
      timestamp: Date.now(),
    });

    return {
      success: false,
      error: {
        code: ErrorCode.MODEL_LOAD_FAILED,
        message: error instanceof Error ? error.message : 'Initialization failed',
      },
    };
  }
}

/**
 * Get model status
 */
function handleGetModelStatus(): MessageResponse<{ status: ModelLoadingProgressPayload }> {
  try {
    const progress = detectionEngine?.getModelLoadingProgress() ?? {
      status: 'not_loaded',
      progress: 0,
    };

    return {
      success: true,
      data: {
        status: {
          status: progress.status,
          progress: progress.progress,
          downloadedBytes: progress.downloadedBytes,
          totalBytes: progress.totalBytes,
          currentFile: progress.currentFile,
          error: progress.error,
        },
      },
    };
  } catch (error) {
    log.error('Failed to get model status', { error });
    return {
      success: false,
      error: {
        code: ErrorCode.UNKNOWN_ERROR,
        message: error instanceof Error ? error.message : 'Failed to get status',
      },
    };
  }
}

/**
 * Send model loading progress to background
 */
async function sendModelLoadingProgress(progress: ModelLoadingProgress): Promise<void> {
  try {
    await chrome.runtime.sendMessage({
      type: MessageType.MODEL_LOADING_PROGRESS,
      payload: {
        status: progress.status,
        progress: progress.progress,
        downloadedBytes: progress.downloadedBytes,
        totalBytes: progress.totalBytes,
        currentFile: progress.currentFile,
        error: progress.error,
      },
      timestamp: Date.now(),
    });
  } catch (error) {
    log.error('Failed to send model loading progress', { error });
  }
}

/**
 * Unload an ML model
 */
async function handleUnloadModel(payload: { modelId: string }): Promise<MessageResponse<{ unloaded: boolean }>> {
  try {
    log.info('Unloading model', { modelId: payload.modelId });

    // Dispose the detection engine (which will dispose Whisper)
    if (detectionEngine) {
      await detectionEngine.dispose();
    }

    return { success: true, data: { unloaded: true } };
  } catch (error) {
    log.error('Model unloading failed', { modelId: payload.modelId, error });
    return {
      success: false,
      error: {
        code: ErrorCode.UNKNOWN_ERROR,
        message: error instanceof Error ? error.message : 'Unload failed',
      },
    };
  }
}

/**
 * Update detection configuration
 */
function handleUpdateConfig(config: Partial<DetectionConfig>): MessageResponse<{ updated: boolean }> {
  try {
    log.info('Updating config', { config });

    detectionEngine?.updateConfig(config);

    return { success: true, data: { updated: true } };
  } catch (error) {
    log.error('Config update failed', { error });
    return {
      success: false,
      error: {
        code: ErrorCode.UNKNOWN_ERROR,
        message: error instanceof Error ? error.message : 'Update failed',
      },
    };
  }
}

// =============================================================================
// Audio Capture Handlers
// =============================================================================

/**
 * Initialize the audio capture pipeline
 */
async function handleInitializePipeline(): Promise<MessageResponse<{ initialized: boolean }>> {
  try {
    log.info('Initializing capture pipeline');

    capturePipeline = getAudioCapturePipeline();

    // Setup detection callback to forward results to background
    capturePipeline.onDetection((result, timestamp) => {
      void sendDetectionResult(result, timestamp);
    });

    // Setup state change callback
    capturePipeline.onStateChange((state, error) => {
      void notifyCaptureStateChange(state, error);
    });

    // Initialize pipeline (loads models)
    const success = await capturePipeline.initialize();

    if (!success) {
      throw new Error('Pipeline initialization failed');
    }

    log.info('Capture pipeline initialized');
    return { success: true, data: { initialized: true } };
  } catch (error) {
    log.error('Failed to initialize capture pipeline', { error });
    return {
      success: false,
      error: {
        code: ErrorCode.UNKNOWN_ERROR,
        message: error instanceof Error ? error.message : 'Initialization failed',
      },
    };
  }
}

/**
 * Start audio capture
 */
async function handleStartCapture(payload: StartCapturePayload): Promise<MessageResponse<{ started: boolean }>> {
  try {
    log.info('Starting capture', { tabId: payload.tabId });

    if (!capturePipeline) {
      capturePipeline = getAudioCapturePipeline();
      await capturePipeline.initialize();
    }

    // Setup callbacks if not already done
    capturePipeline.onDetection((result, timestamp) => {
      void sendDetectionResult(result, timestamp);
    });

    capturePipeline.onStateChange((state, error) => {
      void notifyCaptureStateChange(state, error);
    });

    const success = await capturePipeline.start(payload.streamId, payload.tabId);

    if (!success) {
      throw new Error('Failed to start capture');
    }

    currentTabId = payload.tabId;

    // Notify background
    await chrome.runtime.sendMessage({
      type: MessageType.CAPTURE_STARTED,
      payload: { tabId: payload.tabId },
      timestamp: Date.now(),
    });

    log.info('Capture started', { tabId: payload.tabId });
    return { success: true, data: { started: true } };
  } catch (error) {
    log.error('Failed to start capture', { error });

    await chrome.runtime.sendMessage({
      type: MessageType.CAPTURE_ERROR,
      payload: {
        tabId: payload.tabId,
        error: error instanceof Error ? error.message : 'Start failed',
      },
      timestamp: Date.now(),
    });

    return {
      success: false,
      error: {
        code: ErrorCode.AUDIO_CAPTURE_FAILED,
        message: error instanceof Error ? error.message : 'Start failed',
      },
    };
  }
}

/**
 * Stop audio capture
 */
async function handleStopCapture(): Promise<MessageResponse<{ stopped: boolean }>> {
  try {
    log.info('Stopping capture');

    if (capturePipeline) {
      await capturePipeline.stop();
    }

    const tabId = currentTabId;
    currentTabId = null;

    // Notify background
    await chrome.runtime.sendMessage({
      type: MessageType.CAPTURE_STOPPED,
      payload: { tabId },
      timestamp: Date.now(),
    });

    log.info('Capture stopped');
    return { success: true, data: { stopped: true } };
  } catch (error) {
    log.error('Failed to stop capture', { error });
    return {
      success: false,
      error: {
        code: ErrorCode.UNKNOWN_ERROR,
        message: error instanceof Error ? error.message : 'Stop failed',
      },
    };
  }
}

/**
 * Pause audio capture
 */
function handlePauseCapture(): MessageResponse<{ paused: boolean }> {
  try {
    if (capturePipeline) {
      capturePipeline.pause();
    }

    log.info('Capture paused');
    return { success: true, data: { paused: true } };
  } catch (error) {
    log.error('Failed to pause capture', { error });
    return {
      success: false,
      error: {
        code: ErrorCode.UNKNOWN_ERROR,
        message: error instanceof Error ? error.message : 'Pause failed',
      },
    };
  }
}

/**
 * Resume audio capture
 */
function handleResumeCapture(): MessageResponse<{ resumed: boolean }> {
  try {
    if (capturePipeline) {
      capturePipeline.resume();
    }

    log.info('Capture resumed');
    return { success: true, data: { resumed: true } };
  } catch (error) {
    log.error('Failed to resume capture', { error });
    return {
      success: false,
      error: {
        code: ErrorCode.UNKNOWN_ERROR,
        message: error instanceof Error ? error.message : 'Resume failed',
      },
    };
  }
}

/**
 * Get capture status
 */
function handleGetCaptureStatus(): MessageResponse<CaptureStatus> {
  try {
    const stats = capturePipeline?.getStats();

    const status: CaptureStatus = {
      state: stats?.captureInfo?.isActive ? 'active' : 'inactive',
      pipelineState: stats?.state ?? 'idle',
      tabId: currentTabId,
      isCapturing: capturePipeline?.isRunning() ?? false,
      processedChunks: stats?.processedChunks ?? 0,
      detections: stats?.detections ?? 0,
      averageProcessingTimeMs: stats?.averageProcessingTimeMs ?? 0,
      totalAudioDurationMs: stats?.totalAudioDurationMs ?? 0,
    };

    return { success: true, data: status };
  } catch (error) {
    log.error('Failed to get capture status', { error });
    return {
      success: false,
      error: {
        code: ErrorCode.UNKNOWN_ERROR,
        message: error instanceof Error ? error.message : 'Failed to get status',
      },
    };
  }
}

// =============================================================================
// Helper Functions
// =============================================================================

/**
 * Send detection result to background
 */
async function sendDetectionResult(result: DetectionResult, timestamp: number): Promise<void> {
  try {
    await chrome.runtime.sendMessage({
      type: MessageType.DETECTION_RESULT,
      payload: {
        result,
        tabId: currentTabId,
        timestamp,
      },
      timestamp: Date.now(),
    });
  } catch (error) {
    log.error('Failed to send detection result', { error });
  }
}

/**
 * Notify background of capture state change
 */
async function notifyCaptureStateChange(state: string, error?: string): Promise<void> {
  try {
    await chrome.runtime.sendMessage({
      type: MessageType.CAPTURE_STATE_CHANGED,
      payload: {
        state,
        tabId: currentTabId,
        error,
      },
      timestamp: Date.now(),
    });
  } catch (err) {
    log.error('Failed to notify state change', { error: err });
  }
}

// =============================================================================
// Initialization
// =============================================================================

/**
 * Initialize the offscreen document
 */
async function initialize(): Promise<void> {
  if (isInitialized) {
    return;
  }

  log.info('Initializing offscreen document');

  try {
    // Initialize audio processor
    audioProcessor = new AudioProcessor();

    // Initialize detection engine
    detectionEngine = new DetectionEngine();
    await detectionEngine.initialize();

    isInitialized = true;
    log.info('Offscreen document initialized');
  } catch (error) {
    log.error('Initialization failed', { error });
    throw error;
  }
}

// =============================================================================
// Cleanup
// =============================================================================

/**
 * Cleanup on unload
 */
async function cleanup(): Promise<void> {
  log.info('Cleaning up offscreen document');

  await disposeAudioCapturePipeline();

  // Dispose detection engine to free ML model memory
  if (detectionEngine) {
    await detectionEngine.dispose();
  }

  audioProcessor = null;
  detectionEngine = null;
  capturePipeline = null;
  currentTabId = null;
  isInitialized = false;
}

// Handle unload
globalThis.addEventListener('unload', () => {
  cleanup().catch((error) => {
    log.error('Cleanup error', { error });
  });
});

// =============================================================================
// Self-initialization
// =============================================================================

// Initialize on load
initialize().catch((error) => {
  log.error('Failed to initialize offscreen document', { error });
});
