import { ZeroAddress } from 'ethers'
import { describe, expect, it } from 'vitest'

import { INTERFAZ } from '../../src/dapp/contrato.js'
import { REDES } from '../../src/dapp/redes.js'
import {
  describirEvento,
  direccionCorta,
  enlaceExplorador,
  fichaDelLote,
  formatearCantidad,
  formatearEth,
  formatearFecha,
  formatearMomento,
  formatearTemperatura,
  textoWallet,
  traducirError,
} from '../../src/dapp/vista.js'

const VINA = '0xAb8483F64d9C6d1EcF9b849Ae677dD3315835cb2'
const TRANSPORTISTA = '0x4B20993Bc481177ec7E8f571ceCaE8A9e22C02db'
const ADUANA = '0x78731D3Ca6b7E34aC0F824c42a7cC18A495cabaB'
const DISTRIBUIDOR = '0x617F2E2fD72FD9D5503197092aC168c91465E7f2'
const HASH = `0x${'ab'.repeat(32)}`
const RAIZ = `0x${'cd'.repeat(32)}`

describe('formatos', () => {
  it('acorta una dirección a su comienzo y su final', () => {
    expect(direccionCorta(VINA)).toBe('0xAb84…5cb2')
  })

  it('enlaza al explorador de la red', () => {
    expect(enlaceExplorador(REDES.sepolia, 'tx', '0x12')).toBe('https://sepolia.etherscan.io/tx/0x12')
    expect(enlaceExplorador(REDES.sepolia, 'address', VINA)).toBe(`https://sepolia.etherscan.io/address/${VINA}`)
  })

  it('no enlaza en una red sin explorador', () => {
    expect(enlaceExplorador(REDES.local, 'tx', '0x12')).toBe('')
  })

  it.each([
    [145, '14,5 °C'],
    [120n, '12,0 °C'],
    [-15n, '-1,5 °C'],
    [0, '0,0 °C'],
  ])('%s décimas son %s', (decimas, texto) => {
    expect(formatearTemperatura(decimas)).toBe(texto)
  })

  it('separa los miles como en Chile', () => {
    expect(formatearCantidad(50_000n)).toBe('50.000')
  })

  it.each([
    [10n ** 15n, '0,001 ETH'],
    [10n ** 18n, '1 ETH'],
    [0n, '0 ETH'],
    [1_500_000_000_000_000_000n, '1,5 ETH'],
  ])('%s wei son %s', (wei, texto) => {
    expect(formatearEth(wei)).toBe(texto)
  })

  it('muestra la fecha de embotellado en UTC, sin correrla un día', () => {
    expect(formatearFecha(1_741_996_800n)).toBe('15 de marzo de 2025')
  })

  it('muestra un plazo con fecha y hora en la zona pedida', () => {
    expect(formatearMomento(1_741_996_800n, 'UTC')).toBe(
      new Intl.DateTimeFormat('es-CL', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }).format(
        new Date(Date.UTC(2025, 2, 15)),
      ),
    )
    expect(formatearMomento(1_741_996_800n, 'UTC')).toContain('2025')
  })
})

