import { describe, expect, it } from 'vitest'

import { render } from '../src/entry-server.jsx'
import { PAGINAS } from '../src/lib/meta.js'

describe('render', () => {
  it.each(Object.keys(PAGINAS))('pinta la ruta %s con su h1', (ruta) => {
    expect(render(ruta)).toMatch(/<h1>[^<]+<\/h1>/)
  })

  it('falla con una ruta que no tiene componente', () => {
    expect(() => render('/no-existe')).toThrow('Ruta sin componente: /no-existe')
  })
})
