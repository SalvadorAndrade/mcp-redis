<p align="center"><img src="docs/brand-banner.svg" alt="MCP Redis" width="100%"></p>

<p align="center">
  <a href="https://nodejs.org/en/about/previous-releases"><img alt="Node.js 24" src="https://img.shields.io/badge/Node.js-24-339933?logo=node.js&logoColor=white"></a>
  <img alt="TypeScript strict" src="https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white">
  <img alt="Redis 8" src="https://img.shields.io/badge/Redis-8.x-DC382D?logo=redis&logoColor=white">
  <img alt="MCP stdio" src="https://img.shields.io/badge/MCP-stdio-6B4EFF">
  <img alt="Read only" src="https://img.shields.io/badge/access-read--only-2E8B57">
</p>

# MCP Redis

Servidor independiente de Model Context Protocol (MCP) para observar Redis, diagnosticar memoria y caché, y revisar latencia y rendimiento. Expone comandos de diagnóstico de solo lectura mediante stdio. No ejecuta comandos arbitrarios ni revela valores almacenados.

## Casos de uso

- Revisar salud, rol, keyspace, replicación y persistencia de una instancia.
- Investigar memoria, fragmentación, consumo aproximado por clave y distribución de TTL mediante muestras acotadas.
- Consultar contadores acumulados de comandos, aciertos/fallos de caché, evicciones y Slow Log.
- Revisar eventos de latencia que Redis ya conserva cuando su monitoreo está habilitado.
- Dar a un agente una interfaz explícita de diagnóstico con usuario ACL de mínimo privilegio.

## Estado

MVP implementado localmente. Las 20 herramientas compilan y se registraron por stdio; se ejecutaron `get_server_info`, `get_largest_keys`, `get_cache_hit_ratio` y `get_keyspace_stats` contra Redis 8.12.0 ARM64, y la ACL rechazó SET/DEL. Consulta el estado completo y los límites en `docs/operations/validation-status.md`. No se afirma compatibilidad con versiones Redis no verificadas.

## Arquitectura

```mermaid
flowchart LR
  A[Cliente MCP] <-->|stdio| B[MCP Redis / Node.js 24]
  B -->|comandos fijos de lectura| C[Redis standalone]
  C --> D[INFO, MEMORY, SCAN, SLOWLOG, LATENCY, CLIENT]
```

El servidor abre una conexión reutilizable y registra 20 herramientas. `SCAN` usa límites de claves, iteraciones y duración. Los comandos Redis no se aceptan como entrada del cliente. Los análisis de claves son muestras, no recorridos exhaustivos.

## Catálogo de herramientas

| Área | Herramientas |
|---|---|
| Discovery | `get_server_info`, `get_server_health`, `get_keyspace_stats` |
| Memory Optimization | `get_memory_usage`, `get_memory_fragmentation`, `get_memory_stats`, `get_largest_keys`, `get_key_details`, `analyze_key_patterns`, `analyze_ttl_distribution` |
| Performance & Latency | `get_slow_commands`, `get_command_statistics`, `get_latency_stats`, `get_latency_history` |
| Cache Optimization | `get_cache_hit_ratio`, `get_eviction_stats` |
| Diagnostics | `get_connected_clients`, `get_blocked_clients`, `get_replication_status`, `get_persistence_status` |

## Quick Start

Requiere Node.js 24.x y una instancia Redis 8.12.0 accesible. Las versiones de paquetes están fijadas en `package-lock.json`.

```sh
cp .env.example .env
# Edita REDIS_PASSWORD y los datos de conexión para tu instancia local.
npm ci
npm run build
npm start
```

El proceso MCP usa stdio; conéctalo desde un cliente compatible. No compartas la contraseña del usuario de diagnóstico. El usuario configurado debe contar únicamente con los permisos ACL documentados abajo.

### Docker demo

La demo publica Redis solo en `127.0.0.1:6379`, usa datos sintéticos y crea un usuario `mcp_observer` limitado a `demo:*`. Las contraseñas del Compose son públicas y demostrativas; reemplázalas antes de cualquier uso distinto de la demo.

```sh
docker compose build
docker compose up -d redis
docker compose run --rm init
docker compose --profile mcp run --rm mcp
```

El bootstrap puede ejecutarse una vez por contenedor Redis; deshabilita el usuario administrador al terminar. Para reiniciar la demo desde cero usa `docker compose down` y repite los pasos. El contenedor MCP conecta por stdio. No se crea infraestructura permanente.

### Configuración en un cliente MCP

Ejemplo de configuración local con `npx` sustituido por una ruta de checkout:

```json
{
  "mcpServers": {
    "redis-observability": {
      "command": "node",
      "args": ["/ruta/al/mcp-redis/dist/src/index.js"],
      "env": {
        "REDIS_HOST": "127.0.0.1",
        "REDIS_PORT": "6379",
        "REDIS_USERNAME": "mcp_observer",
        "REDIS_PASSWORD": "REEMPLAZAR",
        "REDIS_DB": "0",
        "REDIS_TLS": "false"
      }
    }
  }
}
```

## Variables de entorno

