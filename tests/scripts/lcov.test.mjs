import { describe, expect, it } from 'vitest'

import { faltantes, resumenLcov, revisarCobertura } from '../../scripts/lcov.mjs'

const VACIO = { LF: 0, LH: 0, BRF: 0, BRH: 0, FNF: 0, FNH: 0 }

/** Un reporte como el de `hardhat test --coverage`: solo líneas. */
const HARDHAT = ['TN:', 'SF:contracts/WineChain.sol', 'DA:111,1', 'DA:112,1', 'LH:2', 'LF:2', 'end_of_record', ''].join('\n')

describe('resumenLcov', () => {
  it('lee el archivo y sus contadores de un reporte de Hardhat', () => {
    expect(resumenLcov(HARDHAT)).toEqual([{ ...VACIO, archivo: 'contracts/WineChain.sol', LF: 2, LH: 2 }])
  })

  it('lee líneas, ramas y funciones de varios archivos, cada uno con lo suyo', () => {
    const texto = [
      'SF:a.sol',
      'FNF:3',
      'FNH:2',
      'BRF:4',
      'BRH:4',
      'LF:10',
      'LH:9',
      'end_of_record',
      'SF:b.sol',
      'LF:1',
      'LH:1',
      'end_of_record',
    ].join('\n')
    expect(resumenLcov(texto)).toEqual([
      { archivo: 'a.sol', LF: 10, LH: 9, BRF: 4, BRH: 4, FNF: 3, FNH: 2 },
      { ...VACIO, archivo: 'b.sol', LF: 1, LH: 1 },
    ])
  })

  it('acepta saltos de línea de Windows', () => {
    expect(resumenLcov(HARDHAT.replaceAll('\n', '\r\n'))).toEqual(resumenLcov(HARDHAT))
  })

  it('devuelve una lista vacía con un texto vacío', () => {
    expect(resumenLcov('')).toEqual([])
  })

  it('ignora los contadores que aparecen antes del primer archivo', () => {
    expect(resumenLcov('LF:5\nLH:0\nSF:a.sol\nLF:1\nLH:1')).toEqual([{ ...VACIO, archivo: 'a.sol', LF: 1, LH: 1 }])
  })

  it('cierra cada registro en end_of_record: un contador suelto no se suma al archivo anterior', () => {
    expect(resumenLcov('SF:a.sol\nLF:10\nLH:5\nend_of_record\nLF:1\nLH:1')).toEqual([
      { ...VACIO, archivo: 'a.sol', LF: 10, LH: 5 },
    ])
  })

  it('ignora las claves desconocidas o en minúsculas', () => {
    const texto = ['SF:a.sol', 'TN:', 'DA:1,1', 'XX:4', 'lf:2', 'BRDA:1,0,0,1', 'LF:3', 'LH:3'].join('\n')
    expect(resumenLcov(texto)).toEqual([{ ...VACIO, archivo: 'a.sol', LF: 3, LH: 3 }])
  })

  const valoresInvalidos = ['-1', 'diez', ' 3', '3.5', '', '1234567890', '9'.repeat(10_000)]
  for (const valor of valoresInvalidos) {
    it(`deja en NaN un contador con el valor «${valor.slice(0, 12)}»`, () => {
      expect(resumenLcov(`SF:a.sol\nLF:${valor}`)[0].LF).toBeNaN()
    })
  }

  it('acepta el contador más grande permitido, de 9 dígitos', () => {
    expect(resumenLcov('SF:a.sol\nLF:999999999')[0].LF).toBe(999_999_999)
  })

  it('conserva tal cual las rutas con caracteres especiales, Unicode o de Windows', () => {
    for (const ruta of ['contratos/ñandú <&"\'>.sol', 'C:\\proyecto\\contracts\\WineChain.sol', 'vino-🍷.sol']) {
      expect(resumenLcov(`SF:${ruta}\nLF:1\nLH:1`)[0].archivo).toBe(ruta)
    }
  })

  it('acepta la ruta más larga permitida y deja en null una más larga', () => {
    expect(resumenLcov(`SF:${'a'.repeat(1024)}`)[0].archivo).toBe('a'.repeat(1024))
    expect(resumenLcov(`SF:${'a'.repeat(1025)}`)[0].archivo).toBeNull()
  })

  it('deja en null una ruta vacía o larguísima, sin leerla', () => {
    expect(resumenLcov('SF:\nLF:1')[0].archivo).toBeNull()
    expect(resumenLcov(`SF:${'a'.repeat(100_000)}\nLF:1`)[0].archivo).toBeNull()
  })
})

describe('faltantes', () => {
  it('no informa nada si todo llega al 100 %', () => {
    expect(faltantes(resumenLcov(HARDHAT))).toEqual([])
  })

  it('informa cada métrica incompleta con su archivo y su cuenta', () => {
    const resumen = [
      { archivo: 'a.sol', LF: 10, LH: 9, BRF: 4, BRH: 3, FNF: 2, FNH: 1 },
      { ...VACIO, archivo: 'b.sol', LF: 1, LH: 1 },
    ]
    expect(faltantes(resumen)).toEqual(['a.sol: líneas 9/10', 'a.sol: ramas 3/4', 'a.sol: funciones 1/2'])
  })

  it('un archivo sin nada que medir no falta', () => {
    expect(faltantes([{ ...VACIO, archivo: 'vacio.sol' }])).toEqual([])
  })

  it('un reporte sin archivos falla, para que no pase por no haber medido nada', () => {
    expect(faltantes([])).toEqual(['el reporte no tiene archivos'])
  })

  it('un contador ilegible falla en vez de contar como cero', () => {
    expect(faltantes(resumenLcov('SF:a.sol\nLF:diez\nLH:0'))).toEqual(['a.sol: líneas 0/NaN'])
  })

  it('una ruta inválida no le presta sus contadores al archivo anterior y también falla', () => {
    const texto = ['SF:a.sol', 'LF:10', 'LH:5', 'end_of_record', `SF:${'a'.repeat(1100)}`, 'LF:1', 'LH:1', 'end_of_record'].join(
      '\n',
    )
    expect(faltantes(resumenLcov(texto))).toEqual(['a.sol: líneas 5/10', 'un registro no tiene una ruta válida'])
  })
})

describe('revisarCobertura', () => {
  it('termina con código 0 y sin mensajes si todo llega al 100 %', () => {
    expect(revisarCobertura(HARDHAT)).toEqual({ codigo: 0, mensajes: [] })
  })

  it('termina con código 1 y un mensaje por cada falta', () => {
    expect(revisarCobertura('SF:a.sol\nLF:10\nLH:9\nend_of_record')).toEqual({
      codigo: 1,
      mensajes: ['cobertura del contrato: a.sol: líneas 9/10'],
    })
  })

  it('termina con código 1 si el reporte está vacío', () => {
    expect(revisarCobertura('')).toEqual({ codigo: 1, mensajes: ['cobertura del contrato: el reporte no tiene archivos'] })
  })
})
