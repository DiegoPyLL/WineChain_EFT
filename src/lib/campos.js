export const LIMITES = Object.freeze({
    DIRECCION_LEN: 42,
    ID_LOTE_MIN: 1,
    ID_LOTE_MAX: 9,
    CODIGO_MIN: 3,
    CODIGO_MAX: 24,
    CEPA_MIN: 3,
    CEPA_MAX: 40,
    BOTELLAS_MIN: 1,
    BOTELLAS_MAX: 100_000,
    FECHA_LEN: 10, // formato YYYY-MM-DD
    TEMP_MIN: -30,
    TEMP_MAX: 60,
    TEMP_MAX_LEN: 6, // ej. "-30.00"
    PRECIO_MIN_WEI_CHARS: 1,
    PRECIO_MAX_CHARS: 18, // ej. hasta 99999999.99999999 ETH
    SERIAL_MIN: 6,
    SERIAL_MAX: 40,
    CERTIFICADO_MIN: 5,
    CERTIFICADO_MAX: 512,
});

export const PATRONES = Object.freeze({
    direccion: /^0x[0-9a-fA-F]{40}$/u,
    idLote: /^[1-9][0-9]{0,8}$/u,
    codigo: /^[A-Z0-9][A-Z0-9-]{2,23}$/u,
    cepa: /^[\p{L}0-9][\p{L}0-9 .'-]{2,39}$/u,
    botellas: /^[1-9][0-9]{0,5}$/u,
    fecha: /^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/u,
    temperatura: /^-?(?:0|[1-9]\d?)(?:\.\d{1,2})?$/u,
    precio: /^(?:0|[1-9]\d{0,8})(?:\.\d{1,8})?$/u,
    serial: /^[A-Z0-9][A-Z0-9:-]{5,39}$/u,
    certificado: /^[^\p{Cc}\p{Cs}]+$/u,
});

export function normalizarTexto(valor) {
    if (valor == null) return '';
    return String(valor).normalize('NFC').trim();
}

function esFechaCalendarioValida(iso) {
    const [anioStr, mesStr, diaStr] = iso.split('-');
    const anio = Number(anioStr);
    const mes = Number(mesStr);
    const dia = Number(diaStr);
    const fecha = new Date(Date.UTC(anio, mes - 1, dia));
    return (
        fecha.getUTCFullYear() === anio &&
        fecha.getUTCMonth() === mes - 1 &&
        fecha.getUTCDate() === dia
    );
}

function crearCampo({
    nombre,
    etiqueta,
    type = 'text',
    inputmode = 'text',
    autocomplete = 'off',
    maxlength,
    required = true,
    toolparamdescription,
    normalizar = normalizarTexto,
    validarEspecifico,
}) {
    return Object.freeze({
        nombre,
        etiqueta,
        type,
        inputmode,
        autocomplete,
        maxlength,
        required,
        toolparamdescription,
        validar(valorBruto) {
            const texto = normalizar(valorBruto);

            if (texto.length === 0) {
                if (!required) {
                    return { valido: true, valor: '', error: '' };
                }
                return {
                    valido: false,
                    valor: texto,
                    error: `El campo "${etiqueta}" es obligatorio.`,
                };
            }

            if (texto.length > maxlength) {
                return {
                    valido: false,
                    valor: texto,
                    error: `El campo "${etiqueta}" supera el máximo de ${maxlength} caracteres.`,
                };
            }

            return validarEspecifico(texto);
        },
    });
}

export const CAMPOS = Object.freeze({
    direccion: crearCampo({
        nombre: 'direccion',
        etiqueta: 'Dirección de wallet',
        type: 'text',
        inputmode: 'text',
        autocomplete: 'off',
        maxlength: LIMITES.DIRECCION_LEN,
        toolparamdescription: 'Dirección Ethereum en formato hexadecimal 0x seguido de 40 caracteres.',
        validarEspecifico(texto) {
            if (texto.length !== LIMITES.DIRECCION_LEN || !PATRONES.direccion.test(texto)) {
                return {
                    valido: false,
                    valor: texto,
                    error: 'Ingresa una dirección Ethereum válida (0x seguido de 40 caracteres hexadecimales).',
                };
            }
            return { valido: true, valor: texto, error: '' };
        },
    }),

    idLote: crearCampo({
        nombre: 'idLote',
        etiqueta: 'ID de lote',
        type: 'text',
        inputmode: 'numeric',
        autocomplete: 'off',
        maxlength: LIMITES.ID_LOTE_MAX,
        toolparamdescription: 'Identificador numérico entero positivo del lote registrado en el contrato.',
        validarEspecifico(texto) {
            if (!PATRONES.idLote.test(texto)) {
                return {
                    valido: false,
                    valor: texto,
                    error: 'El ID de lote debe ser un número entero positivo sin ceros a la izquierda.',
                };
            }
            return { valido: true, valor: BigInt(texto), error: '' };
        },
    }),

    codigo: crearCampo({
        nombre: 'codigo',
        etiqueta: 'Código de lote',
        type: 'text',
        inputmode: 'text',
        autocomplete: 'off',
        maxlength: LIMITES.CODIGO_MAX,
        normalizar: (v) => normalizarTexto(v).toUpperCase(),
        toolparamdescription: 'Código alfanumérico único del lote de exportación (ej. WC-2026-001).',
        validarEspecifico(texto) {
            if (texto.length < LIMITES.CODIGO_MIN || !PATRONES.codigo.test(texto)) {
                return {
                    valido: false,
                    valor: texto,
                    error: `El código debe tener entre ${LIMITES.CODIGO_MIN} y ${LIMITES.CODIGO_MAX} caracteres (letras A-Z, números o guiones).`,
                };
            }
            return { valido: true, valor: texto, error: '' };
        },
    }),

    cepa: crearCampo({
        nombre: 'cepa',
        etiqueta: 'Cepa',
        type: 'text',
        inputmode: 'text',
        autocomplete: 'off',
        maxlength: LIMITES.CEPA_MAX,
        toolparamdescription: 'Variedad vitivinícola del lote (ej. Cabernet Sauvignon, Carménère).',
        validarEspecifico(texto) {
            if (texto.length < LIMITES.CEPA_MIN || !PATRONES.cepa.test(texto)) {
                return {
                    valido: false,
                    valor: texto,
                    error: `La cepa debe tener entre ${LIMITES.CEPA_MIN} y ${LIMITES.CEPA_MAX} caracteres válidos.`,
                };
            }
            return { valido: true, valor: texto, error: '' };
        },
    }),

    botellas: crearCampo({
        nombre: 'botellas',
        etiqueta: 'Cantidad de botellas',
        type: 'text',
        inputmode: 'numeric',
        autocomplete: 'off',
        maxlength: 6,
        toolparamdescription: `Cantidad entera de botellas del lote (entre ${LIMITES.BOTELLAS_MIN} y ${LIMITES.BOTELLAS_MAX}).`,
        validarEspecifico(texto) {
            if (!PATRONES.botellas.test(texto)) {
                return {
                    valido: false,
                    valor: texto,
                    error: 'Ingresa una cantidad entera de botellas mayor o igual a 1.',
                };
            }
            const cantidad = Number(texto);
            if (cantidad < LIMITES.BOTELLAS_MIN || cantidad > LIMITES.BOTELLAS_MAX) {
                return {
                    valido: false,
                    valor: texto,
                    error: `La cantidad de botellas debe estar entre ${LIMITES.BOTELLAS_MIN} y ${LIMITES.BOTELLAS_MAX}.`,
                };
            }
            return { valido: true, valor: cantidad, error: '' };
        },
    }),

    fecha: crearCampo({
        nombre: 'fecha',
        etiqueta: 'Fecha de embotellado',
        type: 'date',
        inputmode: 'numeric',
        autocomplete: 'off',
        maxlength: LIMITES.FECHA_LEN,
        toolparamdescription: 'Fecha calendario en formato ISO YYYY-MM-DD.',
        validarEspecifico(texto) {
            if (
                texto.length !== LIMITES.FECHA_LEN ||
                !PATRONES.fecha.test(texto) ||
                !esFechaCalendarioValida(texto)
            ) {
                return {
                    valido: false,
                    valor: texto,
                    error: 'Ingresa una fecha válida en formato AAAA-MM-DD.',
                };
            }
            return { valido: true, valor: texto, error: '' };
        },
    }),

    temperatura: crearCampo({
        nombre: 'temperatura',
        etiqueta: 'Temperatura (°C)',
        type: 'text',
        inputmode: 'decimal',
        autocomplete: 'off',
        maxlength: LIMITES.TEMP_MAX_LEN,
        toolparamdescription: `Lectura de temperatura en grados Celsius (rango permitido ${LIMITES.TEMP_MIN} a ${LIMITES.TEMP_MAX} °C).`,
        validarEspecifico(texto) {
            if (!PATRONES.temperatura.test(texto)) {
                return {
                    valido: false,
                    valor: texto,
                    error: 'Ingresa una temperatura numérica válida con hasta 2 decimales (ej. 14.5).',
                };
            }
            const grados = Number(texto);
            if (grados < LIMITES.TEMP_MIN || grados > LIMITES.TEMP_MAX) {
                return {
                    valido: false,
                    valor: texto,
                    error: `La temperatura debe estar entre ${LIMITES.TEMP_MIN} °C y ${LIMITES.TEMP_MAX} °C.`,
                };
            }

            const centesimas = Math.round(grados * 100);
            return { valido: true, valor: centesimas, error: '' };
        },
    }),

    precio: crearCampo({
        nombre: 'precio',
        etiqueta: 'Precio (ETH)',
        type: 'text',
        inputmode: 'decimal',
        autocomplete: 'off',
        maxlength: LIMITES.PRECIO_MAX_CHARS,
        toolparamdescription: 'Monto en ETH mayor a 0 con hasta 8 decimales.',
        validarEspecifico(texto) {
            if (!PATRONES.precio.test(texto) || Number(texto) <= 0) {
                return {
                    valido: false,
                    valor: texto,
                    error: 'Ingresa un precio en ETH mayor a 0 (hasta 8 decimales).',
                };
            }
            return { valido: true, valor: texto, error: '' };
        },
    }),

    serial: crearCampo({
        nombre: 'serial',
        etiqueta: 'Serial de botella',
        type: 'text',
        inputmode: 'text',
        autocomplete: 'off',
        maxlength: LIMITES.SERIAL_MAX,
        normalizar: (v) => normalizarTexto(v).toUpperCase(),
        toolparamdescription: 'Identificador serial único de una botella perteneciente al lote.',
        validarEspecifico(texto) {
            if (texto.length < LIMITES.SERIAL_MIN || !PATRONES.serial.test(texto)) {
                return {
                    valido: false,
                    valor: texto,
                    error: `El serial debe tener entre ${LIMITES.SERIAL_MIN} y ${LIMITES.SERIAL_MAX} caracteres (A-Z, 0-9, guiones o dos puntos).`,
                };
            }
            return { valido: true, valor: texto, error: '' };
        },
    }),

    certificado: crearCampo({
        nombre: 'certificado',
        etiqueta: 'Texto del certificado',
        type: 'text',
        inputmode: 'text',
        autocomplete: 'off',
        maxlength: LIMITES.CERTIFICADO_MAX,
        toolparamdescription: 'Contenido textual del certificado de origen o calidad para calcular su hash SHA-256.',
        validarEspecifico(texto) {
            if (texto.length < LIMITES.CERTIFICADO_MIN || !PATRONES.certificado.test(texto)) {
                return {
                    valido: false,
                    valor: texto,
                    error: `El texto del certificado debe tener entre ${LIMITES.CERTIFICADO_MIN} y ${LIMITES.CERTIFICADO_MAX} caracteres visibles.`,
                };
            }
            return { valido: true, valor: texto, error: '' };
        },
    }),
});

export function validarFormulario(datos, nombresCampos) {
    const valores = {};
    const errores = {};
    let primerError = null;

    for (const nombre of nombresCampos) {
        const def = CAMPOS[nombre];
        const resultado = def.validar(datos?.[nombre]);
        if (!resultado.valido) {
            errores[nombre] = resultado.error;
            if (!primerError) {
                primerError = { campo: nombre, mensaje: resultado.error };
            }
        } else {
            valores[nombre] = resultado.valor;
        }
    }

    return {
        valido: primerError === null,
        valores,
        errores,
        primerError,
    };
}