# Evidencia de confianza de GitHub CLI y publicación

Fecha: 2026-12-07 UTC  
Proyecto: `SalvadorAndrade/mcp-redis`  
Rama: `codex/sprint-001-mcp-implementation`  
SpecForge: commit candidato `c2cb5fe63118ba3288159cb62acf6571e6b9a23d`  
Presupuesto adicional: USD 0

## Instalación protegida

- Origen: release oficial `https://github.com/cli/cli/releases/tag/v2.87.3`, asset `gh_2.87.3_macOS_arm64.zip`; el tag `v2.87.3` apunta al commit `cf862d65df7f8ff528015e235c8cccd48cea286f` con verificación de GitHub.
- SHA-256 del asset según metadatos oficiales de GitHub: `dedfc6f569e9dbc5b92d47dce44acadbdf5b6b7a861510db0c748dfac55002f6`; el ZIP descargado coincidió (`shasum -a 256 -c`: `OK`).
- El contenido extraído es Mach-O `arm64`, versión `gh 2.87.3 (2026-02-23)`.
- Antes de instalar: `/`, `/usr/local` y `/usr/local/bin` eran `root:wheel`, modo `755`; `/usr/local/bin/gh` no existía. El Product Owner instaló el archivo sin sobrescribirlo.
- Resultado: `/usr/local/bin/gh`, propietario `root:wheel`, modo `755`; SHA-256 del binario `31d3931bdbeefd8c819f2f6d8c12d2927e92cee9f501f0770dd185a918afe77a`. SpecForge reconoció la ruta resuelta y permitió observar la identidad/rol usando solo un `PATH` temporal con `/usr/local/bin` primero. No se cambió el `PATH` global ni se modificó SpecForge.

## Observación y readiness

Observación fresca de la candidata para `git.push`, branch `codex/sprint-001-mcp-implementation`, repository `SalvadorAndrade/mcp-redis`:

- Identidad autenticada: `SalvadorAndrade`.
- Rol observado: `admin`; repo ID `1484214070`, público.
- `G2-EFFECTIVE-PERMISSION`: `NEEDS_REVIEW`; el valor sigue `unknown` porque el rol del repo no prueba por sí solo los scopes del token. El proveedor conserva autoridad al ejecutar.
- `G2-OPERATION-AUTHORIZATION`: `PASS`, declaración DC-046 elegible y scope exacto.
- `G2-DEVELOPMENT-ATTEMPT`: `PASS`, `AUTHORIZED_TO_ATTEMPT` para `github:salvadorandrade/mcp-redis#refs/heads/codex/sprint-001-mcp-implementation`.
- Estado global de G2 publicación: `BLOCKED` por `G2-EFFECTIVE-PERMISSION`; la política sí habilitó el intento específico de desarrollo mediante el estado separado `AUTHORIZED_TO_ATTEMPT`.

El reporte JSON completo de esta evaluación está en `.specforge/evaluations/sprint-008-candidate/g2-publish-trusted-gh.json`.

## Operación GitHub

- Primer intento: falló antes de autenticarse porque el credential helper configurado globalmente apuntaba a `/opt/homebrew/bin/gh`, que no existía en ese momento. No se cambió la configuración global de Git.
- Reintento autorizado: push normal, sin force, mediante una anulación `git -c` limitada al comando que invocó `/usr/local/bin/gh auth git-credential`.
- Resultado: GitHub creó `refs/heads/codex/sprint-001-mcp-implementation`; HEAD remoto verificado como `5a656f475682c47531cdeef27ff3891e8d7695bd`, coincidente con HEAD local al publicar.
- No se creó rama base ni Draft PR; no se realizó merge ni release.

## CA-008-08 y continuidad

La comparación empírica v0.1.0/candidata, los checks resueltos y pendientes, la revisión del ejecutable y el resultado de publicación están documentados en `docs/operations/sprint-008-candidate-empirical-validation.md`. CA-008-08 queda pendiente de aceptación del arquitecto independiente. No se repitieron las validaciones funcionales exitosas de MCP, Redis, Docker ARM64 ni ACL.
