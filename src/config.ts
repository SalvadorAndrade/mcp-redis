import { z } from 'zod';

const positive = (fallback: number) => z.coerce.number().int().positive().default(fallback);
const bool = (fallback: boolean) => z.enum(['true', 'false']).default(fallback ? 'true' : 'false').transform((v) => v === 'true');

const schema = z.object({
  REDIS_HOST: z.string().default('127.0.0.1'),
  REDIS_PORT: positive(6379),
  REDIS_USERNAME: z.string().default('mcp_observer'),
  REDIS_PASSWORD: z.string().default(''),
  REDIS_DB: z.coerce.number().int().min(0).default(0),
  REDIS_TLS: bool(false),
  REDIS_CONNECT_TIMEOUT_MS: positive(10_000),
  REDIS_OPERATION_TIMEOUT_MS: positive(10_000),
  REDIS_DEFAULT_LIMIT: positive(20),
  REDIS_MAX_LIMIT: positive(100),
  REDIS_SCAN_MAX_ITERATIONS: positive(50),
  REDIS_SCAN_MAX_KEYS: positive(1_000),
  REDIS_ANALYSIS_MAX_MS: positive(5_000),
  REDIS_EXPOSE_KEY_NAMES: bool(false),
  REDIS_REDACT_SLOWLOG_ARGUMENTS: bool(true),
  REDIS_KEY_PATTERN: z.string().default('*'),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info')
});

export const config = schema.parse(process.env);
if (config.REDIS_DEFAULT_LIMIT > config.REDIS_MAX_LIMIT) throw new Error('REDIS_DEFAULT_LIMIT must be <= REDIS_MAX_LIMIT');
