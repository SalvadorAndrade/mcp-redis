import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';
import { config } from './config.js';
import { command, connect, redis } from './redis.js';

const server = new Server({ name: 'mcp-redis', version: '0.1.0' }, { capabilities: { tools: {} } });
const tools = new Map<string, { description: string; schema: z.ZodObject; run: (input: Record<string, unknown>) => Promise<unknown> }>();
const MAX_ACTIVE_TOOLS = 4;
const MAX_QUEUED_TOOLS = 16;
let activeTools = 0;
const toolQueue: Array<{ resolve: () => void; reject: (error: Error) => void; timer: NodeJS.Timeout }> = [];
const noArgs = z.object({});
const limited = z.object({ limit: z.coerce.number().int().min(1).max(config.REDIS_MAX_LIMIT).default(config.REDIS_DEFAULT_LIMIT) });
const keyInput = z.object({ key: z.string().min(1).max(512) });
const eventInput = z.object({ event: z.string().min(1).max(128) });
const trunc = (value: unknown, max = 1500): string => String(value ?? '').slice(0, max);
const pairs = (value: unknown): Record<string, unknown> => {
  if (!Array.isArray(value)) return {};
  const out: Record<string, unknown> = {};
  for (let i = 0; i < value.length; i += 2) if (typeof value[i] === 'string') out[value[i] as string] = value[i + 1];
  return out;
};
function info(section?: string): Promise<unknown> { return command(section ? ['INFO', section] : ['INFO']); }
function parseInfo(value: unknown): Record<string, string> {
  const result: Record<string, string> = {};
  for (const line of String(value ?? '').split(/\r?\n/)) {
    if (!line || line.startsWith('#')) continue;
    const split = line.indexOf(':');
    if (split > 0) result[line.slice(0, split)] = line.slice(split + 1);
  }
  return result;
}
function safeKey(key: string): string { return config.REDIS_EXPOSE_KEY_NAMES ? key : '<redacted>'; }
function safeRole(value: unknown): unknown {
  if (config.REDIS_EXPOSE_CLIENT_ADDRESSES || !Array.isArray(value)) return value;
  if (value[0] === 'master' && Array.isArray(value[2])) return [value[0], value[1], value[2].map((replica) => Array.isArray(replica) ? ['<redacted>', ...replica.slice(1)] : '<redacted>')];
  if (value[0] === 'slave' && typeof value[1] === 'string') return [value[0], '<redacted>', ...value.slice(2)];
  return value;
}
function limitation(message: string, code = 'feature_unavailable') { return { available: false, limitation: { code, message } }; }
function register(name: string, description: string, schema: z.ZodObject, run: (input: Record<string, unknown>) => Promise<unknown>) { tools.set(name, { description, schema, run }); }
async function withToolSlot<T>(run: () => Promise<T>): Promise<T> {
  if (activeTools >= MAX_ACTIVE_TOOLS) {
    if (toolQueue.length >= MAX_QUEUED_TOOLS) throw new Error('concurrency_limit');
    await new Promise<void>((resolve, reject) => {
      const waiter = { resolve: () => { clearTimeout(waiter.timer); resolve(); }, reject, timer: setTimeout(() => { const i=toolQueue.indexOf(waiter); if(i>=0) toolQueue.splice(i,1); reject(new Error('concurrency_limit')); }, config.REDIS_OPERATION_TIMEOUT_MS) };
      waiter.timer.unref(); toolQueue.push(waiter);
    });
  } else activeTools++;
  try { return await run(); }
  finally {
    const next = toolQueue.shift();
    if (next) next.resolve(); else activeTools--;
  }
}

