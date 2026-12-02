import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { generarSitio } from '../../scripts/generar-sitio.mjs'
import { PAGINAS } from '../../src/lib/meta.js'

const CSS = 'body{margin:0}a::after{content:"$&"}'
const PLANTILLA =
  '<!doctype html><html lang="es-CL"><head><!--meta--><link rel="stylesheet" crossorigin href="/assets/index-abc123.css"></head><body><div id="root"></div></body></html>'

const render = (ruta) => `<p>${ruta}</p>`
let raiz

const escribirPlantilla = (html) => writeFileSync(join(raiz, 'dist', 'index.html'), html)
const leer = (archivo) => readFileSync(join(raiz, 'dist', archivo), 'utf8')

beforeEach(() => {
  raiz = mkdtempSync(join(tmpdir(), 'sitio-'))
  mkdirSync(join(raiz, 'dist', 'assets'), { recursive: true })
  mkdirSync(join(raiz, '.prerender'))
  writeFileSync(join(raiz, 'dist', 'assets', 'index-abc123.css'), `${CSS}\n`)
  escribirPlantilla(PLANTILLA)
})

afterEach(() => {
  rmSync(raiz, { recursive: true, force: true })
})

describe('generarSitio', () => {
  it('escribe un HTML por página y los archivos del sitio, y los devuelve', () => {
    const escritos = generarSitio({ raiz, render })
    expect(escritos).toEqual([...Object.values(PAGINAS).map(({ archivo }) => archivo), 'sitemap.xml', 'robots.txt', '_headers'])
    for (const archivo of escritos) expect(existsSync(join(raiz, 'dist', archivo)), archivo).toBe(true)
  })

  it('completa el <head> de cada página con sus metadatos', () => {
    generarSitio({ raiz, render })
    expect(leer('index.html')).toContain(`<title>${PAGINAS['/'].titulo}</title>`)
    expect(leer('index.html')).toContain('og:image')
    expect(leer('404.html')).toContain('<meta name="robots" content="noindex" />')
    expect(leer('index.html')).not.toContain('<!--meta-->')
  })

  it('mete el HTML de cada ruta dentro de #root', () => {
    generarSitio({ raiz, render })
    expect(leer('index.html')).toContain('<div id="root"><p>/</p></div>')
    expect(leer('404.html')).toContain('<div id="root"><p>/404</p></div>')
  })

  it('incrusta el CSS tal cual, aunque lleve patrones de reemplazo, y borra el archivo suelto', () => {
    generarSitio({ raiz, render })
    expect(leer('index.html')).toContain(`<style>${CSS}</style>`)
    expect(leer('index.html')).not.toContain('rel="stylesheet"')
    expect(existsSync(join(raiz, 'dist', 'assets', 'index-abc123.css'))).toBe(false)
  })

  it('borra la carpeta temporal del bundle del servidor', () => {
    generarSitio({ raiz, render })
    expect(existsSync(join(raiz, '.prerender'))).toBe(false)
  })

  it('escribe el sitemap, el robots y las cabeceras', () => {
    generarSitio({ raiz, render })
    expect(leer('sitemap.xml')).toContain('<urlset')
    expect(leer('robots.txt')).toContain('Sitemap:')
    expect(leer('_headers')).toContain('Content-Security-Policy')
  })

  it('crea las carpetas de las páginas anidadas', () => {
    const paginas = { '/a/b': { archivo: 'a/b.html', titulo: 'T', descripcion: 'D', actualizada: '01-01-2026' } }
    generarSitio({ raiz, render, paginas })
    expect(leer('a/b.html')).toContain('<title>T</title>')
  })

  it.each(['<!--meta-->', '<div id="root"></div>'])('falla si la plantilla no tiene %s', (marcador) => {
    escribirPlantilla(PLANTILLA.replace(marcador, ''))
    expect(() => generarSitio({ raiz, render })).toThrow(`falta ${marcador} en index.html`)
  })

  it('falla si la plantilla no enlaza el CSS', () => {
    escribirPlantilla(PLANTILLA.replace(/<link[^>]*>/, ''))
    expect(() => generarSitio({ raiz, render })).toThrow('no se encontró el <link rel="stylesheet"> en index.html')
  })

  it('falla si una página indexable no tiene fecha de actualización', () => {
    const paginas = { '/x': { archivo: 'x.html', titulo: 'T', descripcion: 'D' } }
    expect(() => generarSitio({ raiz, render, paginas })).toThrow('/x necesita actualizada (DD-MM-AAAA)')
  })
})
