# MCP Redis — validación empírica con candidata SpecForge Sprint 008

**Fecha de evaluación:** 2026-12-07 UTC. **Proyecto:** `SalvadorAndrade/mcp-redis`. **Rama:** `codex/sprint-001-mcp-implementation`. **Commit evaluado:** `6cfec9acf426717d86387db96b75bc280c1c4085`.
**Presupuesto adicional:** USD 0.

## Procedencia de SpecForge

- Se verificó el commit autorizado `c2cb5fe63118ba3288159cb62acf6571e6b9a23d` mediante GitHub API y el HEAD de Draft PR #10 (`feature/sprint-008-approval-lifecycle`). No se utilizó `main` ni se supuso que el tag `v0.1.0` contuviera estos cambios.
- Se clonó ese commit a `/tmp/specforge-c2cb5fe-candidate` y se instaló en el venv aislado `/tmp/mcp-redis-specforge-c2cb5fe-venv` con Python 3.12.13; no se cambió la instalación global ni el checkout fuente de SpecForge.
- El paquete instalado reporta `specforge 0.1.0` en su metadata; el código probado es el commit exacto autorizado. La política empaquetada disponible es `specforge-core-proportional-assurance` v1.0.0, SHA-256 `2f59fe24563a0bec06b7d4a264c74a97a8fca8ad1333e4704be27b9dd60add60`.

## CACCP y migración

- La recuperación inicial encontró HEAD `f071bf380bb0c0008998ebb5aac7f582e0f53f01`, un documento suplementario sin seguimiento y checkpoint `chk-f67d9ea7a515` con blocker activo G1. `git fetch origin --prune` terminó sin referencias remotas; `git pull --ff-only` no aplicaba porque la rama local no tiene upstream.
- Se preservaron las aprobaciones v1 existentes. Se añadieron declaraciones DC-046 con `authenticity` y `effective_permission` explícitamente `not_verified`; no se generaron firmas. El documento suplementario se incorporó sin modificar su contenido.
- Se creó `.specforge/manifest.json` para el Context Engine candidato, se actualizó la referencia de aprobación del stack y se apuntó el manifest/perfil al perfil de publicación específico. El perfil local de implementación permanece disponible para su evaluación separada.
- El candidato validó el manifest con estado `VALID`. La observación filesystem `implementation.write` fue `OBSERVED / allowed` para `uid:501`; sigue siendo puntual y no concede permiso por sí misma.

## Comparación de readiness

| Evaluación | SpecForge Core v0.1.0 histórica | Candidata exacta Sprint 008 |
|---|---|---|
| G0 | `READY` | `READY` en perfil de publicación. |
| G1 | `NEEDS_REVIEW`; `G1-APPROVAL-DECLARATIONS` no verificaba autenticidad. | `READY`; `G1-APPROVAL-DECLARATIONS` pasa por declaración local elegible DC-046. La autenticidad sigue `not_verified`; `authorization_granted=false`. |
| G2 local | No era el resultado que bloqueaba la publicación remota. | `READY` en evaluación separada del perfil de implementación; permiso local observado como permitido; `authorization_granted=false`. Evaluada en HEAD `c73e1f902483f67f80bb7fc95b9a5335100a42c8`, antes de cambiar el manifest a perfil de publicación. |
| G2 publicación | `BLOCKED` por G1, scope authorization y contexto. | `BLOCKED` para el push de rama. G1, contexto y referencias pasan, pero fallan/requieren revisión los checks detallados abajo. |

Los reportes candidatos completos están en `.specforge/evaluations/sprint-008-candidate/`. El resultado v0.1.0 original de `docs/operations/readiness-status.md` permanece intacto.

### Checks de G2 publicación

| Check | Estado | Evidencia |
|---|---|---|
| `G2-PREREQUISITE-G0` | `PASS` | G0 `READY`. |
| `G2-PREREQUISITE-G1` | `PASS` | G1 `READY` bajo DC-046. |
| `G2-EFFECTIVE-PERMISSION` | `NEEDS_REVIEW` | El adaptador dio `UNKNOWN / unknown`, etapa `PRE_EXECUTION`; no observó identidad ni rol. |
| `G2-OPERATION-AUTHORIZATION` | `FAIL` | El scope no cubre el sujeto observado. Como el adaptador no observó principal, el evaluador exige `executor:unverified`; la declaración está ligada a `executor:github:SalvadorAndrade`. No se amplió el scope para eludir esta diferencia. |
| `G2-DEVELOPMENT-ATTEMPT` | `NEEDS_REVIEW` | Identidad autenticada, rol observable o autorización de operación incompletos. `operation_attempt.status = NOT_AUTHORIZED`; `permission_granted=false`; resultado del proveedor `NOT_ATTEMPTED`. |
| `G2-CURRENT-CONTEXT` | `PASS` | Context Engine reportó `READY` al evaluar en HEAD `6cfec9a`. |
| `G2-REFERENCED-EVIDENCE` | `PASS` | Auditoría de referencias reportó `READY`. |

