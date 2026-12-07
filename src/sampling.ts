export interface ScanSample {
  keys: string[];
  examined: number;
  iterations: number;
  truncated: boolean;
  durationMs: number;
}

export interface SampleLimits {
  maxIterations: number;
  maxKeys: number;
  maxMs: number;
}

export type ScanPage = (cursor: string, timeoutMs: number) => Promise<unknown>;

export async function sampleKeys(
  scan: ScanPage,
  limits: SampleLimits,
  now: () => number = Date.now
): Promise<ScanSample> {
  const started = now();
  const seen = new Set<string>();
  let cursor = '0';
  let iterations = 0;
  let truncated = false;

  do {
    const elapsedMs = now() - started;
    if (iterations >= limits.maxIterations || seen.size >= limits.maxKeys || elapsedMs >= limits.maxMs) {
      truncated = true;
      break;
    }

    const remainingMs = limits.maxMs - elapsedMs;
    const reply = await scan(cursor, remainingMs);
    if (!Array.isArray(reply) || reply.length < 2) break;

    cursor = String(reply[0]);
    iterations++;
    const batch = Array.isArray(reply[1]) ? reply[1] : [];
    for (const key of batch) {
      const value = String(key);
      if (seen.has(value)) continue;
      if (seen.size >= limits.maxKeys) {
        truncated = true;
        break;
      }
      seen.add(value);
    }

    // Reaching the key cap ends the loop even when this batch had no extra
    // key. A non-zero cursor proves that more of the keyspace was not scanned.
    if (cursor !== '0' && seen.size >= limits.maxKeys) truncated = true;
    if (cursor !== '0' && (iterations >= limits.maxIterations || now() - started >= limits.maxMs)) truncated = true;
  } while (cursor !== '0' && seen.size < limits.maxKeys);

  return { keys: [...seen], examined: seen.size, iterations, truncated, durationMs: now() - started };
}
