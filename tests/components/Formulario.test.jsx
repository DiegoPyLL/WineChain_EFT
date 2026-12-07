import React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react-dom/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Formulario } from '../../src/components/Formulario.jsx';

describe('src/components/Formulario.jsx', () => {
    let contenedor;
    let root;

    beforeEach(() => {
        contenedor = document.createElement('div');
        document.body.appendChild(contenedor);
        root = createRoot(contenedor);
    });

    afterEach(() => {
        act(() => {
            root.unmount();
        });
        contenedor.remove();
        vi.restoreAllMocks();
    });

    it('configura atributos WebMCP y omite toolautosubmit en formularios de mutación', () => {
        const alEnviar = vi.fn((e) => e.preventDefault());

        act(() => {
            root.render(
                <Formulario
                    accion="firmar-lote"
                    toolname="firmar_lote_exportacion"
                    tooldescription="Firma un lote en la red."
                    textoBoton="Firmar lote"
                    campos={['idLote']}
                    valores={{ idLote: '7' }}
                    resultado="Listo para firmar"
                    estadoResultado="ok"
                    onSubmit={alEnviar}
                />,
            );
        });

        const form = contenedor.querySelector('form[data-accion="firmar-lote"]');
        const regionLive = contenedor.querySelector('[data-resultado="firmar-lote"]');
        const boton = contenedor.querySelector('button[type="submit"]');

        expect(form?.getAttribute('toolname')).toBe('firmar_lote_exportacion');
        expect(form?.getAttribute('tooldescription')).toBe('Firma un lote en la red.');
        expect(form?.hasAttribute('toolautosubmit')).toBe(false);
        expect(regionLive?.getAttribute('aria-live')).toBe('polite');
        expect(regionLive?.textContent).toBe('Listo para firmar');

        act(() => {
            boton?.click();
        });
        expect(alEnviar).toHaveBeenCalledTimes(1);
    });

    it('incluye toolautosubmit="true" cuando esConsulta es true y permite cambios en campos', () => {
        const alCambiar = vi.fn();

        act(() => {
            root.render(
                <Formulario
                    accion="consultar-lote"
                    toolname="consultar_estado_lote"
                    tooldescription="Consulta el estado de un lote."
                    esConsulta
                    textoBoton="Consultar lote"
                    campos={['idLote']}
                    onChangeCampo={alCambiar}
                />,
            );
        });

        const form = contenedor.querySelector('form[data-accion="consultar-lote"]');
        const input = contenedor.querySelector('input[name="idLote"]');

        expect(form?.getAttribute('toolautosubmit')).toBe('true');

        act(() => {
            const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
            setter?.call(input, '12');
            input?.dispatchEvent(new Event('change', { bubbles: true }));
        });

        expect(alCambiar).toHaveBeenCalledWith('idLote', '12');
    });
});