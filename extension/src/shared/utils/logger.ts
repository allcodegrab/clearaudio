/**
 * ShudhVaani - Logger Utility
 * Structured logging for the extension
 */

/* eslint-disable no-console */
// This is the logger utility - console usage is intentional here

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface LogEntry {
  level: LogLevel;
  message: string;
  context?: Record<string, unknown> | undefined;
  timestamp: number;
  source?: string | undefined;
}

/**
 * Log level priorities
 */
const LOG_LEVELS: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

/**
 * Current log level (can be set via storage or env)
 */
let currentLogLevel: LogLevel = process.env['NODE_ENV'] === 'production' ? 'warn' : 'debug';

/**
 * Log history for debugging
 */
const logHistory: LogEntry[] = [];
const MAX_LOG_HISTORY = 100;

/**
 * Format log entry for console
 */
function formatLogEntry(entry: LogEntry): string {
  const time = new Date(entry.timestamp).toISOString().slice(11, 23);
  const source = entry.source ? `[${entry.source}]` : '';
  return `[${time}] [${entry.level.toUpperCase()}]${source} ${entry.message}`;
}

/**
 * Add entry to history
 */
function addToHistory(entry: LogEntry): void {
  logHistory.push(entry);
  if (logHistory.length > MAX_LOG_HISTORY) {
    logHistory.shift();
  }
}

/**
 * Check if log level should be logged
 */
function shouldLog(level: LogLevel): boolean {
  return LOG_LEVELS[level] >= LOG_LEVELS[currentLogLevel];
}

/**
 * Create log function for specific level
 */
function createLogFunction(level: LogLevel) {
  return (message: string, context?: Record<string, unknown>): void => {
    if (!shouldLog(level)) {return;}

    const entry: LogEntry = {
      level,
      message,
      context,
      timestamp: Date.now(),
    };

    addToHistory(entry);

    const formattedMessage = formatLogEntry(entry);

    switch (level) {
      case 'debug':
        console.debug(formattedMessage, context ?? '');
        break;
      case 'info':
        console.info(formattedMessage, context ?? '');
        break;
      case 'warn':
        console.warn(formattedMessage, context ?? '');
        break;
      case 'error':
        console.error(formattedMessage, context ?? '');
        break;
    }
  };
}

/**
 * Logger instance
 */
export const logger = {
  debug: createLogFunction('debug'),
  info: createLogFunction('info'),
  warn: createLogFunction('warn'),
  error: createLogFunction('error'),

  /**
   * Set the current log level
   */
  setLevel(level: LogLevel): void {
    currentLogLevel = level;
  },

  /**
   * Get the current log level
   */
  getLevel(): LogLevel {
    return currentLogLevel;
  },

  /**
   * Get log history
   */
  getHistory(): readonly LogEntry[] {
    return logHistory;
  },

  /**
   * Clear log history
   */
  clearHistory(): void {
    logHistory.length = 0;
  },

  /**
   * Create a child logger with a source prefix
   */
  child(source: string) {
    return {
      debug: (message: string, context?: Record<string, unknown>) => {
        if (!shouldLog('debug')) {return;}
        const entry: LogEntry = {
          level: 'debug',
          message,
          context,
          timestamp: Date.now(),
          source,
        };
        addToHistory(entry);
        console.debug(formatLogEntry(entry), context ?? '');
      },
      info: (message: string, context?: Record<string, unknown>) => {
        if (!shouldLog('info')) {return;}
        const entry: LogEntry = {
          level: 'info',
          message,
          context,
          timestamp: Date.now(),
          source,
        };
        addToHistory(entry);
        console.info(formatLogEntry(entry), context ?? '');
      },
      warn: (message: string, context?: Record<string, unknown>) => {
        if (!shouldLog('warn')) {return;}
        const entry: LogEntry = {
          level: 'warn',
          message,
          context,
          timestamp: Date.now(),
          source,
        };
        addToHistory(entry);
        console.warn(formatLogEntry(entry), context ?? '');
      },
      error: (message: string, context?: Record<string, unknown>) => {
        if (!shouldLog('error')) {return;}
        const entry: LogEntry = {
          level: 'error',
          message,
          context,
          timestamp: Date.now(),
          source,
        };
        addToHistory(entry);
        console.error(formatLogEntry(entry), context ?? '');
      },
    };
  },
};

export type Logger = typeof logger;
export type ChildLogger = ReturnType<typeof logger.child>;
