<p align="center"><img src="docs/brand-banner.svg" alt="MCP Redis" width="100%"></p>

<p align="center">
  <a href="https://nodejs.org/en/about/previous-releases"><img alt="Node.js 24" src="https://img.shields.io/badge/Node.js-24-339933?logo=node.js&logoColor=white"></a>
  <img alt="TypeScript strict" src="https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white">
  <img alt="Redis 8" src="https://img.shields.io/badge/Redis-8.x-DC382D?logo=redis&logoColor=white">
  <img alt="MCP stdio" src="https://img.shields.io/badge/MCP-stdio-6B4EFF">
  <img alt="Read only" src="https://img.shields.io/badge/access-read--only-2E8B57">
</p>

# MCP Redis

An independent Model Context Protocol (MCP) server for Redis observability, memory and cache diagnostics, latency, and performance analysis. It exposes read-only diagnostic commands over stdio. It does not execute arbitrary commands or reveal stored values.

## Use cases

- Inspect server health, role, keyspace, replication, and persistence.
- Investigate memory, fragmentation, approximate per-key usage, and TTL distribution through bounded samples.
- Review cumulative command, cache hit/miss, eviction, and Slow Log counters.
- Inspect latency events Redis already retains when latency monitoring is enabled.
- Give an agent a narrow diagnostic interface with a least-privilege Redis ACL user.

## Status

MVP implemented locally. All 20 tools compile and were registered over stdio; `get_server_info`, `get_largest_keys`, `get_cache_hit_ratio`, and `get_keyspace_stats` ran against Redis 8.12.0 on ARM64, and ACL denied SET/DEL. See `docs/operations/validation-status.md` for evidence and limits. No unverified Redis compatibility is claimed.

## Architecture

```mermaid
flowchart LR
  A[MCP client] <-->|stdio| B[MCP Redis / Node.js 24]
  B -->|fixed read-only commands| C[Standalone Redis]
  C --> D[INFO, MEMORY, SCAN, SLOWLOG, LATENCY, CLIENT]
```

The server reuses one connection and registers 20 tools. `SCAN` is bounded by key count, iterations, and duration. Client input is never treated as a Redis command. Key analyses are samples, not exhaustive scans.

## Tool catalog

| Area | Tools |
|---|---|
| Discovery | `get_server_info`, `get_server_health`, `get_keyspace_stats` |
| Memory Optimization | `get_memory_usage`, `get_memory_fragmentation`, `get_memory_stats`, `get_largest_keys`, `get_key_details`, `analyze_key_patterns`, `analyze_ttl_distribution` |
| Performance & Latency | `get_slow_commands`, `get_command_statistics`, `get_latency_stats`, `get_latency_history` |
| Cache Optimization | `get_cache_hit_ratio`, `get_eviction_stats` |
| Diagnostics | `get_connected_clients`, `get_blocked_clients`, `get_replication_status`, `get_persistence_status` |

## Quick Start

Requires Node.js 24.x and an accessible Redis 8.12.0 instance. Package versions are pinned in `package-lock.json`.

```sh
cp .env.example .env
# Edit REDIS_PASSWORD and the local instance connection details.
npm ci
npm run build
npm start
```

The MCP process uses stdio; connect it from a compatible client. Do not share the diagnostic user's password. Configure only the ACL permissions documented below.

### Docker demo

The demo binds Redis to `127.0.0.1:6379`, uses synthetic data, and creates an `mcp_observer` user scoped to `demo:*`. Compose passwords are public demonstration values; replace them for any use beyond the demo.

```sh
docker compose build
docker compose up -d redis
docker compose run --rm init
docker compose --profile mcp run --rm mcp
```

The bootstrap runs once per Redis container and disables the administrator user when it finishes. To reset the demo, run `docker compose down` and repeat the steps. The MCP container connects over stdio. No permanent infrastructure is created.

### MCP client configuration

Example local configuration, replacing the path with your checkout:

```json
{
  "mcpServers": {
    "redis-observability": {
      "command": "node",
      "args": ["/path/to/mcp-redis/dist/src/index.js"],
      "env": {
        "REDIS_HOST": "127.0.0.1",
        "REDIS_PORT": "6379",
        "REDIS_USERNAME": "mcp_observer",
        "REDIS_PASSWORD": "REPLACE_ME",
        "REDIS_DB": "0",
        "REDIS_TLS": "false"
      }
    }
  }
}
```

## Environment variables

