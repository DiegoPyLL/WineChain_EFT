import { BrowserProvider, JsonRpcProvider } from 'ethers';
import { resolverConfiguracion } from './config.js';
import { REDES, conectarContrato, redPorChainId } from './contrato.js';

function obtenerProveedorEip1193(proveedorInyectado) {
    const eip1193 = proveedorInyectado ?? globalThis.ethereum;
    if (!eip1193 || typeof eip1193.request !== 'function') {
        throw new Error('No se detectó un proveedor de wallet compatible con EIP-1193 (MetaMask).');
    }
    return eip1193;
}

export function crearProveedorLectura(opciones = {}) {
    const config = resolverConfiguracion(opciones.fuenteBusqueda);
    const claveRed = opciones.red ?? config.red;
    const redConfig = REDES[claveRed] ?? REDES.sepolia;
    const url = opciones.rpcUrl ?? redConfig.rpcUrl;
    return new JsonRpcProvider(url, redConfig.chainId, { staticNetwork: true });
}

export async function asegurarRedWallet(eip1193, redObjetivo) {
    const chainIdActualHex = await eip1193.request({ method: 'eth_chainId' });
    const redActual = redPorChainId(chainIdActualHex);
    if (redActual && redActual.chainId === redObjetivo.chainId) {
        return redObjetivo;
    }

    try {
        await eip1193.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: redObjetivo.chainIdHex }],
        });
    } catch (error) {
        const codigoError = error?.code ?? error?.data?.originalError?.code;
        if (codigoError !== 4902) {
            throw error;
        }

        const paramsRed = {
            chainId: redObjetivo.chainIdHex,
            chainName: redObjetivo.nombre,
            rpcUrls: [redObjetivo.rpcUrl],
            nativeCurrency: {
                name: redObjetivo.moneda.nombre,
                symbol: redObjetivo.moneda.simbolo,
                decimals: redObjetivo.moneda.decimales,
            },
        };
        if (redObjetivo.exploradorUrl) {
            paramsRed.blockExplorerUrls = [redObjetivo.exploradorUrl];
        }

        await eip1193.request({
            method: 'wallet_addEthereumChain',
            params: [paramsRed],
        });

        await eip1193.request({
            method: 'wallet_switchEthereumChain',
            params: [{ chainId: redObjetivo.chainIdHex }],
        });
    }

    return redObjetivo;
}

export async function conectarWallet(opciones = {}) {
    const config = resolverConfiguracion(opciones.fuenteBusqueda);
    const claveRed = opciones.red ?? config.red;
    const redObjetivo = REDES[claveRed] ?? REDES.sepolia;
    const eip1193 = obtenerProveedorEip1193(opciones.proveedorInyectado);

    const cuentas = await eip1193.request({ method: 'eth_requestAccounts' });
    const cuenta = Array.isArray(cuentas) && cuentas.length > 0 ? cuentas[0] : '';
    if (!cuenta) {
        throw new Error('No se obtuvo ninguna cuenta autorizada desde la wallet.');
    }

    await asegurarRedWallet(eip1193, redObjetivo);

    const proveedor = new BrowserProvider(eip1193, redObjetivo.chainId);
    const signer = await proveedor.getSigner(cuenta);
    const contrato = conectarContrato(signer, {
        direccion: opciones.direccionContrato ?? config.direccionContrato,
        fuenteBusqueda: opciones.fuenteBusqueda,
    });

    return {
        cuenta,
        red: redObjetivo,
        proveedor,
        signer,
        contrato,
    };
}

export async function enviarTransaccion(contrato, metodo, args = [], txOpciones = {}) {
    if (!contrato || typeof contrato[metodo] !== 'function') {
        throw new Error(`El método "${metodo}" no existe en la instancia del contrato.`);
    }

    const tieneValor =
        txOpciones.value !== undefined &&
        txOpciones.value !== null &&
        BigInt(txOpciones.value) > 0n;

    const respuestaTx = tieneValor
        ? await contrato[metodo](...args, { value: BigInt(txOpciones.value) })
        : await contrato[metodo](...args);

    const confirmaciones = txOpciones.confirmaciones ?? 1;
    const recibo =
        typeof respuestaTx?.wait === 'function'
            ? await respuestaTx.wait(confirmaciones)
            : null;

    return {
        hash: respuestaTx?.hash ?? recibo?.hash ?? '',
        tx: respuestaTx,
        recibo,
    };
}

export async function leerEventosDesdeDespliegue(contrato, opciones = {}) {
    if (!contrato || typeof contrato.queryFilter !== 'function') {
        throw new Error('Se requiere una instancia de contrato con soporte para queryFilter.');
    }

    const config = resolverConfiguracion(opciones.fuenteBusqueda);
    const desdeBloque =
        opciones.desdeBloque !== undefined ? BigInt(opciones.desdeBloque) : config.bloqueDespliegue;
    const hastaBloque = opciones.hastaBloque ?? 'latest';
    const filtro = opciones.nombreEvento ?? null;

    const eventosRaw = await contrato.queryFilter(filtro, desdeBloque, hastaBloque);

    return eventosRaw
        .map((ev) => ({
            nombre: ev.fragment?.name ?? ev.eventName ?? 'Evento',
            bloque: Number(ev.blockNumber ?? 0),
            logIndex: Number(ev.index ?? ev.logIndex ?? 0),
            txHash: ev.transactionHash ?? '',
            args: ev.args ? Array.from(ev.args) : [],
        }))
        .sort((a, b) => (a.bloque !== b.bloque ? a.bloque - b.bloque : a.logIndex - b.logIndex));
}