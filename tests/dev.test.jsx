// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'

import { renderApp } from '../src/dev.jsx'

const abrir = (direccion) => {
  document.body.innerHTML = '<div id="root"></div>'
  window.history.pushState({}, '', direccion)
}

describe('renderApp', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
  })

  it('pinta la portada en /', () => {
    abrir('/')
    renderApp()
    expect(document.querySelectorAll('h1')).toHaveLength(1)
    expect(document.querySelector('h1').textContent).not.toBe('Página no encontrada')
  })

  it.each(['/no-existe', '/no-existe/', '/no-existe.html'])('pinta la 404 en %s', (direccion) => {
    abrir(direccion)
    renderApp()
    expect(document.querySelector('h1').textContent).toBe('Página no encontrada')
  })

  it('pinta la 404 en su propia ruta', () => {
    abrir('/404.html')
    renderApp()
    expect(document.querySelector('h1').textContent).toBe('Página no encontrada')
  })

  it('pinta de forma síncrona, para que lo que dependa del DOM lo encuentre', () => {
    abrir('/')
    renderApp()
    expect(document.querySelector('main#contenido')).not.toBeNull()
  })
})
