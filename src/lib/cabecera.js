import { SITIO, canonicalDe } from './meta.js'

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }

/** Escapa lo que va dentro de un atributo HTML. */
export const atributo = (texto) => texto.replace(/[&<>"']/g, (caracter) => ESCAPES[caracter])

/** Datos estructurados. `<` se escapa para que un texto no cierre el script. */
export function datosEstructurados(grafo) {
  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': grafo }).replace(/</g, '\\u003c')
  return `<script type="application/ld+json">${json}</script>`
}

/**
 * El <head> de una página: título, descripción, canonical, Open Graph, Twitter y
 * datos estructurados. Las páginas de error (`indexar: false`) no tienen URL
 * propia en buscadores: llevan título, descripción y `noindex`, sin canonical ni
 * tarjeta para compartir.
 */
export function cabecera(ruta, { titulo, descripcion, indexar = true }) {
  const t = atributo(titulo)
  const d = atributo(descripcion)
  const basicas = [`<title>${t}</title>`, `<meta name="description" content="${d}" />`]

  if (!indexar) return [...basicas, '<meta name="robots" content="noindex" />'].join('\n    ')

  const url = canonicalDe(ruta)
  const { ruta: rutaImagen, ancho, alto, tipo, alt } = SITIO.imagen
  const imagen = `${SITIO.origen}${rutaImagen}`
  const textoAlt = atributo(alt)
  return [
    ...basicas,
    `<link rel="canonical" href="${url}" />`,
    '<meta property="og:type" content="website" />',
    `<meta property="og:site_name" content="${atributo(SITIO.nombre)}" />`,
    `<meta property="og:title" content="${t}" />`,
    `<meta property="og:description" content="${d}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:locale" content="${SITIO.idioma.replace('-', '_')}" />`,
    `<meta property="og:image" content="${imagen}" />`,
    `<meta property="og:image:type" content="${tipo}" />`,
    `<meta property="og:image:width" content="${ancho}" />`,
    `<meta property="og:image:height" content="${alto}" />`,
    `<meta property="og:image:alt" content="${textoAlt}" />`,
    '<meta name="twitter:card" content="summary_large_image" />',
    `<meta name="twitter:title" content="${t}" />`,
    `<meta name="twitter:description" content="${d}" />`,
    `<meta name="twitter:image" content="${imagen}" />`,
    `<meta name="twitter:image:alt" content="${textoAlt}" />`,
    datosEstructurados([{ '@type': 'WebPage', name: titulo, url, description: descripcion, inLanguage: SITIO.idioma }]),
  ].join('\n    ')
}
