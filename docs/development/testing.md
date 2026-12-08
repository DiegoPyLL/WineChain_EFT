# Pruebas

Todo el código tiene pruebas unitarias y la cobertura es del 100%. La doctrina completa está en [`.claude/CLAUDE.md`](../../.claude/CLAUDE.md), secciones 8 a 12. Este documento explica cómo se ejecutan y dónde viven.

## Comandos

```bash
pnpm test          # todas las pruebas, con cobertura; falla si baja del 100%
pnpm lint          # reglas de estilo y errores
pnpm build         # genera dist/ con un HTML por ruta
```

Una tarea no está terminada hasta que los tres pasan.

## Dónde viven

Las pruebas están en `tests/`, con la misma estructura que el código que prueban.

| Código | Prueba |
| --- | --- |
| `src/lib/*.js` | `tests/lib/*.test.js` |
| `src/components/*.jsx` | `tests/components/*.test.jsx` |
| `src/paginas/*` | `tests/paginas/*` |
| `src/styles/main.css` | `tests/styles/main.test.js` |
| `src/entry-server.jsx`, `src/dev.jsx`, `src/main.js` | `tests/*.test.*` |
| `scripts/*.mjs` | `tests/scripts/*.test.mjs` |

Al añadir un archivo de código se añade su prueba en la ruta equivalente.

## Qué comprueban

| Área | Qué verifican |
| --- | --- |
| Metadatos | Origen, idioma, imagen, longitud de títulos y descripciones, fechas reales |
| Open Graph | Cada etiqueta de `og:` y `twitter:`, la imagen como PNG de 1200 × 630 y su peso |
| Seguridad | Política de contenido sin scripts en línea, cabeceras obligatorias y sin comodines |
| Estilos | Ningún color escrito a mano, contraste AA en ambos temas, temas claro y oscuro coherentes |
| Componentes y páginas | Estructura, un solo `h1`, salto al contenido, `main` y pie |
| Rutas | Cada ruta de `meta.js` tiene su componente y ninguno sobra |
| Portabilidad | Imports con la mayúscula exacta del archivo (Linux las distingue), órdenes de `package.json` sin comandos de shell y saltos de línea normalizados |
| Sitio generado | HTML por página, CSS incrustado, sitemap, robots y cabeceras |
| DApp | Cada campo con su tabla de casos, cada acción y cada rechazo del contrato, la wallet y las respuestas a agentes WebMCP, sin red y con dobles ([ADR 0006](../architecture/decisions/0006-pruebas-sin-red-y-mock-eip1193.md)) |
| DApp contra el contrato | `tests/contracts/dapp.test.js`, en Hardhat: el ABI de la DApp existe igual en el contrato compilado, y el acuerdo completo funciona con los valores que arma la DApp ([ADR 0008](../architecture/decisions/0008-la-dapp-se-prueba-contra-el-contrato-compilado.md)) |

## Cómo se escribe una prueba

- Se importa todo desde `vitest`; no hay globales.
- Una prueba, un comportamiento, con un nombre que lo diga.
- Se prueba el camino feliz, los límites, las entradas inválidas y las hostiles.
- Sin red, sin reloj real y sin depender del orden. Para fijar la fecha se usa `vi.useFakeTimers()` y `vi.setSystemTime()`.
- Lo que necesita un DOM lleva `// @vitest-environment jsdom` en la primera línea del archivo.
- En jsdom, la biblioteca de Merkle falla porque compara con `instanceof Uint8Array` y jsdom trae otro `Uint8Array`. Por eso `tests/dapp/dapp.test.js` reemplaza `merkle.js` con un doble; sus valores reales los prueban `merkle.test.js`, en Node, y Hardhat.
- Lo que escribe archivos usa una carpeta temporal y la borra al terminar.
- Una expresión regular tiene una tabla con casos válidos, inválidos, de límite y hostiles.

## Cobertura

El 100% de sentencias, ramas, funciones y líneas lo exige `vite.config.js`. Se mide sobre `src/` y `scripts/`. Un archivo se excluye solo si es un punto de entrada sin lógica, y la exclusión queda escrita con su motivo en esa configuración. Hoy solo se excluye `scripts/prerender.mjs`, que llama a `generar-sitio.mjs`, donde está la lógica y sus pruebas.
