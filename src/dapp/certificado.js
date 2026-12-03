import { normalizarTexto } from '../lib/campos.js';

const HEX_DIGEST_REGEX = /^(?:0x)?[0-9a-f]{64}$/;

function obtenerSubtleCrypto() {
    const subtle = globalThis.crypto?.subtle;
    if (!subtle || typeof subtle.digest !== 'function') {
        throw new Error('Web Crypto API (crypto.subtle) no está disponible en este entorno.');
    }
    return subtle;
}

export async function calcularHashCertificado(textoEntrada) {
    const textoNormalizado = normalizarTexto(textoEntrada);
    const bytes = new TextEncoder().encode(textoNormalizado);
    const digestBuffer = await obtenerSubtleCrypto().digest('SHA-256', bytes);
    const view = new Uint8Array(digestBuffer);

    let hex = '';
    for (let i = 0; i < view.length; i += 1) {
        hex += view[i].toString(16).padStart(2, '0');
    }
    return hex;
}

export function hashCertificadoABytes32(hashHex) {
    const limpio = normalizarTexto(hashHex).toLowerCase();
    if (!HEX_DIGEST_REGEX.test(limpio)) {
        throw new Error('El hash SHA-256 debe tener 64 caracteres hexadecimales.');
    }
    return limpio.startsWith('0x') ? /** @type {`0x${string}`} */ (limpio) : `0x${limpio}`;
}

export async function verificarCertificado(textoEntrada, hashEsperado) {
    const calculado = await calcularHashCertificado(textoEntrada);
    const esperado = normalizarTexto(hashEsperado).toLowerCase().replace(/^0x/, '');
    return calculado === esperado;
}