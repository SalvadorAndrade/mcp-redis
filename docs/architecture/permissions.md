# Permisos Redis

La demo crea `mcp_observer` con acceso a `~demo:*` y solo los comandos/subcomandos necesarios para las 20 herramientas. El usuario `demo_admin` se limita al bootstrap de demostración; MCP nunca utiliza esas credenciales. El puerto del demo escucha solo en loopback.

Para producción, ajustar la ACL según herramientas habilitadas y patrón real de claves. Verificar la configuración efectiva con la administración de Redis antes de conectar el servidor. `REDIS_KEY_PATTERN` es solo una optimización/selección de muestreo; no aplica como frontera de seguridad. Un `get_key_details` fuera del patrón ACL devuelve una limitación del comando, no intenta otro acceso.

Algunos comandos (`INFO`, `DBSIZE`, `SLOWLOG GET`, `LATENCY`, `CLIENT LIST`, `ROLE`) ofrecen observabilidad a escala de instancia y pueden revelar contadores o metadatos de otros clientes o bases. `INFO commandstats` muestra counters globales por comando. Key ACL no convierte esos comandos en datos aislados por clave. Nombres de claves, direcciones de clientes y argumentos de Slow Log se redactan por defecto; aun así, los operadores deben evaluar la exposición de metadatos de la instancia.
