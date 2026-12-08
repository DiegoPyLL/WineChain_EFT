import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { CAMPOS, DIRECCION_REGEX, LIMITES, normalizarTexto, validarFormulario } from '../../src/lib/campos.js'

const DIRECCION = '0xAb8483F64d9C6d1EcF9b849Ae677dD3315835cb2'

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-08T15:00:00Z'))
})

afterEach(() => {
  vi.useRealTimers()
})

describe('normalizarTexto', () => {
  it.each([
    [undefined, ''],
    [null, ''],
    ['  GR2023A \n', 'GR2023A'],
    [42, '42'],
    ['Carménère', 'Carménère'],
  ])('%j queda como %j', (entrada, salida) => {
    expect(normalizarTexto(entrada)).toBe(salida)
  })
})

describe('DIRECCION_REGEX', () => {
  it.each([DIRECCION, DIRECCION.toLowerCase(), `0x${'F'.repeat(40)}`])('acepta %s', (direccion) => {
    expect(DIRECCION_REGEX.test(direccion)).toBe(true)
  })

  it.each([
    DIRECCION.slice(0, -1),
    `${DIRECCION}0`,
    DIRECCION.replace('0x', '0X'),
    DIRECCION.replace('b', 'g'),
    ` ${DIRECCION}`,
    `${DIRECCION}<script>`,
  ])('rechaza %s', (direccion) => {
    expect(DIRECCION_REGEX.test(direccion)).toBe(false)
  })
})

/** [entrada, valor que llega al contrato] para los válidos; solo entrada para los inválidos. */
const TABLA = {
  idLote: {
    validos: [
      ['1', 1n],
      [' 42 ', 42n],
      ['999999999', 999_999_999n],
    ],
    invalidos: ['0', '01', '-1', '1.5', '1e3', '1000000000', 'uno', '١'],
  },
  cuenta: {
    validos: [[DIRECCION, DIRECCION]],
    invalidos: ['0x123', `${DIRECCION}00`, 'vina.eth', '0x<script>alert(1)</script>000000000000000'],
  },
  rol: {
    validos: [
      ['1', 1],
      ['5', 5],
      ['0', 0],
    ],
    invalidos: ['6', '-1', 'Viña', '1 '.repeat(2)],
  },
  codigo: {
    validos: [
      ['GR2023A', 'GR2023A'],
      ['gr2023a', 'GR2023A'],
      ['ABC', 'ABC'],
      ['A'.repeat(20), 'A'.repeat(20)],
      ['---', '---'],
    ],
    invalidos: ['AB', 'A'.repeat(21), 'GR 2023', 'GR_2023', 'AÑO2023', 'GR2023<', 'GR"2023'],
  },
  cepa: {
    validos: [
      ['Cabernet Sauvignon', 'Cabernet Sauvignon'],
      ['Carménère', 'Carménère'],
      ['A', 'A'],
      ["País d'Itata", "País d'Itata"],
      ['a'.repeat(40), 'a'.repeat(40)],
      ['é'.repeat(20), 'é'.repeat(20)],
    ],
    invalidos: ['a'.repeat(41), 'é'.repeat(21), ' -Syrah'.trim(), '<b>Syrah</b>', 'Syrah & Co', 'Syrah"', '🍷 Syrah'],
  },
  botellas: {
    validos: [
      ['1', 1],
      ['4', 4],
      ['50000', 50_000],
    ],
    invalidos: ['0', '50001', '99999', '100000', '-4', '4.0', '04', 'cuatro'],
  },
  embotellado: {
    validos: [
      ['2025-03-15', 1_741_996_800],
      ['1970-01-02', 86_400],
      ['2026-12-08', 1_796_688_000],
      ['2024-02-29', 1_709_164_800],
    ],
    invalidos: ['1970-01-01', '2026-12-09', '2025-02-29', '2025-13-01', '2025-04-31', '0050-01-01', '15-03-2025', '2025/03/15', '2025-3-15'],
  },
  certificado: {
    validos: [
      ['Lote: 100 Cabernet 2023', 'Lote: 100 Cabernet 2023'],
      ['abcde', 'abcde'],
      ['x'.repeat(512), 'x'.repeat(512)],
      ['<b>"Origen" & DO</b>', '<b>"Origen" & DO</b>'],
    ],
    invalidos: ['abcd', 'x'.repeat(513), 'Lote\u0000100', 'Lote\u0007100', 'Lote\uD800'],
  },
  precio: {
    validos: [
      ['1', 10n ** 18n],
      ['0,001', 10n ** 15n],
      ['0.001', 10n ** 15n],
      ['0.000000000000000001', 1n],
      ['999999999', 999_999_999n * 10n ** 18n],
    ],
    invalidos: ['0', '0,0', '-1', '1.', '.5', '1,5,0', '0.0000000000000000001', '1000000000', '1e18', '01'],
  },
  temperatura: {
    validos: [
      ['14,5', 145],
      ['14.5', 145],
      ['12', 120],
      ['-30', -300],
      ['60', 600],
      ['-0', 0],
      ['-12,3', -123],
    ],
    invalidos: ['60,1', '-30,1', '14,55', '100', '14°', '+14', '014', 'catorce', '1e1'],
  },
  serial: {
    validos: [
      ['GR2023A-00001', 'GR2023A-00001'],
      ['gr2023a-00004', 'GR2023A-00004'],
      ['ABC-99999', 'ABC-99999'],
      [`${'A'.repeat(20)}-00001`, `${'A'.repeat(20)}-00001`],
    ],
    invalidos: ['GR2023A-1', 'GR2023A-000001', 'GR2023A00001', 'AB-00001', `${'A'.repeat(21)}-00001`, 'GR2023A:00001', 'GR2023A-0000١'],
  },
}
TABLA.transportista = TABLA.cuenta
TABLA.aduana = TABLA.cuenta
TABLA.distribuidor = TABLA.cuenta