interface ScanSample { keys: string[]; examined: number; iterations: number; truncated: boolean; durationMs: number; }
async function sampleKeys(): Promise<ScanSample> {
  const started = Date.now();
  const seen = new Set<string>();
  let cursor = '0'; let iterations = 0; let truncated = false;
  do {
    if (iterations >= config.REDIS_SCAN_MAX_ITERATIONS || seen.size >= config.REDIS_SCAN_MAX_KEYS || Date.now() - started >= config.REDIS_ANALYSIS_MAX_MS) { truncated = true; break; }
    const remainingMs = config.REDIS_ANALYSIS_MAX_MS - (Date.now() - started);
    const reply = await command(['SCAN', cursor, 'MATCH', config.REDIS_KEY_PATTERN, 'COUNT', '100'], remainingMs);
    if (!Array.isArray(reply) || reply.length < 2) break;
    cursor = String(reply[0]); iterations++;
    const batch = Array.isArray(reply[1]) ? reply[1] : [];
    for (const key of batch) {
      if (seen.size >= config.REDIS_SCAN_MAX_KEYS) { truncated = true; break; }
      seen.add(String(key));
    }
    if (cursor !== '0' && (iterations >= config.REDIS_SCAN_MAX_ITERATIONS || Date.now() - started >= config.REDIS_ANALYSIS_MAX_MS)) truncated = true;
  } while (cursor !== '0' && seen.size < config.REDIS_SCAN_MAX_KEYS);
  return { keys: [...seen], examined: seen.size, iterations, truncated, durationMs: Date.now() - started };
}
function sampleMeta(sample: ScanSample) { return { sample: true, exhaustive: false, keysExamined: sample.examined, scanIterations: sample.iterations, truncated: sample.truncated, durationMs: sample.durationMs, keyPattern: config.REDIS_KEY_PATTERN }; }
async function processSample<T>(sample: ScanSample, fn: (key: string, timeoutMs: number) => Promise<T>): Promise<{ results: T[]; keysAnalyzed: number; analysisTruncated: boolean; analysisDurationMs: number }> {
  const started = Date.now(); const results: T[] = [];
  for (const key of sample.keys) {
    const remainingMs = config.REDIS_ANALYSIS_MAX_MS - sample.durationMs - (Date.now() - started);
    if (remainingMs <= 0) break;
    results.push(await fn(key, remainingMs));
  }
  const keysAnalyzed = results.length;
  return { results, keysAnalyzed, analysisTruncated: keysAnalyzed < sample.keys.length, analysisDurationMs: sample.durationMs + Date.now() - started };
}
async function keyData(key: string) {
  const [type, ttl, pttl, usage] = await Promise.all([
    command(['TYPE', key]), command(['TTL', key]), command(['PTTL', key]), command(['MEMORY', 'USAGE', key])
  ]);
  return { key: safeKey(key), type, ttlSeconds: ttl, ttlMilliseconds: pttl, memoryBytes: usage };
}

