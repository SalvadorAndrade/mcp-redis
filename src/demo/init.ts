import { createClient } from 'redis';
import { safeErrorCode, safeErrorSummary } from '../safe-errors.js';

const client = createClient({
  username: 'demo_admin',
  password: process.env.DEMO_ADMIN_PASSWORD ?? 'demo_admin_change_me',
  socket: { host: process.env.REDIS_HOST ?? 'redis', port: Number(process.env.REDIS_PORT ?? 6379), connectTimeout: 10_000, reconnectStrategy: false }
});
client.on('error', (error) => console.error(`[demo-init] ${safeErrorSummary(error)}`));
let connected = false;
try {
  for (let attempt = 0; attempt < 20 && !connected; attempt++) {
    try { await client.connect(); connected = true; }
    catch (error) { if (attempt === 19) throw error; await new Promise((resolve) => setTimeout(resolve, 500)); }
  }
  const observerPassword = process.env.REDIS_PASSWORD ?? 'demo_read_only_change_me';
  await client.sendCommand(['ACL', 'SETUSER', 'mcp_observer', 'reset', 'on', `>${observerPassword}`, '~demo:*', '+ping', '+info', '+role', '+dbsize', '+scan', '+type', '+ttl', '+pttl', '+memory|stats', '+memory|usage', '+slowlog|get', '+slowlog|len', '+latency|latest', '+latency|history', '+client|list']);
  await client.set('demo:session:alpha', 'synthetic session metadata', { EX: 3600 });
  await client.set('demo:cache:catalog', 'synthetic catalog payload with a little more content');
  await client.hSet('demo:profile:42', { tier: 'sample', region: 'test' });
  await client.lPush('demo:queue:preview', ['sample-job-a', 'sample-job-b']);
  await client.sAdd('demo:feature-flags', ['search-v2', 'compact-view']);
  await client.sendCommand(['ACL', 'SETUSER', 'default', 'off']);
  await client.sendCommand(['ACL', 'SETUSER', 'demo_admin', 'off']);
  console.error('[demo-init] synthetic demo keys and read-only ACL user initialized');
} catch (error) {
  console.error(`[demo-init] initialization failed (${safeErrorCode(error)})`);
  process.exitCode = 1;
} finally {
  client.destroy();
}
