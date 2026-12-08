import { CAMPOS, validarFormulario } from '../lib/campos.js'
import { conectarWallet, crearProveedorLectura, enviar, eventosDelLote } from './cadena.js'
import { hashCertificado } from './certificado.js'
import { contratoConfigurado, resolverConfiguracion } from './config.js'
import { INTERFAZ, conectarContrato } from './contrato.js'
import { DISTRIBUIDOR, nombreRol } from './dominio.js'
import { arbolDe, pruebaDe } from './merkle.js'
import { REDES } from './redes.js'
import {
  describirEvento,
  direccionCorta,
  enlaceExplorador,
  fichaDelLote,
  formatearCantidad,
  formatearEth,
  formatearTemperatura,
  textoWallet,
  traducirError,
} from './vista.js'

/** Hasta cuántas botellas la raíz de Merkle se calcula mientras se escribe; más allá tarda segundos. */
export const BOTELLAS_VISTA_PREVIA = 1000

const ESPERA_CONSULTA = 'Consultando el contrato…'
const ESPERA_FIRMA = 'Confirma en tu wallet y espera que la transacción entre en un bloque (unos 12 segundos en Sepolia).'

const mismaDireccion = (a, b) => a.toLowerCase() === b.toLowerCase()

const listo = (mensaje) => ({ mensaje, estado: 'ok' })
/** El resultado de una verificación: correcto o no, siempre dicho con texto. */
const veredicto = (correcto, mensaje) => ({ mensaje, estado: correcto ? 'ok' : 'error' })

/** Espera a que el navegador pinte, para que un aviso se vea antes de un cálculo que bloquea. */
const siguienteCuadro = () => new Promise((resolver) => setTimeout(resolver, 0))

function elemento(etiqueta, ...hijos) {
  const nodo = document.createElement(etiqueta)
  nodo.append(...hijos)
  return nodo
}

/**
 * Conecta la página de la DApp (paginas/Dapp.jsx) con el contrato. Todo se escribe
 * en el DOM con `textContent` o nodos: nada de lo que viene de la cadena se
 * interpreta como HTML.
 *
 * `opciones` sirve a las pruebas: `lectura` y `proveedor` reemplazan la conexión
 * de solo lectura, `conectar` la wallet y `busqueda` la dirección de la página.
 */
