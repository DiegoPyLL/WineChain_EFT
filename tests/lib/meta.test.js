import { describe, expect, it } from 'vitest'

import { fechaIso } from '../../src/lib/archivos.js'
import { PAGINAS, SITIO, canonicalDe } from '../../src/lib/meta.js'

const paginas = Object.entries(PAGINAS)
const indexables = paginas.filter(([, { indexar = true }]) => indexar)
const noIndexables = paginas.filter(([, { indexar = true }]) => !indexar)

describe('SITIO', () => {
  it('tiene nombre', () => {
    expect(SITIO.nombre.trim()).not.toBe('')
  })

  it('tiene un origen https sin barra final', () => {
    expect(SITIO.origen).toMatch(/^https:\/\/[^/\s]+$/)
  })

  it('tiene un idioma con formato aa-AA', () => {
    expect(SITIO.idioma).toMatch(/^[a-z]{2}-[A-Z]{2}$/)
  })

  describe('imagen para compartir', () => {
    const { ruta, ancho, alto, tipo, alt } = SITIO.imagen

    it('es una ruta absoluta dentro del sitio', () => {
      expect(ruta).toMatch(/^\/[\w./-]+\.(png|jpg|webp)$/)
    })

    it('mide 1200 × 630', () => {
      expect([ancho, alto]).toEqual([1200, 630])
    })

    it('declara un tipo de imagen soportado por las redes', () => {
      expect(['image/png', 'image/jpeg', 'image/webp']).toContain(tipo)
    })

    it('tiene texto alternativo', () => {
      expect(alt.trim()).not.toBe('')
    })
  })
})

describe('PAGINAS', () => {
  it('declara la portada y la 404', () => {
    expect(PAGINAS['/'].archivo).toBe('index.html')
    expect(PAGINAS['/404'].archivo).toBe('404.html')
  })

  it('no repite archivos', () => {
    const archivos = paginas.map(([, { archivo }]) => archivo)
    expect(new Set(archivos).size).toBe(archivos.length)
  })

  it.each(paginas)('%s tiene una ruta y un archivo bien formados', (ruta, { archivo }) => {
    expect(ruta).toMatch(/^\/[a-z0-9/-]*$/)
    expect(archivo).toMatch(/^[a-z0-9/-]+\.html$/)
  })

  it.each(paginas)('%s tiene título y descripción', (_ruta, { titulo, descripcion }) => {
    expect(titulo.trim()).not.toBe('')
    expect(descripcion.trim()).not.toBe('')
  })

  it.each(indexables)('%s: el título tiene hasta 60 caracteres', (_ruta, { titulo }) => {
    expect(titulo.length).toBeLessThanOrEqual(60)
  })

  it.each(indexables)('%s: la descripción tiene entre 120 y 160 caracteres', (_ruta, { descripcion }) => {
    expect(descripcion.length).toBeGreaterThanOrEqual(120)
    expect(descripcion.length).toBeLessThanOrEqual(160)
  })

  it.each(indexables)('%s: la fecha de actualización es DD-MM-AAAA y existe en el calendario', (_ruta, { actualizada }) => {
    expect(fechaIso(actualizada)).toBe(actualizada.split('-').reverse().join('-'))
  })

  it.each(noIndexables)('%s: no se indexa y no entra al sitemap', (_ruta, pagina) => {
    expect(pagina.indexar).toBe(false)
  })
})

describe('canonicalDe', () => {
  it('une el origen y la ruta', () => {
    expect(canonicalDe('/')).toBe(`${SITIO.origen}/`)
    expect(canonicalDe('/servicios')).toBe(`${SITIO.origen}/servicios`)
  })
})
