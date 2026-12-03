// Lee un reporte lcov y dice qué archivos no llegan al 100 %. Hardhat mide la
// cobertura del contrato pero no exige un mínimo; exigir-cobertura.mjs usa esto.
// Hardhat 3 solo informa líneas (LF/LH): las ramas y funciones se cuentan si vienen.

const SALTO_DE_LINEA = /\r?\n/u
const NUMERO = /^\d{1,9}$/u
const LARGO_MAX_RUTA = 1024
const FIN_DE_REGISTRO = 'end_of_record'

/** Cada métrica con su contador de total y de cubiertas, según el formato lcov. */
const METRICAS = [
  ['líneas', 'LF', 'LH'],
  ['ramas', 'BRF', 'BRH'],
  ['funciones', 'FNF', 'FNH'],
]
const CONTADORES = new Set(METRICAS.flatMap(([, total, cubiertas]) => [total, cubiertas]))

/** El valor de un contador, o NaN si no es un entero de 1 a 9 dígitos. */
const leerNumero = (valor) => (valor.length <= 9 && NUMERO.test(valor) ? Number(valor) : Number.NaN)

/**
 * Un registro por archivo (`SF:`) con sus contadores; los que faltan valen 0.
 * Una ruta vacía o larguísima deja `archivo` en null, y un contador mal escrito
 * queda en NaN, para que `faltantes` los informe en vez de pasarlos por alto.
 */
export function resumenLcov(texto) {
  const archivos = []
  let actual = null
  for (const linea of texto.split(SALTO_DE_LINEA)) {
    const separador = linea.indexOf(':')
    const clave = separador === -1 ? linea : linea.slice(0, separador)
    const valor = linea.slice(separador + 1)
    if (clave === 'SF') {
      const ruta = valor.length > 0 && valor.length <= LARGO_MAX_RUTA ? valor : null
      actual = { archivo: ruta, LF: 0, LH: 0, BRF: 0, BRH: 0, FNF: 0, FNH: 0 }
      archivos.push(actual)
    } else if (clave === FIN_DE_REGISTRO) {
      actual = null
    } else if (actual && CONTADORES.has(clave)) {
      actual[clave] = leerNumero(valor)
    }
  }
  return archivos
}

/** Lo que no llega al 100 %, una línea por archivo y métrica. Un reporte vacío también falla. */
export function faltantes(resumen) {
  if (resumen.length === 0) return ['el reporte no tiene archivos']
  return resumen.flatMap((registro) => {
    if (registro.archivo === null) return ['un registro no tiene una ruta válida']
    return METRICAS.filter(([, total, cubiertas]) => !(registro[cubiertas] >= registro[total])).map(
      ([nombre, total, cubiertas]) => `${registro.archivo}: ${nombre} ${registro[cubiertas]}/${registro[total]}`,
    )
  })
}

/** El código de salida y los mensajes de `exigir-cobertura.mjs` para un reporte lcov. */
export function revisarCobertura(texto) {
  const mensajes = faltantes(resumenLcov(texto)).map((faltante) => `cobertura del contrato: ${faltante}`)
  return { codigo: mensajes.length > 0 ? 1 : 0, mensajes }
}