describe('traducirError', () => {
  /** El error como llega al enviar una transacción: solo los bytes del error del contrato. */
  const alEnviar = (nombre, args = []) => ({ code: 'CALL_EXCEPTION', data: INTERFAZ.encodeErrorResult(nombre, args) })

  it.each([
    ['SoloConsorcio', [], 'Solo la wallet del consorcio, la que desplegó el contrato, registra participantes.'],
    ['DireccionVacia', [], 'La dirección no puede ser la dirección cero.'],
    ['RolIncorrecto', [TRANSPORTISTA, 3], 'La wallet 0x4B20…02db no tiene el rol Aduana: el consorcio debe registrarla con ese rol.'],
    ['CodigoInvalido', [], 'El código lleva de 3 a 20 caracteres: letras sin tilde, números o guion.'],
    ['CodigoUsado', [], 'Ya existe un lote con ese código: usa otro.'],
    ['CepaInvalida', [], 'La cepa debe tener de 1 a 40 bytes.'],
    ['BotellasInvalidas', [], 'Un lote tiene de 1 a 50.000 botellas.'],
    ['FechaInvalida', [], 'La fecha de embotellado no puede ser futura.'],
    ['HashVacio', [], 'Faltan el hash del certificado o la raíz de Merkle.'],
    ['PrecioInvalido', [], 'El precio debe ser mayor que cero.'],
    ['LoteInexistente', [], 'No existe un lote con ese número.'],
    ['EstadoIncorrecto', [2], 'Esa acción no corresponde a la fase del lote: está «Entregado».'],
    ['PlazoVencido', [], 'Venció el plazo de esta fase: usa «Reclamar un plazo vencido».'],
    ['PlazoVigente', [], 'El plazo todavía no vence.'],
    ['NoTeCorresponde', [], 'Tu wallet no ocupa en la cadena del lote el puesto que exige esta acción.'],
    ['YaFirmaste', [], 'Tu wallet ya firmó este acuerdo.'],
    ['MontoIncorrecto', [10n ** 15n], 'El depósito debe ser exactamente 0,001 ETH.'],
    ['TraspasoYaOfrecido', [], 'Ya ofreciste la custodia: falta que el siguiente la reciba.'],
    ['TraspasoNoOfrecido', [], 'Quien tiene el lote todavía no te lo ofrece.'],
    ['BotellaAjena', [], 'Ese serial no pertenece al lote.'],
    ['BotellaYaVendida', [], 'Esa botella ya se vendió: un serial que se vende dos veces es una botella clonada.'],
    ['SinSaldo', [], 'No tienes pagos pendientes por retirar.'],
    ['TransferenciaFallida', [], 'Tu wallet no aceptó el pago.'],
  ])('traduce %s', (nombre, args, mensaje) => {
    expect(traducirError(alEnviar(nombre, args))).toBe(mensaje)
  })

  it('traduce cada error que la DApp conoce del contrato', () => {
    INTERFAZ.forEachError((error) => {
      const args = error.inputs.map((input) => (input.type === 'address' ? VINA : 1))
      expect(traducirError(alEnviar(error.name, args)), error.name).not.toBe('El contrato rechazó la operación.')
    })
  })

  it('usa el error que ethers ya decodificó en una consulta', () => {
    expect(traducirError({ revert: { name: 'LoteInexistente', args: [] } })).toBe('No existe un lote con ese número.')
  })

  it('encuentra el error anidado por la wallet', () => {
    expect(traducirError({ info: { error: { data: INTERFAZ.encodeErrorResult('YaFirmaste', []) } } })).toBe(
      'Tu wallet ya firmó este acuerdo.',
    )
  })

  it.each([
    ['ACTION_REJECTED', 'Cancelaste la operación en la wallet.'],
    [4001, 'Cancelaste la operación en la wallet.'],
    ['INSUFFICIENT_FUNDS', 'La wallet no tiene ETH suficiente para el gas o el depósito.'],
    ['INVALID_ARGUMENT', 'Una dirección no es válida: revisa que esté completa y bien copiada.'],
    ['NETWORK_ERROR', 'No se pudo conectar con la red. Intenta de nuevo en unos segundos.'],
    ['SERVER_ERROR', 'No se pudo conectar con la red. Intenta de nuevo en unos segundos.'],
    ['TIMEOUT', 'No se pudo conectar con la red. Intenta de nuevo en unos segundos.'],
    ['BAD_DATA', 'No hay un contrato WineChain en esa dirección y red.'],
    ['CALL_EXCEPTION', 'El contrato rechazó la operación.'],
  ])('traduce el código %s de la wallet o la red', (code, mensaje) => {
    expect(traducirError({ code })).toBe(mensaje)
  })

  it('encuentra el código anidado por la wallet', () => {
    expect(traducirError({ info: { error: { code: 4001 } } })).toBe('Cancelaste la operación en la wallet.')
  })

  it('un error del contrato que la DApp no conoce queda como rechazo genérico', () => {
    expect(traducirError({ code: 'CALL_EXCEPTION', data: '0xdeadbeef' })).toBe('El contrato rechazó la operación.')
    expect(traducirError({ code: 'CALL_EXCEPTION', revert: { name: 'Error', args: ['texto'] } })).toBe(
      'El contrato rechazó la operación.',
    )
  })

  it('con datos mal formados no falla: cae al código', () => {
    expect(traducirError({ code: 'CALL_EXCEPTION', data: 'no-es-hex' })).toBe('El contrato rechazó la operación.')
  })

  it('un error propio de la DApp muestra su mensaje', () => {
    expect(traducirError(new Error('Conecta tu wallet para firmar esta acción.'))).toBe('Conecta tu wallet para firmar esta acción.')
  })

  it('prefiere el mensaje corto de ethers al largo', () => {
    expect(traducirError({ code: 'UNKNOWN_ERROR', shortMessage: 'corto', message: 'largo' })).toBe('corto')
  })

  it.each([undefined, null, {}])('sin nada que decir, da un mensaje genérico: %j', (error) => {
    expect(traducirError(error)).toBe('La red rechazó la operación.')
  })
})

