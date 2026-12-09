// @vitest-environment jsdom
import { ZeroAddress, id } from 'ethers'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { INTERFAZ } from '../../src/dapp/contrato.js'
import { arbolDe, pruebaDe } from '../../src/dapp/merkle.js'
import { BOTELLAS_VISTA_PREVIA, iniciarDapp } from '../../src/dapp/dapp.js'
import Dapp from '../../src/paginas/Dapp.jsx'

// La biblioteca de Merkle compara con instanceof Uint8Array, y jsdom trae otro
// Uint8Array. Sus valores los prueban merkle.test.js (en Node) y Hardhat contra el
// contrato; aquí basta saber qué se le pide y qué se hace con lo que devuelve.
vi.mock('../../src/dapp/merkle.js', () => ({
  arbolDe: vi.fn((codigo, botellas) => ({ root: `raíz de ${codigo} con ${botellas}` })),
  pruebaDe: vi.fn((codigo, _botellas, serial) => (serial === `${codigo}-00001` ? [PRUEBA] : [])),
}))

const PRUEBA = `0x${'9'.repeat(64)}`
const CONSORCIO = '0x5B38Da6a701c568545dCfcB03FcB875f56beddC4'
const VINA = '0xAb8483F64d9C6d1EcF9b849Ae677dD3315835cb2'
const TRANSPORTISTA = '0x4B20993Bc481177ec7E8f571ceCaE8A9e22C02db'
const ADUANA = '0x78731D3Ca6b7E34aC0F824c42a7cC18A495cabaB'
const DISTRIBUIDOR = '0x617F2E2fD72FD9D5503197092aC168c91465E7f2'
const CONTRATO = '0x5FbDB2315678afecb367f032d93F642f64180aa3'
const HASH_DEMO = '0x653b7e552a36697552f7f09a116553f5cb998d56018fb0ed6b29f519f8fc525e'
const RAIZ_DEMO = '0xe1c30023db3598b7e8a16fdabf8c72722845bb2fb39b0c7a0078f8ee5ccb9356'
const TX = `0x${'7'.repeat(64)}`

/** El lote 1 de la demo, en ruta y en manos del transportista. */
const LOTE = Object.freeze({
  codigo: 'GR2023A',
  cepa: 'Cabernet Sauvignon',
  botellas: 4n,
  embotellado: 1_741_996_800n,
  hashCertificado: HASH_DEMO,
  raizBotellas: RAIZ_DEMO,
  cadena: [VINA, TRANSPORTISTA, ADUANA, DISTRIBUIDOR],
  firmas: 15n,
  tramo: 1n,
  estado: 1n,
  precio: 10n ** 15n,
  responsableFalla: ZeroAddress,
  ultimaTemperatura: 145n,
  lecturas: 1n,
  plazo: 1_800_000_000n,
  enTraspaso: false,
})

const registro = (nombre, args) => ({ ...INTERFAZ.encodeEventLog(nombre, args), blockNumber: 12, transactionHash: TX })

/** Un contrato de mentira: las consultas responden la demo y las firmas devuelven `recibo`. */
function contratoFalso({ lote = LOTE, recibo = { logs: [] }, rol = 4n, consorcio = CONSORCIO } = {}) {
  const firma = () => vi.fn(async () => ({ wait: async () => recibo }))
  return {
    lote: vi.fn(async () => lote),
    verificarBotella: vi.fn(async () => [true, false]),
    rolDe: vi.fn(async () => rol),
    pendientes: vi.fn(async () => 0n),
    consorcio: vi.fn(async () => consorcio),
    bloqueDespliegue: vi.fn(async () => 5n),
    registrarParticipante: firma(),
    crearLote: firma(),
    firmar: firma(),
    entregarCustodia: firma(),
    recibirCustodia: firma(),
    registrarTemperatura: firma(),
    reclamarTimeout: firma(),
    marcarVendida: firma(),
    retirar: firma(),
  }
}

const proveedorFalso = () => ({
  getLogs: vi.fn(async () => [
    registro('LoteCreado', [1n, VINA, 'GR2023A', 4, 10n ** 15n]),
    registro('Firmado', [1n, TRANSPORTISTA, 2]),
  ]),
})

let lectura
let proveedor

