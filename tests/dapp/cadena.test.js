import { afterEach, describe, expect, it, vi } from 'vitest';
import {
    asegurarRedWallet,
    conectarWallet,
    crearProveedorLectura,
    enviarTransaccion,
    leerEventosDesdeDespliegue,
} from '../../src/dapp/cadena.js';
import { REDES } from '../../src/dapp/contrato.js';

function crearProveedorEip1193Falso({
    chainIdInicial = '0xaa36a7',
    cuentas = ['0x3333333333333333333333333333333333333333'],
    errorSwitchCode = null,
} = {}) {
    let chainIdActual = chainIdInicial;
    const llamadas = [];

    return {
        llamadas,
        request: vi.fn(async ({ method, params }) => {
            llamadas.push({ method, params });

            if (method === 'eth_requestAccounts') {
                return cuentas;
            }
            if (method === 'eth_chainId') {
                return chainIdActual;
            }
            if (method === 'wallet_switchEthereumChain') {
                if (errorSwitchCode !== null) {
                    const err = new Error('Chain not added');
                    err.code = errorSwitchCode;
                    throw err;
                }
                chainIdActual = params[0].chainId;
                return null;
            }
            if (method === 'wallet_addEthereumChain') {
                chainIdActual = params[0].chainId;
                return null;
            }
            if (method === 'eth_call') {
                return '0x';
            }
            throw new Error(`Método EIP-1193 no mockeado: ${method}`);
        }),
    };
}

describe('src/dapp/cadena.js', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
    });

    it('crea proveedor de lectura sin wallet (modo espectador)', () => {
        const provSepolia = crearProveedorLectura({ red: 'sepolia' });
        expect(provSepolia._getConnection().url).toBe(REDES.sepolia.rpcUrl);

        const provFallback = crearProveedorLectura({ red: 'desconocida' });
        expect(provFallback._getConnection().url).toBe(REDES.sepolia.rpcUrl);
    });

    it('asegura red cuando ya coincide, cuando cambia o cuando agrega red (error 4902)', async () => {
        const eipOk = crearProveedorEip1193Falso({ chainIdInicial: '0xaa36a7' });
        await asegurarRedWallet(eipOk, REDES.sepolia);
        expect(eipOk.llamadas.some((l) => l.method === 'wallet_switchEthereumChain')).toBe(false);

        const eipAdd = crearProveedorEip1193Falso({
            chainIdInicial: '0x1',
            errorSwitchCode: 4902,
        });

        eipAdd.request.mockImplementationOnce(async () => '0x1');
        eipAdd.request.mockImplementationOnce(async () => {
            const err = new Error('Unrecognized chain');
            err.code = 4902;
            throw err;
        });
        eipAdd.request.mockImplementationOnce(async () => null);
        eipAdd.request.mockImplementationOnce(async () => null);

        await asegurarRedWallet(eipAdd, REDES.local);
        expect(eipAdd.request).toHaveBeenCalledWith(
            expect.objectContaining({ method: 'wallet_addEthereumChain' }),
        );
    });

    it('conecta wallet con proveedor inyectado o globalThis.ethereum y valida errores', async () => {
        const dirContrato = '0x4444444444444444444444444444444444444444';
        const eip = crearProveedorEip1193Falso({ chainIdInicial: '0xaa36a7' });

        const conexion = await conectarWallet({
            red: 'sepolia',
            direccionContrato: dirContrato,
            proveedorInyectado: eip,
        });

        expect(conexion.cuenta).toBe('0x3333333333333333333333333333333333333333');
        expect(conexion.red.clave).toBe('sepolia');
        expect(conexion.contrato.target).toBe(dirContrato);

        const sinCuentas = crearProveedorEip1193Falso({ cuentas: [] });
        await expect(
            conectarWallet({ direccionContrato: dirContrato, proveedorInyectado: sinCuentas }),
        ).rejects.toThrow();

        vi.stubGlobal('ethereum', undefined);
        await expect(conectarWallet({ direccionContrato: dirContrato })).rejects.toThrow();
    });

    it('envía transacciones con o sin value, espera recibo y lee eventos ordenados', async () => {
        const waitMock = vi.fn(async () => ({ hash: '0xhash1', status: 1 }));
        const crearLoteFn = vi.fn(async () => ({ hash: '0xhash1', wait: waitMock }));
        const comprarLoteFn = vi.fn(async () => ({ hash: '0xhash2', wait: waitMock }));

        const contratoMock = {
            crearLote: crearLoteFn,
            comprarLote: comprarLoteFn,
            queryFilter: vi.fn(async () => [
                {
                    eventName: 'LoteCreado',
                    blockNumber: 120,
                    logIndex: 2,
                    transactionHash: '0xtx2',
                    args: [1n],
                },
                {
                    fragment: { name: 'LoteFirmado' },
                    blockNumber: 115,
                    logIndex: 1,
                    transactionHash: '0xtx1',
                    args: [1n],
                },
            ]),
        };

        const tx1 = await enviarTransaccion(contratoMock, 'crearLote', ['WC-01']);
        expect(tx1.hash).toBe('0xhash1');
        expect(crearLoteFn).toHaveBeenCalledWith('WC-01');
        expect(waitMock).toHaveBeenCalledWith(1);

        await enviarTransaccion(contratoMock, 'comprarLote', [1n], { value: 1000n, confirmaciones: 2 });
        expect(comprarLoteFn).toHaveBeenCalledWith(1n, { value: 1000n });
        expect(waitMock).toHaveBeenCalledWith(2);

        await expect(enviarTransaccion(contratoMock, 'metodoInexistente')).rejects.toThrow();

        const eventos = await leerEventosDesdeDespliegue(contratoMock, { desdeBloque: 100n });
        expect(eventos).toHaveLength(2);
        expect(eventos[0].nombre).toBe('LoteFirmado');
        expect(eventos[0].bloque).toBe(115);
        expect(eventos[1].nombre).toBe('LoteCreado');
        expect(eventos[1].bloque).toBe(120);

        await expect(leerEventosDesdeDespliegue(null)).rejects.toThrow();
    });
});