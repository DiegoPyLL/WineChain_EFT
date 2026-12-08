import { readFileSync } from 'node:fs'

import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import Dapp from '../../src/paginas/Dapp.jsx'

const css = readFileSync(new URL('../../src/styles/main.css', import.meta.url), 'utf8')

const BASE = /(?:^|\n):root\s*\{([^}]*)\}/
const OSCURO_SISTEMA = /:root:not\(\[data-theme='light'\]\)\s*\{([^}]*)\}/
const OSCURO_ELEGIDO = /:root\[data-theme='dark'\]\s*\{([^}]*)\}/

const tokensDe = (bloque) =>
  Object.fromEntries([...bloque.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(([, nombre, valor]) => [nombre, valor.trim()]))

const base = tokensDe(css.match(BASE)[1])
const oscuroSistema = tokensDe(css.match(OSCURO_SISTEMA)[1])
const oscuroElegido = tokensDe(css.match(OSCURO_ELEGIDO)[1])
const oscuro = { ...base, ...oscuroSistema }

// Razón de contraste según WCAG 2.2, con la luminancia relativa de cada color.
const canal = (valor) => {
  const c = valor / 255
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}
const luminancia = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => canal(parseInt(hex.slice(i, i + 2), 16)))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contraste = (a, b) => {
  const [claro, oscuroLum] = [luminancia(a), luminancia(b)].sort((x, y) => y - x)
  return (claro + 0.05) / (oscuroLum + 0.05)
}

describe('contraste', () => {
  it('calcula 21:1 entre negro y blanco y 1:1 entre iguales', () => {
    expect(contraste('#000000', '#ffffff')).toBeCloseTo(21, 5)
    expect(contraste('#777777', '#777777')).toBe(1)
  })
})

const TOKENS = [
  'color-fondo',
  'color-superficie',
  'color-borde',
  'color-texto',
  'color-texto-secundario',
  'color-principal',
  'color-sobre-principal',
  'color-acento',
  'color-exito',
  'color-advertencia',
  'color-error',
]
const TEXTOS = [
  'color-texto',
  'color-texto-secundario',
  'color-principal',
  'color-acento',
  'color-exito',
  'color-advertencia',
  'color-error',
]
const TEMAS = [
  ['claro', base],
  ['oscuro', oscuro],
]