| Variable | Predeterminado | Descripción |
|---|---:|---|
| `REDIS_HOST`, `REDIS_PORT` | `127.0.0.1`, `6379` | Host y puerto de Redis standalone. |
| `REDIS_USERNAME`, `REDIS_PASSWORD` | `mcp_observer`, vacío | Credenciales ACL; usa un usuario dedicado. |
| `REDIS_DB` | `0` | Base lógica seleccionada. |
| `REDIS_TLS` | `false` | Habilita TLS en la conexión. |
| `REDIS_CONNECT_TIMEOUT_MS` | `10000` | Timeout de conexión. |
| `REDIS_OPERATION_TIMEOUT_MS` | `10000` | Timeout por comando. |
| Concurrencia | 4 activas, cola 16 | Límite fijo de ejecuciones MCP; las llamadas en cola vencen. |
| `REDIS_DEFAULT_LIMIT`, `REDIS_MAX_LIMIT` | `20`, `100` | Límite de resultados predeterminado y máximo. |
| `REDIS_SCAN_MAX_ITERATIONS` | `50` | Máximo de iteraciones `SCAN`. |
| `REDIS_SCAN_MAX_KEYS` | `1000` | Máximo de claves examinadas. |
| `REDIS_ANALYSIS_MAX_MS` | `5000` | Duración máxima del recorrido y análisis de muestra. |
| `REDIS_EXPOSE_KEY_NAMES` | `false` | Permite mostrar nombres/prefijos de claves. |
| `REDIS_EXPOSE_CLIENT_ADDRESSES` | `false` | Permite mostrar direcciones/nombres de clientes Redis. |
| `REDIS_REDACT_SLOWLOG_ARGUMENTS` | `true` | Oculta argumentos de comandos del Slow Log. |
| `REDIS_KEY_PATTERN` | `*` | Patrón de alcance para `SCAN`; no sustituye ACL. |
| `LOG_LEVEL` | `info` | Nivel reservado para logging del proceso. |

## Seguridad y permisos

El servidor ofrece solo operaciones de lectura. El usuario Redis debe empezar con `reset` y recibir únicamente los permisos de subcomandos que necesite:

```text
ACL SETUSER mcp_observer reset on >CONTRASEÑA ~app:* \
  +ping +info +role +dbsize +scan +type +ttl +pttl \
  +memory|stats +memory|usage +slowlog|get +slowlog|len \
  +latency|latest +latency|history +client|list
```

Ajusta el patrón `~app:*` al espacio autorizado. Redis ACL debe confirmar los permisos y patrón efectivos del usuario. Un patrón de `SCAN` solo filtra el análisis de esta aplicación; el límite de seguridad es ACL. Comandos como `INFO`, `DBSIZE`, `CLIENT LIST`, `SLOWLOG GET`, `LATENCY`, `ROLE` y `INFO commandstats` pueden revelar datos de toda la instancia aunque el acceso a claves esté restringido. En particular, Slow Log puede contener argumentos sensibles y `CLIENT LIST` incluye datos de conexión; los argumentos se redactan y los identificadores se ocultan por defecto.

No se usan `KEYS`, escritura, borrado, `CONFIG SET`, `ACL SETUSER` desde herramientas MCP, `FLUSH*`, `SHUTDOWN`, `MONITOR`, `DEBUG`, scripts arbitrarios ni comandos `RESET`. Nunca se devuelve el valor de una clave.

Los errores del driver Redis se presentan con códigos estables y mensajes seguros. El texto original del error —que puede incluir claves, credenciales o direcciones— no se devuelve a MCP ni se escribe en stderr; los logs conservan solo una categoría diagnóstica.

## Semántica y límites de métricas

- Aciertos, fallos, evicciones y estadísticas de comandos son contadores acumulados desde el arranque o el último reset ajeno a este servidor.
- La salud, memoria y conexiones son observaciones instantáneas.
- El timeout limita cuánto espera el servidor a `redis.sendCommand()` mediante `Promise.race`; no cancela un comando Redis ya enviado. Si vence la espera, el comando subyacente puede seguir ejecutándose hasta terminar.
- El hit ratio es indefinido (`null`) cuando no hay accesos registrados.
- Slow Log es una lista limitada de comandos lentos según configuración Redis; no representa todas las solicitudes ni latencia end-to-end.
- `LATENCY HISTORY` y `LATENCY LATEST` dependen del monitoreo de latencia configurado en Redis. No se crean históricos propios ni se calculan percentiles no disponibles.
- `get_largest_keys`, `analyze_key_patterns` y `analyze_ttl_distribution` devuelven muestras incrementales con cantidad analizada y truncamiento. No detectan hot keys.
- Redis Cluster, Sentinel y múltiples instancias quedan fuera del MVP.

## Validación

Consulta [estado de validación](docs/operations/validation-status.md) para distinguir lo implementado, registrado y ejecutado. No se ejecutan benchmarks.

Consulta el [changelog](CHANGELOG.md) y las [notas de versión v0.1.0](docs/releases/v0.1.0.md); esa versión aún es un borrador y no se ha publicado.

## Metodología y autoría

El proyecto usa **SpecForge Core v0.1.0** para Discovery, readiness, checkpoints y handoffs. La continuidad documentada ayuda a reducir transferencias redundantes de contexto entre agentes; no se atribuye un ahorro cuantitativo no medido.

Autor: **Salvador Martínez Andrade**. Código original del MVP bajo MIT; Redis es un proyecto y marca de terceros con términos independientes.
