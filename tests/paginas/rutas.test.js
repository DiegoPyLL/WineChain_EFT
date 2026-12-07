import { describe, expect, it } from 'vitest'

import { PAGINAS } from '../../src/lib/meta.js'
import Inicio from '../../src/paginas/Inicio.jsx'
import Dapp from '../../src/paginas/Dapp.jsx'
import NoEncontrada from '../../src/paginas/NoEncontrada.jsx'
import { COMPONENTES } from '../../src/paginas/rutas.js'

describe('COMPONENTES', () => {
  it('tiene un componente por cada ruta de PAGINAS y ninguno de más', () => {
    expect(Object.keys(COMPONENTES).sort()).toEqual(Object.keys(PAGINAS).sort())
  })

  it('asocia cada ruta con un componente', () => {
    for (const componente of Object.values(COMPONENTES)) expect(componente).toBeTypeOf('function')
  })

  it('asocia la portada, la dapp y la 404 con sus páginas', () => {
    expect(COMPONENTES['/']).toBe(Inicio)
    expect(COMPONENTES['/dapp']).toBe(Dapp)
    expect(COMPONENTES['/404']).toBe(NoEncontrada)
  })
})