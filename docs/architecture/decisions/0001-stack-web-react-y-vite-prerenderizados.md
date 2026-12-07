---
type: adr
number: 0001
title: "Stack web: React y Vite, prerenderizados a HTML estático"
status: aceptada
project: WineChain
author: Benjamín Mora
created: 2026-12-06
supersedes:
superseded_by:
tags:
  - adr
---
# 0001 — Stack web: React y Vite, prerenderizados a HTML estático

> Estados posibles: propuesta · aceptada · reemplazada

## Contexto

La EFT pide una aplicación funcional entregada por su enlace, con una interfaz gráfica básica para el contrato. La portada debe explicar el caso al docente y la DApp debe conectarse a MetaMask.

Restricciones:

- La doctrina del repositorio pide 100 en Lighthouse, JavaScript mínimo y pruebas con el 100 % de cobertura.
- El sitio no tiene backend: todo el estado vive en el contrato.
- El equipo conoce React y lo usó en otras asignaturas.
- Hay dos semanas y tres personas trabajando en paralelo.

## Decisión

Usamos **React 19 y Vite 7**, con un **prerender** propio (`scripts/generar-sitio.mjs`) que escribe un HTML completo por ruta, con su `<head>` y su CSS incrustado. La portada llega pintada y sin JavaScript; solo `/dapp` carga el código que habla con la wallet ([ADR 0004](0004-dapp-en-sitio-estatico-y-webmcp.md)). El sitio se publica como archivos estáticos.

## Alternativas descartadas

| Alternativa | Por qué se descartó |
| --- | --- |
| Una SPA de React sin prerender | La portada llegaría vacía hasta cargar el JavaScript: peor rendimiento, peor SEO y nada que ver sin JS |
| Next.js | Resuelve el prerender, pero suma un framework, un enrutador y un servidor que este sitio de tres páginas no necesita |
| HTML y JavaScript sin framework | Más liviano, pero los formularios de la DApp y sus estados se escriben y prueban peor a mano |
| Plantillas de DApp (Scaffold-ETH) | Traen Next.js, wagmi y su propio diseño: mucho peso y poco control para cumplir la doctrina del repositorio |

## Consecuencias

**A favor:**

- La portada obtiene 100 en rendimiento, accesibilidad, buenas prácticas y SEO.
- Los componentes se prueban con `renderToStaticMarkup`, sin navegador.
- Se publica en cualquier hosting estático, sin servidor que mantener.

**En contra:**

- El prerender es código propio que hay que mantener y probar.
- Cada ruta nueva debe declararse en `src/lib/meta.js` y en `src/paginas/rutas.js`.

**Coste de revertir:** medio. Los componentes son React estándar y se pueden llevar a otro framework; el prerender y sus pruebas se perderían.
