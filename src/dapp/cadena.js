import { BrowserProvider, JsonRpcProvider, toBeHex, zeroPadValue } from 'ethers'

import { INTERFAZ, conectarContrato } from './contrato.js'
import { redPorChainId } from './redes.js'

/** Lee la red sin wallet (modo espectador). `staticNetwork` evita preguntarle la red al nodo en cada consulta. */
export const crearProveedorLectura = (red) => new JsonRpcProvider(red.rpcUrl, red.chainId, { staticNetwork: true })

/** Pide a la wallet que cambie a `red` y, si no la conoce (error 4902), que la agregue. */
export async function asegurarRed(wallet, red) {
  if (redPorChainId(await wallet.request({ method: 'eth_chainId' })) === red) return
  const chainId = toBeHex(red.chainId)
  try {
    await wallet.request({ method: 'wallet_switchEthereumChain', params: [{ chainId }] })
  } catch (error) {
    // MetaMask móvil anida el código en `data.originalError`.
    if ((error?.code ?? error?.data?.originalError?.code) !== 4902) throw error
    await wallet.request({
      method: 'wallet_addEthereumChain',
      params: [{ chainId, chainName: red.nombre, rpcUrls: [red.rpcUrl], nativeCurrency: red.moneda }],
    })
  }
}

/**
 * Conecta la wallet en `red`. Devuelve la cuenta, el contrato listo para firmar
 * con ella y el proveedor de la wallet, que también sirve para leer.
 */
export async function conectarWallet(wallet, red, direccion) {
  if (typeof wallet?.request !== 'function') {
    throw new Error('No hay una wallet en este navegador: instala MetaMask para firmar.')
  }
  const [cuenta] = await wallet.request({ method: 'eth_requestAccounts' })
  if (!cuenta) throw new Error('La wallet no compartió ninguna cuenta.')
  await asegurarRed(wallet, red)
  const proveedor = new BrowserProvider(wallet, red.chainId)
  const firmante = await proveedor.getSigner(cuenta)
  return { cuenta: firmante.address, contrato: conectarContrato(direccion, firmante), proveedor }
}

/** Envía una transacción, espera que entre en un bloque y devuelve el recibo. */
export async function enviar(contrato, metodo, args, opciones = {}) {
  const transaccion = await contrato[metodo](...args, opciones)
  return transaccion.wait()
}

/**
 * Los eventos de un lote, en orden, desde el bloque en que se desplegó el
 * contrato. En todos ellos el `loteId` es el primer tema indexado, así que el
 * nodo filtra y devuelve solo los del lote.
 */
export async function eventosDelLote(proveedor, direccion, id, desde) {
  const registros = await proveedor.getLogs({
    address: direccion,
    fromBlock: desde,
    toBlock: 'latest',
    topics: [null, zeroPadValue(toBeHex(id), 32)],
  })
  return registros.flatMap((registro) => {
    const evento = INTERFAZ.parseLog(registro)
    return evento ? [{ nombre: evento.name, args: evento.args, bloque: registro.blockNumber, tx: registro.transactionHash }] : []
  })
}
