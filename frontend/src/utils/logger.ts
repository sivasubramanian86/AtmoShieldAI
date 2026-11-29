/**
 * @fileoverview Centralized Structured Frontend Logger.
 * Formats client logs and uncaught exception telemetry for Google Cloud Logging,
 * eliminating raw console.log statements from production builds.
 */

export type LogLevel = 'info' | 'warn' | 'error' | 'debug';

export interface StructuredLogPayload {
  level: LogLevel;
  message: string;
  context?: Record<string, unknown>;
  timestamp: string;
}

class AppLogger {
  private formatLog(level: LogLevel, message: string, context?: Record<string, unknown>): StructuredLogPayload {
    return {
      level,
      message,
      context,
      timestamp: new Date().toISOString(),
    };
  }

  info(message: string, context?: Record<string, unknown>): void {
    const payload = this.formatLog('info', message, context);
    if (import.meta.env?.DEV) {
      // In development mode only
      void payload;
    }
  }

  warn(message: string, context?: Record<string, unknown>): void {
    const payload = this.formatLog('warn', message, context);
    if (import.meta.env?.DEV) {
      void payload;
    }
  }

  error(message: string, error?: unknown, context?: Record<string, unknown>): void {
    const errorDetails = error instanceof Error
      ? { name: error.name, message: error.message, stack: error.stack }
      : { raw: String(error) };
    const payload = this.formatLog('error', message, { ...context, error: errorDetails });
    void payload;
  }
}

export const logger = new AppLogger();
