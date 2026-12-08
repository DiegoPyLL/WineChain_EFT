// La DApp contra el contrato compilado: el ABI de src/dapp/contrato.js debe calzar
// con contracts/WineChain.sol, y los valores que arma la DApp (campos, hash del
// certificado, raíz y pruebas de Merkle) deben ser los que el contrato acepta.
// Si el contrato cambia y la DApp no, esta prueba falla antes que la demo.
import { expect } from 'chai'
import { network } from 'hardhat'

import { enviar, eventosDelLote } from '../../src/dapp/cadena.js'
import { hashCertificado } from '../../src/dapp/certificado.js'
import { ABI, INTERFAZ, conectarContrato } from '../../src/dapp/contrato.js'
import { DISTRIBUIDOR, RANGO } from '../../src/dapp/dominio.js'
import { arbolDe, pruebaDe } from '../../src/dapp/merkle.js'
import { traducirError } from '../../src/dapp/vista.js'
import { validarFormulario } from '../../src/lib/campos.js'

const { ethers, networkHelpers } = await network.create()
const { loadFixture } = networkHelpers
const compilado = (await ethers.getContractFactory('WineChain')).interface

const Estado = { EnRuta: 1n, Entregado: 2n, Comprometido: 3n }

/** Lo que escribe la persona en el formulario «Crear un lote», como texto. */
const FORMULARIO_LOTE = {
  codigo: 'gr2023a',
  cepa: 'Cabernet Sauvignon',
  botellas: '4',
  embotellado: '2025-03-15',
  precio: '0,001',
  certificado: '  Lote: 100 Cabernet 2023  ',
}

async function desplegar() {
  const [consorcio, vina, transportista, aduana, distribuidor, oraculo] = await ethers.getSigners()
  const desplegado = await ethers.deployContract('WineChain', [3_600n, 86_400n])
  const direccion = await desplegado.getAddress()
  /** El contrato como lo ve la DApp, firmado por `cuenta`. */
  const como = (cuenta) => conectarContrato(direccion, cuenta)

  const roles = [vina, transportista, aduana, distribuidor, oraculo]
  for (const [i, cuenta] of roles.entries()) {
    await enviar(como(consorcio), 'registrarParticipante', [cuenta.address, i + 1])
  }
  return { direccion, como, consorcio, vina, transportista, aduana, distribuidor, oraculo }
}

/** Crea el lote con los valores que arma la DApp, como en dapp.js. */
async function crearLoteComoLaDapp(c, cambios = {}) {
  const { valores, primerError } = validarFormulario(
    {
      ...FORMULARIO_LOTE,
      transportista: c.transportista.address,
      aduana: c.aduana.address,
      distribuidor: c.distribuidor.address,
      ...cambios,
    },
    ['codigo', 'cepa', 'botellas', 'embotellado', 'precio', 'certificado', 'transportista', 'aduana', 'distribuidor'],
  )
  expect(primerError).to.equal(null)
  const recibo = await enviar(c.como(c.vina), 'crearLote', [
    valores.codigo,
    valores.cepa,
    valores.botellas,
    valores.embotellado,
    await hashCertificado(valores.certificado),
    arbolDe(valores.codigo, valores.botellas).root,
    valores.transportista,
    valores.aduana,
    valores.distribuidor,
    valores.precio,
  ])
  return recibo.logs.map((log) => INTERFAZ.parseLog(log)).find((evento) => evento?.name === 'LoteCreado').args.loteId
}

/** Las firmas que faltan, con el depósito que agrega la DApp si firma el distribuidor. */
async function firmarComoLaDapp(c, id) {
  for (const cuenta of [c.transportista, c.aduana, c.distribuidor]) {
    const lote = await c.como(cuenta).lote(id)
    const deposito = cuenta.address === lote.cadena[DISTRIBUIDOR] ? lote.precio : 0n
    await enviar(c.como(cuenta), 'firmar', [id], { value: deposito })
  }
}

