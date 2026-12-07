# Changelog

Todos los cambios importantes de MCP Redis se documentan aquí. Esta preparación no publica una versión.

## [0.1.0] — Borrador, no publicado

### Añadido

- Servidor MCP stdio de solo lectura para observabilidad y diagnóstico de Redis.
- 20 herramientas fijas organizadas en Discovery, Memory Optimization, Performance & Latency, Cache Optimization y Diagnostics.
- Escaneo `SCAN` con límites de claves, iteraciones y duración; resultados con metadatos de muestra y truncamiento.
- Demo Docker Compose con Redis 8.12.0, datos sintéticos y usuario ACL dedicado de lectura.
- Documentación en español e inglés, ejemplos de cliente MCP, banner y diagrama de arquitectura.

### Seguridad y límites

- Valores de claves no se devuelven; nombres, direcciones de clientes y argumentos Slow Log se redactan por defecto.
- El timeout de operación limita la espera del servidor mediante `Promise.race`, pero no cancela una operación `redis.sendCommand()` ya iniciada.
- Cuatro de las 20 herramientas registradas fueron invocadas individualmente contra Redis real; las otras 16 no tienen ejecución individual reportada.
- Redis Cluster, Sentinel, recorridos exhaustivos de claves y benchmarks quedan fuera de esta versión.

> Estado: notas preparadas para revisión. No se ha creado tag ni GitHub Release, y no se publicará el paquete npm (`package.json` mantiene `private: true`).