function montar(opciones = {}) {
  document.body.innerHTML = renderToStaticMarkup(createElement(Dapp))
  const raiz = document.querySelector('[data-dapp]')
  const config = iniciarDapp(raiz, { busqueda: '', lectura, proveedor, ...opciones })
  return { raiz, config }
}

/** Conecta una wallet falsa de `cuenta` y devuelve su contrato. */
async function conectarComo(cuenta, opcionesContrato = {}, opciones = {}) {
  const escritura = contratoFalso(opcionesContrato)
  const conectar = vi.fn(async () => ({ cuenta, contrato: escritura, proveedor }))
  montar({ conectar, ...opciones })
  boton('conectar').click()
  await vi.waitFor(() => expect(document.querySelector('[data-estado-wallet]').dataset.estadoWallet).toBe('conectada'))
  return { escritura, conectar }
}

const formulario = (accion) => document.querySelector(`[data-accion="${accion}"]`)
const resultado = (accion) => document.querySelector(`[data-resultado="${accion}"]`)
const boton = (nombre) => document.querySelector(`[data-boton="${nombre}"]`)
const texto = (selector) => document.querySelector(selector).textContent

/** Llena el formulario, lo envía y espera el resultado final. */
async function enviar(accion, valores = {}, evento = new Event('submit', { bubbles: true, cancelable: true })) {
  const form = formulario(accion)
  for (const [nombre, valor] of Object.entries(valores)) form.elements[nombre].value = valor
  form.dispatchEvent(evento)
  await vi.waitFor(() => expect(['ok', 'error']).toContain(resultado(accion).dataset.estado))
  return { mensaje: resultado(accion).textContent, estado: resultado(accion).dataset.estado, evento }
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-08T15:00:00Z'))
  lectura = contratoFalso()
  proveedor = proveedorFalso()
})

afterEach(() => {
  vi.useRealTimers()
  document.body.innerHTML = ''
})

describe('arranque', () => {
  it('sin parámetros lee el contrato desplegado y no avisa', () => {
    const { config } = montar()
    expect(config).toEqual({ red: 'sepolia', contrato: '0x3f98B931C6833fA4861D6093C45003CB05acAAbF' })
    expect(document.querySelector('[data-aviso-contrato]').hidden).toBe(true)
    expect(texto('[data-enlace-contrato] code')).toBe('0x3f98B931C6833fA4861D6093C45003CB05acAAbF')
  })

  it('con la dirección cero avisa que no hay contrato y la enlaza en Etherscan', () => {
    const { config } = montar({ busqueda: `?contrato=${ZeroAddress}` })
    expect(config).toEqual({ red: 'sepolia', contrato: ZeroAddress })
    expect(document.querySelector('[data-aviso-contrato]').hidden).toBe(false)
    expect(texto('[data-red]')).toBe('Ethereum Sepolia')
    expect(document.querySelector('[data-enlace-contrato]').href).toBe(`https://sepolia.etherscan.io/address/${ZeroAddress}`)
  })

  it('con un contrato en Sepolia no avisa y enlaza sus eventos', () => {
    montar({ busqueda: `?contrato=${CONTRATO}` })
    expect(document.querySelector('[data-aviso-contrato]').hidden).toBe(true)
    expect(texto('[data-enlace-contrato] code')).toBe(CONTRATO)
    expect(document.querySelector('[data-ficha-etherscan]').href).toBe(`https://sepolia.etherscan.io/address/${CONTRATO}#events`)
  })

  it('en la red local, sin explorador, no enlaza a ninguna parte', () => {
    montar({ busqueda: `?red=local&contrato=${CONTRATO}` })
    expect(texto('[data-red]')).toBe('Hardhat local')
    expect(document.querySelector('[data-enlace-contrato]').hasAttribute('href')).toBe(false)
    expect(document.querySelector('[data-ficha-etherscan]').hidden).toBe(true)
  })

  it('sin opciones lee la dirección de la página y crea su propia conexión', () => {
    window.history.pushState({}, '', `/dapp?red=local&contrato=${CONTRATO}`)
    document.body.innerHTML = renderToStaticMarkup(createElement(Dapp))
    expect(iniciarDapp(document.querySelector('[data-dapp]'))).toEqual({ red: 'local', contrato: CONTRATO })
    window.history.pushState({}, '', '/')
  })

  it('no toca los formularios que no son suyos', () => {
    const { raiz } = montar()
    const ajeno = document.createElement('form')
    raiz.append(ajeno)
    const evento = new Event('submit', { bubbles: true, cancelable: true })
    ajeno.dispatchEvent(evento)
    expect(evento.defaultPrevented).toBe(false)
  })

  it('un clic fuera de los botones no hace nada', () => {
    montar()
    document.querySelector('h1').click()
    expect(resultado('wallet').textContent).toBe('')
  })
})

