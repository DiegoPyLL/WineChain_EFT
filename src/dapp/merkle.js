import { StandardMerkleTree } from '@openzeppelin/merkle-tree'

/** Los seriales de un lote, como los arma la viña: `<codigo>-00001` … `<codigo>-NNNNN`. */
export const seriales = (codigo, botellas) =>
  Array.from({ length: botellas }, (_, i) => `${codigo}-${String(i + 1).padStart(5, '0')}`)

const arboles = new Map()

/**
 * El árbol de Merkle de un lote: el mismo `StandardMerkleTree` de tipo `string` que
 * verifica el contrato con `MerkleProof`. Se arma una vez por lote y se guarda,
 * porque con 50.000 botellas tarda unos segundos.
 */
export function arbolDe(codigo, botellas) {
  const clave = `${codigo}|${botellas}`
  if (!arboles.has(clave)) {
    arboles.set(clave, StandardMerkleTree.of(seriales(codigo, botellas).map((serial) => [serial]), ['string']))
  }
  return arboles.get(clave)
}

/**
 * La prueba de Merkle de `serial` en el lote. Si el serial no es del lote no hay
 * prueba posible: se devuelve una vacía y es el contrato quien lo rechaza.
 */
export function pruebaDe(codigo, botellas, serial) {
  const prefijo = `${codigo}-`
  const numero = serial.startsWith(prefijo) ? Number(serial.slice(prefijo.length)) : 0
  return numero >= 1 && numero <= botellas ? arbolDe(codigo, botellas).getProof(numero - 1) : []
}
