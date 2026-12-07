# MCP Redis — reconciliación de aceptación canónica y propuesta de cierre v0.1.0

Fecha: 2026-12-07 UTC  
Rama: `codex/sprint-001-mcp-implementation`  
HEAD revisado: `ac376a046f84e63fa6aad58d6f3b3bbd307023fc`  
SpecForge examinado: candidato Sprint 008, commit `c2cb5fe63118ba3288159cb62acf6571e6b9a23d`  
Alcance del corte inicial: investigación y preparación documental. Adenda del 2026-12-07: se corrigieron DEF-REDIS-001/002 y se ejecutaron regresiones y una sesión MCP/Redis consolidada bajo autorización PO; no se modificó SpecForge ni se registraron decisiones independientes de aceptación.

## Hallazgos sobre registros S001

El repositorio contiene planes Markdown y declaraciones de aprobación, pero no contiene planes Sprint canónicos ni eventos de transición:

- Existen [`sprint-000-discovery.md`](../planning/sprints/sprint-000-discovery.md), [`sprint-001-implementation.md`](../planning/sprints/sprint-001-implementation.md), [`sprint-001-authorization.md`](../approvals/sprint-001-authorization.md), además de `.specforge/approvals/sprint-001-implementation.json` y `sprint-001-stack.json`.
- No existen `.specforge/records/`, `.specforge/records/sprints/`, `.specforge/records/transitions/` ni `.specforge/sprint-001.json` en el árbol actual. La búsqueda de todas las referencias Git locales tampoco encontró esos paths; los commits relevantes fueron `c712cc7` (plan S000), `895aa1d` (implementación y plan S001) y `0044f75` (readiness blocker).
- `.gitignore` no ignora `.specforge/records`; por tanto, la ausencia no se explica por una regla de ignore. No hay indicio de que esos registros se hayan borrado: la historia disponible muestra que S001 se llevó en documentos y commits, antes de que se añadieran artefactos canónicos de Sprint 008.

La razón respaldada por el repositorio es que la gestión histórica de S001 quedó en Markdown, commits y aprobaciones v1. La ausencia es real; no se encontró otra copia canónica en las rutas ni en el historial de esta rama.

## Mecanismo oficial y límite de migración

En el candidato examinado, `bootstrap plan/apply` crea y materializa un scaffold a partir de un plan; el CLI no ofrece una operación de importación de historia legacy. `record save` permite anexar un registro individual de `specifications`, `acceptance`, `sprints`, `evidence`, `reviews` o `transitions`; los registros existentes son inmutables y los IDs repetidos no se sobrescriben.

Las transiciones tienen validación adicional: deben referir un plan canónico, identidad de proyecto y repositorio, una secuencia/estado previo válido, bundle de evaluación completo y precondiciones semánticas. `preview_transition` requiere que un evento nuevo use el HEAD actual como `source_commit`; el guardado de transiciones pasa por el mismo preview/apply. Por eso no es legítimo reconstruir ahora eventos históricos desde inferencias de fechas o estados. El Context Engine no importa ni infiere esos eventos.

La evidencia de Codex para validaciones funcionales permanece `reported`. El validador de evidencia del candidato asigna `NEEDS_REVIEW` a esa clase; el validador de review no permite usar evidencia `reported`/`unverified` para decisiones aceptadas. Una review aceptada también requiere un revisor de rol `architect` o `reviewer`, distinto del implementador, explícitamente designado en la tarea, decisión por criterio, revisión posterior a la evidencia y referencias exactas a sus revisiones. El dictamen preliminar compartido en esta conversación no incluye un registro canónico de review con esos campos y no se convierte aquí en uno.

## Ruta mínima legítima para aceptar