describe('validación antes de consultar o firmar', () => {
  it('marca el campo con texto y aria-invalid, enfoca el primero y no llama al contrato', async () => {
    montar()
    const { mensaje, estado } = await enviar('verificar-botella', { idLote: '0', serial: 'x' })
    const form = formulario('verificar-botella')

    expect([mensaje, estado]).toEqual(['Revisa los campos marcados.', 'error'])
    expect(form.elements.idLote.getAttribute('aria-invalid')).toBe('true')
    expect(texto('#verificar-botella-idLote-error')).toBe('El número del lote es un entero desde 1, sin ceros a la izquierda.')
    expect(texto('#verificar-botella-serial-error')).toBe('El serial es el código del lote, un guion y cinco dígitos.')
    expect(document.activeElement).toBe(form.elements.idLote)
    expect(lectura.lote).not.toHaveBeenCalled()
  })

  it('limpia los errores cuando se corrigen', async () => {
    montar()
    await enviar('consultar-lote', { idLote: 'x' })
    await enviar('consultar-lote', { idLote: '1' })
    expect(formulario('consultar-lote').elements.idLote.getAttribute('aria-invalid')).toBe('false')
    expect(texto('#consultar-lote-idLote-error')).toBe('')
  })
})

describe('consultas, sin wallet', () => {
  it('consulta un lote y pinta su ficha, su cadena y su historial', async () => {
    montar({ busqueda: `?contrato=${CONTRATO}` })
    const { mensaje, estado } = await enviar('consultar-lote', { idLote: '1' })

    expect([mensaje, estado]).toEqual(['Lote 1 · GR2023A: en ruta. Lo tiene Transportista.', 'ok'])
    expect(document.querySelector('[data-ficha]').hidden).toBe(false)
    expect(texto('[data-ficha-titulo]')).toBe('Lote 1 · GR2023A')
    expect(texto('[data-ficha-datos] div:first-child')).toBe('EstadoEn ruta')
    expect(document.querySelector('[data-ficha-datos] dd code').textContent).toBe(HASH_DEMO)
    expect(texto('[data-ficha-cadena] li:nth-child(2)')).toBe(`Transportista ${TRANSPORTISTA} · firmó · tiene el lote`)
    expect(lectura.lote).toHaveBeenCalledWith(1n)
    expect(proveedor.getLogs).toHaveBeenCalledWith(expect.objectContaining({ address: CONTRATO, fromBlock: 5n }))

    const historial = document.querySelectorAll('[data-ficha-historial] li')
    expect(historial[0].textContent).toBe('La viña creó el lote GR2023A con 4 botellas y lo firmó. Transacción del bloque 12')
    expect(historial[1].querySelector('a').href).toBe(`https://sepolia.etherscan.io/tx/${TX}`)
  })

  it('en un lote pendiente de firmas, dice a quién le falta firmar', async () => {
    lectura.lote.mockResolvedValue({ ...LOTE, estado: 0n, tramo: 0n, firmas: 0b0011n })
    montar()
    expect((await enviar('consultar-lote', { idLote: '1' })).mensaje).toBe('Lote 1 · GR2023A: pendiente de firmas. Lo tiene Viña.')
    expect(Array.from(document.querySelectorAll('[data-ficha-cadena] li'), (li) => li.textContent)).toEqual([
      `Viña ${VINA} · firmó · tiene el lote`,
      `Transportista ${TRANSPORTISTA} · firmó`,
      `Aduana ${ADUANA} · falta su firma`,
      `Distribuidor ${DISTRIBUIDOR} · falta su firma`,
    ])
  })

  it('lee el bloque del despliegue una sola vez', async () => {
    montar()
    await enviar('consultar-lote', { idLote: '1' })
    await enviar('consultar-lote', { idLote: '1' })
    expect(lectura.bloqueDespliegue).toHaveBeenCalledTimes(1)
  })

  it('en una red sin explorador, el historial va sin enlaces', async () => {
    montar({ busqueda: `?red=local&contrato=${CONTRATO}` })
    await enviar('consultar-lote', { idLote: '1' })
    expect(document.querySelectorAll('[data-ficha-historial] a')).toHaveLength(0)
    expect(texto('[data-ficha-historial] li')).toBe('La viña creó el lote GR2023A con 4 botellas y lo firmó. ')
  })

  it('si el historial no se puede leer, la ficha queda y remite a Etherscan', async () => {
    proveedor.getLogs.mockRejectedValue(new Error('pruned history unavailable'))
    montar()
    const { estado } = await enviar('consultar-lote', { idLote: '1' })
    expect(estado).toBe('ok')
    expect(texto('[data-ficha-historial]')).toBe('No se pudo leer el historial desde esta red: está completo en Etherscan.')
  })

  it('traduce el rechazo del contrato', async () => {
    lectura.lote.mockRejectedValue({ revert: { name: 'LoteInexistente', args: [] } })
    montar()
    expect(await enviar('consultar-lote', { idLote: '99' })).toMatchObject({ mensaje: 'No existe un lote con ese número.', estado: 'error' })
  })

  it('una botella del lote, sin vender, es original', async () => {
    montar()
    const { mensaje, estado } = await enviar('verificar-botella', { idLote: '1', serial: 'gr2023a-00001' })
    expect([mensaje, estado]).toEqual(['La botella GR2023A-00001 es original del lote 1 y no se ha vendido.', 'ok'])
    expect(pruebaDe).toHaveBeenCalledWith('GR2023A', 4, 'GR2023A-00001')
    expect(lectura.verificarBotella).toHaveBeenCalledWith(1n, 'GR2023A-00001', [PRUEBA])
  })

  it('una botella ya vendida se marca como posible copia', async () => {
    lectura.verificarBotella.mockResolvedValue([true, true])
    montar()
    expect(await enviar('verificar-botella', { idLote: '1', serial: 'GR2023A-00002' })).toMatchObject({
      mensaje: 'La botella GR2023A-00002 es del lote 1, pero ya se vendió: si te la ofrecen como nueva, es una copia.',
      estado: 'error',
    })
  })

  it('un serial que no es del lote se consulta sin prueba y no es original', async () => {
    lectura.verificarBotella.mockResolvedValue([false, false])
    montar()
    expect(await enviar('verificar-botella', { idLote: '1', serial: 'GR2023A-00009' })).toMatchObject({
      mensaje: 'La botella GR2023A-00009 no es del lote 1: no es original.',
      estado: 'error',
    })
    expect(lectura.verificarBotella).toHaveBeenCalledWith(1n, 'GR2023A-00009', [])
  })

  it('el certificado de la demo coincide con el hash del lote', async () => {
    montar()
    expect(await enviar('verificar-certificado', { idLote: '1', certificado: 'Lote: 100 Cabernet 2023' })).toEqual(
      expect.objectContaining({ mensaje: `El certificado coincide con el del lote 1. SHA-256: ${HASH_DEMO}`, estado: 'ok' }),
    )
  })

  it('un certificado alterado no coincide y muestra los dos hashes', async () => {
    montar()
    const { mensaje, estado } = await enviar('verificar-certificado', { idLote: '1', certificado: 'Lote: 100 Cabernet 2024' })
    expect(estado).toBe('error')
    expect(mensaje).toBe(
      `El certificado no coincide con el del lote 1. Su SHA-256 es 0xc428bf80f105af1aab37999462f60273f49eaafd202d052308713dd91143e772 y el del lote, ${HASH_DEMO}.`,
    )
  })
})