El `gh` de este entorno resuelve a `/opt/homebrew/bin/gh`, bajo una ruta escribible por el usuario. El adaptador candidato solo confía en un ejecutable y cadena de directorios protegidos por el sistema operativo; por eso no aceptó las observaciones disponibles en la sesión CLI. En comprobación directa separada, `gh api user` reportó `SalvadorAndrade` (ID `6248842`) y GitHub informó `admin=true`, `push=true` para el repo. Esos datos no sustituyen la observación canónica que falló.

La comprobación directa también devolvió repo ID `1484214070`, owner `SalvadorAndrade`, visibilidad pública y `size=0`. `git ls-remote origin` no devolvió refs. Por tanto, no hay rama base existente para Draft PR; no se creó una rama base. Como G2 no llegó a `AUTHORIZED_TO_ATTEMPT`, no se ejecutó push. No se creó PR.

## CA-008-08 y límites

Esta evidencia compara el estado histórico v0.1.0 con la evaluación real de la candidata y registra los checks resueltos y pendientes. CA-008-08 queda **pendiente de aceptación arquitectónica independiente**; el implementador no la acepta en nombre del arquitecto.

Las 20 herramientas, conexión Redis, Docker ARM64 y controles ACL se reutilizaron desde `docs/operations/validation-status.md`; no se repitieron pruebas funcionales exitosas. No se modificó código funcional, no hubo push/merge/release y no se generó firma. La autorización del Product Owner no cambia `authorization_granted=false` ni `permission_granted=false` en los reportes.

**Continuidad:** checkpoints anteriores y handoffs se conservan como historial. El checkpoint/handoff vigente antes de persistir esta evidencia era `chk-ddbf7ca56887` / `hof-e6c6354f6063`, ambos íntegros; después de guardar este informe se debe actualizar CACCP mediante Context Engine para enlazar esta evaluación. La limitación pendiente para un nuevo intento es una observación GitHub aceptada por la política desde un `gh` protegido por el sistema operativo, o una ruta canónica equivalente ya implementada y admitida por la candidata.

## Desbloqueo de confianza y publicación — 2026-12-07

- El Product Owner instaló `/usr/local/bin/gh` v2.87.3 para macOS ARM64. Antes de instalar se verificaron los directorios `/`, `/usr/local` y `/usr/local/bin`: propietario `root:wheel`, modo `755`; el destino no existía. El ZIP oficial `gh_2.87.3_macOS_arm64.zip` tuvo SHA-256 `dedfc6f569e9dbc5b92d47dce44acadbdf5b6b7a861510db0c748dfac55002f6`; binario instalado: SHA-256 `31d3931bdbeefd8c819f2f6d8c12d2927e92cee9f501f0770dd185a918afe77a`, propietario `root:wheel`, modo `755`. SpecForge resolvió `/usr/local/bin/gh` con todos sus directorios padres protegidos.
- Con un `PATH` temporal que antepone `/usr/local/bin`, la observación nueva identificó a `SalvadorAndrade`, rol GitHub `admin`, repositorio exacto `SalvadorAndrade/mcp-redis` (ID `1484214070`, vacío antes del push) y rama exacta. La política sigue reportando `G2-EFFECTIVE-PERMISSION = NEEDS_REVIEW` / `effective_permission=unknown`: el rol del repositorio no acredita por sí solo los scopes del token. `G2-OPERATION-AUTHORIZATION = PASS`; `G2-DEVELOPMENT-ATTEMPT = PASS`, `operation_attempt.status = AUTHORIZED_TO_ATTEMPT`. El estado global de G2 publicación permanece `BLOCKED` por el check de revisión de permiso efectivo, aunque la operación específica de desarrollo fue autorizada para intento.
- El primer `git push` no llegó a GitHub: la configuración global de Git invocó `/opt/homebrew/bin/gh auth git-credential`, ruta que respondió “No such file or directory”. No se modificó la configuración global ni se alteró Homebrew. Se reintentó con una anulación de credential helper limitada al comando, invocando `/usr/local/bin/gh`; GitHub aceptó el push sin force. La rama remota quedó en `5a656f475682c47531cdeef27ff3891e8d7695bd`, verificada tanto por `git ls-remote` como por la API de la rama.
- No se creó rama base, PR, merge ni release. No se repitieron pruebas funcionales y no se modificó código MCP.
- Este resultado completa evidencia empírica para CA-008-08, pero su aceptación arquitectónica independiente sigue pendiente.

## Dictamen externo comunicado por el Product Owner

El Product Owner comunicó una valoración arquitectónica favorable de CA-008-08 y que ChatGPT verificó la rama y su HEAD remoto, artefactos de migración/checkpoint, las 20 herramientas en código, límites de concurrencia y muestreo, y arquitectura de conexión Redis. Se conserva como resultado reportado de revisión externa. No se agrega una review canónica ni se marca CA-008-08 como aceptada; esa decisión requiere su registro autorizado.