1. Conservar S000/S001 Markdown, aprobaciones y commits como fuentes históricas; no reemplazarlos ni asignarles fechas retrospectivas nuevas.
2. Preparar los registros canónicos que sí puedan derivarse directamente de artefactos existentes: catálogo de aceptación, plan/tarea con alcance aprobado, y referencias a los commits fuente. Indicar la fecha real de registro. Si se modela el trabajo ya existente, describirlo como incorporación para revisión actual, sin afirmar transiciones S001 que no están documentadas.
3. Para cada criterio, añadir evidencia que cite artefactos exactos, digest y commit. Mantener las pruebas funcionales previas como `reported`; no convertir resúmenes en evidencia `execution_recorded` ni repetirlas bajo esta autorización.
4. Resolver las observaciones de AC-002 y AC-003 descritas abajo. Los criterios que dependan de ejecuciones clasificadas como `reported` no pueden recibir aceptación canónica con el validador actual mientras su única evidencia siga en esa clase. Si se localizan logs primarios ya existentes, un revisor podrá evaluarlos sin repetir la prueba; si no existen, hará falta una autorización futura para obtener evidencia nueva o una decisión de política válida, no una reclasificación manual.
5. Un arquitecto/revisor independiente designado y el Product Owner registran sus decisiones reales en reviews canónicas con referencias exactas. Aceptar un criterio exige decisión `accepted` explícita, evidencia que supere sus validadores y rationale; la preparación de este documento no sustituye esas decisiones.
6. Registrar solo transiciones que ocurran desde ese momento, con timestamp real, actor real, HEAD de origen vigente y `preview` válido antes de `apply`. Si se necesita una tarea administrativa de revisión, definirla como tal en una revisión canónica de plan; no representar como nuevos hechos eventos de implementación pasados.
7. Evaluar G3/cierre cuando la especificación, evidencia, reviews, dependencias, contexto y transiciones sean válidos. Mantener el cierre pendiente si alguna condición no se cumple.

## DEF-001: alcance y efecto en MCP Redis

El PR 10 de SpecForge documenta DEF-001 como un defecto de aplicación de transiciones multi-sprint: al aplicar un bundle parcial, la implementación puede comparar el historial canónico global con el conjunto de eventos recibido y rechazarlo. El mismo PR deja la corrección como trabajo propuesto para Sprint 009; el commit candidato Sprint 008 no se anuncia como fix.

DEF-001 no explica la ausencia de registros MCP Redis ni afecta una transición local concreta: este repositorio no tiene un evento canónico que haya sido aplicado o re-reproducido. Es un riesgo futuro si el repositorio llega a tener historia global multi-sprint y una operación recibe un subconjunto de ella. No se reprodujo el defecto. La limitación inmediata es distinta: faltan el plan/tarea/evidencia/reviews canónicos y no existe importador de historia; además no hay estados previos verificables para reconstruir S001 sin inventarlos.

## Observaciones AC-002 y AC-003

### AC-002 / DEF-REDIS-001 — límite exacto de truncamiento

Corregido en `src/sampling.ts`: el muestreador conserva deduplicación y los límites existentes; cuando el límite de claves se alcanza con cursor pendiente ahora devuelve `truncated=true`, y deja `false` si el mismo batch devuelve cursor final. [`sampling.test.ts`](../../tests/sampling.test.ts) verifica ambos casos, duplicados y límites de iteraciones/tiempo. Las tres herramientas de muestra también se ejecutaron contra Redis real. Los logs y el resumen estructurado están en `.specforge/evidence/`.

### AC-003 / DEF-REDIS-002 — errores, privacidad y timeout

- Corregido en `src/safe-errors.ts`, `src/index.ts`, `src/redis.ts` y `src/demo/init.ts`: los errores se convierten en códigos y mensajes seguros; stderr conserva solo la categoría. [`safe-errors.test.ts`](../../tests/safe-errors.test.ts) usa errores sintéticos con claves, credenciales y direcciones. En la sesión MCP contra Redis, una clave fuera del patrón ACL produjo respuesta genérica sin clave ni texto `NOPERM`; stderr capturado tampoco contiene los patrones sensibles comprobados.
- Los defaults ocultan nombres de claves, direcciones/nombres de clientes y argumentos Slow Log. Sin embargo `CLIENT LIST` conserva campos operativos restantes (por ejemplo ID, DB, flags, edad/idle y buffers); la redacción protege identificadores seleccionados, no elimina todo metadato de cliente. La exposición opcional de nombres/argumentos está documentada como configuración explícita.
- `command()` usa `Promise.race` con `redis.sendCommand()`. Limita cuánto espera el servidor, pero no cancela el comando ya enviado; este puede continuar ejecutándose en Redis. Esta limitación ya está documentada en los README ES/EN y arquitectura.

