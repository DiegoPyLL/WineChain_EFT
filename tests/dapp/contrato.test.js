import { describe, expect, it } from 'vitest';
import { Contract, JsonRpcProvider } from 'ethers';
import {
    ABI_WINECHAIN,
    Estado,
    NOMBRES_ESTADO,
    NOMBRES_ROL,
    REDES,
    Rol,
    conectarContrato,
    redPorChainId,
} from '../../src/dapp/contrato.js';

describe('src/dapp/contrato.js', () => {
    it('expone enums, catálogos de red y ABI legible sin vacío', () => {
        expect(Estado.Creado).toBe(0);
        expect(NOMBRES_ESTADO[Estado.Vendido]).toBe('Vendido');
        expect(Rol.Vina).toBe(1);
        expect(NOMBRES_ROL[Rol.Oraculo]).toBe('Oraculo');
        expect(REDES.sepolia.rpcUrl).toBe('https://ethereum-sepolia-rpc.publicnode.com');
        expect(REDES.local.chainId).toBe(31337);
        expect(ABI_WINECHAIN.length).toBeGreaterThan(0);
    });

    it('resuelve redes por chainId numérico, bigint, hex o devuelve null si es desconocido', () => {
        expect(redPorChainId(11155111)).toEqual(REDES.sepolia);
        expect(redPorChainId(11155111n)).toEqual(REDES.sepolia);
        expect(redPorChainId('0xaa36a7')).toEqual(REDES.sepolia);
        expect(redPorChainId(31337)).toEqual(REDES.local);
        expect(redPorChainId(1)).toBeNull();
        expect(redPorChainId(null)).toBeNull();
        expect(redPorChainId(Number.MAX_SAFE_INTEGER + 10)).toBeNull();
    });

    it('conecta el contrato con dirección válida y rechaza runner o dirección inválidos', () => {
        const provider = new JsonRpcProvider('http://127.0.0.1:8545', 31337, { staticNetwork: true });
        const dir = '0x2222222222222222222222222222222222222222';
        const contrato = conectarContrato(provider, { direccion: dir });
        expect(contrato).toBeInstanceOf(Contract);
        expect(contrato.target).toBe(dir);

        expect(() => conectarContrato(null, { direccion: dir })).toThrow();
        expect(() => conectarContrato(provider, { direccion: '0xinvalid' })).toThrow();
    });
});