import { JsonRpcProvider } from 'ethers'
import { describe, expect, it } from 'vitest'

import { ABI, INTERFAZ, conectarContrato } from '../../src/dapp/contrato.js'

// Que cada fragmento exista igual en el contrato compilado lo prueba Hardhat en
// tests/contracts/dapp.test.js. Aquí, lo que usa la DApp.

const DIRECCION = '0x5FbDB2315678afecb367f032d93F642f64180aa3'

describe('ABI', () => {
  it.each([
    'registrarParticipante',
    'crearLote',
    'firmar',
    'entregarCustodia',
    'recibirCustodia',
    'registrarTemperatura',
    'reclamarTimeout',
    'marcarVendida',
    'retirar',
    'lote',
    'verificarBotella',
    'rolDe',
    'pendientes',
    'consorcio',
    'bloqueDespliegue',
  ])('declara la función %s', (nombre) => {
    expect(INTERFAZ.getFunction(nombre)).not.toBeNull()
  })

  it('solo firmar acepta ETH: es el depósito del distribuidor', () => {
    const pagables = INTERFAZ.fragments.filter((f) => f.type === 'function' && f.payable).map((f) => f.name)
    expect(pagables).toEqual(['firmar'])
  })

  it('las consultas son view: no cuestan gas', () => {
    for (const nombre of ['lote', 'verificarBotella', 'rolDe', 'pendientes', 'consorcio', 'bloqueDespliegue']) {
      expect(INTERFAZ.getFunction(nombre).constant, nombre).toBe(true)
    }
  })

  it('cada evento de un lote lleva su id como primer parámetro indexado, para filtrar el historial', () => {
    INTERFAZ.forEachEvent((evento) => {
      expect(evento.inputs[0].name, evento.name).toBe('loteId')
      expect(evento.inputs[0].indexed, evento.name).toBe(true)
    })
  })

  it('decodifica un error del contrato con sus argumentos', () => {
    const datos = INTERFAZ.encodeErrorResult('MontoIncorrecto', [10n ** 15n])
    const error = INTERFAZ.parseError(datos)
    expect(error.name).toBe('MontoIncorrecto')
    expect(error.args[0]).toBe(10n ** 15n)
  })

  it('no se puede modificar', () => {
    expect(Object.isFrozen(ABI)).toBe(true)
  })
})

describe('conectarContrato', () => {
  it('apunta a la dirección con el ABI de la DApp y el proveedor dado', async () => {
    const proveedor = new JsonRpcProvider('http://127.0.0.1:8545', 31337, { staticNetwork: true })
    const contrato = conectarContrato(DIRECCION, proveedor)
    expect(await contrato.getAddress()).toBe(DIRECCION)
    expect(contrato.runner).toBe(proveedor)
    expect(contrato.interface.fragments).toHaveLength(ABI.length)
    proveedor.destroy()
  })
})
