import { DIRECCION_REGEX, normalizarTexto } from '../lib/campos.js'

const DIRECCION_CERO = `0x${'0'.repeat(40)}`

/**
 * Dónde está el contrato de la entrega. Al desplegarlo en Sepolia, su dirección
 * va aquí (docs/development/despliegue-remix.md, paso 5.7).
 */
export const CONFIG_DEFECTO = Object.freeze({
  red: 'sepolia',
  contrato: DIRECCION_CERO,
})

/**
 * La red y el contrato de la página. La dirección los puede cambiar sin compilar
 * de nuevo, para probar contra un nodo local: `/dapp?red=local&contrato=0x…`.
 * Un valor que no es válido se ignora.
 */
export function resolverConfiguracion(busqueda = '') {
  const parametros = new URLSearchParams(busqueda)
  const red = parametros.get('red') === 'local' ? 'local' : CONFIG_DEFECTO.red
  const contrato = normalizarTexto(parametros.get('contrato'))
  return Object.freeze({
    red,
    contrato: DIRECCION_REGEX.test(contrato) ? contrato : CONFIG_DEFECTO.contrato,
  })
}

/** `false` mientras el contrato no tenga dirección: todavía no se despliega en esa red. */
export const contratoConfigurado = (direccion) => direccion !== DIRECCION_CERO
