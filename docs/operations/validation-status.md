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
| Sanitización previa a publicación | Revisada localmente | `git diff --check`, patrones de secretos y rutas privadas, `.env` ignorado, email Git noreply personal; no se encontró contenido privado. La operación de rama se intentó solo tras obtener `AUTHORIZED_TO_ATTEMPT`; la evidencia de publicación está en `docs/operations/github-cli-trust-unblock-2026-12-07.md`. |
| Publicación de rama | Publicada | `codex/sprint-001-mcp-implementation`, HEAD `b0213b8c59469b51b37872d3f4c6ccfc35baf388`. G0/G1 `READY`; G2 global permanece `BLOCKED` por `G2-EFFECTIVE-PERMISSION = NEEDS_REVIEW`, mientras `G2-DEVELOPMENT-ATTEMPT` otorgó `AUTHORIZED_TO_ATTEMPT`. GitHub verificó el HEAD remoto. No se creó PR, merge ni release. |

No se corrieron benchmarks ni pruebas exhaustivas por herramienta. No se ejecutaron SET/DEL con privilegios administrativos ni contra instancias externas. Las cuatro herramientas MCP ejecutadas no representan la ejecución individual de las otras 16.

## Validación de correcciones — 2026-12-07

Esta sesión incorpora registros primarios en `.specforge/evidence/`; los resultados históricos sin transcript se mantienen reportados.

| Control | Estado | Evidencia primaria |
|---|---|---|
| Compilación TypeScript | Pasó, ejecutada en esta sesión | [`typescript-build-2026-12-07.log`](../../.specforge/evidence/typescript-build-2026-12-07.log) |
| DEF-REDIS-001 / DEF-REDIS-002 | 11 regresiones pasaron | [`focused-regressions-2026-12-07.log`](../../.specforge/evidence/focused-regressions-2026-12-07.log); [`sampling.test.ts`](../../tests/sampling.test.ts); [`safe-errors.test.ts`](../../tests/safe-errors.test.ts) |
| Redis/MCP stdio | Pasó; 20 herramientas únicas descubiertas; Redis 8.12.0 standalone; salud correcta | [`redis-acceptance-session-2026-12-07.json`](../../.specforge/evidence/redis-acceptance-session-2026-12-07.json) |
| Análisis SCAN real | Pasó; las tres herramientas de muestra examinaron cinco claves y reportaron `truncated=false` | Mismo registro de sesión Redis/MCP |
| Error de acceso fuera de patrón | MCP devolvió código/mensaje seguro sin la clave ni `NOPERM` | Mismo registro de sesión Redis/MCP |
| ACL de solo lectura | `SET` con `mcp_observer` fue denegado con `NOPERM`; `init` salió con código 0 y Redis quedó healthy | [`redis-acceptance-session-2026-12-07.json`](../../.specforge/evidence/redis-acceptance-session-2026-12-07.json); [`docker-acceptance-session-2026-12-07.json`](../../.specforge/evidence/docker-acceptance-session-2026-12-07.json) |
| stderr de MCP | Solo mensaje de conexión y cantidad de herramientas; patrones sensibles ausentes | Campo `stderr` del registro de sesión Redis/MCP |

La evidencia de esta tabla es `execution_recorded`; fue ejecutada por Codex en el entorno local, no revisada independientemente. La instalación y dependencias existentes se reutilizaron. La demo Docker local se detuvo después de capturar la evidencia. Las 20 herramientas se descubrieron, pero solo las listadas en el registro tuvieron invocación individual en esta sesión.
