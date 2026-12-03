// Punto de entrada sin lógica: la lógica y sus pruebas están en lcov.mjs. Corre
// después de `hardhat test --coverage` y falla si el contrato no llega al 100 %.
import { readFileSync } from 'node:fs'

import { revisarCobertura } from './lcov.mjs'

const { codigo, mensajes } = revisarCobertura(readFileSync(new URL('../coverage/lcov.info', import.meta.url), 'utf8'))

for (const mensaje of mensajes) console.error(mensaje)
process.exitCode = codigo
