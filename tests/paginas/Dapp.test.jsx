import React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react-dom/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Dapp } from '../../src/paginas/Dapp.jsx';

describe('src/paginas/Dapp.jsx', () => {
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

    it('renderiza secciones clave, modo espectador inicial y formularios de acción/consulta', () => {
        act(() => {
        root.render(<Dapp />);
        });

        const main = contenedor.querySelector('main[data-dapp="winechain"]');
        expect(main).not.toBeNull();
        expect(contenedor.querySelector('[data-estado-wallet]')?.getAttribute('data-estado-wallet')).toBe(
            'espectador',
        );
        expect(contenedor.querySelector('[data-accion="conectar-wallet"]')).not.toBeNull();
        expect(contenedor.querySelector('[data-accion="retirar-fondos"]')).not.toBeNull();

        const accionesEsperadas = [
            'registrar-participante',
            'aceptar-terminos',
            'crear-lote',
            'firmar-lote',
            'transferir-custodia',
            'reportar-oraculo',
            'vender-lote',
            'consultar-lote',
            'verificar-botella',
            'verificar-certificado',
        ];

        for (const accion of accionesEsperadas) {
            expect(contenedor.querySelector(`form[data-accion="${accion}"]`)).not.toBeNull();
        }

        expect(contenedor.querySelector('[data-lote-estado]')).not.toBeNull();
        expect(contenedor.querySelector('[data-lote-custodio]')).not.toBeNull();
        expect(contenedor.querySelector('[data-lote-firmas]')).not.toBeNull();
        expect(contenedor.querySelector('[data-lote-lecturas]')).not.toBeNull();
        expect(contenedor.querySelector('[data-lote-eventos]')).not.toBeNull();
    });

    it('actualiza en vivo el hash SHA-256 y la raíz de Merkle al completar código, botellas y certificado', async () => {
        act(() => {
            root.render(<Dapp />);
        });

        const inputCodigo = contenedor.querySelector('input[name="codigo"]');
        const inputBotellas = contenedor.querySelector('input[name="botellas"]');
        const inputCertificado = contenedor.querySelector('input[name="certificado"]');
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;

        await act(async () => {
            setter?.call(inputCodigo, 'WC-2026-01');
            inputCodigo?.dispatchEvent(new Event('change', { bubbles: true }));

            setter?.call(inputBotellas, '4');
            inputBotellas?.dispatchEvent(new Event('change', { bubbles: true }));

            setter?.call(inputCertificado, 'Lote: 100 Cabernet 2023');
            inputCertificado?.dispatchEvent(new Event('change', { bubbles: true }));
        });

        const hashPreview = contenedor.querySelector('[data-preview="hash-certificado"]')?.textContent;
        const merklePreview = contenedor.querySelector('[data-preview="raiz-merkle"]')?.textContent;

        expect(hashPreview).toBe(
            '0x653b7e552a36697552f7f09a116553f5cb998d56018fb0ed6b29f519f8fc525e',
        );
        expect(merklePreview).toMatch(/^0x[0-9a-f]{64}$/i);
    });
});