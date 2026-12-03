import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { iniciarDapp } from '../../src/dapp/dapp.js';
import { Estado } from '../../src/dapp/contrato.js';

function construirDomDapp() {
    document.body.innerHTML = `
        <main data-dapp="winechain" data-red="sepolia">
            <div data-estado-wallet="espectador">
                <span data-wallet-modo>Modo espectador</span>
                <button type="button" data-accion="conectar-wallet">Conectar</button>
                <button type="button" data-accion="cambiar-red" data-red-objetivo="local">Cambiar</button>
                <div role="status" aria-live="polite" data-resultado="wallet"></div>
            </div>

            <form data-accion="crear-lote">
                <div data-campo="codigo">
                    <input name="codigo" value="" />
                </div>
                <div data-campo="cepa">
                    <input name="cepa" value="" />
                </div>
                <div data-campo="botellas">
                    <input name="botellas" value="" />
                </div>
                <div data-campo="fecha">
                    <input name="fecha" value="" />
                </div>
                <div data-campo="certificado">
                    <input name="certificado" value="" />
                </div>
                <div data-campo="precio">
                    <input name="precio" value="" />
                </div>
                <button type="submit">Crear lote</button>
                <div role="status" aria-live="polite" data-resultado="crear-lote"></div>
            </form>

            <form data-accion="consultar-lote">
                <div data-campo="idLote">
                    <input name="idLote" value="" />
                </div>
                <button type="submit">Consultar lote</button>
                <div role="status" aria-live="polite" data-resultado="consultar-lote"></div>
            </form>

            <div data-detalle-lote>
                <span data-lote-estado>—</span>
                <span data-lote-custodio>—</span>
                <ul data-lote-firmas></ul>
                <ul data-lote-lecturas></ul>
                <ol data-lote-eventos></ol>
            </div>

            <button type="button" data-accion="retirar-fondos">Retirar</button>
            <div role="status" aria-live="polite" data-resultado="retirar-fondos"></div>
        </main>
    `;
    return document.querySelector('[data-dapp]');
}

function crearEip1193Mock(cuenta = '0x5555555555555555555555555555555555555555') {
    return {
        request: vi.fn(async ({ method }) => {
            if (method === 'eth_requestAccounts') return [cuenta];
            if (method === 'eth_chainId') return '0xaa36a7';
            return null;
        }),
    };
}