export function iniciarDapp(raiz, opciones = {}) {
  const config = resolverConfiguracion(opciones.busqueda ?? location.search)
  const red = REDES[config.red]
  const proveedor = opciones.proveedor ?? crearProveedorLectura(red)
  const lectura = opciones.lectura ?? conectarContrato(config.contrato, proveedor)
  const wallet = opciones.wallet ?? globalThis.ethereum
  const conectar = opciones.conectar ?? (() => conectarWallet(wallet, red, config.contrato))

  /** La wallet conectada: `{ cuenta, contrato, proveedor }`, o `null` en modo espectador. */
  let sesion = null
  let desdeBloque = null
  let turnoHash = 0

  const $ = (selector) => raiz.querySelector(selector)
  const crear = $('[data-accion="crear-lote"]')

  /**
   * Con la wallet conectada, todo se lee por su nodo: así lo que se acaba de
   * firmar ya se ve. Sin wallet, por el RPC público de la red.
   */
  const lector = () => sesion ?? { contrato: lectura, proveedor }

  function informar(accion, mensaje, estado) {
    const region = $(`[data-resultado="${accion}"]`)
    region.textContent = mensaje
    region.dataset.estado = estado
  }

  function exigirSesion() {
    if (!sesion) throw new Error('Conecta tu wallet para firmar esta acción.')
    return sesion
  }

  async function firmar(metodo, args, opcionesTx) {
    const recibo = await enviar(exigirSesion().contrato, metodo, args, opcionesTx)
    await actualizarWallet()
    return recibo
  }

  // ─────────────────────── Ficha del lote ───────────────────────

  async function pintarHistorial(id) {
    const lista = $('[data-ficha-historial]')
    lista.replaceChildren(elemento('li', 'Leyendo los eventos del lote…'))
    try {
      desdeBloque ??= await lector().contrato.bloqueDespliegue()
      const eventos = await eventosDelLote(lector().proveedor, config.contrato, id, desdeBloque)
      lista.replaceChildren(
        ...eventos.map((evento) => {
          const item = elemento('li', `${describirEvento(evento)} `)
          const enlace = enlaceExplorador(red, 'tx', evento.tx)
          if (enlace) {
            const a = elemento('a', `Transacción del bloque ${evento.bloque}`)
            a.href = enlace
            item.append(a)
          }
          return item
        }),
      )
    } catch {
      lista.replaceChildren(elemento('li', 'No se pudo leer el historial desde esta red: está completo en Etherscan.'))
    }
  }

  async function mostrarLote(id) {
    const ficha = fichaDelLote(id, await lector().contrato.lote(id))
    $('[data-ficha-titulo]').textContent = ficha.titulo
    $('[data-ficha-datos]').replaceChildren(
      ...ficha.datos.map(({ nombre, valor, codigo }) =>
        elemento('div', elemento('dt', nombre), elemento('dd', codigo ? elemento('code', valor) : valor)),
      ),
    )
    $('[data-ficha-cadena]').replaceChildren(
      ...ficha.cadena.map(({ puesto, direccion, firmo, tieneElLote }) =>
        elemento(
          'li',
          elemento('strong', puesto),
          ' ',
          elemento('code', direccion),
          ` · ${firmo ? 'firmó' : 'falta su firma'}${tieneElLote ? ' · tiene el lote' : ''}`,
        ),
      ),
    )
    $('[data-ficha]').hidden = false
    await pintarHistorial(id)
    return ficha
  }

  // ─────────────────────── Acciones ───────────────────────

  /** Las que solo leen: funcionan sin wallet. */
  const CONSULTAS = {
    'consultar-lote': async ({ idLote }) => {
      const ficha = await mostrarLote(idLote)
      return listo(`${ficha.titulo}: ${ficha.estado.toLowerCase()}. Lo tiene ${ficha.custodio}.`)
    },
    'verificar-botella': async ({ idLote, serial }) => {
      const { contrato } = lector()
      const lote = await contrato.lote(idLote)
      const prueba = pruebaDe(lote.codigo, Number(lote.botellas), serial)
      const [autentica, vendida] = await contrato.verificarBotella(idLote, serial, prueba)
      if (!autentica) return veredicto(false, `La botella ${serial} no es del lote ${idLote}: no es original.`)
      if (vendida) {
        return veredicto(false, `La botella ${serial} es del lote ${idLote}, pero ya se vendió: si te la ofrecen como nueva, es una copia.`)
      }
      return veredicto(true, `La botella ${serial} es original del lote ${idLote} y no se ha vendido.`)
    },
    'verificar-certificado': async ({ idLote, certificado }) => {
      const [lote, hash] = await Promise.all([lector().contrato.lote(idLote), hashCertificado(certificado)])
      return hash === lote.hashCertificado
        ? veredicto(true, `El certificado coincide con el del lote ${idLote}. SHA-256: ${hash}`)
        : veredicto(false, `El certificado no coincide con el del lote ${idLote}. Su SHA-256 es ${hash} y el del lote, ${lote.hashCertificado}.`)
    },
  }

  /** Las que firman: piden la wallet del participante que corresponde. */
  const FIRMAS = {
    'registrar-participante': async ({ cuenta, rol }) => {
      await firmar('registrarParticipante', [cuenta, rol])
      return listo(rol === 0 ? `Diste de baja a ${direccionCorta(cuenta)}.` : `${direccionCorta(cuenta)} quedó como ${nombreRol(rol)}.`)
    },
    'crear-lote': async (lote) => {
      exigirSesion()
      informar('crear-lote', `Calculando la raíz de Merkle de ${formatearCantidad(lote.botellas)} botellas…`, 'pendiente')
      await siguienteCuadro()
      const { root } = arbolDe(lote.codigo, lote.botellas)
      const hash = await hashCertificado(lote.certificado)
      informar('crear-lote', ESPERA_FIRMA, 'pendiente')
      const recibo = await firmar('crearLote', [
        lote.codigo,
        lote.cepa,
        lote.botellas,
        lote.embotellado,
        hash,
        root,
        lote.transportista,
        lote.aduana,
        lote.distribuidor,
        lote.precio,
      ])
      const id = recibo.logs.map((log) => INTERFAZ.parseLog(log)).find((evento) => evento?.name === 'LoteCreado').args.loteId
      await mostrarLote(id)
      return listo(`Creaste el lote ${id} con la firma de la viña. Faltan las del transportista, la aduana y el distribuidor.`)
    },
    'firmar-acuerdo': async ({ idLote }) => {
      const { cuenta } = exigirSesion()
      const lote = await lector().contrato.lote(idLote)
      const deposito = mismaDireccion(cuenta, lote.cadena[DISTRIBUIDOR]) ? lote.precio : 0n
      await firmar('firmar', [idLote], { value: deposito })
      const ficha = await mostrarLote(idLote)
      const conDeposito = deposito > 0n ? ` y depositaste ${formatearEth(deposito)} en garantía` : ''
      return listo(`Firmaste el acuerdo${conDeposito}. El lote está ${ficha.estado.toLowerCase()}.`)
    },
    'entregar-custodia': async ({ idLote }) => {
      await firmar('entregarCustodia', [idLote])
      await mostrarLote(idLote)
      return listo('Ofreciste el lote al siguiente de la cadena: la custodia cambia cuando lo reciba.')
    },
    'recibir-custodia': async ({ idLote }) => {
      await firmar('recibirCustodia', [idLote])
      const ficha = await mostrarLote(idLote)
      return listo(`Recibiste el lote y su NFT. El lote está ${ficha.estado.toLowerCase()}.`)
    },
    'registrar-temperatura': async ({ idLote, temperatura }) => {
      await firmar('registrarTemperatura', [idLote, temperatura])
      const ficha = await mostrarLote(idLote)
      return listo(`Registraste ${formatearTemperatura(temperatura)}. El lote está ${ficha.estado.toLowerCase()}.`)
    },
    'vender-botella': async ({ idLote, serial }) => {
      exigirSesion()
      const lote = await lector().contrato.lote(idLote)
      await firmar('marcarVendida', [idLote, serial, pruebaDe(lote.codigo, Number(lote.botellas), serial)])
      await mostrarLote(idLote)
      return listo(`Vendiste la botella ${serial}. Si alguien intenta venderla otra vez, el contrato lo rechaza.`)
    },
    'reclamar-plazo': async ({ idLote }) => {
      await firmar('reclamarTimeout', [idLote])
      const ficha = await mostrarLote(idLote)
      return listo(`Reclamaste el plazo vencido. El lote quedó ${ficha.estado.toLowerCase()}.`)
    },
  }

  const ACCIONES = { ...CONSULTAS, ...FIRMAS }

  /** Valida, ejecuta y escribe el resultado. Devuelve el mensaje, para la persona y para un agente. */
  async function ejecutar(formulario) {
    const accion = formulario.dataset.accion
    const campos = Array.from(formulario.querySelectorAll('[name]'))
    const { valores, errores, primerError } = validarFormulario(
      Object.fromEntries(new FormData(formulario)),
      campos.map((campo) => campo.name),
    )
    for (const campo of campos) {
      campo.setAttribute('aria-invalid', String(campo.name in errores))
      campo.closest('.wc-campo').querySelector('.wc-campo__error').textContent = errores[campo.name] ?? ''
    }
    if (primerError) {
      formulario.elements.namedItem(primerError).focus()
      informar(accion, 'Revisa los campos marcados.', 'error')
      return errores[primerError]
    }

    informar(accion, accion in CONSULTAS ? ESPERA_CONSULTA : ESPERA_FIRMA, 'pendiente')
    try {
      const { mensaje, estado } = await ACCIONES[accion](valores)
      informar(accion, mensaje, estado)
      return mensaje
    } catch (error) {
      const mensaje = traducirError(error)
      informar(accion, mensaje, 'error')
      return mensaje
    }
  }

  function alEnviar(evento) {
    if (!(evento.target.dataset.accion in ACCIONES)) return
    evento.preventDefault()
    const respuesta = ejecutar(evento.target)
    // Solo Chrome con WebMCP trae `agentInvoked`: el agente recibe el mismo mensaje que la persona.
    if (evento.agentInvoked) evento.respondWith(respuesta)
  }

  // ─────────────────────── Wallet ───────────────────────

  async function actualizarWallet() {
    const { cuenta, contrato } = sesion
    const [rol, pendiente, consorcio] = await Promise.all([contrato.rolDe(cuenta), contrato.pendientes(cuenta), contrato.consorcio()])
    $('[data-wallet]').textContent = textoWallet({ cuenta, rol, pendiente, esConsorcio: mismaDireccion(cuenta, consorcio) })
    $('[data-estado-wallet]').dataset.estadoWallet = 'conectada'
    $('[data-boton="conectar"]').textContent = 'Actualizar la cuenta'
    $('[data-boton="retirar"]').hidden = false
  }

  async function alConectar() {
    informar('wallet', 'Esperando la wallet…', 'pendiente')
    try {
      sesion = await conectar()
      await actualizarWallet()
      informar('wallet', '', 'ok')
    } catch (error) {
      informar('wallet', traducirError(error), 'error')
    }
  }

  async function alRetirar() {
    informar('wallet', ESPERA_FIRMA, 'pendiente')
    try {
      await firmar('retirar', [])
      informar('wallet', 'Retiraste tus pagos pendientes.', 'ok')
    } catch (error) {
      informar('wallet', traducirError(error), 'error')
    }
  }

  const BOTONES = { conectar: alConectar, retirar: alRetirar }

  function alHacerClic(evento) {
    const boton = evento.target.closest('[data-boton]')
    if (boton) BOTONES[boton.dataset.boton]()
  }

  // ─────────────────────── Vista previa del lote ───────────────────────

  async function vistaPreviaHash() {
    const turno = ++turnoHash
    const { valido, valor } = CAMPOS.certificado.validar(crear.elements.certificado.value)
    const hash = valido ? await hashCertificado(valor) : '—'
    // Si se siguió escribiendo, un hash más nuevo ya está en camino.
    if (turno === turnoHash) $('[data-vista="hash"]').textContent = hash
  }

  function vistaPreviaRaiz() {
    const { valores, primerError } = validarFormulario(
      { codigo: crear.elements.codigo.value, botellas: crear.elements.botellas.value },
      ['codigo', 'botellas'],
    )
    let texto = '—'
    if (!primerError) {
      texto =
        valores.botellas <= BOTELLAS_VISTA_PREVIA
          ? arbolDe(valores.codigo, valores.botellas).root
          : `Se calcula al crear el lote: ${formatearCantidad(valores.botellas)} botellas tardan unos segundos.`
    }
    $('[data-vista="raiz"]').textContent = texto
  }

  // ─────────────────────── Arranque ───────────────────────

  // El HTML trae la red y el contrato por defecto; la dirección de la página puede cambiarlos.
  const enlaceContrato = $('[data-enlace-contrato]')
  const enlaceEventos = $('[data-ficha-etherscan]')
  const enExplorador = enlaceExplorador(red, 'address', config.contrato)
  $('[data-red]').textContent = red.nombre
  enlaceContrato.querySelector('code').textContent = config.contrato
  if (enExplorador) {
    enlaceContrato.href = enExplorador
    enlaceEventos.href = `${enExplorador}#events`
  } else {
    enlaceContrato.removeAttribute('href')
    enlaceEventos.hidden = true
  }
  $('[data-aviso-contrato]').hidden = contratoConfigurado(config.contrato)

  raiz.addEventListener('submit', alEnviar)
  raiz.addEventListener('click', alHacerClic)
  crear.elements.certificado.addEventListener('input', vistaPreviaHash)
  crear.elements.codigo.addEventListener('change', vistaPreviaRaiz)
  crear.elements.botellas.addEventListener('change', vistaPreviaRaiz)
  // Al cambiar de cuenta en MetaMask, la DApp firma con la nueva.
  wallet?.on?.('accountsChanged', (cuentas) => {
    if (sesion && cuentas.length > 0) alConectar()
  })

  return config
}