/** Un lote como lo devuelve `lote(id)`. */
const lote = (cambios = {}) => ({
  codigo: 'GR2023A',
  cepa: 'Cabernet Sauvignon',
  botellas: 50_000n,
  embotellado: 1_741_996_800n,
  hashCertificado: HASH,
  raizBotellas: RAIZ,
  cadena: [VINA, TRANSPORTISTA, ADUANA, DISTRIBUIDOR],
  firmas: 0b0011n,
  tramo: 0n,
  estado: 0n,
  precio: 10n ** 15n,
  responsableFalla: ZeroAddress,
  ultimaTemperatura: 0n,
  lecturas: 0n,
  plazo: 1_741_996_800n,
  enTraspaso: false,
  ...cambios,
})

const valorDe = (ficha, nombre) => ficha.datos.find((dato) => dato.nombre === nombre)?.valor

describe('fichaDelLote', () => {
  it('titula con el número y el código, y resume estado y custodio', () => {
    const ficha = fichaDelLote(1n, lote(), 'UTC')
    expect(ficha.titulo).toBe('Lote 1 · GR2023A')
    expect(ficha.estado).toBe('Pendiente de firmas')
    expect(ficha.custodio).toBe('Viña')
  })

  it('muestra los términos del acuerdo legibles', () => {
    const ficha = fichaDelLote(1n, lote(), 'UTC')
    expect(ficha.datos.slice(0, 7).map(({ nombre, valor }) => [nombre, valor])).toEqual([
      ['Estado', 'Pendiente de firmas'],
      ['Cepa', 'Cabernet Sauvignon'],
      ['Botellas', '50.000'],
      ['Embotellado', '15 de marzo de 2025'],
      ['Precio en garantía', '0,001 ETH'],
      ['Rango exigido', '12,0 °C a 16,0 °C'],
      ['Tiene el lote', 'Viña'],
    ])
  })

  it('termina con el hash del certificado y la raíz de Merkle, marcados como código', () => {
    const ficha = fichaDelLote(1n, lote(), 'UTC')
    expect(ficha.datos.slice(-2)).toEqual([
      { nombre: 'Hash del certificado', valor: HASH, codigo: true },
      { nombre: 'Raíz de Merkle', valor: RAIZ, codigo: true },
    ])
  })

  it('dice quién firmó y quién tiene el lote, puesto por puesto', () => {
    expect(fichaDelLote(1n, lote(), 'UTC').cadena).toEqual([
      { puesto: 'Viña', direccion: VINA, firmo: true, tieneElLote: true },
      { puesto: 'Transportista', direccion: TRANSPORTISTA, firmo: true, tieneElLote: false },
      { puesto: 'Aduana', direccion: ADUANA, firmo: false, tieneElLote: false },
      { puesto: 'Distribuidor', direccion: DISTRIBUIDOR, firmo: false, tieneElLote: false },
    ])
  })

  it('sin lecturas lo dice; con lecturas, cuenta y muestra la última', () => {
    expect(valorDe(fichaDelLote(1n, lote(), 'UTC'), 'Lecturas del oráculo')).toBe('Ninguna')
    expect(valorDe(fichaDelLote(1n, lote({ lecturas: 2n, ultimaTemperatura: 152n }), 'UTC'), 'Lecturas del oráculo')).toBe(
      '2; la última, 15,2 °C',
    )
  })

  it('con un traspaso ofrecido, dice a quién se le ofreció', () => {
    const ficha = fichaDelLote(1n, lote({ estado: 1n, tramo: 1n, enTraspaso: true }), 'UTC')
    expect(ficha.custodio).toBe('Transportista, que lo ofreció a Aduana')
  })

  it.each([
    [0n, true],
    [1n, true],
    [2n, false],
    [3n, false],
    [4n, false],
  ])('en el estado %s muestra el plazo: %s', (estado, conPlazo) => {
    const ficha = fichaDelLote(1n, lote({ estado }), 'UTC')
    expect(valorDe(ficha, 'Plazo de esta fase') !== undefined).toBe(conPlazo)
  })

  it('con una falla, nombra al responsable por su puesto', () => {
    const ficha = fichaDelLote(1n, lote({ estado: 3n, responsableFalla: ADUANA }), 'UTC')
    expect(valorDe(ficha, 'Responsable de la falla')).toBe('Aduana (0x7873…abaB)')
  })

  it('sin falla no muestra responsable', () => {
    expect(valorDe(fichaDelLote(1n, lote(), 'UTC'), 'Responsable de la falla')).toBeUndefined()
  })

  it('el código y la cepa se entregan como texto, sin interpretarlos', () => {
    const ficha = fichaDelLote(1n, lote({ codigo: '<img src=x>', cepa: '"><script>' }), 'UTC')
    expect(ficha.titulo).toBe('Lote 1 · <img src=x>')
    expect(valorDe(ficha, 'Cepa')).toBe('"><script>')
  })
})

