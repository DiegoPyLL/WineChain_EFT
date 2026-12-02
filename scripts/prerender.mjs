// Punto de entrada del prerender, sin lógica: la lógica y sus pruebas están en
// generar-sitio.mjs. Corre después de compilar src/entry-server.jsx.
import { fileURLToPath } from 'node:url'

import { generarSitio } from './generar-sitio.mjs'

const raiz = fileURLToPath(new URL('..', import.meta.url))
const { render } = await import(new URL('../.prerender/entry-server.js', import.meta.url))

for (const archivo of generarSitio({ raiz, render })) console.log(`prerender: ${archivo}`)
