// @vitest-environment jsdom
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import Dapp from '../src/paginas/Dapp.jsx'

describe('main', () => {
  beforeEach(() => {
    vi.resetModules()
    document.body.innerHTML = '<div id="root"></div>'
    window.history.pushState({}, '', '/')
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('en desarrollo pinta la página en el navegador', async () => {
    await import('../src/main.js')
    expect(document.querySelector('#root h1')).not.toBeNull()
  })

  it('en producción no toca el DOM: el HTML ya viene prerenderizado', async () => {
    vi.stubEnv('DEV', false)
    await import('../src/main.js')
    expect(document.getElementById('root').innerHTML).toBe('')
  })

  it('sin [data-dapp] no monta la DApp', async () => {
    vi.stubEnv('DEV', false)
    const { montarDappSiExiste } = await import('../src/main.js')
    expect(await montarDappSiExiste()).toBeNull()
  })

  it('con [data-dapp] carga la DApp y la monta en modo espectador', async () => {
    vi.stubEnv('DEV', false)
    document.body.innerHTML = renderToStaticMarkup(createElement(Dapp))
    const { montarDappSiExiste } = await import('../src/main.js')

    expect(await montarDappSiExiste()).toEqual({ red: 'sepolia', contrato: '0x3f98B931C6833fA4861D6093C45003CB05acAAbF' })
    expect(document.querySelector('[data-estado-wallet]').dataset.estadoWallet).toBe('espectador')
  })
})