describe('describirEvento', () => {
  const evento = (nombre, args) => ({ nombre, args })

  it.each([
    ['LoteCreado', evento('LoteCreado', { codigo: 'GR2023A', botellas: 50_000n }), 'La viña creó el lote GR2023A con 50.000 botellas y lo firmó.'],
    ['Firmado', evento('Firmado', { rol: 2n, participante: TRANSPORTISTA }), 'Firma de Transportista: 0x4B20…02db.'],
    ['AcuerdoIniciado', evento('AcuerdoIniciado', {}), 'Con las cuatro firmas, el acuerdo empezó y el lote salió en ruta.'],
    ['CustodiaOfrecida', evento('CustodiaOfrecida', { desde: VINA, hacia: TRANSPORTISTA }), '0xAb84…5cb2 ofreció la custodia a 0x4B20…02db.'],
    ['CustodiaRecibida', evento('CustodiaRecibida', { hacia: TRANSPORTISTA }), '0x4B20…02db recibió la custodia y el NFT del lote.'],
    ['Lectura', evento('Lectura', { decimas: 141n, custodio: VINA }), 'El oráculo registró 14,1 °C con el lote en manos de 0xAb84…5cb2.'],
    [
      'FallaTermica',
      evento('FallaTermica', { decimas: 310n, responsable: ADUANA }),
      'Falla térmica: 31,0 °C. Responsable: 0x7873…abaB. El distribuidor recuperó su depósito.',
    ],
    ['EntregaVencida', evento('EntregaVencida', { responsable: ADUANA }), 'Venció el plazo de entrega. Responsable: 0x7873…abaB.'],
    ['LoteEntregado', evento('LoteEntregado', {}), 'El distribuidor recibió el lote en rango y la viña cobró.'],
    ['LoteCancelado', evento('LoteCancelado', {}), 'Venció el plazo de firmas y el lote se canceló.'],
    ['BotellaVendida', evento('BotellaVendida', { serial: 'GR2023A-00001' }), 'Se vendió la botella GR2023A-00001.'],
  ])('describe %s', (_nombre, entrada, texto) => {
    expect(describirEvento(entrada)).toBe(texto)
  })

  it('describe cada evento que la DApp lee del contrato', () => {
    const conocidos = ['LoteCreado', 'Firmado', 'AcuerdoIniciado', 'CustodiaOfrecida', 'CustodiaRecibida', 'Lectura']
    const resto = ['FallaTermica', 'EntregaVencida', 'LoteEntregado', 'LoteCancelado', 'BotellaVendida']
    const nombres = []
    INTERFAZ.forEachEvent((fragmento) => nombres.push(fragmento.name))
    expect(nombres.sort()).toEqual([...conocidos, ...resto].sort())
  })
})

describe('textoWallet', () => {
  it('muestra la cuenta, su rol y lo que tiene por retirar', () => {
    expect(textoWallet({ cuenta: VINA, rol: 1n, esConsorcio: false, pendiente: 0n })).toBe(
      'Conectada: 0xAb84…5cb2 · Viña · Pagos por retirar: 0 ETH',
    )
  })

  it('reconoce la wallet del consorcio, que no tiene rol en el contrato', () => {
    expect(textoWallet({ cuenta: VINA, rol: 0n, esConsorcio: true, pendiente: 10n ** 15n })).toBe(
      'Conectada: 0xAb84…5cb2 · Consorcio · Pagos por retirar: 0,001 ETH',
    )
  })
})
