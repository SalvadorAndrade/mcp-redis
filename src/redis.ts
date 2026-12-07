import { createClient } from 'redis';
import { config } from './config.js';
import { safeErrorSummary } from './safe-errors.js';

export const redis = createClient({
  ...(config.REDIS_USERNAME ? { username: config.REDIS_USERNAME } : {}),
  ...(config.REDIS_PASSWORD ? { password: config.REDIS_PASSWORD } : {}),
  database: config.REDIS_DB,
  socket: {
    host: config.REDIS_HOST,
    port: config.REDIS_PORT,
    connectTimeout: config.REDIS_CONNECT_TIMEOUT_MS,
    reconnectStrategy: false,
    ...(config.REDIS_TLS ? { tls: true as const } : {})
  }
});
redis.on('error', (error) => console.error(`[redis] ${safeErrorSummary(error)}`));

export async function command(args: string[], timeoutMs = config.REDIS_OPERATION_TIMEOUT_MS): Promise<unknown> {
  const work = redis.sendCommand(args);
  let timer: NodeJS.Timeout | undefined;
  try {
    return await Promise.race([
      work,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('operation_timeout')), Math.max(1, Math.min(timeoutMs, config.REDIS_OPERATION_TIMEOUT_MS)));
        timer.unref();
      })
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function connect(): Promise<void> {
  if (!redis.isOpen) await redis.connect();
}