register('get_server_info', 'Redis server version, mode, uptime and role from INFO.', noArgs, async () => {
  const [raw, role] = await Promise.all([info('server'), command(['ROLE'])]);
  const data = parseInfo(raw);
  return { available: true, source: 'INFO server + ROLE', observedAt: new Date().toISOString(), redisVersion: data.redis_version, mode: data.redis_mode, os: data.os, processId: data.process_id, uptimeSeconds: Number(data.uptime_in_seconds), role: safeRole(role) };
});
register('get_server_health', 'Connection-level health using PING and server INFO.', noArgs, async () => {
  const [ping, raw] = await Promise.all([command(['PING']), info('server')]); const data = parseInfo(raw);
  return { healthy: ping === 'PONG' && data.loading !== '1', ping, loading: data.loading === '1', uptimeSeconds: Number(data.uptime_in_seconds), observedAt: new Date().toISOString() };
});
register('get_keyspace_stats', 'Key counts, expirations and average TTL by database from INFO keyspace.', noArgs, async () => {
  const [raw, size] = await Promise.all([info('keyspace'), command(['DBSIZE'])]); const data = parseInfo(raw);
  const dbs = Object.fromEntries(Object.entries(data).map(([db, line]) => [db, Object.fromEntries(line.split(',').map((item) => item.split('='))) ]));
  return { source: 'INFO keyspace + DBSIZE', dbSize: size, databases: dbs, observedAt: new Date().toISOString() };
});
register('get_memory_usage', 'Current memory footprint and fragmentation metrics from INFO memory.', noArgs, async () => {
  const raw = await info('memory'); const d = parseInfo(raw);
  return { source: 'INFO memory', observedAt: new Date().toISOString(), usedMemoryBytes: Number(d.used_memory), peakMemoryBytes: Number(d.used_memory_peak), datasetBytes: Number(d.used_memory_dataset), rssBytes: Number(d.used_memory_rss), maxmemoryBytes: Number(d.maxmemory), maxmemoryPolicy: d.maxmemory_policy, fragmentationRatio: Number(d.mem_fragmentation_ratio) };
});
register('get_memory_fragmentation', 'Instantaneous memory fragmentation ratios from INFO memory.', noArgs, async () => {
  const d = parseInfo(await info('memory'));
  return { source: 'INFO memory', observedAt: new Date().toISOString(), fragmentationRatio: Number(d.mem_fragmentation_ratio), allocatorFragmentationRatio: Number(d.mem_allocator_frag_ratio), rssOverheadRatio: Number(d.mem_rss_overhead_ratio), semantics: 'Instantaneous ratios, not historical trends.' };
});
register('get_memory_stats', 'Allocator and dataset memory counters from MEMORY STATS.', noArgs, async () => ({ source: 'MEMORY STATS', observedAt: new Date().toISOString(), stats: pairs(await command(['MEMORY', 'STATS'])) }));
register('get_largest_keys', 'Top memory consumers within a bounded incremental SCAN sample.', limited, async ({ limit }) => {
  const sample = await sampleKeys();
  const collected = await processSample(sample, async (key, timeoutMs) => { try { const [type, usage] = await Promise.all([command(['TYPE', key], timeoutMs), command(['MEMORY', 'USAGE', key], timeoutMs)]); return usage === null ? null : { key: safeKey(key), type, memoryBytes: Number(usage) }; } catch { return null; } });
  const { results, ...workMeta } = collected;
  const rows = results.filter((row): row is NonNullable<typeof row> => row !== null);
  rows.sort((a,b) => b.memoryBytes-a.memoryBytes);
  return { source: 'SCAN + TYPE + MEMORY USAGE', ...sampleMeta(sample), ...workMeta, durationMs: collected.analysisDurationMs, truncated: sample.truncated || collected.analysisTruncated, unavailableOrChangedKeys: collected.keysAnalyzed - rows.length, returned: rows.slice(0, Number(limit)), resultCount: Math.min(rows.length, Number(limit)), caveat: 'Sampled key ranking; not exhaustive and not a hot-key detector.' };
});
register('get_key_details', 'Type, TTL and memory estimate for one ACL-authorized key; never returns its value.', keyInput, async ({ key }) => {
  try { return { source: 'TYPE + TTL + PTTL + MEMORY USAGE', observedAt: new Date().toISOString(), ...(await keyData(String(key))) }; }
  catch (error) { return limitation(trunc(error), 'command_denied_or_key_unavailable'); }
});
register('analyze_key_patterns', 'Summarize types and name prefixes from a bounded SCAN sample.', noArgs, async () => {
  const sample = await sampleKeys(); const types: Record<string, number> = {}; const prefixes: Record<string, number> = {};
  const work = await processSample(sample, async (key, timeoutMs) => { const type=String(await command(['TYPE',key], timeoutMs)); const prefix=key.split(':').slice(0,-1).join(':') || '(no prefix)'; return {type, prefix}; });
  for (const {type,prefix} of work.results) { types[type]=(types[type]??0)+1; const label=config.REDIS_EXPOSE_KEY_NAMES?prefix:'<redacted>'; prefixes[label]=(prefixes[label]??0)+1; }
  const { results: _results, ...workMeta } = work;
  return { source: 'SCAN + TYPE', ...sampleMeta(sample), ...workMeta, durationMs: work.analysisDurationMs, truncated: sample.truncated || work.analysisTruncated, typeCounts: types, prefixCounts: prefixes, note: 'Distribution of names/types in this sample only; no hot-key inference.' };
});
register('analyze_ttl_distribution', 'Bucket TTLs for keys in a bounded incremental SCAN sample.', noArgs, async () => {
  const sample = await sampleKeys(); const buckets: Record<string, number> = { persistent: 0, '<1m': 0, '1m-1h': 0, '1h-1d': 0, '>1d': 0, vanished: 0 };
  const work = await processSample(sample, async (key, timeoutMs) => Number(await command(['TTL',key], timeoutMs)));
  for (const ttl of work.results) { const b=ttl===-2?'vanished':ttl===-1?'persistent':ttl<60?'<1m':ttl<3600?'1m-1h':ttl<86400?'1h-1d':'>1d'; buckets[b]=(buckets[b]??0)+1; }
  const { results: _results, ...workMeta } = work;
  return { source: 'SCAN + TTL', ...sampleMeta(sample), ...workMeta, durationMs: work.analysisDurationMs, truncated: sample.truncated || work.analysisTruncated, buckets, note: 'Sampled TTL distribution; not exhaustive.' };
});
register('get_slow_commands', 'Recent bounded Redis Slow Log entries; arguments redacted by default.', limited, async ({ limit }) => {
  try {
    const reply = await command(['SLOWLOG', 'GET', String(limit)]); const entries = Array.isArray(reply) ? reply : [];
    return { source: 'SLOWLOG GET', observedAt: new Date().toISOString(), count: entries.length, entries: entries.map((row) => {
      const e = Array.isArray(row) ? row : []; const cmd = Array.isArray(e[3]) ? e[3].map(String) : [];
      return { id: e[0], unixTime: e[1], durationMicroseconds: e[2], command: config.REDIS_REDACT_SLOWLOG_ARGUMENTS ? cmd.slice(0,1) : cmd, argumentsRedacted: config.REDIS_REDACT_SLOWLOG_ARGUMENTS, client: config.REDIS_EXPOSE_CLIENT_ADDRESSES ? e[4] : '<redacted>', clientName: config.REDIS_EXPOSE_CLIENT_ADDRESSES ? e[5] : '<redacted>' };
    }), caveat: 'Slow Log is a bounded server-side list of commands exceeding its configured threshold; it is not all-request history or end-to-end latency.' };
  } catch (error) { return limitation(trunc(error), 'slowlog_unavailable_or_denied'); }
});
register('get_command_statistics', 'Cumulative command call and CPU-time counters from INFO commandstats.', noArgs, async () => {
  const d = parseInfo(await info('commandstats')); const stats = Object.fromEntries(Object.entries(d).map(([k,v]) => [k, Object.fromEntries(v.split(',').map((x) => { const p=x.split('='); return [p[0] ?? '', Number(p[1])]; }))]));
  return { source: 'INFO commandstats', observedAt: new Date().toISOString(), semantics: 'Cumulative counters since server start or last reset; this tool does not reset them.', commands: stats };
});
register('get_latency_stats', 'Latest observed latency events from LATENCY LATEST.', noArgs, async () => {
  try { return { source: 'LATENCY LATEST', observedAt: new Date().toISOString(), events: await command(['LATENCY', 'LATEST']), note: 'Events depend on latency monitoring configuration; values are event maxima, not percentiles.' }; }
  catch (error) { return limitation(trunc(error), 'latency_monitoring_disabled_or_denied'); }
});
register('get_latency_history', 'Bounded event history for one LATENCY event name.', eventInput, async ({ event }) => {
  try { return { source: 'LATENCY HISTORY', event, history: await command(['LATENCY', 'HISTORY', String(event)]), note: 'Redis retains a limited event history only when latency monitoring is enabled; no custom history is collected.' }; }
  catch (error) { return limitation(trunc(error), 'latency_monitoring_disabled_or_denied'); }
});
register('get_cache_hit_ratio', 'Cache hit/miss ratio from instantaneous cumulative INFO stats.', noArgs, async () => {
  const d = parseInfo(await info('stats')); const hits = Number(d.keyspace_hits ?? 0); const misses = Number(d.keyspace_misses ?? 0); const total = hits + misses;
  return { source: 'INFO stats', observedAt: new Date().toISOString(), hits, misses, accesses: total, hitRatio: total === 0 ? null : hits / total, hitPercent: total === 0 ? null : hits * 100 / total, semantics: 'Cumulative since server start or last reset.', limitation: total === 0 ? 'No recorded keyspace accesses; ratio is undefined.' : undefined };
});
register('get_eviction_stats', 'Eviction counters and maxmemory policy from INFO stats/memory.', noArgs, async () => {
  const [stats,memory] = await Promise.all([info('stats'),info('memory')]); const s=parseInfo(stats),m=parseInfo(memory);
  return { source: 'INFO stats + memory', observedAt: new Date().toISOString(), evictedKeys: Number(s.evicted_keys ?? 0), expiredKeys: Number(s.expired_keys ?? 0), maxmemoryBytes: Number(m.maxmemory ?? 0), maxmemoryPolicy: m.maxmemory_policy, semantics: 'Counters are cumulative since server start or last reset.' };
});
register('get_connected_clients', 'Connection counts and privacy-redacted client rows from CLIENT LIST.', limited, async ({ limit }) => {
  try {
    const rows = String(await command(['CLIENT','LIST'])).trim().split(/\r?\n/).filter(Boolean);
    return { source: 'CLIENT LIST', observedAt: new Date().toISOString(), count: rows.length, clients: rows.map((line) => {
      const fields = Object.fromEntries(line.split(' ').map((item) => { const p=item.indexOf('='); return p<0?[item,'']: [item.slice(0,p),item.slice(p+1)]; }));
      if (!config.REDIS_EXPOSE_CLIENT_ADDRESSES) for (const field of ['addr','laddr','name','user','cmd','lib-name','lib-ver','mname']) fields[field] = '<redacted>';
      return fields;
    }).slice(0, Number(limit)), returned: Math.min(rows.length, Number(limit)), truncated: rows.length > Number(limit) };
  } catch (error) { return limitation(trunc(error), 'client_list_denied'); }
});
register('get_blocked_clients', 'Count clients currently blocked according to CLIENT LIST.', limited, async ({ limit }) => {
  try { const rows=String(await command(['CLIENT','LIST'])).trim().split(/\r?\n/).filter(Boolean); const blocked=rows.filter((r)=>/\bflags=[^ ]*b/.test(r)); const output=blocked.slice(0,Number(limit)).map((row)=>config.REDIS_EXPOSE_CLIENT_ADDRESSES?row:'<redacted>'); return { source:'CLIENT LIST', observedAt:new Date().toISOString(), blockedCount:blocked.length, blockedClients:output, truncated:blocked.length>Number(limit) }; }
  catch (error) { return limitation(trunc(error), 'client_list_denied'); }
});
register('get_replication_status', 'Replication role and INFO replication state.', noArgs, async () => { const d=parseInfo(await info('replication')); return { source:'INFO replication + ROLE', observedAt:new Date().toISOString(), role:d.role, connectedSlaves:d.connected_slaves, masterLinkStatus:d.master_link_status, replicationOffset:d.master_repl_offset, roleReply:safeRole(await command(['ROLE'])) }; });
register('get_persistence_status', 'RDB/AOF persistence state and recent save status.', noArgs, async () => {
  const d=parseInfo(await info('persistence'));
  return { source:'INFO persistence', observedAt:new Date().toISOString(), rdbChangesSinceLastSave:Number(d.rdb_changes_since_last_save), rdbLastSaveTime:Number(d.rdb_last_save_time), rdbLastBgsaveStatus:d.rdb_last_bgsave_status, rdbBgsaveInProgress:d.rdb_bgsave_in_progress === '1', aofEnabled:d.aof_enabled === '1', aofRewriteInProgress:d.aof_rewrite_in_progress === '1', aofLastWriteStatus:d.aof_last_write_status };
});

