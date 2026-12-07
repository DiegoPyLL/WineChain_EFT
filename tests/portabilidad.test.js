import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { basename, dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..')
const ESPECIFICADOR_RELATIVO = /(?:from|import)\s*\(?\s*['"](\.{1,2}\/[^'"]+)['"]/g
const COMANDO_DE_SHELL = /(^|[\s;&|])(rm|cp|mv|sed|cat|grep|touch|mkdir|export|set|sh|bash)(\s|$)|\$\{?\w+/

const codigo = (carpeta) =>
  readdirSync(join(raiz, carpeta), { recursive: true })
    .filter((archivo) => /\.(js|jsx|mjs)$/.test(archivo))
    .map((archivo) => join(raiz, carpeta, archivo))

/** Los nombres de una carpeta, o ninguno si no existe (en Linux, `SRC` no es `src`). */
const nombresEn = (carpeta) => (existsSync(carpeta) ? readdirSync(carpeta) : [])

/** Comprueba, tramo a tramo, que el nombre existe con sus mayúsculas exactas. */
const existeConSusMayusculas = (ruta) => {
  for (let actual = ruta; actual !== raiz; actual = dirname(actual)) {
    if (!nombresEn(dirname(actual)).includes(basename(actual))) return false
  }
  return true
}

describe('mayúsculas y minúsculas', () => {
  it('detecta un nombre que solo coincide ignorando mayúsculas', () => {
    expect(existeConSusMayusculas(join(raiz, 'src', 'lib', 'meta.js'))).toBe(true)
    expect(existeConSusMayusculas(join(raiz, 'src', 'lib', 'Meta.js'))).toBe(false)
    expect(existeConSusMayusculas(join(raiz, 'SRC', 'lib', 'meta.js'))).toBe(false)
  })

  it('da por inexistente un nombre dentro de una carpeta que no existe, sin fallar', () => {
    expect(existeConSusMayusculas(join(raiz, 'no-existe', 'meta.js'))).toBe(false)
  })

  const archivos = ['src', 'tests', 'scripts'].flatMap(codigo).map((archivo) => [relative(raiz, archivo), archivo])

  it.each(archivos)('los imports de %s apuntan a archivos con su nombre exacto', (_nombre, archivo) => {
    const especificadores = [...readFileSync(archivo, 'utf8').matchAll(ESPECIFICADOR_RELATIVO)].map(([, ruta]) => ruta)
    for (const especificador of especificadores) {
      expect(existeConSusMayusculas(join(dirname(archivo), especificador)), especificador).toBe(true)
    }
  })
})

describe('órdenes de package.json', () => {
  const { scripts } = JSON.parse(readFileSync(join(raiz, 'package.json'), 'utf8'))

  it('detecta comandos propios de una shell', () => {
    for (const orden of ['rm -rf dist', 'cp a b', 'export X=1', 'echo $HOME', 'vite && sed -i x']) {
      expect(orden, orden).toMatch(COMANDO_DE_SHELL)
    }
    for (const orden of ['vite build && node scripts/prerender.mjs', 'eslint .', 'vitest run --coverage']) {
      expect(orden, orden).not.toMatch(COMANDO_DE_SHELL)
    }
  })

  it.each(Object.entries(scripts))('%s solo usa herramientas multiplataforma', (_nombre, orden) => {
    expect(orden).not.toMatch(COMANDO_DE_SHELL)
  })
})

describe('saltos de línea', () => {
  it('Git normaliza los saltos de línea de todos los archivos de texto', () => {
    expect(readFileSync(join(raiz, '.gitattributes'), 'utf8')).toMatch(/^\* text=auto$/m)
  })
})
