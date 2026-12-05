# Estado de validación

Ejecución local Sprint 001. Distingue implementación, registro MCP y acciones ejecutadas.

| Control | Estado | Evidencia observada |
|---|---|---|
| Dependencias fijadas / `npm ci` | Pasó | `npm ci` local con Node 25 completó con advertencia de engine; `docker compose build mcp` ejecutó `npm ci` sin advertencias de runtime en Node 24.14.0. |
| TypeScript strict build | Pasó | `npm run build` local y etapa builder Docker Node 24.14.0. |
| `docker compose config --quiet` | Pasó | Compose resuelto sin errores. |
| Redis demo | Pasó | Redis 8.12.0, imagen oficial derivada, `arm64 linux`, servicio saludable; puerto publicado solo en 127.0.0.1. |
| Herramientas implementadas | 20 | Definiciones fijas con Zod y comandos reales en `src/index.ts`. |
| Herramientas registradas por stdio | 20 | MCP Client descubrió 20 nombres únicos. |
| Herramientas ejecutadas realmente | 4 | `get_server_info` (Redis 8.12.0 standalone), `get_largest_keys` (muestra 5 claves, nombres ocultos), `get_cache_hit_ratio` y `get_keyspace_stats` (5 claves sintéticas). |
| ACL lectura dedicada | Pasó | `mcp_observer` se conectó; `SET demo:forbidden value` y `DEL demo:cache:catalog` respondieron `NOPERM`. |
| Cuenta administrativa | Pasó | Bootstrap deshabilitó `demo_admin`; un intento posterior de autenticación falló con WRONGPASS/usuario deshabilitado. |
| Auditoría npm | 0 vulnerabilidades | Resultado de `npm audit` después de actualizar el SDK MCP y fijar `@hono/node-server`. |
| Limpieza temporal | Pasó | `docker compose down` detuvo y eliminó contenedores/red; no se retuvieron datos. |
| Sanitización previa a publicación | Revisada localmente | `git diff --check`, patrones de secretos y rutas privadas, `.env` ignorado, email Git noreply personal; no se encontró contenido privado. Ningún push autorizado por los gates pendientes. |
| Publicación de rama / PR | Bloqueada por readiness | G0 `READY`; G1 `NEEDS_REVIEW`; G2 `BLOCKED` por autenticidad/permisos sin verificar y Context Engine con blocker activo. No se publicó. |

No se corrieron benchmarks ni pruebas exhaustivas por herramienta. No se ejecutaron SET/DEL con privilegios administrativos ni contra instancias externas. Las cuatro herramientas MCP ejecutadas no representan la ejecución individual de las otras 16.
