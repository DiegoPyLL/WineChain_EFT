// Convierte cada página declarada en src/lib/meta.js en un HTML completo dentro de
// dist/. Corre después de `vite build --ssr src/entry-server.jsx` (ver el script
// "build" en package.json), que deja el bundle SSR en .prerender/.
//
// Todas las páginas salen de la misma plantilla, el dist/index.html que construye
// Vite. Hace cuatro cosas, y las cuatro existen para que el navegador reciba una
// sola respuesta con todo dentro:
//
//   1. Inyecta el <head> a partir de PAGINAS, la única fuente de títulos y
//      descripciones.
//   2. Mete el HTML de React dentro de #root.
//   3. Incrusta el CSS, porque un <link rel="stylesheet"> bloquea el primer
//      pintado con una petición extra.
//   4. Escribe sitemap.xml, robots.txt y _headers.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

import { cabecerasHttp, robots, sitemap } from '../src/lib/archivos.js'
import { cabecera } from '../src/lib/cabecera.js'
import { PAGINAS } from '../src/lib/meta.js'

const MARCADORES = ['<!--meta-->', '<div id="root"></div>']
const ENLACE_CSS = /<link rel="stylesheet"[^>]*href="\/(assets\/[^"]+\.css)"[^>]*>/

/**
 * Escribe el sitio en `<raiz>/dist` y devuelve los archivos que generó. `render`
 * pinta una ruta; `paginas` es el mapa de rutas (por defecto, el de meta.js).
 */
export function generarSitio({ raiz, render, paginas = PAGINAS }) {
  const dist = join(raiz, 'dist')
  const plantilla = readFileSync(join(dist, 'index.html'), 'utf8')
  for (const marcador of MARCADORES) {
    if (!plantilla.includes(marcador)) throw new Error(`falta ${marcador} en index.html`)
  }

  // El CSS es el mismo archivo para todas las páginas: se lee una vez, se incrusta
  // en cada una y el archivo suelto se borra al final.
  const enlace = plantilla.match(ENLACE_CSS)
  if (!enlace) throw new Error('no se encontró el <link rel="stylesheet"> en index.html')
  const css = readFileSync(join(dist, enlace[1]), 'utf8').trim()

  const escritos = []
  const escribir = (archivo, contenido) => {
    mkdirSync(dirname(join(dist, archivo)), { recursive: true })
    writeFileSync(join(dist, archivo), contenido)
    escritos.push(archivo)
  }

  // Los reemplazos van como función para que el texto entre literal: como cadena,
  // un `$&` dentro del CSS o del HTML se interpretaría como patrón.
  for (const [ruta, pagina] of Object.entries(paginas)) {
    escribir(
      pagina.archivo,
      plantilla
        .replace('<!--meta-->', () => cabecera(ruta, pagina))
        .replace('<div id="root"></div>', () => `<div id="root">${render(ruta)}</div>`)
        .replace(enlace[0], () => `<style>${css}</style>`),
    )
  }

  escribir('sitemap.xml', sitemap(paginas))
  escribir('robots.txt', robots())
  escribir('_headers', cabecerasHttp())

  rmSync(join(dist, enlace[1]))
  rmSync(join(raiz, '.prerender'), { recursive: true, force: true })
  return escritos
}
