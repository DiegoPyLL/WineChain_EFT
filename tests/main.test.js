// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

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

  it('no inicializa la DApp cuando no existe [data-dapp] en el DOM', async () => {
    vi.stubEnv('DEV', false)
    const { montarDappSiExiste } = await import('../src/main.js')
    expect(montarDappSiExiste()).toBeNull()
  })

  it('inicializa la DApp cuando existe [data-dapp] en el DOM', async () => {
    vi.stubEnv('DEV', false)
    document.body.innerHTML = `
      <main data-dapp="winechain" data-red="sepolia">
        <div data-estado-wallet="espectador"><span data-wallet-modo></span></div>
      </main>
    `
    const { montarDappSiExiste } = await import('../src/main.js')
    const instancia = montarDappSiExiste()

    expect(instancia).not.toBeNull()
    expect(document.querySelector('[data-wallet-modo]')?.textContent).toContain('espectador')
    instancia?.destruir()
  })
})