describe('src/dapp/dapp.js', () => {
    let contenedor;
    let instancia;

    beforeEach(() => {
        contenedor = construirDomDapp();
    });

    afterEach(() => {
        instancia?.destruir();
        instancia = null;
        document.body.innerHTML = '';
        vi.restoreAllMocks();
    });

    it('retorna null si no se encuentra contenedor DApp', () => {
        document.body.innerHTML = '<div>Sin DApp</div>';
        expect(iniciarDapp()).toBeNull();
    });

    it('valida campos inválidos, marca aria-invalid y enfoca el primer campo con error', () => {
        instancia = iniciarDapp(contenedor, { fuenteBusqueda: '?red=sepolia' });
        const form = contenedor.querySelector('form[data-accion="crear-lote"]');
        const inputCodigo = form.querySelector('input[name="codigo"]');
        const focusSpy = vi.spyOn(inputCodigo, 'focus');

        inputCodigo.value = 'x'; // inválido (< 3 chars)
        form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

        expect(inputCodigo.getAttribute('aria-invalid')).toBe('true');
        expect(focusSpy).toHaveBeenCalledTimes(1);
        expect(contenedor.querySelector('[data-resultado="crear-lote"]')?.textContent).toBeTruthy();
    });

    it('conecta wallet con mock EIP-1193 y cambia estado a conectada', async () => {
        const eip = crearEip1193Mock();
        instancia = iniciarDapp(contenedor, {
            fuenteBusqueda: '?red=sepolia&contrato=0x6666666666666666666666666666666666666666',
            proveedorInyectado: eip,
        });

        const btnConectar = contenedor.querySelector('[data-accion="conectar-wallet"]');
        btnConectar.dispatchEvent(new Event('click', { bubbles: true }));

        await vi.waitFor(() => {
            expect(
                contenedor.querySelector('[data-estado-wallet]')?.getAttribute('data-estado-wallet'),
            ).toBe('conectada');
        });
        expect(contenedor.querySelector('[data-resultado="wallet"]')?.textContent).toContain('conectada');
    });

    it('consulta un lote y renderiza estado, custodio, firmas, lecturas y línea de tiempo de eventos', async () => {
        instancia = iniciarDapp(contenedor, {
            fuenteBusqueda: '?red=sepolia&contrato=0x6666666666666666666666666666666666666666&bloque=100',
        });

        instancia.sesion.contratoLectura = {
            consultarLote: vi.fn(async () => ({
                id: 1n,
                codigo: 'WC-2026-001',
                cantidadBotellas: 12n,
                hashCertificado: '0x' + '11'.repeat(32),
                raizMerkle: '0x' + '22'.repeat(32),
                custodioActual: '0x7777777777777777777777777777777777777777',
                estado: Estado.EnCustodia,
                ultimaTemperatura: 1250n,
            })),
            queryFilter: vi.fn(async () => [
                {
                    eventName: 'LoteFirmado',
                    blockNumber: 105,
                    logIndex: 0,
                    transactionHash: '0xtxfirmado',
                    args: [1n, '0x8888888888888888888888888888888888888888'],
                },
                {
                    eventName: 'TemperaturaReportada',
                    blockNumber: 110,
                    logIndex: 1,
                    transactionHash: '0xtxtemp',
                    args: [1n, 1250n, Estado.EnCustodia],
                },
            ]),
        };

        const formConsulta = contenedor.querySelector('form[data-accion="consultar-lote"]');
        formConsulta.querySelector('input[name="idLote"]').value = '1';
        formConsulta.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

        await vi.waitFor(() => {
            expect(contenedor.querySelector('[data-lote-estado]')?.textContent).toBe('EnCustodia');
        });

        expect(contenedor.querySelector('[data-lote-custodio]')?.textContent).toContain('0x7777');
        expect(contenedor.querySelectorAll('[data-lote-firmas] li')).toHaveLength(1);
        expect(contenedor.querySelectorAll('[data-lote-lecturas] li')).toHaveLength(1);
        expect(contenedor.querySelectorAll('[data-lote-eventos] li')).toHaveLength(2);
    });

    it('envía crear-lote y retirar-fondos mediante contrato de escritura y refresca estado', async () => {
        const eip = crearEip1193Mock();
        instancia = iniciarDapp(contenedor, {
            fuenteBusqueda: '?red=sepolia&contrato=0x6666666666666666666666666666666666666666',
            proveedorInyectado: eip,
        });

        const waitMock = vi.fn(async () => ({ hash: '0xtxok', status: 1 }));
        const crearLoteMock = vi.fn(async () => ({ hash: '0xtxcrear', wait: waitMock }));
        const retirarFondosMock = vi.fn(async () => ({ hash: '0xtxretiro', wait: waitMock }));

        instancia.sesion.conectada = true;
        instancia.sesion.cuenta = '0x5555555555555555555555555555555555555555';
        instancia.sesion.contratoEscritura = {
            crearLote: crearLoteMock,
            retirarFondos: retirarFondosMock,
        };

        const formCrear = contenedor.querySelector('form[data-accion="crear-lote"]');
        formCrear.querySelector('input[name="codigo"]').value = 'WC-2026-09';
        formCrear.querySelector('input[name="cepa"]').value = 'Cabernet Sauvignon';
        formCrear.querySelector('input[name="botellas"]').value = '4';
        formCrear.querySelector('input[name="fecha"]').value = '2026-12-03';
        formCrear.querySelector('input[name="certificado"]').value = 'Lote: 100 Cabernet 2023';
        formCrear.querySelector('input[name="precio"]').value = '0.5';

        formCrear.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

        await vi.waitFor(() => {
            expect(crearLoteMock).toHaveBeenCalledTimes(1);
        });
        expect(contenedor.querySelector('[data-resultado="crear-lote"]')?.textContent).toContain(
            'WC-2026-09',
        );

        const btnRetirar = contenedor.querySelector('[data-accion="retirar-fondos"]');
        btnRetirar.dispatchEvent(new Event('click', { bubbles: true }));

        await vi.waitFor(() => {
            expect(retirarFondosMock).toHaveBeenCalledTimes(1);
        });
        expect(contenedor.querySelector('[data-resultado="retirar-fondos"]')?.textContent).toContain(
            '0xtxretiro',
        );
    });
});