server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: [...tools.entries()].map(([name, t]) => ({ name, description: t.description, inputSchema: z.toJSONSchema(t.schema) as Record<string, unknown> })) }));
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const entry = tools.get(request.params.name);
  if (!entry) return { isError: true, content: [{ type: 'text', text: 'Unknown tool' }] };
  const parsed = entry.schema.safeParse(request.params.arguments ?? {});
  if (!parsed.success) return { isError: true, content: [{ type: 'text', text: JSON.stringify({ error: 'invalid_arguments', details: parsed.error.issues }) }] };
  try { const result = await withToolSlot(() => entry.run(parsed.data as Record<string, unknown>)); return { content: [{ type: 'text', text: JSON.stringify(result) }], structuredContent: result as Record<string, unknown> }; }
  catch (error) {
    const message = trunc(error, 500); const lowered = message.toLowerCase();
    const code = lowered.includes('concurrency_limit') ? 'concurrency_limit' : lowered.includes('noperm') || lowered.includes('permission') ? 'permission_denied' : lowered.includes('unknown command') || lowered.includes('unknown subcommand') ? 'feature_unavailable' : lowered.includes('operation_timeout') ? 'operation_timeout' : 'redis_operation_failed';
    const result = { available: false, limitation: { code, message: code === 'redis_operation_failed' ? 'Redis diagnostic command failed.' : code === 'permission_denied' ? 'The dedicated Redis ACL user lacks a required permission or key scope.' : code === 'feature_unavailable' ? 'This Redis command or subcommand is unavailable on the target server.' : code === 'concurrency_limit' ? 'The bounded MCP tool queue is full or timed out.' : 'The Redis operation exceeded its configured timeout.' } };
    return { content: [{ type: 'text', text: JSON.stringify(result) }], structuredContent: result };
  }
});

const transport = new StdioServerTransport();
try { await connect(); await server.connect(transport); console.error(`[mcp-redis] connected to Redis ${config.REDIS_HOST}:${config.REDIS_PORT}; ${tools.size} tools available`); }
  catch (error) { console.error(`[mcp-redis] startup failed: ${trunc(error)}`); process.exitCode = 1; redis.destroy(); }