describe('wallet', () => {
  it('al conectar muestra la cuenta, su rol y sus pagos, y ofrece retirar', async () => {
    await conectarComo(DISTRIBUIDOR)
    expect(texto('[data-wallet]')).toBe('Conectada: 0x617F…E7f2 · Distribuidor · Pagos por retirar: 0 ETH')
    expect(boton('retirar').hidden).toBe(false)
    expect(boton('conectar').textContent).toBe('Actualizar la cuenta')
    expect(resultado('wallet').textContent).toBe('')
  })

  it('reconoce al consorcio aunque la dirección venga en minúsculas', async () => {
    await conectarComo(CONSORCIO.toLowerCase(), { rol: 0n })
    expect(texto('[data-wallet]')).toContain('· Consorcio ·')
  })

  it('si la persona cancela, lo dice', async () => {
    montar({ conectar: vi.fn(async () => Promise.reject({ code: 4001 })) })
    boton('conectar').click()
    await vi.waitFor(() => expect(resultado('wallet').dataset.estado).toBe('error'))
    expect(resultado('wallet').textContent).toBe('Cancelaste la operación en la wallet.')
  })

  it('sin MetaMask, pide instalarlo', async () => {
    montar({ conectar: undefined, wallet: undefined })
    boton('conectar').click()
    await vi.waitFor(() => expect(resultado('wallet').dataset.estado).toBe('error'))
    expect(resultado('wallet').textContent).toBe('No hay una wallet en este navegador: instala MetaMask para firmar.')
  })

  it('con la wallet conectada, lee por el nodo de la wallet', async () => {
    const { escritura } = await conectarComo(DISTRIBUIDOR)
    await enviar('consultar-lote', { idLote: '1' })
    expect(escritura.lote).toHaveBeenCalled()
    expect(lectura.lote).not.toHaveBeenCalled()
  })

  it('retira los pagos pendientes', async () => {
    const { escritura } = await conectarComo(VINA)
    boton('retirar').click()
    await vi.waitFor(() => expect(resultado('wallet').dataset.estado).toBe('ok'))
    expect(resultado('wallet').textContent).toBe('Retiraste tus pagos pendientes.')
    expect(escritura.retirar).toHaveBeenCalledWith({})
  })

  it('sin saldo, el rechazo del contrato se traduce', async () => {
    const { escritura } = await conectarComo(VINA)
    escritura.retirar.mockRejectedValue({ data: INTERFAZ.encodeErrorResult('SinSaldo', []) })
    boton('retirar').click()
    await vi.waitFor(() => expect(resultado('wallet').dataset.estado).toBe('error'))
    expect(resultado('wallet').textContent).toBe('No tienes pagos pendientes por retirar.')
  })

  it('al cambiar de cuenta en MetaMask, se conecta con la nueva', async () => {
    let alCambiar
    const wallet = { on: vi.fn((evento, funcion) => (alCambiar = funcion)) }
    const { conectar } = await conectarComo(VINA, {}, { wallet })
    expect(wallet.on).toHaveBeenCalledWith('accountsChanged', expect.any(Function))

    alCambiar([TRANSPORTISTA])
    await vi.waitFor(() => expect(conectar).toHaveBeenCalledTimes(2))
    alCambiar([])
    expect(conectar).toHaveBeenCalledTimes(2)
  })

  it('un cambio de cuenta sin wallet conectada no conecta nada', () => {
    let alCambiar
    const conectar = vi.fn()
    montar({ conectar, wallet: { on: (evento, funcion) => (alCambiar = funcion) } })
    alCambiar([VINA])
    expect(conectar).not.toHaveBeenCalled()
  })

  it('una wallet sin eventos no impide arrancar', () => {
    expect(() => montar({ wallet: { request: vi.fn() } })).not.toThrow()
  })
})

