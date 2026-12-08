import { BrowserProvider, JsonRpcProvider, id, toBeHex, zeroPadValue } from 'ethers'
import { describe, expect, it, vi } from 'vitest'

import { asegurarRed, conectarWallet, crearProveedorLectura, enviar, eventosDelLote } from '../../src/dapp/cadena.js'
import { INTERFAZ } from '../../src/dapp/contrato.js'
import { REDES } from '../../src/dapp/redes.js'

const CUENTA = '0xab8483f64d9c6d1ecf9b849ae677dd3315835cb2'
const CONTRATO = '0x5FbDB2315678afecb367f032d93F642f64180aa3'

/** Una wallet EIP-1193 de mentira: responde según `respuestas` y anota cada petición. */
function walletFalsa(respuestas = {}) {
  const base = { eth_chainId: '0x7a69', eth_requestAccounts: [CUENTA], eth_accounts: [CUENTA] }
  const todas = { ...base, ...respuestas }
  return {
    request: vi.fn(async ({ method }) => {
      const respuesta = todas[method]
      if (respuesta instanceof Error) throw respuesta
      return typeof respuesta === 'function' ? respuesta() : respuesta
    }),
  }
}

const metodos = (wallet) => wallet.request.mock.calls.map(([{ method }]) => method)
const conCodigo = (code, anidado = false) =>
  Object.assign(new Error('rechazado'), anidado ? { data: { originalError: { code } } } : { code })

describe('crearProveedorLectura', () => {
  it('lee la red sin preguntarle cuál es', async () => {
    const proveedor = crearProveedorLectura(REDES.sepolia)
    expect(proveedor).toBeInstanceOf(JsonRpcProvider)
    expect((await proveedor.getNetwork()).chainId).toBe(11155111n)
    proveedor.destroy()
  })
})

describe('asegurarRed', () => {
  it('no pide nada si la wallet ya está en la red', async () => {
    const wallet = walletFalsa()
    await asegurarRed(wallet, REDES.local)
    expect(metodos(wallet)).toEqual(['eth_chainId'])
  })

  it('pide cambiar de red si está en otra', async () => {
    const wallet = walletFalsa({ eth_chainId: '0x1', wallet_switchEthereumChain: null })
    await asegurarRed(wallet, REDES.sepolia)
    expect(wallet.request).toHaveBeenLastCalledWith({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: '0xaa36a7' }],
    })
  })

  it.each([
    ['en el error', false],
    ['anidado, como MetaMask móvil', true],
  ])('si la wallet no conoce la red (4902 %s), pide agregarla', async (_caso, anidado) => {
    const wallet = walletFalsa({ eth_chainId: '0x1', wallet_switchEthereumChain: conCodigo(4902, anidado), wallet_addEthereumChain: null })
    await asegurarRed(wallet, REDES.local)
    expect(wallet.request).toHaveBeenLastCalledWith({
      method: 'wallet_addEthereumChain',
      params: [
        {
          chainId: '0x7a69',
          chainName: 'Hardhat local',
          rpcUrls: ['http://127.0.0.1:8545'],
          nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
        },
      ],
    })
  })

  it('si la persona rechaza el cambio, el error sigue su curso', async () => {
    const rechazo = conCodigo(4001)
    const wallet = walletFalsa({ eth_chainId: '0x1', wallet_switchEthereumChain: rechazo })
    await expect(asegurarRed(wallet, REDES.sepolia)).rejects.toBe(rechazo)
    expect(metodos(wallet)).not.toContain('wallet_addEthereumChain')
  })

  it('si falla sin código, el error sigue su curso', async () => {
    const wallet = walletFalsa({ eth_chainId: '0x1', wallet_switchEthereumChain: new Error('sin código') })
    await expect(asegurarRed(wallet, REDES.sepolia)).rejects.toThrow('sin código')
  })
})

