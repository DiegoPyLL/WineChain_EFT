import { describe, expect, it } from 'vitest'

import { cabecerasHttp, fechaIso, robots, sitemap } from '../../src/lib/archivos.js'
import { SITIO } from '../../src/lib/meta.js'
import { CABECERAS } from '../../src/lib/seguridad.js'

describe('fechaIso', () => {
  it.each([
    ['05-11-2026', '2026-11-05'],
    ['29-02-2024', '2024-02-29'],
    ['01-01-2000', '2000-01-01'],
    ['31-12-2026', '2026-12-31'],
    ['12-01-2026', '2026-01-12'],
  ])('pasa %s a %s', (fecha, iso) => {
    expect(fechaIso(fecha)).toBe(iso)
  })

  it.each([
    ['30-02-2026', 'un día que no existe'],
    ['29-02-2026', 'un 29 de febrero sin año bisiesto'],
    ['32-01-2026', 'el día 32'],
    ['00-01-2026', 'el día cero'],
    ['01-13-2026', 'un mes que no existe'],
    ['10-00-2026', 'el mes cero'],
    ['2026-11-05', 'en formato AAAA-MM-DD'],
    ['05/11/2026', 'con barras'],
    ['05-11-26', 'un año de dos cifras'],
    ['5-1-2026', 'sin ceros a la izquierda'],
    ['05-11-2026T00:00:00Z', 'con hora'],
    [' 05-11-2026', 'con espacios'],
    ['05-11-2026\n', 'con salto de línea al final'],
    ['٠٥-١١-٢٠٢٦', 'con dígitos no latinos'],
    ['<05-11-2026>', 'con marcado'],
    [`${'1'.repeat(10_000)}-11-2026`, 'larguísima'],
    ['', 'vacía'],
    [undefined, 'ausente'],
  ])('rechaza %s (%s)', (fecha) => {
    expect(fechaIso(fecha)).toBeNull()
  })
})

describe('sitemap', () => {
  const paginas = {
    '/': { actualizada: '02-01-2026' },
    '/uno': { actualizada: '04-03-2026' },
    '/error': { indexar: false },
  }
  const xml = sitemap(paginas)

  it('es un XML con su declaración y su espacio de nombres', () => {
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n')).toBe(true)
    expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">')
    expect(xml.endsWith('</urlset>\n')).toBe(true)
  })

  it('lista cada página indexable con su URL y su fecha en AAAA-MM-DD', () => {
    expect(xml).toContain(`<url><loc>${SITIO.origen}/</loc><lastmod>2026-01-02</lastmod></url>`)
    expect(xml).toContain(`<url><loc>${SITIO.origen}/uno</loc><lastmod>2026-03-04</lastmod></url>`)
  })

  it('no lista las páginas que no se indexan', () => {
    expect(xml).not.toContain('/error')
  })

  it.each([
    ['sin fecha', {}],
    ['con una fecha inexistente', { actualizada: '30-02-2026' }],
    ['con la fecha en AAAA-MM-DD', { actualizada: '2026-11-05' }],
  ])('falla si una página indexable está %s', (_caso, pagina) => {
    expect(() => sitemap({ '/mala': pagina })).toThrow('/mala necesita actualizada (DD-MM-AAAA)')
  })

  it('usa las páginas del sitio por defecto', () => {
    const porDefecto = sitemap()
    expect(porDefecto).toContain(`<loc>${SITIO.origen}/</loc>`)
    expect(porDefecto).not.toContain('/404')
  })
})

describe('robots', () => {
  it('permite rastrear todo y apunta al sitemap', () => {
    expect(robots()).toBe(`User-agent: *\nAllow: /\n\nSitemap: ${SITIO.origen}/sitemap.xml\n`)
  })
})

describe('cabecerasHttp', () => {
  const texto = cabecerasHttp()

  it('aplica todas las cabeceras de seguridad a todas las rutas', () => {
    expect(texto.startsWith('/*\n')).toBe(true)
    for (const [nombre, valor] of Object.entries(CABECERAS)) {
      expect(texto).toContain(`  ${nombre}: ${valor}\n`)
    }
  })

  it('cachea para siempre lo que lleva hash en el nombre', () => {
    expect(texto).toContain('/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n')
  })

  it('termina con salto de línea', () => {
    expect(texto.endsWith('\n')).toBe(true)
  })
})
