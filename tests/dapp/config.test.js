import { describe, expect, it } from 'vitest';
import { CONFIG_DEFECTO, resolverConfiguracion } from '../../src/dapp/config.js';

describe('src/dapp/config.js', () => {
    it('devuelve valores por defecto cuando no hay query params o son inválidos', () => {
        expect(resolverConfiguracion('')).toEqual(CONFIG_DEFECTO);
        expect(resolverConfiguracion(new URLSearchParams())).toEqual(CONFIG_DEFECTO);
        expect(resolverConfiguracion({ search: '' })).toEqual(CONFIG_DEFECTO);
        expect(resolverConfiguracion(null)).toEqual(CONFIG_DEFECTO);

        const invalido = resolverConfiguracion(
            '?red=mainnet&contrato=0x123&bloque=no-numero',
        );
        expect(invalido.red).toBe(CONFIG_DEFECTO.red);
        expect(invalido.direccionContrato).toBe(CONFIG_DEFECTO.direccionContrato);
        expect(invalido.bloqueDespliegue).toBe(CONFIG_DEFECTO.bloqueDespliegue);
    });

    it('aplica overrides válidos desde string, URLSearchParams o Location', () => {
        const dir = '0x1111111111111111111111111111111111111111';
        const resStr = resolverConfiguracion(`?red=local&contrato=${dir}&bloque=98765`);
        expect(resStr).toEqual({
            red: 'local',
            direccionContrato: dir,
            bloqueDespliegue: 98765n,
        });

        const params = new URLSearchParams({ red: 'sepolia', contrato: dir, bloque: '0' });
        expect(resolverConfiguracion(params).bloqueDespliegue).toBe(0n);

        expect(resolverConfiguracion({ search: '?red=LOCAL' }).red).toBe('local');
    });
});