# Arquitectura

MCP Redis es un proceso TypeScript/Node.js 24 que conecta a una única instancia Redis standalone mediante `node-redis`. El transporte oficial MCP es stdio. Las herramientas se registran en `src/index.ts`, validan entradas con Zod y ejecutan una lista fija de comandos de diagnóstico.

La conexión se reutiliza; las consultas tienen timeout. Se procesan hasta cuatro herramientas concurrentes y se mantiene una cola de hasta 16 llamadas con vencimiento. No existe interfaz de ejecución de comandos para el usuario MCP. `SCAN` es incremental, limitado por iteraciones, cantidad máxima y duración; sus duplicados se eliminan con un `Set`. Los resultados señalan muestra, truncamiento y cantidad examinada. La recolección de memoria consulta `MEMORY USAGE` únicamente sobre las claves del muestreo.

El timeout de `command()` limita la espera del servidor con `Promise.race`; no cancela un `redis.sendCommand()` que ya se inició. Si gana el timeout, la operación subyacente puede continuar en Redis hasta completarse. El timeout informa al cliente del límite de espera y no constituye una garantía de cancelación del comando.

## Seguridad

- Usuario ACL dedicado y patrón de claves configurado por el operador.
- Sin comandos de escritura, borrado, administración de ACL o configuración.
- Valores de claves no se consultan ni se devuelven.
- Nombres de clave y argumentos Slow Log se ocultan por defecto.
- `INFO`, Slow Log, latencia y lista de clientes pueden revelar información de ámbito instancia; ACL de claves no restringe necesariamente esos datos.
- Logs de la aplicación usan stderr para preservar stdio MCP.

## Semántica

Las métricas de `INFO stats` y `INFO commandstats` son contadores acumulados. Memoria y salud son instantáneas. Latency Monitor y Slow Log reflejan configuración y retención de Redis, no recolectores del servidor MCP. No se infieren percentiles ni hot keys.