describe('tokens de color', () => {
  it.each(TEMAS)('en el tema %s son colores hexadecimales de seis cifras', (_tema, tokens) => {
    for (const nombre of TOKENS) {
      expect(tokens[nombre], nombre).toMatch(/^#[0-9a-f]{6}$/)
    }
  })

  it.each(TEMAS)('en el tema %s, cada color de texto supera 4,5:1 sobre el fondo y sobre la superficie (AA)', (_tema, tokens) => {
    for (const nombre of TEXTOS) {
      for (const fondo of ['color-fondo', 'color-superficie']) {
        expect(contraste(tokens[nombre], tokens[fondo]), `${nombre} sobre ${fondo}`).toBeGreaterThanOrEqual(4.5)
      }
    }
  })

  it.each(TEMAS)('en el tema %s, el texto de los botones supera 4,5:1 sobre el color principal', (_tema, tokens) => {
    expect(contraste(tokens['color-sobre-principal'], tokens['color-principal'])).toBeGreaterThanOrEqual(4.5)
  })

  it.each(TEMAS)('en el tema %s, el borde de los campos supera 3:1 sobre el fondo y la superficie (controles)', (_tema, tokens) => {
    expect(contraste(tokens['color-borde'], tokens['color-fondo'])).toBeGreaterThanOrEqual(3)
    expect(contraste(tokens['color-borde'], tokens['color-superficie'])).toBeGreaterThanOrEqual(3)
  })

  it('el tema oscuro es el mismo si lo elige el sistema o la persona', () => {
    expect(oscuroElegido).toEqual(oscuroSistema)
  })

  it('el tema oscuro redefine cada color del claro', () => {
    for (const nombre of Object.keys(base).filter((n) => n.startsWith('color-'))) {
      expect(oscuroSistema[nombre], nombre).toBeDefined()
      expect(oscuroSistema[nombre], nombre).not.toBe(base[nombre])
    }
  })

  it('declara color-scheme en cada tema, para controles y barras de desplazamiento', () => {
    expect(css.match(BASE)[1]).toContain('color-scheme: light')
    expect(css.match(OSCURO_SISTEMA)[1]).toContain('color-scheme: dark')
    expect(css.match(OSCURO_ELEGIDO)[1]).toContain('color-scheme: dark')
  })
})

describe('uso de los tokens', () => {
  const reglas = css.replace(new RegExp(BASE, 'g'), '').replace(OSCURO_SISTEMA, '').replace(OSCURO_ELEGIDO, '')

  it('ninguna regla escribe un color a mano: todo sale de un token', () => {
    expect(reglas).not.toMatch(/#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/)
  })

  it('toda variable que se usa está definida', () => {
    const usadas = [...reglas.matchAll(/var\(--([\w-]+)\)/g)].map(([, nombre]) => nombre)
    expect(usadas.length).toBeGreaterThan(0)
    for (const nombre of usadas) expect(base[nombre], nombre).toBeDefined()
  })

  it('el body fija su fondo y su color de texto', () => {
    expect(css).toMatch(/body\s*\{[^}]*background:\s*var\(--color-fondo\)/)
    expect(css).toMatch(/body\s*\{[^}]*color:\s*var\(--color-texto\)/)
  })
})

describe('accesibilidad y adaptación', () => {
  it('muestra el foco con un contorno visible', () => {
    expect(css).toMatch(/:focus-visible\s*\{[^}]*outline:\s*3px solid/)
  })

  it('muestra el salto al contenido al enfocarlo', () => {
    expect(css).toMatch(/\.salto:focus\s*\{[^}]*top:\s*1rem/)
  })

  it('evita el desbordamiento de las imágenes', () => {
    expect(css).toMatch(/img\s*\{[^}]*max-width:\s*100%/)
  })

  it('no deja que iOS cambie el tamaño del texto al girar', () => {
    expect(css).toContain('-webkit-text-size-adjust: 100%')
  })

  it('adapta la tipografía de los titulares con clamp', () => {
    expect(css).toMatch(/\.portada h1\s*\{[^}]*font-size:\s*clamp\(/)
  })
})

/** El cuerpo de la primera regla cuyo selector contiene `selector`. */
const reglaDe = (selector) => {
  const inicio = css.indexOf(`${selector} {`) >= 0 ? css.indexOf(`${selector} {`) : css.indexOf(`${selector},`)
  expect(inicio, selector).toBeGreaterThanOrEqual(0)
  return css.slice(css.indexOf('{', inicio) + 1, css.indexOf('}', inicio))
}

describe('objetivos táctiles y campos', () => {
  it('define el objetivo táctil en 44 px', () => {
    expect(css.match(BASE)[1]).toMatch(/--tactil:\s*44px;/)
  })

  it.each(['.boton', '.navegacion a', '.wc-campo__input', '.marca'])('%s mide al menos el objetivo táctil', (selector) => {
    expect(reglaDe(selector)).toMatch(/min-height:\s*var\(--tactil\)/)
  })

  it('los campos usan 16 px de letra, para que iOS no haga zoom', () => {
    expect(reglaDe('.wc-campo__input')).toMatch(/font-size:\s*16px/)
  })
})

describe('estados de los controles', () => {
  it.each([
    ['hover', /\.wc-boton:hover\s*\{/],
    ['activo', /\.wc-boton:active\s*\{/],
    ['deshabilitado', /\.wc-boton:disabled/],
    ['secundario', /\.wc-boton--secundario\s*\{/],
    ['hover del campo', /\.wc-campo__input:hover\s*\{/],
    ['campo deshabilitado', /\.wc-campo__input:disabled\s*\{/],
  ])('define el estado %s', (_estado, patron) => {
    expect(css).toMatch(patron)
  })

  it('marca el campo con error con un borde del color de error, no solo con color de texto', () => {
    expect(css).toMatch(/\.wc-campo__input\[aria-invalid='true'\]\s*\{[^}]*border:\s*2px solid var\(--color-error\)/)
  })

  it.each([
    ['ok', 'color-exito'],
    ['pendiente', 'color-advertencia'],
    ['error', 'color-error'],
  ])('pinta el resultado %s con su color de estado', (estado, token) => {
    expect(css).toMatch(new RegExp(`\\[data-estado='${estado}'\\]\\s*\\{[^}]*var\\(--${token}\\)`))
  })
})

describe('clases de la DApp', () => {
  const html = renderToStaticMarkup(createElement(Dapp))
  const enHtml = new Set([...html.matchAll(/class="([^"]+)"/g)].flatMap(([, clases]) => clases.split(' ')).filter((c) => c.startsWith('wc-')))
  const enCss = new Set([...css.matchAll(/\.(wc-[\w-]+)/g)].map(([, clase]) => clase))

  it('la página usa clases de la DApp', () => {
    expect(enHtml.size).toBeGreaterThan(10)
  })

  it.each([...enHtml])('.%s tiene estilo', (clase) => {
    expect(enCss.has(clase)).toBe(true)
  })

  it.each([...enCss])('.%s se usa en la página: no hay estilos muertos', (clase) => {
    expect(enHtml.has(clase)).toBe(true)
  })
})

describe('preferencias del sistema', () => {
  it('reduce el movimiento si la persona lo pide', () => {
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)\s*\{[^@]*transition-duration:\s*0\.01ms/)
  })

  it('en contraste alto (forced-colors) los controles conservan su borde con colores del sistema', () => {
    expect(css).toMatch(/@media \(forced-colors: active\)\s*\{[^@]*border:\s*2px solid ButtonText/)
  })

  it('las tablas se desplazan dentro de su contenedor y no desbordan la página', () => {
    expect(reglaDe('.tabla')).toMatch(/overflow-x:\s*auto/)
  })
})
