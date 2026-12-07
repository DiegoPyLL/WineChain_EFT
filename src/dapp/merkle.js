import { StandardMerkleTree } from '@openzeppelin/merkle-tree';
import { CAMPOS, normalizarTexto } from '../lib/campos.js';

export const TIPO_HOJA_MERKLE = ['string'];

export function seriales(codigo, cantidadBotellas) {
    const validacionCodigo = CAMPOS.codigo.validar(codigo);
    if (!validacionCodigo.valido) {
        throw new Error(validacionCodigo.error);
    }

    const validacionCantidad = CAMPOS.botellas.validar(cantidadBotellas);
    if (!validacionCantidad.valido) {
        throw new Error(validacionCantidad.error);
    }

    const total = Number(validacionCantidad.valor);
    const ancho = String(total).length;
    const lista = [];

    for (let i = 1; i <= total; i += 1) {
        const correlativo = String(i).padStart(ancho, '0');
        lista.push(`${validacionCodigo.valor}:${correlativo}`);
    }

    return lista;
}

export function crearArbolSeriales(listaSeriales) {
    if (!Array.isArray(listaSeriales) || listaSeriales.length === 0) {
        throw new Error('Se requiere al menos un serial para construir el árbol de Merkle.');
    }

    const hojas = listaSeriales.map((item) => {
        const validacion = CAMPOS.serial.validar(item);
        if (!validacion.valido) {
            throw new Error(validacion.error);
        }
        return [validacion.valor];
    });

    return StandardMerkleTree.of(hojas, TIPO_HOJA_MERKLE);
}

export function obtenerRaizMerkle(listaSeriales) {
    const arbol = crearArbolSeriales(listaSeriales);
    return arbol.root;
}

export function obtenerPruebaSerial(listaSeriales, serialBuscado) {
    const validacion = CAMPOS.serial.validar(serialBuscado);
    if (!validacion.valido) {
        throw new Error(validacion.error);
    }

    const arbol = crearArbolSeriales(listaSeriales);
    for (const [indice, valor] of arbol.entries()) {
        if (valor[0] === validacion.valor) {
            return arbol.getProof(indice);
        }
    }

    throw new Error(`El serial "${validacion.valor}" no pertenece al lote.`);
}

export function verificarSerialEnArbol(raizMerkle, serialBuscado, prueba) {
    const raizLimpia = normalizarTexto(raizMerkle);
    const validacion = CAMPOS.serial.validar(serialBuscado);
    if (!raizLimpia || !validacion.valido || !Array.isArray(prueba)) {
        return false;
    }

    try {
        return StandardMerkleTree.verify(raizLimpia, TIPO_HOJA_MERKLE, [validacion.valor], prueba);
    } catch {
        return false;
    }
}