export type SafeErrorCode =
  | 'permission_denied'
  | 'feature_unavailable'
  | 'operation_timeout'
  | 'connection_failed'
  | 'redis_operation_failed';

function errorText(error: unknown): string {
  return error instanceof Error ? error.message.toLowerCase() : '';
}

export function safeErrorCode(error: unknown): SafeErrorCode {
  const message = errorText(error);
  if (message.includes('noperm') || message.includes('permission')) return 'permission_denied';
  if (message.includes('unknown command') || message.includes('unknown subcommand')) return 'feature_unavailable';
  if (message.includes('timeout') || message.includes('timed out')) return 'operation_timeout';
  if (message.includes('connection') || message.includes('socket') || message.includes('econn')) return 'connection_failed';
  return 'redis_operation_failed';
}

const SAFE_MESSAGES: Record<SafeErrorCode, string> = {
  permission_denied: 'The dedicated Redis ACL user lacks a required permission or key scope.',
  feature_unavailable: 'This Redis command or subcommand is unavailable on the target server.',
  operation_timeout: 'The Redis operation exceeded its configured timeout.',
  connection_failed: 'The Redis connection could not complete the operation.',
  redis_operation_failed: 'Redis diagnostic command failed.'
};

export function safeErrorMessage(code: SafeErrorCode): string {
  return SAFE_MESSAGES[code];
}

export function safeErrorSummary(error: unknown): string {
  return `error_category=${safeErrorCode(error)}`;
}

export function safeLimitation(error: unknown, fallbackCode: string) {
  const code = safeErrorCode(error);
  return { available: false, limitation: { code: fallbackCode, message: safeErrorMessage(code) } };
}
