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
  nombre: 'WineChain',
  origen: 'https://winechain-eft.pages.dev',
  idioma: 'es-CL',
  imagen: {
    ruta: '/og.png',
    ancho: 1200,
    alto: 630,
    tipo: 'image/png',
    alt: 'WineChain: la cadena de frío y el origen de cada botella exportada, registrados en blockchain',
  },
}

export const PAGINAS = {
  '/': {
    archivo: 'index.html',
    actualizada: '02-12-2026',
    titulo: 'WineChain: trazabilidad de vino exportado en blockchain',
    descripcion:
      'La cadena de frío y el origen de cada botella exportada, en un registro que comparten la viña, el transporte, la aduana y el distribuidor.',
  },
  '/dapp': {
    archivo: 'dapp.html',
    actualizada: '03-12-2026',
    titulo: 'DApp WineChain: verificación de lotes y cadena de frío',
    descripcion:
      'Consulta lotes vitivinícolas, firmas digitales, pruebas de Merkle, lecturas de temperatura y transferencias de custodia en la aplicación WineChain.',
  },
  '/404': {
    archivo: '404.html',
    titulo: 'Página no encontrada — WineChain',
    descripcion: 'La página que buscas no existe.',
    indexar: false,
  },
}

/** La URL canónica de una ruta, como la verá el buscador. */
export const canonicalDe = (ruta) => `${SITIO.origen}${ruta}`