import { describe, expect, it } from 'vitest'

import { atributo, cabecera, datosEstructurados } from '../../src/lib/cabecera.js'
import { PAGINAS, SITIO, canonicalDe } from '../../src/lib/meta.js'

const PAGINA = { titulo: 'Título de prueba', descripcion: 'Descripción de prueba' }

/** Las etiquetas <meta> de un <head>, como { clave: valor }. */
const metas = (html) =>
  Object.fromEntries([...html.matchAll(/<meta (?:property|name)="([^"]+)" content="([^"]*)" \/>/g)].map(([, clave, valor]) => [clave, valor]))

describe('atributo', () => {
  it.each([
    ['&', '&amp;'],
    ['<', '&lt;'],
    ['>', '&gt;'],
    ['"', '&quot;'],
    ["'", '&#39;'],
  ])('escapa %s', (entrada, salida) => {
    expect(atributo(entrada)).toBe(salida)
  })

  it('deja intacto el texto sin caracteres especiales', () => {
    expect(atributo('Año nuevo — ñandú')).toBe('Año nuevo — ñandú')
  })

  it('escapa todas las apariciones, así que nadie puede cerrar el atributo con comillas', () => {
    expect(atributo('" onload="x" "')).toBe('&quot; onload=&quot;x&quot; &quot;')
  })

  it('acepta el texto vacío', () => {
    expect(atributo('')).toBe('')
  })
})

describe('datosEstructurados', () => {
  it('envuelve el grafo en un script JSON-LD con su contexto', () => {
    const html = datosEstructurados([{ '@type': 'WebPage' }])
    const json = JSON.parse(html.match(/^<script type="application\/ld\+json">(.*)<\/script>$/)[1])
    expect(json).toEqual({ '@context': 'https://schema.org', '@graph': [{ '@type': 'WebPage' }] })
  })

  it('no deja que un texto cierre el script', () => {
    const html = datosEstructurados([{ name: '</script><script>alert(1)</script>' }])
    expect(html.match(/<\/script>/g)).toHaveLength(1)
    expect(html).not.toContain('<script>alert')
  })
})

describe('cabecera de una página indexable', () => {
  const html = cabecera('/', PAGINA)
  const etiquetas = metas(html)

  it('lleva título y descripción', () => {
    expect(html).toContain('<title>Título de prueba</title>')
    expect(etiquetas.description).toBe('Descripción de prueba')
  })

  it('lleva el canonical de su ruta', () => {
    expect(html).toContain(`<link rel="canonical" href="${canonicalDe('/')}" />`)
  })

  it('no lleva noindex', () => {
    expect(etiquetas.robots).toBeUndefined()
  })

  describe('Open Graph', () => {
    it.each([
      'og:type',
      'og:site_name',
      'og:title',
      'og:description',
      'og:url',
      'og:locale',
      'og:image',
      'og:image:type',
      'og:image:width',
      'og:image:height',
      'og:image:alt',
    ])('declara %s con valor', (clave) => {
      expect(etiquetas[clave]?.trim()).toBeTruthy()
    })

    it('repite título, descripción y URL de la página', () => {
      expect(etiquetas['og:title']).toBe('Título de prueba')
      expect(etiquetas['og:description']).toBe('Descripción de prueba')
      expect(etiquetas['og:url']).toBe(canonicalDe('/'))
    })

    it('es de tipo website', () => {
      expect(etiquetas['og:type']).toBe('website')
    })

    it('usa el nombre del sitio y su idioma con guion bajo', () => {
      expect(etiquetas['og:site_name']).toBe(SITIO.nombre)
      expect(etiquetas['og:locale']).toMatch(/^[a-z]{2}_[A-Z]{2}$/)
    })

    it('apunta a una imagen con URL absoluta y las medidas declaradas', () => {
      expect(etiquetas['og:image']).toBe(`${SITIO.origen}${SITIO.imagen.ruta}`)
      expect(etiquetas['og:image']).toMatch(/^https:\/\//)
      expect(etiquetas['og:image:width']).toBe('1200')
      expect(etiquetas['og:image:height']).toBe('630')
      expect(etiquetas['og:image:type']).toBe(SITIO.imagen.tipo)
      expect(etiquetas['og:image:alt']).toBe(SITIO.imagen.alt)
    })
  })

  describe('Twitter', () => {
    it.each(['twitter:card', 'twitter:title', 'twitter:description', 'twitter:image', 'twitter:image:alt'])(
      'declara %s con valor',
      (clave) => {
        expect(etiquetas[clave]?.trim()).toBeTruthy()
      },
    )

    it('muestra la tarjeta grande con la misma imagen', () => {
      expect(etiquetas['twitter:card']).toBe('summary_large_image')
      expect(etiquetas['twitter:image']).toBe(etiquetas['og:image'])
    })
  })

  it('lleva datos estructurados de la página', () => {
    const json = JSON.parse(html.match(/<script type="application\/ld\+json">(.*)<\/script>/)[1])
    expect(json['@graph'][0]).toEqual({
      '@type': 'WebPage',
      name: 'Título de prueba',
      url: canonicalDe('/'),
      description: 'Descripción de prueba',
      inLanguage: SITIO.idioma,
    })
  })

  it('escapa un texto hostil en título, descripción y nombre sin romper el HTML', () => {
    const hostil = cabecera('/', { titulo: '"><img src=x onerror=alert(1)>', descripcion: "'&<b>" })
    expect(hostil).not.toContain('<img')
    expect(hostil).not.toContain('<b>')
    expect(hostil).toContain('&quot;&gt;&lt;img src=x onerror=alert(1)&gt;')
    expect(metas(hostil).description).toBe('&#39;&amp;&lt;b&gt;')
  })
})

describe('cabecera de una página de error', () => {
  const html = cabecera('/404', PAGINAS['/404'])

  it('lleva título, descripción y noindex', () => {
    expect(html).toContain(`<title>${PAGINAS['/404'].titulo}</title>`)
    expect(html).toContain('<meta name="robots" content="noindex" />')
  })

  it('no lleva canonical, Open Graph, Twitter ni datos estructurados', () => {
    expect(html).not.toContain('canonical')
    expect(html).not.toContain('og:')
    expect(html).not.toContain('twitter:')
    expect(html).not.toContain('ld+json')
  })
})
