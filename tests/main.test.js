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
})
