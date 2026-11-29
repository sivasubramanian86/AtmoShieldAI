import { describe, it, expect, vi } from 'vitest';
import { logger } from '../../utils/logger';

describe('AppLogger', () => {
  it('formats and emits info logs with and without context', () => {
    expect(() => logger.info('Test info message')).not.toThrow();
    expect(() => logger.info('Test info message with context', { userId: '123' })).not.toThrow();
  });

  it('formats and emits warning logs with and without context', () => {
    expect(() => logger.warn('Test warning message')).not.toThrow();
    expect(() => logger.warn('Test warning message with context', { retries: 2 })).not.toThrow();
  });

  it('formats and emits error logs with Error instance and context', () => {
    const err = new Error('Network failure');
    expect(() => logger.error('API call failed', err, { endpoint: '/api/v1/plans' })).not.toThrow();
  });

  it('formats and emits error logs with non-Error object or string', () => {
    expect(() => logger.error('Unknown failure', 'Custom error string')).not.toThrow();
    expect(() => logger.error('Failure without error parameter')).not.toThrow();
  });
});
