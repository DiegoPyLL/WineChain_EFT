import { normalizarTexto } from '../lib/campos.js'

/**
 * El SHA-256 del certificado de origen como `bytes32` (`0x` y 64 caracteres). El
 * texto se normaliza antes (NFC y trim): el mismo certificado da siempre el mismo
 * hash, lo escriba quien lo escriba. Usa Web Crypto, que trae el navegador.
 */
export async function hashCertificado(texto) {
  const datos = new TextEncoder().encode(normalizarTexto(texto))
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', datos))
  return `0x${Array.from(digest, (byte) => byte.toString(16).padStart(2, '0')).join('')}`
}