| Variable | Default | Description |
|---|---:|---|
| `REDIS_HOST`, `REDIS_PORT` | `127.0.0.1`, `6379` | Standalone Redis host and port. |
| `REDIS_USERNAME`, `REDIS_PASSWORD` | `mcp_observer`, empty | ACL credentials; use a dedicated user. |
| `REDIS_DB` | `0` | Selected logical database. |
| `REDIS_TLS` | `false` | Enable TLS for the connection. |
| `REDIS_CONNECT_TIMEOUT_MS` | `10000` | Connection timeout. |
| `REDIS_OPERATION_TIMEOUT_MS` | `10000` | Per-command timeout. |
| Concurrency | 4 active, queue 16 | Fixed MCP execution limit; queued calls expire. |
| `REDIS_DEFAULT_LIMIT`, `REDIS_MAX_LIMIT` | `20`, `100` | Default and maximum result limits. |
| `REDIS_SCAN_MAX_ITERATIONS` | `50` | Maximum `SCAN` iterations. |
| `REDIS_SCAN_MAX_KEYS` | `1000` | Maximum keys examined. |
| `REDIS_ANALYSIS_MAX_MS` | `5000` | Maximum sample traversal and analysis duration. |
| `REDIS_EXPOSE_KEY_NAMES` | `false` | Allow key names/prefixes to be shown. |
| `REDIS_EXPOSE_CLIENT_ADDRESSES` | `false` | Allow Redis client addresses/names to be shown. |
| `REDIS_REDACT_SLOWLOG_ARGUMENTS` | `true` | Hide Slow Log command arguments. |
| `REDIS_KEY_PATTERN` | `*` | `SCAN` scope pattern; not a substitute for ACL. |
| `LOG_LEVEL` | `info` | Reserved process logging level. |

## Security and permissions

The server exposes read-only operations. Start the Redis user with `reset` and grant only required subcommands:

```text
ACL SETUSER mcp_observer reset on >PASSWORD ~app:* \
  +ping +info +role +dbsize +scan +type +ttl +pttl \
  +memory|stats +memory|usage +slowlog|get +slowlog|len \
  +latency|latest +latency|history +client|list
```

Set `~app:*` to the authorized keyspace. Verify the user's effective ACL commands and key pattern in Redis. The `SCAN` pattern only scopes this application's analysis; ACL is the security boundary. Commands such as `INFO`, `DBSIZE`, `CLIENT LIST`, `SLOWLOG GET`, `LATENCY`, `ROLE`, and `INFO commandstats` can reveal instance-wide information even when key access is restricted. Slow Log can contain sensitive arguments and `CLIENT LIST` includes connection details; arguments are redacted and identifiers are hidden by default.

The server does not use `KEYS`, write/delete, `CONFIG SET`, `ACL SETUSER` from MCP tools, `FLUSH*`, `SHUTDOWN`, `MONITOR`, `DEBUG`, arbitrary scripts, or `RESET` commands. Key values are never returned.

Redis driver failures use stable codes and safe messages. Original error text—which may contain keys, credentials, or addresses—is not returned to MCP or written to stderr; logs retain only a diagnostic category.

## Metric semantics and limits

- Hits, misses, evictions, and command statistics are cumulative since startup or a reset performed outside this server.
- Health, memory, and connections are instantaneous observations.
- The timeout bounds how long the server awaits `redis.sendCommand()` through `Promise.race`; it does not cancel a Redis command that has already been sent. If the wait times out, the underlying command may continue until it completes.
- Hit ratio is undefined (`null`) when no accesses are recorded.
- Slow Log is a bounded list of commands exceeding Redis's configured threshold; it is not all-request history or end-to-end latency.
- `LATENCY HISTORY` and `LATENCY LATEST` depend on Redis latency monitoring. No custom history is collected and unavailable percentiles are not invented.
- `get_largest_keys`, `analyze_key_patterns`, and `analyze_ttl_distribution` return incremental samples with examined counts and truncation status. They do not detect hot keys.
- Redis Cluster, Sentinel, and multiple instances are outside this MVP.

## Validation

See [validation status](docs/operations/validation-status.md) for what is implemented, registered, and executed. No benchmarks are run.

See the [changelog](CHANGELOG.md) and [v0.1.0 release notes](docs/releases/v0.1.0.md); that version is still a draft and has not been published.

## Methodology and author

This project uses **SpecForge Core v0.1.0** for Discovery, readiness, checkpoints, and handoffs. Documented continuity helps reduce redundant context transfers between agents; no unmeasured quantitative savings are claimed.

Author: **Salvador Martínez Andrade**. Original MVP code is MIT licensed; Redis is a third-party project and trademark with separate terms.
