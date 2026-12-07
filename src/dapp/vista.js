import { formatEther, parseEther } from 'ethers';
import { normalizarTexto } from '../lib/campos.js';
import { NOMBRES_ESTADO, NOMBRES_ROL, REDES } from './contrato.js';

const FORMATO_ENTERO = new Intl.NumberFormat('es-CL', { maximumFractionDigits: 0 });
const FORMATO_DECIMAL = new Intl.NumberFormat('es-CL', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
});
const FORMATO_MONEDA_CLP = new Intl.NumberFormat('es-CL', {
    style: 'currency',
    currency: 'CLP',
    maximumFractionDigits: 0,
});
const FORMATO_FECHA = new Intl.DateTimeFormat('es-CL', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'UTC',
});

export function direccionCorta(direccion, prefijo = 6, sufijo = 4) {
    const limpia = normalizarTexto(direccion);
    if (!limpia) return '—';
    if (limpia.length <= prefijo + sufijo + 1) return limpia;
    return `${limpia.slice(0, prefijo)}…${limpia.slice(-sufijo)}`;
}

export function enlaceExplorador(tipo, valor, claveRed = 'sepolia') {
    const red = REDES[claveRed] ?? REDES.sepolia;
    const limpio = normalizarTexto(valor);
    if (!red.exploradorUrl || !limpio) return '';

    const base = red.exploradorUrl.replace(/\/+$/, '');
    if (tipo === 'tx') return `${base}/tx/${limpio}`;
    if (tipo === 'address') return `${base}/address/${limpio}`;
    if (tipo === 'block') return `${base}/block/${limpio}`;
    return base;
}

export function formatearCantidad(cantidad) {
    if (cantidad === null || cantidad === undefined || cantidad === '') return '—';
    return FORMATO_ENTERO.format(Number(cantidad));
}

export function formatearTemperaturaCentesimas(centesimas) {
    if (centesimas === null || centesimas === undefined || centesimas === '') return '—';
    const grados = Number(centesimas) / 100;
    if (Number.isNaN(grados)) return '—';
    return `${FORMATO_DECIMAL.format(grados)} °C`;
}

export function formatearEthDesdeWei(wei, simbolo = 'ETH') {
    if (wei === null || wei === undefined || wei === '') return '—';
    const ethStr = formatEther(BigInt(wei));
    return `${ethStr} ${simbolo}`;
}

export function ethAWei(montoEth) {
    return parseEther(normalizarTexto(montoEth));
}

export function formatearFecha(fechaEntrada) {
    if (fechaEntrada === null || fechaEntrada === undefined || fechaEntrada === '') return '—';
    if (typeof fechaEntrada === 'bigint' || typeof fechaEntrada === 'number') {
        const ms = Number(fechaEntrada) * 1000;
        if (Number.isNaN(ms)) return '—';
        return FORMATO_FECHA.format(new Date(ms));
    }
    const texto = normalizarTexto(fechaEntrada);
    if (/^\d{4}-\d{2}-\d{2}$/u.test(texto)) {
        const [a, m, d] = texto.split('-').map(Number);
        return FORMATO_FECHA.format(new Date(Date.UTC(a, m - 1, d)));
    }
    return texto;
}

export function formatearMonedaClp(monto) {
    if (monto === null || monto === undefined || Number.isNaN(Number(monto))) return '—';
    return FORMATO_MONEDA_CLP.format(Number(monto));
}

export function nombreEstado(codigoEstado) {
    return NOMBRES_ESTADO[Number(codigoEstado)] ?? `Estado (${String(codigoEstado)})`;
}

export function nombreRol(codigoRol) {
    return NOMBRES_ROL[Number(codigoRol)] ?? `Rol (${String(codigoRol)})`;
}

const MENSAJES_ERROR_CONTRATO = Object.freeze({
    NoAutorizado: 'Tu cuenta no tiene permisos o el rol requerido para ejecutar esta acción.',
    TerminosNoAceptados: 'Debes aceptar los términos y condiciones antes de operar en la DApp.',
    LoteNoExiste: 'No se encontró ningún lote con el identificador indicado.',
    EstadoInvalido: 'La operación no está permitida en el estado actual del lote.',
    PruebaMerkleInvalida: 'La prueba de Merkle no corresponde a un serial válido de este lote.',
    SerialYaTransferido: 'El serial de botella ya fue registrado o transferido previamente.',
    PagoInsuficiente: 'El monto enviado no cubre el precio requerido para la compra del lote.',
    LoteYaVendido: 'Este lote ya fue vendido y no admite una segunda compra.',
    SinFondosParaRetirar: 'No hay fondos disponibles para retirar en este momento.',
    TemperaturaFueraDeRango: 'Se detectó una temperatura fuera del rango permitido.',
});

export function traducirErrorContrato(error) {
    if (!error) return 'Ocurrió un error inesperado al comunicarse con la red.';

    const errObj = /** @type {Record<string, any>} */ (error);
    const codigo = errObj.code ?? errObj.info?.error?.code;

    if (codigo === 4001 || codigo === 'ACTION_REJECTED') {
        return 'La operación fue cancelada desde la wallet.';
    }
    if (codigo === 'INSUFFICIENT_FUNDS') {
        return 'Fondos insuficientes para cubrir la transacción y la comisión de red (gas).';
    }
    if (codigo === 'NETWORK_ERROR' || codigo === 'SERVER_ERROR' || codigo === 'TIMEOUT') {
        return 'No fue posible conectar con el nodo RPC. Intenta nuevamente en unos segundos.';
    }

    const nombreError =
        errObj.errorName ??
        errObj.data?.errorName ??
        errObj.info?.error?.data?.errorName ??
        '';

    if (nombreError && MENSAJES_ERROR_CONTRATO[nombreError]) {
        return MENSAJES_ERROR_CONTRATO[nombreError];
    }

    const textoCombinado = [
        errObj.shortMessage,
        errObj.reason,
        errObj.message,
    ]
        .filter((parte) => typeof parte === 'string' && parte.length > 0)
        .join(' ');

    for (const [clave, mensajeEs] of Object.entries(MENSAJES_ERROR_CONTRATO)) {
        if (textoCombinado.includes(clave)) {
            return mensajeEs;
        }
    }

    if (textoCombinado.includes('user rejected')) {
        return 'La operación fue cancelada desde la wallet.';
    }

    return textoCombinado || 'La transacción fue rechazada por la red o por el contrato.';
}