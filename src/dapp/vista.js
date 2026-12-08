/** Cómo se leen los datos del contrato: formatos, mensajes de error y la ficha de un lote. */
import { ZeroAddress, formatEther } from 'ethers'

import { INTERFAZ } from './contrato.js'
import { PUESTOS, RANGO, nombreEstado, nombreRol } from './dominio.js'

const GRADOS = new Intl.NumberFormat('es-CL', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const ENTERO = new Intl.NumberFormat('es-CL')
const ETH = new Intl.NumberFormat('es-CL', { maximumFractionDigits: 18 })
// La fecha de embotellado es un día, guardado a medianoche UTC: se muestra en UTC
// para que no retroceda un día al verla desde Chile.
const FECHA = new Intl.DateTimeFormat('es-CL', { dateStyle: 'long', timeZone: 'UTC' })

export const direccionCorta = (direccion) => `${direccion.slice(0, 6)}…${direccion.slice(-4)}`

/** El enlace al explorador de una transacción o dirección, o vacío si la red no tiene explorador. */
export const enlaceExplorador = (red, tipo, valor) => (red.exploradorUrl ? `${red.exploradorUrl}/${tipo}/${valor}` : '')

export const formatearTemperatura = (decimas) => `${GRADOS.format(Number(decimas) / 10)} °C`

export const formatearCantidad = (cantidad) => ENTERO.format(Number(cantidad))

export const formatearEth = (wei) => `${ETH.format(Number(formatEther(wei)))} ETH`

export const formatearFecha = (segundos) => FECHA.format(new Date(Number(segundos) * 1000))

/** Un instante (un plazo), en la zona horaria de quien mira salvo que se indique otra. */
export const formatearMomento = (segundos, zonaHoraria) =>
  new Intl.DateTimeFormat('es-CL', { dateStyle: 'medium', timeStyle: 'short', timeZone: zonaHoraria }).format(
    new Date(Number(segundos) * 1000),
  )

// ─────────────────────────── Errores ───────────────────────────

/** Cada error del contrato, dicho para quien está operando y con qué hacer. */
const MENSAJES_DEL_CONTRATO = {
  SoloConsorcio: () => 'Solo la wallet del consorcio, la que desplegó el contrato, registra participantes.',
  DireccionVacia: () => 'La dirección no puede ser la dirección cero.',
  RolIncorrecto: ([cuenta, rol]) =>
    `La wallet ${direccionCorta(cuenta)} no tiene el rol ${nombreRol(rol)}: el consorcio debe registrarla con ese rol.`,
  CodigoInvalido: () => 'El código lleva de 3 a 20 caracteres: letras sin tilde, números o guion.',
  CodigoUsado: () => 'Ya existe un lote con ese código: usa otro.',
  CepaInvalida: () => 'La cepa debe tener de 1 a 40 bytes.',
  BotellasInvalidas: () => 'Un lote tiene de 1 a 50.000 botellas.',
  FechaInvalida: () => 'La fecha de embotellado no puede ser futura.',
  HashVacio: () => 'Faltan el hash del certificado o la raíz de Merkle.',
  PrecioInvalido: () => 'El precio debe ser mayor que cero.',
  LoteInexistente: () => 'No existe un lote con ese número.',
  EstadoIncorrecto: ([estado]) => `Esa acción no corresponde a la fase del lote: está «${nombreEstado(estado)}».`,
  PlazoVencido: () => 'Venció el plazo de esta fase: usa «Reclamar un plazo vencido».',
  PlazoVigente: () => 'El plazo todavía no vence.',
  NoTeCorresponde: () => 'Tu wallet no ocupa en la cadena del lote el puesto que exige esta acción.',
  YaFirmaste: () => 'Tu wallet ya firmó este acuerdo.',
  MontoIncorrecto: ([esperado]) => `El depósito debe ser exactamente ${formatearEth(esperado)}.`,
  TraspasoYaOfrecido: () => 'Ya ofreciste la custodia: falta que el siguiente la reciba.',
  TraspasoNoOfrecido: () => 'Quien tiene el lote todavía no te lo ofrece.',
  BotellaAjena: () => 'Ese serial no pertenece al lote.',
  BotellaYaVendida: () => 'Esa botella ya se vendió: un serial que se vende dos veces es una botella clonada.',
  SinSaldo: () => 'No tienes pagos pendientes por retirar.',
  TransferenciaFallida: () => 'Tu wallet no aceptó el pago.',
}

const SIN_CONEXION = 'No se pudo conectar con la red. Intenta de nuevo en unos segundos.'
const CANCELADA = 'Cancelaste la operación en la wallet.'

/** Los errores de la wallet y de la red, por su código (ethers o EIP-1193). */
const MENSAJES_DE_RED = {
  ACTION_REJECTED: CANCELADA,
  4001: CANCELADA,
  INSUFFICIENT_FUNDS: 'La wallet no tiene ETH suficiente para el gas o el depósito.',
  INVALID_ARGUMENT: 'Una dirección no es válida: revisa que esté completa y bien copiada.',
  NETWORK_ERROR: SIN_CONEXION,
  SERVER_ERROR: SIN_CONEXION,
  TIMEOUT: SIN_CONEXION,
  BAD_DATA: 'No hay un contrato WineChain en esa dirección y red.',
  CALL_EXCEPTION: 'El contrato rechazó la operación.',
}

/**
 * El error del contrato que trae `error`. En una consulta, ethers ya lo decodificó
 * (`revert`); al enviar una transacción solo trae los bytes (`data`), a veces
 * anidados por la wallet.
 */
function errorDelContrato(error) {
  if (error?.revert) return error.revert
  try {
    return INTERFAZ.parseError(error?.data ?? error?.info?.error?.data)
  } catch {
    return null
  }
}

/** Un mensaje para la persona, sin detalles internos de la red. */
export function traducirError(error) {
  const delContrato = errorDelContrato(error)
  const mensaje = MENSAJES_DEL_CONTRATO[delContrato?.name]
  if (mensaje) return mensaje(delContrato.args)
  const codigo = error?.code ?? error?.info?.error?.code
  return MENSAJES_DE_RED[codigo] ?? error?.shortMessage ?? error?.message ?? 'La red rechazó la operación.'
}

// ─────────────────────────── Lote ───────────────────────────

/** Las dos fases con plazo: pendiente de firmas y en ruta. */
const FASES_CON_PLAZO = [0, 1]

/**
 * La ficha de un lote: sus datos, en el orden en que se leen, y su cadena, con
 * quién firmó y quién tiene el lote. `lote` es lo que devuelve `lote(id)`.
 */
export function fichaDelLote(id, lote, zonaHoraria) {
  const estado = Number(lote.estado)
  const tramo = Number(lote.tramo)
  const lecturas = Number(lote.lecturas)
  const custodio = lote.enTraspaso ? `${PUESTOS[tramo]}, que lo ofreció a ${PUESTOS[tramo + 1]}` : PUESTOS[tramo]
  const datos = [
    { nombre: 'Estado', valor: nombreEstado(estado) },
    { nombre: 'Cepa', valor: lote.cepa },
    { nombre: 'Botellas', valor: formatearCantidad(lote.botellas) },
    { nombre: 'Embotellado', valor: formatearFecha(lote.embotellado) },
    { nombre: 'Precio en garantía', valor: formatearEth(lote.precio) },
    { nombre: 'Rango exigido', valor: `${formatearTemperatura(RANGO.min)} a ${formatearTemperatura(RANGO.max)}` },
    { nombre: 'Tiene el lote', valor: custodio },
    {
      nombre: 'Lecturas del oráculo',
      valor: lecturas > 0 ? `${lecturas}; la última, ${formatearTemperatura(lote.ultimaTemperatura)}` : 'Ninguna',
    },
  ]
  if (FASES_CON_PLAZO.includes(estado)) {
    datos.push({ nombre: 'Plazo de esta fase', valor: formatearMomento(lote.plazo, zonaHoraria) })
  }
  if (lote.responsableFalla !== ZeroAddress) {
    const puesto = PUESTOS[lote.cadena.indexOf(lote.responsableFalla)]
    datos.push({ nombre: 'Responsable de la falla', valor: `${puesto} (${direccionCorta(lote.responsableFalla)})` })
  }
  datos.push(
    { nombre: 'Hash del certificado', valor: lote.hashCertificado, codigo: true },
    { nombre: 'Raíz de Merkle', valor: lote.raizBotellas, codigo: true },
  )
  const cadena = Array.from(lote.cadena, (direccion, i) => ({
    puesto: PUESTOS[i],
    direccion,
    firmo: ((Number(lote.firmas) >> i) & 1) === 1,
    tieneElLote: i === tramo,
  }))
  return { titulo: `Lote ${id} · ${lote.codigo}`, estado: nombreEstado(estado), custodio, datos, cadena }
}

/** Qué pasó en cada evento del lote, en una frase. */
const DESCRIPCIONES = {
  LoteCreado: (a) => `La viña creó el lote ${a.codigo} con ${formatearCantidad(a.botellas)} botellas y lo firmó.`,
  Firmado: (a) => `Firma de ${nombreRol(a.rol)}: ${direccionCorta(a.participante)}.`,
  AcuerdoIniciado: () => 'Con las cuatro firmas, el acuerdo empezó y el lote salió en ruta.',
  CustodiaOfrecida: (a) => `${direccionCorta(a.desde)} ofreció la custodia a ${direccionCorta(a.hacia)}.`,
  CustodiaRecibida: (a) => `${direccionCorta(a.hacia)} recibió la custodia y el NFT del lote.`,
  Lectura: (a) => `El oráculo registró ${formatearTemperatura(a.decimas)} con el lote en manos de ${direccionCorta(a.custodio)}.`,
  FallaTermica: (a) =>
    `Falla térmica: ${formatearTemperatura(a.decimas)}. Responsable: ${direccionCorta(a.responsable)}. El distribuidor recuperó su depósito.`,
  EntregaVencida: (a) => `Venció el plazo de entrega. Responsable: ${direccionCorta(a.responsable)}.`,
  LoteEntregado: () => 'El distribuidor recibió el lote en rango y la viña cobró.',
  LoteCancelado: () => 'Venció el plazo de firmas y el lote se canceló.',
  BotellaVendida: (a) => `Se vendió la botella ${a.serial}.`,
}

export const describirEvento = ({ nombre, args }) => DESCRIPCIONES[nombre](args)

/** La línea de la wallet conectada: quién es, qué rol tiene y cuánto le deben. */
export function textoWallet({ cuenta, rol, esConsorcio, pendiente }) {
  const papel = esConsorcio ? 'Consorcio' : nombreRol(rol)
  return `Conectada: ${direccionCorta(cuenta)} · ${papel} · Pagos por retirar: ${formatearEth(pendiente)}`
}