describe('conectarWallet', () => {
  it.each([
    ['no hay wallet', undefined],
    ['la wallet no tiene request', {}],
  ])('pide instalar MetaMask si %s', async (_caso, wallet) => {
    await expect(conectarWallet(wallet, REDES.local, CONTRATO)).rejects.toThrow(
      'No hay una wallet en este navegador: instala MetaMask para firmar.',
    )
  })

  it('falla con un mensaje claro si la wallet no comparte cuentas', async () => {
    await expect(conectarWallet(walletFalsa({ eth_requestAccounts: [] }), REDES.local, CONTRATO)).rejects.toThrow(
      'La wallet no compartió ninguna cuenta.',
    )
  })

  it('devuelve la cuenta, el contrato firmado por ella y el proveedor de la wallet', async () => {
    const wallet = walletFalsa()
    const { cuenta, contrato, proveedor } = await conectarWallet(wallet, REDES.local, CONTRATO)

    expect(cuenta.toLowerCase()).toBe(CUENTA)
    expect(proveedor).toBeInstanceOf(BrowserProvider)
    expect(await contrato.getAddress()).toBe(CONTRATO)
    expect((await contrato.runner.getAddress()).toLowerCase()).toBe(CUENTA)
    expect(metodos(wallet).slice(0, 2)).toEqual(['eth_requestAccounts', 'eth_chainId'])
  })
})

describe('enviar', () => {
  it('llama la función con sus argumentos y opciones, y espera el recibo', async () => {
    const recibo = { status: 1 }
    const contrato = { firmar: vi.fn(async () => ({ wait: async () => recibo })) }
    expect(await enviar(contrato, 'firmar', [1n], { value: 5n })).toBe(recibo)
    expect(contrato.firmar).toHaveBeenCalledWith(1n, { value: 5n })
  })

  it('sin opciones manda un objeto vacío, que ethers toma como opciones', async () => {
    const contrato = { retirar: vi.fn(async () => ({ wait: async () => null })) }
    await enviar(contrato, 'retirar', [])
    expect(contrato.retirar).toHaveBeenCalledWith({})
  })

  it('si la wallet o el contrato rechazan, el error sigue su curso', async () => {
    const error = new Error('rechazada')
    const contrato = { firmar: vi.fn(async () => Promise.reject(error)) }
    await expect(enviar(contrato, 'firmar', [1n])).rejects.toBe(error)
  })
})

describe('eventosDelLote', () => {
  const VINA = '0xAb8483F64d9C6d1EcF9b849Ae677dD3315835cb2'
  const registro = (nombre, args, bloque) => ({
    ...INTERFAZ.encodeEventLog(nombre, args),
    blockNumber: bloque,
    transactionHash: `0x${String(bloque).padStart(64, '0')}`,
  })

  it('pide al nodo solo los eventos del lote, desde el despliegue', async () => {
    const proveedor = { getLogs: vi.fn(async () => []) }
    await eventosDelLote(proveedor, CONTRATO, 7n, 100n)
    expect(proveedor.getLogs).toHaveBeenCalledWith({
      address: CONTRATO,
      fromBlock: 100n,
      toBlock: 'latest',
      topics: [null, zeroPadValue(toBeHex(7n), 32)],
    })
  })

  it('decodifica cada evento con su nombre, argumentos, bloque y transacción', async () => {
    const proveedor = {
      getLogs: async () => [
        registro('LoteCreado', [1n, VINA, 'GR2023A', 4, 10n ** 15n], 10),
        registro('Lectura', [1n, -15, VINA], 11),
      ],
    }
    const eventos = await eventosDelLote(proveedor, CONTRATO, 1n, 0n)
    expect(eventos.map(({ nombre, bloque }) => [nombre, bloque])).toEqual([
      ['LoteCreado', 10],
      ['Lectura', 11],
    ])
    expect(eventos[0].args.codigo).toBe('GR2023A')
    expect(eventos[1].args.decimas).toBe(-15n)
    expect(eventos[1].tx).toBe(`0x${'11'.padStart(64, '0')}`)
  })

  it('descarta los eventos que la DApp no conoce, como el Transfer del NFT', async () => {
    const transfer = { topics: [id('Transfer(address,address,uint256)')], data: '0x', blockNumber: 1, transactionHash: '0x' }
    const eventos = await eventosDelLote({ getLogs: async () => [transfer] }, CONTRATO, 1n, 0n)
    expect(eventos).toEqual([])
  })
})
