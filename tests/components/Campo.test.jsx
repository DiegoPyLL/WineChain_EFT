import React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react-dom/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Campo } from '../../src/components/Campo.jsx';
import { CAMPOS } from '../../src/lib/campos.js';

describe('src/components/Campo.jsx', () => {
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

    it('renderiza etiqueta, input y atributos desde CAMPOS sin error inicial', () => {
        act(() => {
            root.render(<Campo campo="codigo" valor="WC-01" onChange={() => {}} />);
        });

        const etiqueta = contenedor.querySelector('label');
        const input = contenedor.querySelector('input');

        expect(etiqueta?.textContent).toContain(CAMPOS.codigo.etiqueta);
        expect(input).not.toBeNull();
        expect(input?.getAttribute('name')).toBe('codigo');
        expect(input?.getAttribute('maxLength')).toBe(String(CAMPOS.codigo.maxlength));
        expect(input?.getAttribute('toolparamdescription')).toBe(CAMPOS.codigo.toolparamdescription);
        expect(input?.getAttribute('aria-invalid')).toBe('false');
        expect(contenedor.querySelector('[role="alert"]')).toBeNull();
    });

    it('muestra mensaje de error accesible (aria-invalid y role="alert") y dispara onChange', () => {
        const alCambiar = vi.fn();
        act(() => {
            root.render(
                <Campo
                    campo="codigo"
                    valor="X"
                    error="El código es demasiado corto."
                    onChange={alCambiar}
                />,
            );
        });

        const input = contenedor.querySelector('input');
        const alerta = contenedor.querySelector('[role="alert"]');

        expect(input?.getAttribute('aria-invalid')).toBe('true');
        expect(input?.getAttribute('aria-describedby')).toBe(alerta?.id);
        expect(alerta?.textContent).toBe('El código es demasiado corto.');

        act(() => {
            const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
            setter?.call(input, 'WC-2026');
            input?.dispatchEvent(new Event('change', { bubbles: true }));
        });

        expect(alCambiar).toHaveBeenCalledTimes(1);
    });

    it('lanza error claro si se solicita un campo inexistente', () => {
        expect(() => {
            act(() => {
                root.render(<Campo campo="campoInexistente" />);
            });
        }).toThrow(/no registrado en CAMPOS/i);
    });
});