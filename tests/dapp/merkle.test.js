import { StandardMerkleTree } from '@openzeppelin/merkle-tree'
import { describe, expect, it } from 'vitest'

import { arbolDe, pruebaDe, seriales } from '../../src/dapp/merkle.js'

// Los mismos valores que docs/development/despliegue-remix.md pega en Remix.
const RAIZ_DEMO = '0xe1c30023db3598b7e8a16fdabf8c72722845bb2fb39b0c7a0078f8ee5ccb9356'
const PRUEBA_00001 = [
  '0xe7cdad07a71cfe3e0af0fe7eca140825a5650a30902b0b1c649ecddf140c3d68',
  '0x7301d2a2363e5c2e4840873e11684bb8aa0547c7b8238f3b3aa027faced771fc',
]

describe('seriales', () => {
  it('arma el código, un guion y un correlativo de cinco dígitos', () => {
    expect(seriales('GR2023A', 4)).toEqual(['GR2023A-00001', 'GR2023A-00002', 'GR2023A-00003', 'GR2023A-00004'])
  })

  it('llega a 50.000 botellas sin cambiar el ancho', () => {
    const lista = seriales('X-1', 50_000)
    expect(lista).toHaveLength(50_000)
    expect(lista.at(-1)).toBe('X-1-50000')
  })

  it('con una botella hay un serial', () => {
    expect(seriales('ABC', 1)).toEqual(['ABC-00001'])
  })
})

describe('arbolDe', () => {
  it('da la raíz de la demo', () => {
    expect(arbolDe('GR2023A', 4).root).toBe(RAIZ_DEMO)
  })

  it('arma el árbol una vez por lote y lo reutiliza', () => {
    expect(arbolDe('GR2023A', 4)).toBe(arbolDe('GR2023A', 4))
    expect(arbolDe('GR2023A', 5)).not.toBe(arbolDe('GR2023A', 4))
  })

  it('cada serial del lote se verifica contra la raíz', () => {
    const arbol = arbolDe('CS2024B', 7)
    for (const serial of seriales('CS2024B', 7)) {
      expect(StandardMerkleTree.verify(arbol.root, ['string'], [serial], arbol.getProof([serial]))).toBe(true)
    }
  })
})

describe('pruebaDe', () => {
  it('da la prueba de la demo para GR2023A-00001', () => {
    expect(pruebaDe('GR2023A', 4, 'GR2023A-00001')).toEqual(PRUEBA_00001)
  })

  it('da la prueba de la última botella', () => {
    const prueba = pruebaDe('GR2023A', 4, 'GR2023A-00004')
    expect(StandardMerkleTree.verify(RAIZ_DEMO, ['string'], ['GR2023A-00004'], prueba)).toBe(true)
  })

  it.each([
    ['un número mayor que las botellas', 'GR2023A-00005'],
    ['el número cero', 'GR2023A-00000'],
    ['otro lote', 'GR2023B-00001'],
    ['un código que empieza igual', 'GR2023-00001'],
    ['un código más largo con el mismo comienzo', 'GR2023A-X-00001'],
  ])('da una prueba vacía con %s: así lo rechaza el contrato', (_caso, serial) => {
    expect(pruebaDe('GR2023A', 4, serial)).toEqual([])
  })
})