describe('acciones que firman', () => {
  it.each([
    ['registrar-participante', { cuenta: VINA, rol: '1' }],
    ['crear-lote', {}],
    ['firmar-acuerdo', { idLote: '1' }],
    ['vender-botella', { idLote: '1', serial: 'GR2023A-00001' }],
    ['reclamar-plazo', { idLote: '1' }],
  ])('%s sin wallet pide conectarla', async (accion, valores) => {
    montar()
    const llenos = accion === 'crear-lote' ? LOTE_FORMULARIO : valores
    expect(await enviar(accion, llenos)).toMatchObject({ mensaje: 'Conecta tu wallet para firmar esta acción.', estado: 'error' })
  })

  it('registra un participante con su rol', async () => {
    const { escritura } = await conectarComo(CONSORCIO, { rol: 0n })
    expect(await enviar('registrar-participante', { cuenta: ADUANA, rol: '3' })).toMatchObject({
      mensaje: '0x7873…abaB quedó como Aduana.',
      estado: 'ok',
    })
    expect(escritura.registrarParticipante).toHaveBeenCalledWith(ADUANA, 3, {})
  })

  it('da de baja a un participante', async () => {
    await conectarComo(CONSORCIO, { rol: 0n })
    expect((await enviar('registrar-participante', { cuenta: ADUANA, rol: '0' })).mensaje).toBe('Diste de baja a 0x7873…abaB.')
  })

  it('crea el lote con el hash del certificado y la raíz de Merkle, y muestra su ficha', async () => {
    const recibo = { logs: [registro('LoteCreado', [1n, VINA, 'GR2023A', 4, 10n ** 15n]), { topics: [id('Transfer(address,address,uint256)')], data: '0x' }] }
    const { escritura } = await conectarComo(VINA, { recibo })
    const { mensaje, estado } = await enviar('crear-lote', LOTE_FORMULARIO)

    expect([mensaje, estado]).toEqual([
      'Creaste el lote 1 con la firma de la viña. Faltan las del transportista, la aduana y el distribuidor.',
      'ok',
    ])
    expect(escritura.crearLote).toHaveBeenCalledWith(
      'GR2023A',
      'Cabernet Sauvignon',
      4,
      1_741_996_800,
      HASH_DEMO,
      'raíz de GR2023A con 4',
      TRANSPORTISTA,
      ADUANA,
      DISTRIBUIDOR,
      10n ** 15n,
      {},
    )
    expect(arbolDe).toHaveBeenCalledWith('GR2023A', 4)
    expect(texto('[data-ficha-titulo]')).toBe('Lote 1 · GR2023A')
  })

  it('el distribuidor firma depositando el precio que agrega la DApp', async () => {
    const { escritura } = await conectarComo(DISTRIBUIDOR.toLowerCase())
    expect((await enviar('firmar-acuerdo', { idLote: '1' })).mensaje).toBe(
      'Firmaste el acuerdo y depositaste 0,001 ETH en garantía. El lote está en ruta.',
    )
    expect(escritura.firmar).toHaveBeenCalledWith(1n, { value: 10n ** 15n })
  })

  it('los demás firman sin enviar ETH', async () => {
    const { escritura } = await conectarComo(ADUANA)
    expect((await enviar('firmar-acuerdo', { idLote: '1' })).mensaje).toBe('Firmaste el acuerdo. El lote está en ruta.')
    expect(escritura.firmar).toHaveBeenCalledWith(1n, { value: 0n })
  })

  it.each([
    ['entregar-custodia', 'entregarCustodia', {}, 'Ofreciste el lote al siguiente de la cadena: la custodia cambia cuando lo reciba.'],
    ['recibir-custodia', 'recibirCustodia', {}, 'Recibiste el lote y su NFT. El lote está en ruta.'],
    ['reclamar-plazo', 'reclamarTimeout', {}, 'Reclamaste el plazo vencido. El lote quedó en ruta.'],
  ])('%s llama a %s y actualiza la ficha', async (accion, metodo, _extra, mensaje) => {
    const { escritura } = await conectarComo(TRANSPORTISTA)
    expect(await enviar(accion, { idLote: '1' })).toMatchObject({ mensaje, estado: 'ok' })
    expect(escritura[metodo]).toHaveBeenCalledWith(1n, {})
    expect(document.querySelector('[data-ficha]').hidden).toBe(false)
  })

  it('el oráculo registra la temperatura en décimas', async () => {
    const { escritura } = await conectarComo(CONSORCIO)
    expect((await enviar('registrar-temperatura', { idLote: '1', temperatura: '17,5' })).mensaje).toBe(
      'Registraste 17,5 °C. El lote está en ruta.',
    )
    expect(escritura.registrarTemperatura).toHaveBeenCalledWith(1n, 175, {})
  })

  it('el distribuidor vende una botella con su prueba de Merkle', async () => {
    const { escritura } = await conectarComo(DISTRIBUIDOR)
    expect((await enviar('vender-botella', { idLote: '1', serial: 'GR2023A-00001' })).mensaje).toBe(
      'Vendiste la botella GR2023A-00001. Si alguien intenta venderla otra vez, el contrato lo rechaza.',
    )
    expect(escritura.marcarVendida).toHaveBeenCalledWith(1n, 'GR2023A-00001', [PRUEBA], {})
  })

  it('una segunda venta del mismo serial muestra el rechazo del contrato', async () => {
    const { escritura } = await conectarComo(DISTRIBUIDOR)
    escritura.marcarVendida.mockRejectedValue({ code: 'CALL_EXCEPTION', data: INTERFAZ.encodeErrorResult('BotellaYaVendida', []) })
    expect(await enviar('vender-botella', { idLote: '1', serial: 'GR2023A-00001' })).toMatchObject({
      mensaje: 'Esa botella ya se vendió: un serial que se vende dos veces es una botella clonada.',
      estado: 'error',
    })
  })
})

