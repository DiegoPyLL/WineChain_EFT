import { describe, expect, it } from 'vitest';
import { CAMPOS, LIMITES, normalizarTexto, validarFormulario } from '../../src/lib/campos.js';

describe('src/lib/campos.js', () => {
    describe('normalizarTexto', () => {
        it('aplica NFC y trim, y devuelve cadena vacía para null/undefined', () => {
            expect(normalizarTexto(null)).toBe('');
            expect(normalizarTexto(undefined)).toBe('');
            expect(normalizarTexto('  Carme\u0301ne\u0300re  ')).toBe('Carménère');
        });
    });

    describe('validación por campo (válidos, inválidos, límites y hostiles)', () => {
        it('valida direccion', () => {
            const ok = CAMPOS.direccion.validar('  0xAbCdEf1234567890AbCdEf1234567890AbCdEf12  ');
            expect(ok.valido).toBe(true);
            expect(ok.valor).toBe('0xAbCdEf1234567890AbCdEf1234567890AbCdEf12');

            expect(CAMPOS.direccion.validar('').valido).toBe(false);
            expect(CAMPOS.direccion.validar('0x1234').valido).toBe(false);
            expect(CAMPOS.direccion.validar(`0x${'g'.repeat(40)}`).valido).toBe(false);
            expect(CAMPOS.direccion.validar(`0x${'a'.repeat(5000)}`).valido).toBe(false);
        });

        it('valida idLote', () => {
            const ok = CAMPOS.idLote.validar('999999999');
            expect(ok.valido).toBe(true);
            expect(ok.valor).toBe(999999999n);

            expect(CAMPOS.idLote.validar('0').valido).toBe(false);
            expect(CAMPOS.idLote.validar('01').valido).toBe(false);
            expect(CAMPOS.idLote.validar('-1').valido).toBe(false);
            expect(CAMPOS.idLote.validar('1000000000').valido).toBe(false);
            expect(CAMPOS.idLote.validar('9'.repeat(2000)).valido).toBe(false);
        });

        it('valida codigo con normalización a mayúsculas', () => {
            const minOk = CAMPOS.codigo.validar('w01');
            expect(minOk.valido).toBe(true);
            expect(minOk.valor).toBe('W01');

            const maxOk = CAMPOS.codigo.validar('A'.repeat(LIMITES.CODIGO_MAX));
            expect(maxOk.valido).toBe(true);

            expect(CAMPOS.codigo.validar('AB').valido).toBe(false);
            expect(CAMPOS.codigo.validar('A'.repeat(LIMITES.CODIGO_MAX + 1)).valido).toBe(false);
            expect(CAMPOS.codigo.validar('WC\u0000-01').valido).toBe(false);
        });

        it('valida cepa con caracteres Unicode NFC', () => {
            const ok = CAMPOS.cepa.validar('Carme\u0301ne\u0300re');
            expect(ok.valido).toBe(true);
            expect(ok.valor).toBe('Carménère');

            expect(CAMPOS.cepa.validar('Ab').valido).toBe(false);
            expect(CAMPOS.cepa.validar('X'.repeat(LIMITES.CEPA_MAX + 1)).valido).toBe(false);
            expect(CAMPOS.cepa.validar('<script>alert(1)</script>').valido).toBe(false);
        });

        it('valida botellas en bordes y fuera de rango', () => {
            expect(CAMPOS.botellas.validar('1')).toMatchObject({ valido: true, valor: 1 });
            expect(CAMPOS.botellas.validar('100000')).toMatchObject({ valido: true, valor: 100000 });
            expect(CAMPOS.botellas.validar('0').valido).toBe(false);
            expect(CAMPOS.botellas.validar('100001').valido).toBe(false);
            expect(CAMPOS.botellas.validar('1'.repeat(3000)).valido).toBe(false);
        });

        it('valida fecha gregoriana y rechaza fechas inexistentes o hostiles', () => {
            expect(CAMPOS.fecha.validar('2024-02-29').valido).toBe(true);
            expect(CAMPOS.fecha.validar('2023-02-29').valido).toBe(false);
            expect(CAMPOS.fecha.validar('2026-13-01').valido).toBe(false);
            expect(CAMPOS.fecha.validar('2026-12-03\n').valido).toBe(false);
            expect(CAMPOS.fecha.validar('2026-12-03'.padEnd(2000, '0')).valido).toBe(false);
        });

        it('valida temperatura en centésimas y rechaza fuera de límites', () => {
            expect(CAMPOS.temperatura.validar('-30')).toMatchObject({ valido: true, valor: -3000 });
            expect(CAMPOS.temperatura.validar('60')).toMatchObject({ valido: true, valor: 6000 });
            expect(CAMPOS.temperatura.validar('14.5')).toMatchObject({ valido: true, valor: 1450 });
            expect(CAMPOS.temperatura.validar('-30.01').valido).toBe(false);
            expect(CAMPOS.temperatura.validar('60.01').valido).toBe(false);
            expect(CAMPOS.temperatura.validar('1.1.1.1.1.1.1.1').valido).toBe(false);
        });

        it('valida precio positivo y rechaza cero, negativos o excesivos', () => {
            expect(CAMPOS.precio.validar('0.00000001').valido).toBe(true);
            expect(CAMPOS.precio.validar('0').valido).toBe(false);
            expect(CAMPOS.precio.validar('-5').valido).toBe(false);
            expect(CAMPOS.precio.validar('9'.repeat(LIMITES.PRECIO_MAX_CHARS + 1)).valido).toBe(false);
        });

        it('valida serial y certificado', () => {
            expect(CAMPOS.serial.validar('wc-2026-001:0001')).toMatchObject({
                valido: true,
                valor: 'WC-2026-001:0001',
            });
            expect(CAMPOS.serial.validar('A'.repeat(LIMITES.SERIAL_MAX + 1)).valido).toBe(false);

            expect(CAMPOS.certificado.validar('Lote: 100 Cabernet 2023').valido).toBe(true);
            expect(CAMPOS.certificado.validar('abc').valido).toBe(false);
            expect(CAMPOS.certificado.validar('A'.repeat(LIMITES.CERTIFICADO_MAX + 1)).valido).toBe(false);
            expect(CAMPOS.certificado.validar('Certificado\u0000inválido').valido).toBe(false);
        });
    });

    describe('validarFormulario', () => {
        it('retorna valores normalizados cuando todo es válido y el primer error cuando falla', () => {
            const ok = validarFormulario(
                { codigo: 'wc-01', botellas: '12' },
                ['codigo', 'botellas'],
            );
            expect(ok.valido).toBe(true);
            expect(ok.valores).toEqual({ codigo: 'WC-01', botellas: 12 });
            expect(ok.primerError).toBeNull();

            const err = validarFormulario(
                { codigo: 'x', botellas: '0' },
                ['codigo', 'botellas'],
            );
            expect(err.valido).toBe(false);
            expect(err.primerError?.campo).toBe('codigo');
            expect(err.errores.botellas).toBeTruthy();
        });
    });
});