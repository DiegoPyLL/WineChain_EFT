import React, { useEffect, useMemo, useState } from 'react';
import { Formulario } from '../components/Formulario.jsx';
import { CAMPOS } from '../lib/campos.js';
import { calcularHashCertificado } from '../dapp/certificado.js';
import { obtenerRaizMerkle, seriales } from '../dapp/merkle.js';
import { NOMBRES_ROL, REDES } from '../dapp/contrato.js';
import { resolverConfiguracion } from '../dapp/config.js';
import { direccionCorta, enlaceExplorador } from '../dapp/vista.js';

export function Dapp() {
    const configInicial = useMemo(() => resolverConfiguracion(), []);
    const [estadoRed, setEstadoRed] = useState({
        red: configInicial.red,
        cuenta: '',
        conectada: false,
        direccionContrato: configInicial.direccionContrato,
    });

    const [borradorLote, setBorradorLote] = useState({
        codigo: '',
        botellas: '',
        certificado: '',
    });
    const [hashCertificadoVivo, setHashCertificadoVivo] = useState('—');
    const [raizMerkleVivo, setRaizMerkleVivo] = useState('—');

    const [consultaLote, setConsultaLote] = useState({
        estado: '—',
        custodio: '—',
        firmas: [],
        eventos: [],
        lecturas: [],
    });

    useEffect(() => {
        let activo = true;
        const textoCert = CAMPOS.certificado.validar(borradorLote.certificado);
        if (!textoCert.valido) {
            setHashCertificadoVivo('—');
        } else {
            calcularHashCertificado(textoCert.valor)
                .then((hash) => {
                    if (activo) setHashCertificadoVivo(`0x${hash}`);
                })
                .catch(() => {
                    if (activo) setHashCertificadoVivo('No disponible');
            });
        }
        return () => {
            activo = false;
        };
    }, [borradorLote.certificado]);

    useEffect(() => {
        try {
            const lista = seriales(borradorLote.codigo, borradorLote.botellas);
            setRaizMerkleVivo(obtenerRaizMerkle(lista));
        } catch {
            setRaizMerkleVivo('—');
        }
    }, [borradorLote.codigo, borradorLote.botellas]);

    const enlaceContrato = enlaceExplorador(
        'address',
        estadoRed.direccionContrato,
        estadoRed.red,
    );

    return (
        <main data-dapp="winechain" data-red={estadoRed.red} className="wc-dapp">
            <header className="wc-dapp__cabecera">
                <h1>Wine Chain — Trazabilidad y Certificación de Lotes</h1>
                <p className="wc-dapp__subtitulo">
                    Operación y verificación de lotes de exportación en red{' '}
                    <strong>{REDES[estadoRed.red]?.nombre ?? estadoRed.red}</strong>
                    {enlaceContrato ? (
                        <>
                            {' · '}
                            <a href={enlaceContrato} target="_blank" rel="noopener noreferrer">
                                Contrato {direccionCorta(estadoRed.direccionContrato)}
                            </a>
                        </>
                    ) : null}
                </p>
            </header>

            <section aria-labelledby="sec-red-wallet" className="wc-seccion">
                <h2 id="sec-red-wallet">Red y Wallet</h2>
                <div className="wc-barra-wallet" data-estado-wallet={estadoRed.conectada ? 'conectada' : 'espectador'}>
                    <span data-wallet-modo>
                        {estadoRed.conectada
                            ? `Conectada: ${direccionCorta(estadoRed.cuenta)}`
                            : 'Modo espectador (lectura sin wallet)'}
                    </span>
                    <button
                        type="button"
                        data-accion="conectar-wallet"
                        className="wc-boton"
                    >
                        {estadoRed.conectada ? 'Cambiar / Reconectar Wallet' : 'Conectar Wallet'}
                    </button>
                    <button
                        type="button"
                        data-accion="cambiar-red"
                        data-red-objetivo={estadoRed.red === 'sepolia' ? 'local' : 'sepolia'}
                        className="wc-boton wc-boton--secundario"
                    >
                        Cambiar a {estadoRed.red === 'sepolia' ? 'Hardhat Local' : 'Sepolia'}
                    </button>
                    <div role="status" aria-live="polite" data-resultado="wallet" className="wc-dapp__estado-red">
                        {estadoRed.conectada ? estadoRed.cuenta : ''}
                    </div>
                </div>
            </section>

            <section aria-labelledby="sec-participantes-terminos" className="wc-seccion">
                <h2 id="sec-participantes-terminos">Participantes (Consorcio) y Términos</h2>

                <Formulario
                    accion="registrar-participante"
                    toolname="registrar_participante_consorcio"
                    tooldescription="Registra una cuenta participante con su rol en la red del consorcio Wine Chain."
                    textoBoton="Registrar participante"
                    campos={[
                        { campo: 'direccion', name: 'cuenta' },
                        { campo: 'idLote', name: 'rol' },
                    ]}
                >
                    <p className="wc-ayuda">
                        Roles disponibles: {Object.entries(NOMBRES_ROL).map(([k, v]) => `${k}=${v}`).join(' · ')}
                    </p>
                </Formulario>

                <Formulario
                    accion="aceptar-terminos"
                    toolname="aceptar_terminos_red"
                    tooldescription="Registra la aceptación de términos y condiciones de la wallet activa."
                    textoBoton="Aceptar términos y condiciones"
                    campos={[]}
                />
            </section>

            <section aria-labelledby="sec-crear-lote" className="wc-seccion">
                <h2 id="sec-crear-lote">Crear Lote</h2>

                <Formulario
                    accion="crear-lote"
                    toolname="crear_lote_exportacion"
                    tooldescription="Crea un nuevo lote de exportación con código, cepa, cantidad de botellas, fecha, certificado, árbol de Merkle y precio."
                    textoBoton="Crear lote"
                    campos={[
                        'codigo',
                        'cepa',
                        'botellas',
                        'fecha',
                        'certificado',
                        'precio',
                    ]}
                    onChangeCampo={(name, value) => {
                        if (name === 'codigo' || name === 'botellas' || name === 'certificado') {
                            setBorradorLote((prev) => ({ ...prev, [name]: value }));
                        }
                    }}
                >
                    <div className="wc-preview-criptografica" aria-live="polite">
                        <p>
                            <strong>Hash SHA-256 del certificado (en vivo):</strong>{' '}
                            <code data-preview="hash-certificado">{hashCertificadoVivo}</code>
                        </p>
                        <p>
                            <strong>Raíz de Merkle del lote (en vivo):</strong>{' '}
                            <code data-preview="raiz-merkle">{raizMerkleVivo}</code>
                        </p>
                    </div>
                </Formulario>
            </section>

            <section aria-labelledby="sec-operaciones-lote" className="wc-seccion">
                <h2 id="sec-operaciones-lote">Firma, Custodia, Oráculo y Venta</h2>

                <Formulario
                    accion="firmar-lote"
                    toolname="firmar_lote_exportacion"
                    tooldescription="Firma digitalmente un lote existente desde la wallet del participante autorizado."
                    textoBoton="Firmar lote"
                    campos={['idLote']}
                />

                <Formulario
                    accion="transferir-custodia"
                    toolname="transferir_custodia_lote"
                    tooldescription="Transfiere la custodia de un lote a otro participante validando el serial de botella y su prueba de Merkle."
                    textoBoton="Transferir custodia"
                    campos={[
                        'idLote',
                        { campo: 'direccion', name: 'nuevoCustodio' },
                        'serial',
                    ]}
                />

                <Formulario
                    accion="reportar-oraculo"
                    toolname="reportar_temperatura_oraculo"
                    tooldescription="Registra una lectura de temperatura del oráculo para un lote de exportación."
                    textoBoton="Reportar lectura de oráculo"
                    campos={['idLote', 'temperatura']}
                />

                <Formulario
                    accion="vender-lote"
                    toolname="comprar_lote_exportacion"
                    tooldescription="Ejecuta la compra de un lote disponible enviando el monto correspondiente en ETH."
                    textoBoton="Comprar lote"
                    campos={['idLote', 'precio']}
                />
            </section>

            <section aria-labelledby="sec-retirar" className="wc-seccion">
                <h2 id="sec-retirar">Retiro de Fondos</h2>
                <div className="wc-retiro">
                    <button type="button" data-accion="retirar-fondos" className="wc-boton">
                        Retirar fondos
                    </button>
                    <div role="status" aria-live="polite" data-resultado="retirar-fondos" className="wc-formulario__resultado" />
                </div>
            </section>

            <section aria-labelledby="sec-consultar-lote" className="wc-seccion">
                <h2 id="sec-consultar-lote">Consultar Lote</h2>

                <Formulario
                    accion="consultar-lote"
                    toolname="consultar_estado_lote"
                    tooldescription="Consulta el estado, custodio actual, firmas, eventos y lecturas de temperatura de un lote."
                    esConsulta
                    textoBoton="Consultar lote"
                    campos={['idLote']}
                />

                <div data-detalle-lote className="wc-detalle-lote">
                    <p><strong>Estado:</strong> <span data-lote-estado>{consultaLote.estado}</span></p>
                    <p><strong>Custodio actual:</strong> <span data-lote-custodio>{consultaLote.custodio}</span></p>

                    <div>
                        <h3>Firmas</h3>
                        <ul data-lote-firmas>
                            {consultaLote.firmas.length === 0 ? (
                                <li>Sin firmas registradas</li>
                            ) : (
                                consultaLote.firmas.map((firma, idx) => <li key={idx}>{firma}</li>)
                            )}
                        </ul>
                    </div>

                    <div>
                        <h3>Lecturas de temperatura</h3>
                        <ul data-lote-lecturas>
                            {consultaLote.lecturas.length === 0 ? (
                                <li>Sin lecturas registradas</li>
                            ) : (
                                consultaLote.lecturas.map((lectura, idx) => <li key={idx}>{lectura}</li>)
                            )}
                        </ul>
                    </div>

                    <div>
                        <h3>Línea de tiempo de eventos</h3>
                        <ol data-lote-eventos>
                            {consultaLote.eventos.length === 0 ? (
                                <li>Sin eventos registrados</li>
                            ) : (
                                consultaLote.eventos.map((ev, idx) => <li key={idx}>{ev}</li>)
                            )}
                        </ol>
                    </div>
                </div>
            </section>

            <section aria-labelledby="sec-verificaciones" className="wc-seccion">
                <h2 id="sec-verificaciones">Verificación de Botella y Certificado</h2>

                <Formulario
                    accion="verificar-botella"
                    toolname="verificar_botella_lote"
                    tooldescription="Verifica si un serial de botella pertenece al árbol de Merkle de un lote."
                    esConsulta
                    textoBoton="Verificar botella"
                    campos={['idLote', 'serial']}
                />

                <Formulario
                    accion="verificar-certificado"
                    toolname="verificar_hash_certificado"
                    tooldescription="Calcula y verifica el hash SHA-256 de un texto de certificado frente al lote registrado."
                    esConsulta
                    textoBoton="Verificar certificado"
                    campos={['idLote', 'certificado']}
                />
            </section>
        </main>
    );
}

export default Dapp;