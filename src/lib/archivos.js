import { PAGINAS, SITIO, canonicalDe } from './meta.js'
import { CABECERAS } from './seguridad.js'

const FECHA = /^(\d{2})-(\d{2})-(\d{4})$/

/**
 * Una fecha DD-MM-AAAA en AAAA-MM-DD, el formato que exige el sitemap. Devuelve
 * `null` si no tiene el formato o no existe en el calendario (30-02-2026).
 */
export function fechaIso(fecha) {
  const partes = FECHA.exec(fecha)
  if (!partes) return null
  const [, dia, mes, anio] = partes
  const iso = `${anio}-${mes}-${dia}`
  const instante = new Date(`${iso}T00:00:00Z`)
  return !Number.isNaN(instante.getTime()) && instante.toISOString().startsWith(iso) ? iso : null
}

/** El sitemap: solo las páginas indexables, cada una con la fecha de su último cambio. */
export function sitemap(paginas = PAGINAS) {
  const urls = Object.entries(paginas)
    .filter(([, { indexar = true }]) => indexar)
    .map(([ruta, { actualizada }]) => {
      const lastmod = fechaIso(actualizada)
      if (!lastmod) throw new Error(`${ruta} necesita actualizada (DD-MM-AAAA)`)
      return `  <url><loc>${canonicalDe(ruta)}</loc><lastmod>${lastmod}</lastmod></url>`
    })
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`
}

export const robots = () => `User-agent: *\nAllow: /\n\nSitemap: ${SITIO.origen}/sitemap.xml\n`

/**
 * El archivo `_headers` que Cloudflare lee de la raíz de los assets. Lo que va en
 * /assets/ lleva el hash de su contenido en el nombre: puede cachearse para siempre.
 */
export function cabecerasHttp() {
  const reglas = Object.entries(CABECERAS).map(([nombre, valor]) => `  ${nombre}: ${valor}`)
  return `/*\n${reglas.join('\n')}\n\n/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n`
}
