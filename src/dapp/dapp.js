import { CAMPOS, validarFormulario } from '../lib/campos.js';
import { calcularHashCertificado, verificarCertificado } from './certificado.js';
import { obtenerPruebaSerial, obtenerRaizMerkle, seriales, verificarSerialEnArbol } from './merkle.js';
import { resolverConfiguracion } from './config.js';
import { REDES, conectarContrato } from './contrato.js';
import {
    conectarWallet,
    crearProveedorLectura,
    enviarTransaccion,
    leerEventosDesdeDespliegue,
} from './cadena.js';
import {
    direccionCorta,
    enlaceExplorador,
    ethAWei,
    formatearCantidad,
    formatearEthDesdeWei,
    formatearTemperaturaCentesimas,
    nombreEstado,
    nombreRol,
    traducirErrorContrato,
} from './vista.js';

const CAMPOS_POR_ACCION = Object.freeze({
    'registrar-participante': ['cuenta', 'rol'],
    'aceptar-terminos': [],
    'crear-lote': ['codigo', 'cepa', 'botellas', 'fecha', 'certificado', 'precio'],
    'firmar-lote': ['idLote'],
    'transferir-custodia': ['idLote', 'nuevoCustodio', 'serial'],
    'reportar-oraculo': ['idLote', 'temperatura'],
    'vender-lote': ['idLote', 'precio'],
    'retirar-fondos': [],
    'consultar-lote': ['idLote'],
    'verificar-botella': ['idLote', 'serial'],
    'verificar-certificado': ['idLote', 'certificado'],
});

const MAPEO_DEF_CAMPO = Object.freeze({
    cuenta: CAMPOS.direccion,
    rol: CAMPOS.idLote,
    idLote: CAMPOS.idLote,
    codigo: CAMPOS.codigo,
    cepa: CAMPOS.cepa,
    botellas: CAMPOS.botellas,
    fecha: CAMPOS.fecha,
    temperatura: CAMPOS.temperatura,
    precio: CAMPOS.precio,
    serial: CAMPOS.serial,
    nuevoCustodio: CAMPOS.direccion,
    certificado: CAMPOS.certificado,
});

function extraerValoresFormulario(form) {
    const formData = new FormData(form);
    const datos = {};
    for (const [clave, valor] of formData.entries()) {
        datos[clave] = valor;
    }
    return datos;
}

function aplicarEstadoErrores(form, nombresCampos, errores) {
    for (const nombre of nombresCampos) {
        const input = form.elements.namedItem(nombre);
        if (!input || !(input instanceof HTMLElement)) continue;

        const mensaje = errores[nombre] ?? '';
        if (mensaje) {
            input.setAttribute('aria-invalid', 'true');
            const contenedor = input.closest('[data-campo]');
            let errEl = contenedor?.querySelector('.wc-campo__error');
            if (!errEl && contenedor) {
                errEl = document.createElement('p');
                errEl.className = 'wc-campo__error';
                errEl.setAttribute('role', 'alert');
                contenedor.appendChild(errEl);
            }
            if (errEl) errEl.textContent = mensaje;
        } else {
            input.setAttribute('aria-invalid', 'false');
            const contenedor = input.closest('[data-campo]');
            const errEl = contenedor?.querySelector('.wc-campo__error');
            if (errEl) errEl.textContent = '';
        }
    }
}

function enfocarPrimerError(form, primerError) {
    if (!primerError?.campo) return;
    const input = form.elements.namedItem(primerError.campo);
    if (input && typeof input.focus === 'function') {
        input.focus();
    }
}

function escribirResultado(root, accion, mensaje, estado = 'ok') {
    const region =
        root.querySelector(`[data-resultado="${accion}"]`) ??
        root.querySelector(`[aria-live]`);
    if (region) {
        region.textContent = mensaje;
        region.setAttribute('data-estado', estado);
    }
}

function responderAgenteWebMCP(event, payload) {
    if (event && typeof event.respondWith === 'function') {
        try {
            event.respondWith(Promise.resolve(payload));
        } catch {
            // Ignorar si el evento no admite respondWith en el entorno de prueba
        }
    }
}

