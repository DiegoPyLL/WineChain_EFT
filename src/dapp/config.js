import { normalizarTexto } from '../lib/campos.js';

const DIRECCION_HEX_REGEX = /^0x[0-9a-fA-F]{40}$/u;
const BLOQUE_ENTERO_REGEX = /^(?:0|[1-9][0-9]{0,11})$/u;

export const CONFIG_DEFECTO = Object.freeze({
    red: 'sepolia',
    direccionContrato: '0x0000000000000000000000000000000000000000',
    bloqueDespliegue: 0n,
});

export function resolverConfiguracion(fuenteBusqueda = globalThis.location?.search) {
    let params;
    if (fuenteBusqueda instanceof URLSearchParams) {
        params = fuenteBusqueda;
    } else if (typeof fuenteBusqueda === 'string') {
        const query = fuenteBusqueda.startsWith('?') ? fuenteBusqueda.slice(1) : fuenteBusqueda;
        params = new URLSearchParams(query);
    } else if (fuenteBusqueda && typeof fuenteBusqueda.search === 'string') {
        params = new URLSearchParams(
            fuenteBusqueda.search.startsWith('?') ? fuenteBusqueda.search.slice(1) : fuenteBusqueda.search,
        );
    } else {
        params = new URLSearchParams();
    }

    const redParam = normalizarTexto(params.get('red')).toLowerCase();
    const red = redParam === 'local' || redParam === 'sepolia' ? redParam : CONFIG_DEFECTO.red;

    const contratoParam = normalizarTexto(params.get('contrato'));
    const direccionContrato = DIRECCION_HEX_REGEX.test(contratoParam)
        ? contratoParam
        : CONFIG_DEFECTO.direccionContrato;

    const bloqueParam = normalizarTexto(params.get('bloque'));
    const bloqueDespliegue = BLOQUE_ENTERO_REGEX.test(bloqueParam)
        ? BigInt(bloqueParam)
        : CONFIG_DEFECTO.bloqueDespliegue;

    return Object.freeze({
        red,
        direccionContrato,
        bloqueDespliegue,
    });
}