Las dos correcciones están ejecutadas y tienen evidencia nueva, pero no se declara AC-002/AC-003 aceptado: las decisiones formales siguen perteneciendo al arquitecto independiente y al Product Owner según el proceso canónico.

## Estado de aceptación y evidencia reportada

La [`matriz AC-001..AC-007`](acceptance-matrix.md) conserva el dictamen preliminar comunicado por el Product Owner y distingue evidencia nueva `execution_recorded` de validaciones anteriores `reported`. En esta sesión se compilaron los cambios, pasaron 11 regresiones, se descubrieron 20 herramientas por stdio y se ejecutaron la salud, información del servidor, tres herramientas de muestreo, un acceso a clave fuera del patrón ACL y una denegación de escritura. No hay reviews canónicas ni aceptación final por criterio en el estado actual.

Para la revisión del MVP existente se registrará una planificación nueva con fecha actual (`S002`), tareas que referencian los artefactos históricos y esta evidencia nueva, y una tarea de aceptación asignada explícitamente a `independent-reviewer` con rol `architect`. Esa identidad ya figura como destinatario arquitecto del handoff anterior. La asignación no representa una review ni una decisión previa; el arquitecto aún debe revisar y registrar decisiones reales. Solo se crearán transiciones para eventos que ocurran desde la fecha real de registro.

La autorización vigente queda registrada en [`sprint-002-corrections-authorization.md`](../approvals/sprint-002-corrections-authorization.md). El registro de sprint/evidencia usa fecha de registro real, apunta a los commits posteriores a la implementación y mantiene `authenticity=not_verified`. El trabajo actual de corrección/validación no crea eventos retrospectivos de Sprint 001.

La primera validación de registros detectó además que los logs `.log` estaban excluidos por la regla global `*.log`. Se preservaron los logs originales, se añadieron explícitamente a Git en `49be9d923c043e5f87273960337f7fbf94332924`, y se anexaron revisiones r2 de evidencia/catálogo con referencias actuales verificadas. Las revisiones r1 permanecen intactas como historial y no se usan como evidencia actual.

La divergencia del identificador activo se resolvió para la configuración candidata alineando `.specforge/manifest.json` y el catálogo al nombre de paquete `mcp-redis`, requerido por RecordStore; el manifiesto legacy `.specforge/project-manifest.json` y las declaraciones/artefactos previos continúan intactos. La aprobación declarativa vigente del stack valida sin afirmar autenticidad ni permiso efectivo.

Para la evaluación de Sprint 002 se creó `.specforge/discovery/brief-sprint-002.json` a partir del brief conservado, alineando solo el identificador del proyecto con el manifiesto y `package.json`. El Discovery original permanece intacto. El perfil Sprint 002 conserva el mismo `profile_id` que el manifiesto activo y usa las nuevas autorizaciones y la petición de permiso exacta de la rama.

## Propuesta única de primera publicación oficial v0.1.0

El remoto actualmente contiene únicamente `codex/sprint-001-mcp-implementation`, y esa rama sigue como predeterminada; `main` no existe. No hay tag `v0.1.0` ni release de GitHub. `package.json` declara `version: 0.1.0` y `private: true`.

Secuencia propuesta, condicionada a completar aceptación y recibir autorización específica para cada operación:

1. Cerrar las observaciones AC-002/003 y obtener reviews reales para los siete criterios; confirmar G3/cierre con evidencia canónica válida. Conservar la valoración preliminar como tal hasta entonces.
2. Sanitizar la publicación y fijar el commit exacto aprobado. Con la autorización de rama/default branch correspondiente, crear `main` apuntando a ese commit revisado y cambiar la rama predeterminada. Como el repositorio comenzó sin base, no existe PR base para el primer commit; no es necesario fabricar un merge para volver a publicar el mismo árbol. Las modificaciones posteriores deben usar ramas y PRs hacia `main`.
3. Con una autorización de release separada, crear el tag anotado `v0.1.0` sobre el commit aprobado de `main` y publicar GitHub Release con [`docs/releases/v0.1.0.md`](../releases/v0.1.0.md) y [`CHANGELOG.md`](../../CHANGELOG.md). No publicar en npm mientras `private: true`; cambiar ese estado sería otra decisión de alcance.

Esta propuesta no crea `main`, no cambia la rama predeterminada, no crea tag/release y no publica npm.
