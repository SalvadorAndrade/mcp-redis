import { describe, expect, it } from 'vitest';
import { safeErrorCode, safeErrorMessage, safeErrorSummary, safeLimitation } from '../src/safe-errors.js';

describe('Redis error sanitization', () => {
  const sensitive = 'ERR key=customer:billing password=super-secret redis://alice:pw@10.20.30.40:6379';

  it('returns stable categories and fixed safe messages for sensitive driver errors', () => {
    const error = new Error(`NOPERM ${sensitive}`);
    const result = safeLimitation(error, 'command_denied_or_key_unavailable');
    expect(result.limitation.code).toBe('command_denied_or_key_unavailable');
    expect(result.limitation.message).toBe(safeErrorMessage('permission_denied'));
    expect(JSON.stringify(result)).not.toContain(sensitive);
    expect(JSON.stringify(result)).not.toMatch(/super-secret|customer:billing|10\.20\.30\.40|alice/);
  });

  it.each([
    ['unknown command', 'feature_unavailable'],
    ['operation timeout', 'operation_timeout'],
    ['socket connection failed', 'connection_failed'],
    ['unexpected driver response', 'redis_operation_failed']
  ] as const)('maps %s to a stable safe category', (message, code) => {
    expect(safeErrorCode(new Error(`${message}; ${sensitive}`))).toBe(code);
    expect(safeErrorMessage(code)).not.toContain(sensitive);
  });

  it('writes only a category to diagnostic summaries', () => {
    const summary = safeErrorSummary(new Error(`connection refused ${sensitive}`));
    expect(summary).toBe('error_category=connection_failed');
    expect(summary).not.toContain(sensitive);
  });
});
