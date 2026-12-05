# Sprint 000 — Discovery & Architecture

**Proyecto:** MCP-REDIS-MVP-001  
**Estado:** Discovery realizado; decisiones técnicas preaprobadas verificadas contra el alcance.  
**Presupuesto adicional:** USD 0.

## Alcance aprobado

MCP stdio independiente, Node.js 24, TypeScript strict, SDK oficial MCP, Zod, node-redis, Redis 8.x, Docker Compose y herramientas de observabilidad de solo lectura. Una instancia standalone por proceso. Se excluyen Cluster, Sentinel, transporte HTTP, dashboards, recolectores propios, alertas y benchmarks.

## Decisiones

- La conexión a Redis se reutiliza; cliente solo ejecuta comandos revisados de lectura.
- ACL dedicado es la frontera de autorización. Patrón `SCAN` no se considera control de seguridad.
- Muestras de claves quedan limitadas a 50 iteraciones, 1,000 claves y 5 segundos por defecto.
- Resultados sensibles se minimizan; nombres de claves y argumentos Slow Log se redactan.
- Métricas acumuladas, instantáneas, historial propio de Redis y resultados muestreados se etiquetan separadamente.
- Se verificará una versión concreta Redis 8.x con imagen oficial multi-arquitectura y Node.js 24.

## Readiness

Las decisiones del Product Owner constan en `.specforge/approvals/sprint-001-implementation.json`; esa declaración no prueba identidad criptográfica ni permiso efectivo. Los gates de SpecForge se evaluarán sin inferir `READY` desde esta autorización. Si un gate de publicación sigue en revisión, el trabajo local continuará y la publicación afectada quedará pendiente.