describe('vista previa del lote', () => {
  const escribir = (nombre, valor, tipo) => {
    const campo = formulario('crear-lote').elements[nombre]
    campo.value = valor
    campo.dispatchEvent(new Event(tipo, { bubbles: true }))
  }

  it('calcula el SHA-256 del certificado mientras se escribe', async () => {
    montar()
    escribir('certificado', 'Lote: 100 Cabernet 2023', 'input')
    await vi.waitFor(() => expect(texto('[data-vista="hash"]')).toBe(HASH_DEMO))
    escribir('certificado', 'abc', 'input')
    await vi.waitFor(() => expect(texto('[data-vista="hash"]')).toBe('—'))
  })

  it('si se sigue escribiendo, queda el hash del último texto', async () => {
    montar()
    escribir('certificado', 'Lote: 100 Cabernet 2024', 'input')
    escribir('certificado', 'Lote: 100 Cabernet 2023', 'input')
    await vi.waitFor(() => expect(texto('[data-vista="hash"]')).toBe(HASH_DEMO))
  })

  it('calcula la raíz de Merkle al completar el código y las botellas', () => {
    montar()
    escribir('codigo', 'gr2023a', 'change')
    expect(texto('[data-vista="raiz"]')).toBe('—')
    escribir('botellas', '4', 'change')
    expect(texto('[data-vista="raiz"]')).toBe('raíz de GR2023A con 4')
  })

  it('con muchas botellas, la deja para el envío', () => {
    montar()
    escribir('codigo', 'GR2023A', 'change')
    escribir('botellas', String(BOTELLAS_VISTA_PREVIA + 1), 'change')
    expect(texto('[data-vista="raiz"]')).toBe('Se calcula al crear el lote: 1.001 botellas tardan unos segundos.')
  })
})

