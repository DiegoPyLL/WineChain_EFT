import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { SECCIONES } from '../../src/components/Pagina.jsx'
import Inicio, {
  ACUERDO,
  CIFRAS,
  COMPARACION,
  FALLAS,
  NODOS,
  NORMATIVA,
  PASOS,
  SEGURIDAD,
} from '../../src/paginas/Inicio.jsx'
import NoEncontrada from '../../src/paginas/NoEncontrada.jsx'

describe.each([
  ['Inicio', Inicio],
  ['NoEncontrada', NoEncontrada],
])('%s', (_nombre, Pagina) => {
  const html = renderToStaticMarkup(<Pagina />)

  it('tiene un único h1, el de su portada', () => {
    expect(html.match(/<h1[ >]/g)).toHaveLength(1)
    expect(html).toMatch(/<section class="portada"><h1>[^<]+<\/h1>/)
  })

  it('va dentro del marco de la página: salto, main y pie', () => {
    expect(html).toContain('href="#contenido"')
    expect(html).toContain('<main id="contenido">')
    expect(html).toContain('<footer class="pie">')
  })

  it('lleva a la DApp desde la portada', () => {
    expect(html).toMatch(/<section class="portada">.*<a class="boton[^"]*" href="\/dapp">/)
  })

  it('no salta niveles de título', () => {
    const niveles = [...html.matchAll(/<h([1-6])[ >]/g)].map(([, n]) => Number(n))
    for (let i = 1; i < niveles.length; i++) {
      expect(niveles[i] - niveles[i - 1], `h${niveles[i - 1]} → h${niveles[i]}`).toBeLessThanOrEqual(1)
    }
  })
})

describe('Inicio', () => {
  const html = renderToStaticMarkup(<Inicio />)

  it('dice qué es en el h1 y llama a abrir la DApp', () => {
    expect(html).toContain('<h1>Lo que sale de la viña es lo que llega a la mesa</h1>')
    expect(html).toContain('<a class="boton" href="/dapp">Abrir la DApp</a>')
    expect(html).toContain('<a class="boton boton--secundario" href="#acuerdo">Ver cómo funciona</a>')
  })

  it.each(SECCIONES.map(({ id }) => id))('tiene la sección #%s, nombrada por su h2', (id) => {
    expect(html).toMatch(new RegExp(`<section class="seccion" id="${id}" aria-labelledby="titulo-${id}">`))
    expect(html).toMatch(new RegExp(`<h2 id="titulo-${id}">[^<]+</h2>`))
  })

  it('presenta las secciones en el orden de la navegación', () => {
    const orden = [...html.matchAll(/<section class="seccion" id="([a-z]+)"/g)].map(([, id]) => id)
    expect(orden).toEqual(SECCIONES.map(({ id }) => id))
  })

  it('#problema muestra las cifras del caso, con la temperatura en el color frío', () => {
    expect(CIFRAS.map(({ valor }) => valor)).toEqual(['USD 2,5 M', '60 %', '12–16 °C'])
    expect(html.match(/<li class="cifra">/g)).toHaveLength(2)
    expect(html).toContain('<li class="cifra cifra--frio"><strong>12–16 °C</strong>')
  })

  it('#problema explica las dos fallas: la cadena de frío y la clonación', () => {
    expect(FALLAS).toHaveLength(2)
    expect(html).toContain('Una cadena de frío que nadie puede auditar')
    expect(html).toContain('Botellas clonadas con la marca')
  })

  it('#recorrido presenta los nodos, la comparación con una base central y la elección CP', () => {
    expect(NODOS.map(({ nombre }) => nombre)).toEqual(['Viña', 'Transportista', 'Aduana', 'Distribuidor', 'Oráculo'])
    expect(html.match(/<tr><th scope="row">/g)).toHaveLength(COMPARACION.length)
    expect(html).toContain('<caption>Base de datos central frente a un registro compartido</caption>')
    expect(html).toContain('elegimos consistencia (CP)')
  })

  it('#acuerdo cubre los cinco elementos que pide la pauta', () => {
    expect(ACUERDO.map(({ titulo }) => titulo)).toEqual([
      'Participantes',
      'Términos y condiciones',
      'Funciones',
      'Estado',
      'Firma digital para iniciar',
    ])
  })

  it('#acuerdo describe el recorrido del lote en pasos ordenados', () => {
    expect(html.match(/<ol class="pasos">(.*?)<\/ol>/)[1].match(/<li>/g)).toHaveLength(PASOS.length)
  })

  it('#seguridad explica SHA-256, ECDSA, Merkle y doble gasto', () => {
    expect(SEGURIDAD.map(({ titulo }) => titulo.split(':')[0])).toEqual([
      'SHA-256',
      'Firmas ECDSA',
      'Árbol de Merkle',
      'Doble gasto',
    ])
  })

  it('#seguridad cita las leyes 21.719 y 21.663 con sus fechas vigentes', () => {
    expect(NORMATIVA.map(({ titulo }) => titulo.split(':')[0])).toEqual(['Ley 21.719', 'Ley 21.663'])
    expect(html).toContain('15 de octubre de 2027')
    expect(html).toContain('8 de abril de 2024')
  })
})

describe('NoEncontrada', () => {
  const html = renderToStaticMarkup(<NoEncontrada />)

  it('dice que la página no existe y lleva de vuelta al inicio', () => {
    expect(html).toContain('<h1>Página no encontrada</h1>')
    expect(html).toContain('<a class="boton" href="/">Volver al inicio</a>')
  })

  it('ofrece abrir la DApp como segunda salida', () => {
    expect(html).toContain('<a class="boton boton--secundario" href="/dapp">Abrir la DApp</a>')
  })
})
