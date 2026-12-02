import { describe, expect, it } from 'vitest'

import { rutaDe } from '../../src/lib/ruta.js'

describe('rutaDe', () => {
  it.each([
    ['/', '/'],
    ['', '/'],
    ['/404', '/404'],
    ['/404.html', '/404'],
    ['/servicios/', '/servicios'],
    ['/servicios/web.html', '/servicios/web'],
    ['/index.html', '/index'],
  ])('%s → %s', (direccion, ruta) => {
    expect(rutaDe(direccion)).toBe(ruta)
  })
})
