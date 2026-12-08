# ADR 0004: Integración de la DApp en el sitio estático prerenderizado con anotaciones WebMCP

* **Estado:** Aceptado. El punto 3 fue reemplazado por el [ADR 0009](0009-rpc-de-lectura-con-historial-completo.md).
* **Fecha:** 2026-12-03

## Contexto
WineChain se publica como un sitio estático prerenderizado con política estricta de seguridad (`Content-Security-Policy` con `default-src 'self'` y `script-src 'self'`, sin CDN externos). Se requiere incorporar la ruta `/dapp` manteniendo el prerender, SEO/metadatos centralizados y compatibilidad con invocaciones estructuradas mediante atributos WebMCP en formularios y campos.

## Decisión
1. Integrar `/dapp` dentro del mismo pipeline estático: registrar la ruta en `PAGINAS` (`src/lib/meta.js`) y en `COMPONENTES` (`src/paginas/rutas.js`), y activar `iniciarDapp` en `src/main.js` solo cuando exista `[data-dapp]`.
2. Importar `ethers` v6 y `@openzeppelin/merkle-tree` directamente desde dependencias instaladas en el bundle, sin URLs de CDN.
3. Permitir `https://ethereum-sepolia-rpc.publicnode.com` en `connect-src` (`src/lib/seguridad.js`) conservando `script-src 'self'`.
4. Anotar los formularios con `toolname`, `tooldescription` y `toolparamdescription` en los campos (y `toolautosubmit="true"` únicamente en consultas), manteniendo validación de cliente y regiones `aria-live="polite"`.

## Consecuencias
* **Positivas:** Una única fuente de verdad para rutas, metaetiquetas y cabeceras CSP; arranque liviano en páginas sin `[data-dapp]`; funcionamiento en modo espectador sin exigir wallet para lecturas.
* **Compensaciones:** Cualquier cambio en firmas del contrato del Lote 1 requiere actualizar `contrato.js` y `vista.js` antes del build de producción.