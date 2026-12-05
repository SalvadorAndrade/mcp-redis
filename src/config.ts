import { z } from 'zod';

const bounded = (fallback: number, min: number, max: number) => z.coerce.number().int().min(min).max(max).default(fallback);
const bool = (fallback: boolean) => z.enum(['true', 'false']).default(fallback ? 'true' : 'false').transform((v) => v === 'true');

const schema = z.object({
  REDIS_HOST: z.string().min(1).max(255).default('127.0.0.1'),
  REDIS_PORT: bounded(6379, 1, 65535),
  REDIS_USERNAME: z.string().max(128).default('mcp_observer'),
  REDIS_PASSWORD: z.string().max(512).default(''),
  REDIS_DB: bounded(0, 0, 1024),
  REDIS_TLS: bool(false),
  REDIS_CONNECT_TIMEOUT_MS: bounded(10_000, 1, 60_000),
  REDIS_OPERATION_TIMEOUT_MS: bounded(10_000, 1, 60_000),
  REDIS_DEFAULT_LIMIT: bounded(20, 1, 100),
  REDIS_MAX_LIMIT: bounded(100, 1, 100),
  REDIS_SCAN_MAX_ITERATIONS: bounded(50, 1, 50),
  REDIS_SCAN_MAX_KEYS: bounded(1_000, 1, 1_000),
  REDIS_ANALYSIS_MAX_MS: bounded(5_000, 1, 5_000),
  REDIS_EXPOSE_KEY_NAMES: bool(false),
  REDIS_EXPOSE_CLIENT_ADDRESSES: bool(false),
  REDIS_REDACT_SLOWLOG_ARGUMENTS: bool(true),
  REDIS_KEY_PATTERN: z.string().min(1).max(1024).default('*'),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info')
});

export const config = schema.parse(process.env);
if (config.REDIS_DEFAULT_LIMIT > config.REDIS_MAX_LIMIT) throw new Error('REDIS_DEFAULT_LIMIT must be <= REDIS_MAX_LIMIT');