describe('WebMCP', () => {
  const eventoDeAgente = () =>
    Object.assign(new Event('submit', { bubbles: true, cancelable: true }), { agentInvoked: true, respondWith: vi.fn() })

  it('responde al agente el mismo mensaje que ve la persona', async () => {
    montar()
    const { mensaje, evento } = await enviar('consultar-lote', { idLote: '1' }, eventoDeAgente())
    expect(evento.respondWith).toHaveBeenCalledTimes(1)
    await expect(evento.respondWith.mock.calls[0][0]).resolves.toBe(mensaje)
  })

  it('si un campo no es válido, le responde el error de ese campo', async () => {
    montar()
    const { evento } = await enviar('consultar-lote', { idLote: '<script>' }, eventoDeAgente())
    await expect(evento.respondWith.mock.calls[0][0]).resolves.toBe('El número del lote es un entero desde 1, sin ceros a la izquierda.')
  })

  it('si el contrato rechaza, le responde el rechazo traducido', async () => {
    lectura.lote.mockRejectedValue({ code: 'NETWORK_ERROR' })
    montar()
    const { evento } = await enviar('consultar-lote', { idLote: '1' }, eventoDeAgente())
    await expect(evento.respondWith.mock.calls[0][0]).resolves.toBe('No se pudo conectar con la red. Intenta de nuevo en unos segundos.')
  })

  it('sin agente no llama respondWith', async () => {
    montar()
    const { evento } = await enviar('consultar-lote', { idLote: '1' })
    expect(evento.respondWith).toBeUndefined()
    expect(evento.defaultPrevented).toBe(true)
  })
})

/** Lo que escribe la viña al crear el lote de la demo. */
const LOTE_FORMULARIO = {
  codigo: 'gr2023a',
  cepa: 'Cabernet Sauvignon',
  botellas: '4',
  embotellado: '2025-03-15',
  precio: '0,001',
  certificado: 'Lote: 100 Cabernet 2023',
  transportista: TRANSPORTISTA,
  aduana: ADUANA,
  distribuidor: DISTRIBUIDOR,
}
