# Revisión de dependencias y licencias

Las versiones directas están fijadas en `package.json`/`package-lock.json`. El servidor se compiló con Node.js 24.14.0 y se conectó a Redis 8.12.0 en ARM64; la instalación reportó cero vulnerabilidades con `npm audit`.

| Paquete directo | Versión | Licencia declarada |
|---|---:|---|
| `@modelcontextprotocol/sdk` | 1.32.2 | MIT |
| `redis` | 6.4.0 | MIT |
| `zod` | 4.6.7 | Apache-2.0 |
| `typescript` | 7.0.2 | Apache-2.0 |
| `vitest` | 5.1.2 | MIT |
| `@types/node` | 24.19.4 | MIT |

La revisión local del árbol npm identificó 138 paquetes instalados (excluyendo el paquete raíz privado), sin licencias desconocidas: Apache-2.0, BSD-2-Clause, BSD-3-Clause, ISC, MIT y MPL-2.0. Se usó `license-checker` temporal con `--excludePrivatePackages`; no se añadió como dependencia del proyecto. El paquete raíz sigue marcado `private: true` para prevenir publicación npm accidental y declara MIT en `package.json`, además del archivo `LICENSE`.

No se copia código fuente de dependencias o repositorios de referencia. Las dependencias se instalan desde npm, y sus licencias/avisos permanecen en sus paquetes instalados; no se redistribuyen vendorizadas.