async function entregarHastaElDistribuidor(c, id) {
  for (const [desde, hacia] of [
    [c.vina, c.transportista],
    [c.transportista, c.aduana],
    [c.aduana, c.distribuidor],
  ]) {
    await enviar(c.como(desde), 'entregarCustodia', [id])
    await enviar(c.como(hacia), 'recibirCustodia', [id])
  }
}

describe('ABI de la DApp', () => {
  it('declara cada función, evento y error una sola vez', () => {
    expect(INTERFAZ.fragments).to.have.length(ABI.length)
  })

  it('cada función, evento y error existe igual en el contrato compilado', () => {
    const firmas = new Set(compilado.fragments.map((fragmento) => fragmento.format('minimal')))
    for (const fragmento of INTERFAZ.fragments) {
      expect(firmas.has(fragmento.format('minimal')), fragmento.format('minimal')).to.equal(true)
    }
  })

  it('el rango térmico de la DApp es el del contrato', async () => {
    const { direccion } = await loadFixture(desplegar)
    const contrato = new ethers.Contract(direccion, compilado, ethers.provider)
    expect([await contrato.TEMP_MIN(), await contrato.TEMP_MAX()]).to.deep.equal([BigInt(RANGO.min), BigInt(RANGO.max)])
  })
})

describe('El acuerdo completo con la DApp', () => {
  it('crea el lote con los términos que escribió la persona, ya convertidos', async () => {
    const c = await loadFixture(desplegar)
    const id = await crearLoteComoLaDapp(c)
    const lote = await c.como(c.vina).lote(id)

    expect(id).to.equal(1n)
    expect(lote.codigo).to.equal('GR2023A')
    expect(lote.botellas).to.equal(4n)
    expect(lote.embotellado).to.equal(1_741_996_800n)
    expect(lote.precio).to.equal(ethers.parseEther('0.001'))
    // Los mismos valores que docs/development/despliegue-remix.md usa en Remix.
    expect(lote.hashCertificado).to.equal('0x653b7e552a36697552f7f09a116553f5cb998d56018fb0ed6b29f519f8fc525e')
    expect(lote.raizBotellas).to.equal('0xe1c30023db3598b7e8a16fdabf8c72722845bb2fb39b0c7a0078f8ee5ccb9356')
  })

  it('con las cuatro firmas y el depósito del distribuidor, el lote sale en ruta', async () => {
    const c = await loadFixture(desplegar)
    const id = await crearLoteComoLaDapp(c)
    await firmarComoLaDapp(c, id)

    const lote = await c.como(c.vina).lote(id)
    expect(lote.estado).to.equal(Estado.EnRuta)
    expect(lote.firmas).to.equal(15n)
  })

  it('la lectura del oráculo llega en décimas de °C', async () => {
    const c = await loadFixture(desplegar)
    const id = await crearLoteComoLaDapp(c)
    await firmarComoLaDapp(c, id)
    const { valores } = validarFormulario({ temperatura: '14,5' }, ['temperatura'])
    await enviar(c.como(c.oraculo), 'registrarTemperatura', [id, valores.temperatura])

    const lote = await c.como(c.vina).lote(id)
    expect(lote.ultimaTemperatura).to.equal(145n)
    expect(lote.estado).to.equal(Estado.EnRuta)
  })

  it('una lectura fuera de rango compromete el lote y deja al custodio como responsable', async () => {
    const c = await loadFixture(desplegar)
    const id = await crearLoteComoLaDapp(c)
    await firmarComoLaDapp(c, id)
    const { valores } = validarFormulario({ temperatura: '31' }, ['temperatura'])
    await enviar(c.como(c.oraculo), 'registrarTemperatura', [id, valores.temperatura])

    const lote = await c.como(c.vina).lote(id)
    expect(lote.estado).to.equal(Estado.Comprometido)
    expect(lote.responsableFalla).to.equal(c.vina.address)
  })

  it('la custodia pasa por los cuatro y la viña cobra al entregar', async () => {
    const c = await loadFixture(desplegar)
    const id = await crearLoteComoLaDapp(c)
    await firmarComoLaDapp(c, id)
    await enviar(c.como(c.vina), 'entregarCustodia', [id])
    await enviar(c.como(c.transportista), 'recibirCustodia', [id])
    await enviar(c.como(c.transportista), 'entregarCustodia', [id])
    await enviar(c.como(c.aduana), 'recibirCustodia', [id])
    await enviar(c.como(c.aduana), 'entregarCustodia', [id])
    // Desde aquí la viña no firma nada: lo que cambia su saldo es el pago.
    const antes = await ethers.provider.getBalance(c.vina.address)
    await enviar(c.como(c.distribuidor), 'recibirCustodia', [id])

    const lote = await c.como(c.vina).lote(id)
    expect(lote.estado).to.equal(Estado.Entregado)
    expect(lote.tramo).to.equal(3n)
    expect((await ethers.provider.getBalance(c.vina.address)) - antes).to.equal(ethers.parseEther('0.001'))
  })

  it('vende una botella con la prueba que arma la DApp, y la segunda venta se rechaza', async () => {
    const c = await loadFixture(desplegar)
    const id = await crearLoteComoLaDapp(c)
    await firmarComoLaDapp(c, id)
    await entregarHastaElDistribuidor(c, id)
    const serial = 'GR2023A-00003'
    const prueba = pruebaDe('GR2023A', 4, serial)
    const distribuidor = c.como(c.distribuidor)

    expect(await distribuidor.verificarBotella(id, serial, prueba)).to.deep.equal([true, false])
    await enviar(distribuidor, 'marcarVendida', [id, serial, prueba])
    expect(await distribuidor.verificarBotella(id, serial, prueba)).to.deep.equal([true, true])

    const error = await enviar(distribuidor, 'marcarVendida', [id, serial, prueba]).catch((e) => e)
    expect(traducirError(error)).to.equal('Esa botella ya se vendió: un serial que se vende dos veces es una botella clonada.')
  })

  it('un serial que no es del lote no tiene prueba y el contrato lo rechaza', async () => {
    const c = await loadFixture(desplegar)
    const id = await crearLoteComoLaDapp(c)
    await firmarComoLaDapp(c, id)
    await entregarHastaElDistribuidor(c, id)
    const serial = 'GR2023A-00005'
    const prueba = pruebaDe('GR2023A', 4, serial)

    expect(prueba).to.deep.equal([])
    expect(await c.como(c.distribuidor).verificarBotella(id, serial, prueba)).to.deep.equal([false, false])
    const error = await enviar(c.como(c.distribuidor), 'marcarVendida', [id, serial, prueba]).catch((e) => e)
    expect(traducirError(error)).to.equal('Ese serial no pertenece al lote.')
  })

  it('traduce un rechazo con argumentos: firmar sin depositar el precio', async () => {
    const c = await loadFixture(desplegar)
    const id = await crearLoteComoLaDapp(c)
    const error = await enviar(c.como(c.distribuidor), 'firmar', [id], { value: 0n }).catch((e) => e)
    expect(traducirError(error)).to.equal('El depósito debe ser exactamente 0,001 ETH.')
  })

  it('lee el historial del lote en orden, solo con sus eventos', async () => {
    const c = await loadFixture(desplegar)
    const id = await crearLoteComoLaDapp(c)
    await crearLoteComoLaDapp(c, { codigo: 'OTRO-1' })
    await firmarComoLaDapp(c, id)
    await entregarHastaElDistribuidor(c, id)
    const lectura = c.como(c.vina)

    const eventos = await eventosDelLote(ethers.provider, c.direccion, id, await lectura.bloqueDespliegue())
    expect(eventos.map((evento) => evento.nombre)).to.deep.equal([
      'LoteCreado',
      'Firmado',
      'Firmado',
      'Firmado',
      'Firmado',
      'AcuerdoIniciado',
      'CustodiaOfrecida',
      'CustodiaRecibida',
      'CustodiaOfrecida',
      'CustodiaRecibida',
      'CustodiaOfrecida',
      'CustodiaRecibida',
      'LoteEntregado',
    ])
    expect(eventos.every((evento) => evento.args.loteId === id)).to.equal(true)
  })
})
