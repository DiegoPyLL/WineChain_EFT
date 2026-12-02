import { readFileSync, statSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

import { SITIO } from '../../src/lib/meta.js'

const publico = (archivo) => new URL(`../../public/${archivo}`, import.meta.url)
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

describe('imagen para compartir', () => {
  const archivo = publico(SITIO.imagen.ruta.slice(1))
  const bytes = readFileSync(archivo)

  it('existe en public/', () => {
    expect(statSync(archivo).isFile()).toBe(true)
  })

  it('es un PNG, como declara su tipo', () => {
    expect(SITIO.imagen.tipo).toBe('image/png')
    expect(bytes.subarray(0, 8).equals(PNG)).toBe(true)
  })

  it('mide lo que declara', () => {
    expect(bytes.readUInt32BE(16)).toBe(SITIO.imagen.ancho)
    expect(bytes.readUInt32BE(20)).toBe(SITIO.imagen.alto)
  })

  it('pesa menos de 300 KB', () => {
    expect(bytes.length).toBeLessThan(300 * 1024)
  })
})

describe('favicon', () => {
  const svg = readFileSync(publico('favicon.svg'), 'utf8')

  it('es un SVG con viewBox', () => {
    expect(svg).toMatch(/^<svg [^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"/)
    expect(svg).toMatch(/viewBox="0 0 \d+ \d+"/)
  })
})
