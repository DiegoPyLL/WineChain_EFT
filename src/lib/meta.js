/**
 * Metadatos de las páginas, en un solo sitio. Son la única fuente de títulos y
 * descripciones: el prerender los escribe en el <head> de cada HTML y ninguna
 * página los repite.
 *
 * `archivo` es el HTML que escribe el prerender para esa ruta. `actualizada`
 * (DD-MM-AAAA) es la fecha del último cambio del contenido; va al sitemap, en
 * AAAA-MM-DD como exige el protocolo. Toda página indexable la lleva: si falta,
 * el prerender falla. `indexar: false` saca la página de los buscadores (las de
 * error).
 *
 * `SITIO.imagen` es la imagen que se muestra al compartir cualquier página
 * (Open Graph y Twitter). Vive en `public/` y mide lo que declara.
 */

export const SITIO = {
  nombre: 'Nombre del proyecto',
  origen: 'https://www.ejemplo.com',
  idioma: 'es-CL',
  imagen: {
    ruta: '/og.png',
    ancho: 1200,
    alto: 630,
    tipo: 'image/png',
    alt: 'Nombre del proyecto',
  },
}

export const PAGINAS = {
  '/': {
    archivo: 'index.html',
    actualizada: '05-11-2026',
    titulo: 'Título de la página — Nombre del proyecto',
    descripcion:
      'Descripción de la página de inicio para buscadores y redes sociales: explica en una frase qué ofrece el proyecto y a quién va dirigido.',
  },
  '/404': {
    archivo: '404.html',
    titulo: 'Página no encontrada — Nombre del proyecto',
    descripcion: 'La página que buscas no existe.',
    indexar: false,
  },
}

/** La URL canónica de una ruta, como la verá el buscador. */
export const canonicalDe = (ruta) => `${SITIO.origen}${ruta}`
