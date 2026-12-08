import { describe, expect, it } from 'vitest'

import { REDES } from '../../src/dapp/redes.js'
import { CABECERAS } from '../../src/lib/seguridad.js'

const politica = Object.fromEntries(
  CABECERAS['Content-Security-Policy'].split('; ').map((directiva) => {
    const [nombre, ...valores] = directiva.split(' ')
    return [nombre, valores]
  }),
)

describe('CABECERAS', () => {
  it.each([
    'Content-Security-Policy',
    'Strict-Transport-Security',
    'X-Content-Type-Options',
    'Referrer-Policy',
    'Permissions-Policy',
    'Cross-Origin-Opener-Policy',
  ])('declara %s con valor', (nombre) => {
    expect(CABECERAS[nombre].trim()).not.toBe('')
  })

  it('obliga a HTTPS por al menos un año', () => {
    const [, segundos] = CABECERAS['Strict-Transport-Security'].match(/max-age=(\d+)/)
    expect(Number(segundos)).toBeGreaterThanOrEqual(31536000)
  })

  it('impide que el navegador adivine el tipo de contenido', () => {
    expect(CABECERAS['X-Content-Type-Options']).toBe('nosniff')
  })

  it('no filtra la ruta completa a otros orígenes', () => {
    expect(CABECERAS['Referrer-Policy']).toBe('strict-origin-when-cross-origin')
  })

  it.each(['camera', 'microphone', 'geolocation', 'payment', 'usb'])('desactiva %s por defecto', (permiso) => {
    expect(CABECERAS['Permissions-Policy']).toContain(`${permiso}=()`)
  })

  it('aísla la ventana de otros orígenes', () => {
    expect(CABECERAS['Cross-Origin-Opener-Policy']).toBe('same-origin')
  })
})

describe('Content-Security-Policy', () => {
  it('parte de bloquear todo lo que no sea del propio origen', () => {
    expect(politica['default-src']).toEqual(["'self'"])
  })

  it('no permite scripts en línea ni eval', () => {
    expect(politica['script-src']).toEqual(["'self'"])
  })

  it('no permite plugins, base ajena ni que otros la incrusten', () => {
    expect(politica['object-src']).toEqual(["'none'"])
    expect(politica['base-uri']).toEqual(["'self'"])
    expect(politica['frame-ancestors']).toEqual(["'none'"])
  })

  it('solo envía formularios al propio origen', () => {
    expect(politica['form-action']).toEqual(["'self'"])
  })

  it('permite el CSS incrustado por el prerender', () => {
    expect(politica['style-src']).toContain("'unsafe-inline'")
  })

  it('no usa comodines en ninguna directiva', () => {
    expect(CABECERAS['Content-Security-Policy']).not.toMatch(/(^|[ ])\*(?=[ ;]|$)/)
  })
})

describe('connect-src', () => {
  it('solo permite el propio origen y el RPC con que la DApp lee Sepolia', () => {
    expect(politica['connect-src']).toEqual(["'self'", REDES.sepolia.rpcUrl])
  })
})