describe('CAMPOS', () => {
  it('cada campo tiene su tabla de pruebas', () => {
    expect(Object.keys(TABLA).sort()).toEqual(Object.keys(CAMPOS).sort())
  })

  describe.each(Object.entries(TABLA))('%s', (nombre, { validos, invalidos }) => {
    const campo = CAMPOS[nombre]

    it.each(validos)('acepta %j y entrega %s', (entrada, valor) => {
      expect(campo.validar(entrada)).toEqual({ valido: true, valor, error: '' })
    })

    it.each(invalidos)('rechaza %j con el mensaje de su regla', (entrada) => {
      expect(campo.validar(entrada)).toEqual({ valido: false, valor: null, error: expect.any(String) })
      expect(campo.validar(entrada).error).not.toContain('Completa')
    })

    it.each(['', '   ', undefined, null])('pide completarlo si llega %j', (entrada) => {
      expect(campo.validar(entrada).error).toBe(`Completa «${campo.etiqueta}».`)
    })

    it('rechaza un texto larguísimo', () => {
      expect(campo.validar('9'.repeat(100_000)).valido).toBe(false)
    })

    it('declara lo que necesita el HTML: etiqueta, tipo, largo y descripción para agentes', () => {
      expect(campo.etiqueta.length).toBeGreaterThan(0)
      expect(['text', 'date', 'select']).toContain(campo.type)
      expect(campo.maxlength).toBeGreaterThan(0)
      expect(campo.descripcion.length).toBeGreaterThan(20)
    })
  })
})

describe('el campo rol', () => {
  it('ofrece los cinco roles y la baja, con la viña primero y la baja al final', () => {
    expect(CAMPOS.rol.opciones.map(({ valor }) => valor)).toEqual(['1', '2', '3', '4', '5', '0'])
    expect(CAMPOS.rol.opciones.at(-1).texto).toBe('Sin rol (dar de baja)')
    expect(CAMPOS.rol.opciones[0].texto).toBe('Viña')
  })
})

describe('LIMITES', () => {
  it('son los del contrato', () => {
    expect(LIMITES.BOTELLAS_MAX).toBe(50_000)
    expect(LIMITES.CEPA_BYTES).toBe(40)
  })
})

describe('validarFormulario', () => {
  it('devuelve los valores convertidos cuando todo es válido', () => {
    expect(validarFormulario({ idLote: '7', temperatura: '13,5' }, ['idLote', 'temperatura'])).toEqual({
      valores: { idLote: 7n, temperatura: 135 },
      errores: {},
      primerError: null,
    })
  })

  it('marca el primer campo con error en el orden pedido', () => {
    const resultado = validarFormulario({ idLote: 'x', serial: 'y' }, ['serial', 'idLote'])
    expect(resultado.primerError).toBe('serial')
    expect(Object.keys(resultado.errores)).toEqual(['serial', 'idLote'])
    expect(resultado.valores).toEqual({})
  })

  it('valida solo los campos pedidos e ignora los que sobran', () => {
    expect(validarFormulario({ idLote: '1', intruso: '<script>' }, ['idLote']).valores).toEqual({ idLote: 1n })
  })
})