export function iniciarDapp(contenedor, opciones = {}) {
    const root =
        contenedor ??
        (typeof document !== 'undefined' ? document.querySelector('[data-dapp]') : null);
    if (!root) return null;

    const config = resolverConfiguracion(opciones.fuenteBusqueda);
    const sesion = {
        red: config.red,
        cuenta: '',
        conectada: false,
        contratoEscritura: null,
        contratoLectura: conectarContrato(
            crearProveedorLectura({
                red: config.red,
                fuenteBusqueda: opciones.fuenteBusqueda,
            }),
            {
                direccion: config.direccionContrato,
                fuenteBusqueda: opciones.fuenteBusqueda,
            },
        ),
        ultimoLoteConsultado: null,
        serialesPorLote: new Map(),
    };

    function actualizarBarraWallet() {
        const barra = root.querySelector('[data-estado-wallet]');
        const modoEl = root.querySelector('[data-wallet-modo]');
        if (barra) {
            barra.setAttribute('data-estado-wallet', sesion.conectada ? 'conectada' : 'espectador');
        }
        if (modoEl) {
            modoEl.textContent = sesion.conectada
                ? `Conectada: ${direccionCorta(sesion.cuenta)}`
                : 'Modo espectador (lectura sin wallet)';
        }
        root.setAttribute('data-red', sesion.red);
    }

    function renderizarDetalleLote(detalle) {
        const estadoEl = root.querySelector('[data-lote-estado]');
        const custodioEl = root.querySelector('[data-lote-custodio]');
        const firmasEl = root.querySelector('[data-lote-firmas]');
        const lecturasEl = root.querySelector('[data-lote-lecturas]');
        const eventosEl = root.querySelector('[data-lote-eventos]');

        if (estadoEl) estadoEl.textContent = detalle.estadoTexto ?? '—';
        if (custodioEl) custodioEl.textContent = detalle.custodioTexto ?? '—';

        if (firmasEl) {
            firmasEl.innerHTML = '';
            if (!detalle.firmas || detalle.firmas.length === 0) {
                const li = document.createElement('li');
                li.textContent = 'Sin firmas registradas';
                firmasEl.appendChild(li);
            } else {
                for (const firma of detalle.firmas) {
                    const li = document.createElement('li');
                    li.textContent = firma;
                    firmasEl.appendChild(li);
                }
            }
        }

        if (lecturasEl) {
            lecturasEl.innerHTML = '';
            if (!detalle.lecturas || detalle.lecturas.length === 0) {
                const li = document.createElement('li');
                li.textContent = 'Sin lecturas registradas';
                lecturasEl.appendChild(li);
            } else {
                for (const lectura of detalle.lecturas) {
                    const li = document.createElement('li');
                    li.textContent = lectura;
                    lecturasEl.appendChild(li);
                }
            }
        }

        if (eventosEl) {
            eventosEl.innerHTML = '';
            if (!detalle.eventos || detalle.eventos.length === 0) {
                const li = document.createElement('li');
                li.textContent = 'Sin eventos registrados';
                eventosEl.appendChild(li);
            } else {
                for (const ev of detalle.eventos) {
                    const li = document.createElement('li');
                    li.textContent = ev;
                    eventosEl.appendChild(li);
                }
            }
        }
    }

    async function refrescarEstado(idLoteObjetivo = sesion.ultimoLoteConsultado) {
        actualizarBarraWallet();
        if (!idLoteObjetivo) return null;

        const contrato = sesion.contratoLectura;
        const rawLote = await contrato.consultarLote(BigInt(idLoteObjetivo));
        const eventos = await leerEventosDesdeDespliegue(contrato, {
            desdeBloque: config.bloqueDespliegue,
            fuenteBusqueda: opciones.fuenteBusqueda,
        });

        const eventosFiltrados = eventos.filter((ev) => {
            const arg0 = ev.args?.[0];
            return arg0 === undefined || BigInt(arg0) === BigInt(idLoteObjetivo);
        });

        const firmas = eventosFiltrados
            .filter((ev) => ev.nombre === 'LoteFirmado')
            .map((ev) => `${direccionCorta(String(ev.args?.[1] ?? ''))} (bloque #${ev.bloque})`);

        const lecturas = eventosFiltrados
            .filter((ev) => ev.nombre === 'TemperaturaReportada')
            .map(
                (ev) =>
                    `${formatearTemperaturaCentesimas(ev.args?.[1])} -> ${nombreEstado(ev.args?.[2])} (bloque #${ev.bloque})`,
            );

        const lineaEventos = eventosFiltrados.map((ev) => {
            const link = enlaceExplorador('tx', ev.txHash, sesion.red);
            const refTx = link ? ` · ${link}` : '';
            return `[Bloque #${ev.bloque}] ${ev.nombre}${refTx}`;
        });

        const custodioDir = String(rawLote.custodioActual ?? rawLote[8] ?? '');
            const estadoNum = rawLote.estado ?? rawLote[9];
            const tempNum = rawLote.ultimaTemperatura ?? rawLote[10];

        const detalle = {
            idLote: String(idLoteObjetivo),
            estadoTexto: nombreEstado(estadoNum),
            custodioTexto: custodioDir ? `${direccionCorta(custodioDir)} (${custodioDir})` : '—',
            ultimaTemperaturaTexto: formatearTemperaturaCentesimas(tempNum),
            firmas,
            lecturas,
            eventos: lineaEventos,
        };

        sesion.ultimoLoteConsultado = BigInt(idLoteObjetivo);
        renderizarDetalleLote(detalle);
        return detalle;
    }

    async function manejarConectarWallet(event) {
        responderAgenteWebMCP(event, { accion: 'conectar-wallet', estado: 'pendiente' });
        try {
            const conexion = await conectarWallet({
                red: sesion.red,
                direccionContrato: config.direccionContrato,
                fuenteBusqueda: opciones.fuenteBusqueda,
                proveedorInyectado: opciones.proveedorInyectado,
            });
            sesion.cuenta = conexion.cuenta;
            sesion.conectada = true;
            sesion.red = conexion.red.clave;
            sesion.contratoEscritura = conexion.contrato;
            actualizarBarraWallet();
            escribirResultado(
                root,
                'wallet',
                `Wallet conectada: ${direccionCorta(conexion.cuenta)} en ${conexion.red.nombre}.`,
                'ok',
            );
            await refrescarEstado();
        } catch (error) {
            escribirResultado(root, 'wallet', traducirErrorContrato(error), 'error');
        }
    }

    async function manejarCambiarRed(event, boton) {
        const redDestino = boton?.getAttribute('data-red-objetivo') === 'local' ? 'local' : 'sepolia';
        sesion.red = redDestino;
        sesion.contratoLectura = conectarContrato(
            crearProveedorLectura({
                red: redDestino,
                fuenteBusqueda: opciones.fuenteBusqueda,
            }),
            {
                direccion: config.direccionContrato,
                fuenteBusqueda: opciones.fuenteBusqueda,
            },
        );
        actualizarBarraWallet();
        escribirResultado(
            root,
            'wallet',
            `Red de lectura configurada en ${REDES[redDestino].nombre}.`,
            'ok',
        );
        responderAgenteWebMCP(event, { accion: 'cambiar-red', red: redDestino });
    }

    async function manejarRetirarFondos(event) {
        responderAgenteWebMCP(event, { accion: 'retirar-fondos', estado: 'pendiente' });
        try {
            if (!sesion.contratoEscritura) {
                throw new Error('Debes conectar tu wallet antes de retirar fondos.');
            }
            const { hash } = await enviarTransaccion(sesion.contratoEscritura, 'retirarFondos', []);
            const enlace = enlaceExplorador('tx', hash, sesion.red);
            escribirResultado(
                root,
                'retirar-fondos',
                `Retiro confirmado. Tx: ${hash}${enlace ? ` (${enlace})` : ''}`,
                'ok',
            );
            await refrescarEstado();
        } catch (error) {
            escribirResultado(root, 'retirar-fondos', traducirErrorContrato(error), 'error');
        }
    }

    async function manejarSubmitFormulario(event) {
        const form = event.target;
        if (!(form instanceof HTMLFormElement)) return;
        const accion = form.getAttribute('data-accion');
        if (!accion || !(accion in CAMPOS_POR_ACCION)) return;

        event.preventDefault();
        responderAgenteWebMCP(event, { accion, estado: 'procesando' });

        const nombresCampos = CAMPOS_POR_ACCION[accion];
        const datosRaw = extraerValoresFormulario(form);

        const valores = {};
        const errores = {};
        let primerError = null;

        for (const nombre of nombresCampos) {
            const def = MAPEO_DEF_CAMPO[nombre];
            const res = def ? def.validar(datosRaw[nombre]) : { valido: true, valor: datosRaw[nombre], error: '' };
            if (!res.valido) {
                errores[nombre] = res.error;
                if (!primerError) {
                    primerError = { campo: nombre, mensaje: res.error };
                }
            } else {
                valores[nombre] = res.valor;
            }
        }

        aplicarEstadoErrores(form, nombresCampos, errores);

        if (primerError) {
            enfocarPrimerError(form, primerError);
            escribirResultado(root, accion, primerError.mensaje, 'error');
            return;
        }

        try {
            if (accion === 'consultar-lote') {
                const detalle = await refrescarEstado(valores.idLote);
                escribirResultado(
                    root,
                    accion,
                    `Lote #${valores.idLote}: estado ${detalle.estadoTexto}, custodio ${detalle.custodioTexto}, última lectura ${detalle.ultimaTemperaturaTexto}.`,
                    'ok',
                );
                return;
            }

            if (accion === 'verificar-botella') {
                const loteInfo = await sesion.contratoLectura.consultarLote(valores.idLote);
                const raizEnCadena = String(loteInfo.raizMerkle ?? loteInfo[6] ?? '');
                const listaGuardada = sesion.serialesPorLote.get(String(valores.idLote));
                let esValida = false;

                if (listaGuardada) {
                    const prueba = obtenerPruebaSerial(listaGuardada, valores.serial);
                    esValida = verificarSerialEnArbol(raizEnCadena, valores.serial, prueba);
                }

                escribirResultado(
                    root,
                    accion,
                    esValida
                        ? `Serial ${valores.serial} verificado como perteneciente a la raíz de Merkle del lote #${valores.idLote}.`
                        : `No se pudo confirmar el serial ${valores.serial} para el lote #${valores.idLote} (verifica el serial o carga/crea la lista del lote).`,
                    esValida ? 'ok' : 'error',
                );
                return;
            }

            if (accion === 'verificar-certificado') {
                const loteInfo = await sesion.contratoLectura.consultarLote(valores.idLote);
                const hashEnCadena = String(loteInfo.hashCertificado ?? loteInfo[5] ?? '').toLowerCase();
                const coincide = await verificarCertificado(valores.certificado, hashEnCadena);
                const hashCalculado = await calcularHashCertificado(valores.certificado);
                escribirResultado(
                    root,
                    accion,
                    coincide
                        ? `Certificado válido para el lote #${valores.idLote}. SHA-256: 0x${hashCalculado}`
                        : `El hash SHA-256 (0x${hashCalculado}) no coincide con el certificado registrado en el lote #${valores.idLote}.`,
                    coincide ? 'ok' : 'error',
                );
                return;
            }

            if (!sesion.contratoEscritura) {
                throw new Error('Conecta tu wallet antes de enviar transacciones a la red.');
            }

            if (accion === 'registrar-participante') {
                const rolNum = Number(valores.rol);
                const { hash } = await enviarTransaccion(
                    sesion.contratoEscritura,
                    'registrarParticipante',
                    [valores.cuenta, rolNum],
                );
                escribirResultado(
                    root,
                    accion,
                    `Participante ${direccionCorta(valores.cuenta)} registrado con rol ${nombreRol(rolNum)}. Tx: ${hash}`,
                    'ok',
                );
                await refrescarEstado();
                return;
            }

            if (accion === 'aceptar-terminos') {
                const { hash } = await enviarTransaccion(
                sesion.contratoEscritura,
                'aceptarTerminos',
                [],
            );
            escribirResultado(root, accion, `Términos aceptados. Tx: ${hash}`, 'ok');
            await refrescarEstado();
            return;
        }

        if (accion === 'crear-lote') {
            const listaSeriales = seriales(valores.codigo, valores.botellas);
            const raizMerkle = obtenerRaizMerkle(listaSeriales);
            const hashHex = await calcularHashCertificado(valores.certificado);
            const hashBytes32 = `0x${hashHex}`;
            const precioWei = ethAWei(valores.precio);

            const { hash } = await enviarTransaccion(
                sesion.contratoEscritura,
                'crearLote',
                [
                    valores.codigo,
                    valores.cepa,
                    BigInt(valores.botellas),
                    valores.fecha,
                    hashBytes32,
                    raizMerkle,
                    precioWei,
                ],
            );

            escribirResultado(
                root,
                accion,
                `Lote ${valores.codigo} (${formatearCantidad(valores.botellas)} botellas) creado. Merkle Root: ${raizMerkle} · Hash: ${hashBytes32} · Tx: ${hash}`,
                'ok',
            );
            await refrescarEstado();
            return;
        }

        if (accion === 'firmar-lote') {
            const { hash } = await enviarTransaccion(
                sesion.contratoEscritura,
                'firmarLote',
                [valores.idLote],
            );
            escribirResultado(
                root,
                accion,
                `Lote #${valores.idLote} firmado digitalmente. Tx: ${hash}`,
                'ok',
            );
            await refrescarEstado(valores.idLote);
            return;
        }

        if (accion === 'transferir-custodia') {
            const loteInfo = await sesion.contratoLectura.consultarLote(valores.idLote);
            const codigoLote = String(loteInfo.codigo ?? loteInfo[1] ?? '');
            const totalBotellas = Number(loteInfo.cantidadBotellas ?? loteInfo[3] ?? 0);
            let prueba = [];
            if (codigoLote && totalBotellas > 0) {
                const lista = seriales(codigoLote, totalBotellas);
                sesion.serialesPorLote.set(String(valores.idLote), lista);
                prueba = obtenerPruebaSerial(lista, valores.serial);
            }

            const { hash } = await enviarTransaccion(
                sesion.contratoEscritura,
                'transferirCustodia',
                [valores.idLote, valores.nuevoCustodio, valores.serial, prueba],
            );
            escribirResultado(
                root,
                accion,
                `Custodia del lote #${valores.idLote} transferida a ${direccionCorta(valores.nuevoCustodio)} (serial ${valores.serial}). Tx: ${hash}`,
                'ok',
            );
            await refrescarEstado(valores.idLote);
            return;
        }

        if (accion === 'reportar-oraculo') {
            const { hash } = await enviarTransaccion(
                sesion.contratoEscritura,
                'reportarTemperatura',
                [valores.idLote, BigInt(valores.temperatura)],
            );
            escribirResultado(
                root,
                accion,
                `Lectura de oráculo (${formatearTemperaturaCentesimas(valores.temperatura)}) enviada para el lote #${valores.idLote}. Tx: ${hash}`,
                'ok',
            );
            await refrescarEstado(valores.idLote);
            return;
        }

        if (accion === 'vender-lote') {
            const montoWei = ethAWei(valores.precio);
            const { hash } = await enviarTransaccion(
                sesion.contratoEscritura,
                'comprarLote',
                [valores.idLote],
                { value: montoWei },
            );
            escribirResultado(
                root,
                accion,
                `Lote #${valores.idLote} comprado por ${formatearEthDesdeWei(montoWei)}. Tx: ${hash}`,
                'ok',
            );
            await refrescarEstado(valores.idLote);
        }
        } catch (error) {
            escribirResultado(root, accion, traducirErrorContrato(error), 'error');
        }
    }

    function manejarClick(event) {
        const objetivo = event.target instanceof Element ? event.target.closest('[data-accion]') : null;
        if (!objetivo || !root.contains(objetivo)) return;

        const accion = objetivo.getAttribute('data-accion');
        if (accion === 'conectar-wallet') {
            void manejarConectarWallet(event);
        } else if (accion === 'cambiar-red') {
            void manejarCambiarRed(event, objetivo);
        } else if (accion === 'retirar-fondos') {
            void manejarRetirarFondos(event);
        }
    }

    root.addEventListener('submit', manejarSubmitFormulario);
    root.addEventListener('click', manejarClick);
    actualizarBarraWallet();

    return {
        sesion,
        refrescarEstado,
        destruir() {
            root.removeEventListener('submit', manejarSubmitFormulario);
            root.removeEventListener('click', manejarClick);
        },
    };
}