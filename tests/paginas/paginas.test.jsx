import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import Inicio from '../../src/paginas/Inicio.jsx'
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
})

describe('NoEncontrada', () => {
  it('dice que la página no existe y lleva de vuelta al inicio', () => {
    const html = renderToStaticMarkup(<NoEncontrada />)
    expect(html).toContain('<h1>Página no encontrada</h1>')
    expect(html).toContain('<a href="/">Volver al inicio</a>')
  })
})
