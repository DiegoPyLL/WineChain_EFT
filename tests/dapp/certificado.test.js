import { afterEach, describe, expect, it, vi } from 'vitest';
import {
    calcularHashCertificado,
    hashCertificadoABytes32,
    verificarCertificado,
} from '../../src/dapp/certificado.js';

describe('src/dapp/certificado.js', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('calcula el hash SHA-256 exacto del ejemplo del EP1', async () => {
        const hash = await calcularHashCertificado('Lote: 100 Cabernet 2023');
        expect(hash).toBe('653b7e552a36697552f7f09a116553f5cb998d56018fb0ed6b29f519f8fc525e');
    });

    it('normaliza con NFC y trim antes de calcular el hash', async () => {
        const h1 = await calcularHashCertificado('Certificado Carménère 2024');
        const h2 = await calcularHashCertificado('  Certificado Carme\u0301ne\u0300re 2024  ');
        expect(h1).toBe(h2);
    });

    it('convierte a bytes32 y verifica certificados válidos o alterados', async () => {
        const texto = 'Lote: 100 Cabernet 2023';
        const hash = await calcularHashCertificado(texto);
        const b32 = hashCertificadoABytes32(hash);
        expect(b32).toBe(`0x${hash}`);
        expect(hashCertificadoABytes32(b32)).toBe(b32);

        await expect(verificarCertificado(texto, b32)).resolves.toBe(true);
        await expect(verificarCertificado('Lote: 101 Cabernet 2023', b32)).resolves.toBe(false);
        expect(() => hashCertificadoABytes32('1234')).toThrow();
    });

    it('lanza error si Web Crypto no está disponible', async () => {
        vi.stubGlobal('crypto', {});
        await expect(calcularHashCertificado('Lote: 100 Cabernet 2023')).rejects.toThrow();
    });
});