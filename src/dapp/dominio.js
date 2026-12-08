/**
 * Los nombres del contrato (contracts/WineChain.sol) tal como los lee una persona.
 * El índice de cada lista es el valor del `enum` en Solidity.
 */

/** `enum Rol`. */
export const ROLES = Object.freeze(['Sin rol', 'Viña', 'Transportista', 'Aduana', 'Distribuidor', 'Oráculo'])

/** `enum Estado`: la fase del lote. */
export const ESTADOS = Object.freeze(['Pendiente de firmas', 'En ruta', 'Entregado', 'Comprometido', 'Cancelado'])

/** `cadena` de un lote: el puesto de cada participante, en orden de custodia. */
export const PUESTOS = Object.freeze(ROLES.slice(1, 5))

/** Índice del distribuidor en `cadena`: el último custodio, que deposita el precio. */
export const DISTRIBUIDOR = 3

/** `TEMP_MIN` y `TEMP_MAX`: el rango térmico exigido, en décimas de °C. */
export const RANGO = Object.freeze({ min: 120, max: 160 })

export const nombreRol = (rol) => ROLES[Number(rol)] ?? 'Rol desconocido'

export const nombreEstado = (estado) => ESTADOS[Number(estado)] ?? 'Estado desconocido'
