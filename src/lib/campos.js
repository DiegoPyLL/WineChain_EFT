import { ROLES } from '../dapp/dominio.js'

/**
 * El contrato de cada campo de la DApp, en un solo sitio: etiqueta, tipo, largo
 * máximo, formato y mensaje de error. Lo usan el HTML (components/Campo.jsx) y la
 * validación antes de firmar (dapp/dapp.js).
 *
 * Las reglas son las del contrato (contracts/WineChain.sol), que es quien decide:
 * la DApp solo avisa antes de gastar gas. Cada campo normaliza (NFC y trim), mide
 * el largo antes de aplicar la expresión regular y devuelve el valor en el tipo
 * que espera el contrato: wei, décimas de °C, segundos Unix.
 */

export const DIRECCION_REGEX = /^0x[0-9a-fA-F]{40}$/u
const ID_LOTE_REGEX = /^[1-9][0-9]{0,8}$/u
const ROL_REGEX = /^[0-5]$/u
const CODIGO_REGEX = /^[A-Z0-9-]{3,20}$/u
const CEPA_REGEX = /^[\p{L}\p{M}0-9][\p{L}\p{M}0-9 .'-]*$/u
const BOTELLAS_REGEX = /^[1-9][0-9]{0,4}$/u
const FECHA_REGEX = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/u
const TEMPERATURA_REGEX = /^-?(?:0|[1-9][0-9]?)(?:[.,][0-9])?$/u
const PRECIO_REGEX = /^(0|[1-9][0-9]{0,8})(?:[.,]([0-9]{1,18}))?$/u
const SERIAL_REGEX = /^[A-Z0-9-]{3,20}-[0-9]{5}$/u
const CERTIFICADO_REGEX = /^[^\p{Cc}\p{Cs}]+$/u

export const LIMITES = Object.freeze({
  BOTELLAS_MAX: 50_000,
  CEPA_BYTES: 40,
  /** Lo que mide el sensor, en décimas de °C: de −30 °C a 60 °C. */
  TEMPERATURA_MIN: -300,
  TEMPERATURA_MAX: 600,
  CERTIFICADO_MIN: 5,
  CERTIFICADO_MAX: 512,
})

/** Unicode NFC y sin espacios en los bordes: así se compara y se firma siempre lo mismo. */
export const normalizarTexto = (valor) => (valor == null ? '' : String(valor).normalize('NFC').trim())

const bytesUtf8 = (texto) => new TextEncoder().encode(texto).length

/** Una fecha `AAAA-MM-DD` que existe, posterior a 1970 y no futura, en segundos Unix (UTC). */
function segundosDeFecha(texto) {
  const partes = FECHA_REGEX.exec(texto)
  if (!partes) return null
  const [anio, mes, dia] = partes.slice(1).map(Number)
  const ms = Date.UTC(anio, mes - 1, dia)
  const fecha = new Date(ms)
  const existe = fecha.getUTCFullYear() === anio && fecha.getUTCMonth() === mes - 1 && fecha.getUTCDate() === dia
  return existe && ms > 0 && ms <= Date.now() ? ms / 1000 : null
}

/** Grados con un decimal, con punto o coma, en décimas de °C. */
function decimasDeGrados(texto) {
  if (!TEMPERATURA_REGEX.test(texto)) return null
  // `+ 0` convierte −0 en 0: «-0» y «0» son la misma lectura.
  const decimas = Math.round(Number(texto.replace(',', '.')) * 10) + 0
  return decimas >= LIMITES.TEMPERATURA_MIN && decimas <= LIMITES.TEMPERATURA_MAX ? decimas : null
}

/** ETH con hasta 18 decimales, en wei, sin pasar por coma flotante. */
function weiDeEth(texto) {
  const partes = PRECIO_REGEX.exec(texto)
  if (!partes) return null
  const [, entero, fraccion = ''] = partes
  const wei = BigInt(entero) * 10n ** 18n + BigInt(fraccion.padEnd(18, '0'))
  return wei > 0n ? wei : null
}

function campo({ etiqueta, maxlength, error, convertir, type = 'text', ...html }) {
  return Object.freeze({
    etiqueta,
    maxlength,
    type,
    ...html,
    validar(bruto) {
      const texto = normalizarTexto(bruto)
      if (texto === '') return { valido: false, valor: null, error: `Completa «${etiqueta}».` }
      const valor = texto.length > maxlength ? null : convertir(texto)
      return valor === null ? { valido: false, valor: null, error } : { valido: true, valor, error: '' }
    },
  })
}

const direccion = (etiqueta, descripcion) =>
  campo({
    etiqueta,
    descripcion,
    ejemplo: '0x…',
    maxlength: 42,
    error: 'La dirección es 0x seguido de 40 caracteres hexadecimales.',
    convertir: (texto) => (DIRECCION_REGEX.test(texto) ? texto : null),
  })

const mayusculasSi = (regex) => (texto) => {
  const mayusculas = texto.toUpperCase()
  return regex.test(mayusculas) ? mayusculas : null
}

export const CAMPOS = Object.freeze({
  idLote: campo({
    etiqueta: 'Número del lote',
    descripcion: 'Número del lote en el contrato WineChain: 1 es el primer lote creado.',
    ejemplo: '1',
    inputmode: 'numeric',
    maxlength: 9,
    error: 'El número del lote es un entero desde 1, sin ceros a la izquierda.',
    convertir: (texto) => (ID_LOTE_REGEX.test(texto) ? BigInt(texto) : null),
  }),
  cuenta: direccion('Wallet', 'Dirección Ethereum de la wallet a la que el consorcio asigna o quita un rol.'),
  rol: campo({
    etiqueta: 'Rol',
    type: 'select',
    descripcion: 'Rol de la wallet en el consorcio. «Sin rol» la da de baja: deja de actuar en todos sus lotes.',
    // La viña primero y la baja al final: lo que viene elegido nunca quita un rol.
    opciones: [1, 2, 3, 4, 5, 0].map((valor) => ({
      valor: String(valor),
      texto: valor === 0 ? 'Sin rol (dar de baja)' : ROLES[valor],
    })),
    maxlength: 1,
    error: 'Elige uno de los roles de la lista.',
    convertir: (texto) => (ROL_REGEX.test(texto) ? Number(texto) : null),
  }),
  codigo: campo({
    etiqueta: 'Código del lote',
    descripcion: 'Código único del lote, de 3 a 20 caracteres entre A–Z, 0–9 y guion. Es la base de los seriales de sus botellas.',
    ejemplo: 'GR2023A',
    maxlength: 20,
    error: 'El código lleva de 3 a 20 caracteres: letras sin tilde, números o guion.',
    convertir: mayusculasSi(CODIGO_REGEX),
  }),
  cepa: campo({
    etiqueta: 'Cepa',
    descripcion: 'Variedad de uva del lote, por ejemplo Cabernet Sauvignon. Hasta 40 bytes.',
    ejemplo: 'Cabernet Sauvignon',
    maxlength: 40,
    error: 'La cepa lleva letras, números, espacios, punto, apóstrofo o guion, hasta 40 bytes (una letra con tilde ocupa 2).',
    convertir: (texto) => (CEPA_REGEX.test(texto) && bytesUtf8(texto) <= LIMITES.CEPA_BYTES ? texto : null),
  }),
  botellas: campo({
    etiqueta: 'Botellas',
    descripcion: 'Cantidad de botellas del lote, de 1 a 50.000. Sus seriales son el código, un guion y un correlativo de cinco dígitos.',
    ejemplo: '4',
    inputmode: 'numeric',
    maxlength: 5,
    error: 'Un lote tiene de 1 a 50.000 botellas.',
    convertir: (texto) => (BOTELLAS_REGEX.test(texto) && Number(texto) <= LIMITES.BOTELLAS_MAX ? Number(texto) : null),
  }),
  embotellado: campo({
    etiqueta: 'Fecha de embotellado',
    type: 'date',
    descripcion: 'Fecha de embotellado, en formato AAAA-MM-DD. No puede ser futura.',
    maxlength: 10,
    error: 'Elige una fecha que exista, desde 1970 y no futura.',
    convertir: segundosDeFecha,
  }),
  certificado: campo({
    etiqueta: 'Certificado de origen',
    descripcion: 'Texto del certificado de origen. El contrato guarda solo su hash SHA-256, nunca el texto.',
    ejemplo: 'Lote: 100 Cabernet 2023',
    maxlength: LIMITES.CERTIFICADO_MAX,
    error: 'El certificado lleva de 5 a 512 caracteres, sin caracteres de control.',
    convertir: (texto) => (texto.length >= LIMITES.CERTIFICADO_MIN && CERTIFICADO_REGEX.test(texto) ? texto : null),
  }),
  transportista: direccion('Wallet del transportista', 'Dirección de la wallet del transportista. Debe estar registrada con ese rol.'),
  aduana: direccion('Wallet de la aduana', 'Dirección de la wallet de la aduana. Debe estar registrada con ese rol.'),
  distribuidor: direccion('Wallet del distribuidor', 'Dirección de la wallet del distribuidor. Debe estar registrada con ese rol.'),
  precio: campo({
    etiqueta: 'Precio (ETH)',
    descripcion: 'Precio del lote en ETH, mayor que cero. El distribuidor lo deposita al firmar y la viña lo cobra si el lote llega en rango.',
    ejemplo: '0,001',
    inputmode: 'decimal',
    maxlength: 28,
    error: 'El precio es un número mayor que cero, con hasta 18 decimales.',
    convertir: weiDeEth,
  }),
  temperatura: campo({
    etiqueta: 'Temperatura (°C)',
    descripcion: 'Temperatura del contenedor en °C, con un decimal, por ejemplo 14,5. Fuera de 12 a 16 °C el lote queda comprometido.',
    ejemplo: '14,5',
    maxlength: 5,
    error: 'La temperatura va de −30 a 60 °C, con un decimal como máximo.',
    convertir: decimasDeGrados,
  }),
  serial: campo({
    etiqueta: 'Serial de la botella',
    descripcion: 'Serial de una botella: el código del lote, un guion y cinco dígitos, por ejemplo GR2023A-00001.',
    ejemplo: 'GR2023A-00001',
    maxlength: 26,
    error: 'El serial es el código del lote, un guion y cinco dígitos.',
    convertir: mayusculasSi(SERIAL_REGEX),
  }),
})

/** Valida los campos `nombres` de `datos` y dice cuál es el primero con error. */
export function validarFormulario(datos, nombres) {
  const valores = {}
  const errores = {}
  for (const nombre of nombres) {
    const { valido, valor, error } = CAMPOS[nombre].validar(datos[nombre])
    if (valido) valores[nombre] = valor
    else errores[nombre] = error
  }
  return { valores, errores, primerError: Object.keys(errores)[0] ?? null }
}
