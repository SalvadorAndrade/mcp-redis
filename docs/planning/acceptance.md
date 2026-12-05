# Criterios de aceptación — MCP-REDIS-MVP-001

1. Las 20 herramientas de Discovery, Memory Optimization, Performance & Latency, Cache Optimization y Diagnostics tienen entradas validadas y comandos reales fijos.
2. Los análisis de claves usan `SCAN`, eliminan duplicados y respetan máximo de claves, iteraciones y duración; reportan muestreo y truncamiento.
3. El proceso solo usa lectura, no expone valores y redacta argumentos Slow Log/nombres por defecto.
4. `get_cache_hit_ratio` usa `hits/(hits+misses)` y representa cero accesos como indefinido.
5. Docker Compose ofrece Redis 8.x en ARM64, credenciales de demo, claves sintéticas variadas, ACL `mcp_observer` dedicada y healthcheck.
6. README español/inglés, arquitectura, permisos, limitaciones, configuración y banner original están documentados.
7. npm ci, build, descubrimiento stdio, conexión Redis, invocaciones representativas y denegación SET/DEL se registran como evidencia con su estado real.
