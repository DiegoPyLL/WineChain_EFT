import { describe, expect, it } from 'vitest';
import {
    crearArbolSeriales,
    obtenerPruebaSerial,
    obtenerRaizMerkle,
    seriales,
    verificarSerialEnArbol,
} from '../../src/dapp/merkle.js';

describe('src/dapp/merkle.js', () => {
    it('genera n seriales deterministas con padding según cantidad', () => {
        const lista = seriales('wc-2026-01', 10);
        expect(lista).toHaveLength(10);
        expect(lista[0]).toBe('WC-2026-01:01');
        expect(lista[9]).toBe('WC-2026-01:10');

        expect(() => seriales('X', 5)).toThrow();
        expect(() => seriales('WC-2026-01', 0)).toThrow();
    });

    it('construye árbol StandardMerkleTree ["string"], genera prueba y verifica inclusión', () => {
        const lista = seriales('WC-2026-01', 4);
        const arbol = crearArbolSeriales(lista);
        const raiz = obtenerRaizMerkle(lista);
        expect(raiz).toBe(arbol.root);

        const prueba = obtenerPruebaSerial(lista, lista[1]);
        expect(verificarSerialEnArbol(raiz, lista[1], prueba)).toBe(true);
        expect(verificarSerialEnArbol(raiz, lista[0], prueba)).toBe(false);
        expect(verificarSerialEnArbol(raiz, 'WC-2026-01:99', [])).toBe(false);

        expect(() => crearArbolSeriales([])).toThrow();
        expect(() => obtenerPruebaSerial(lista, 'WC-2026-01:99')).toThrow();
    });
});