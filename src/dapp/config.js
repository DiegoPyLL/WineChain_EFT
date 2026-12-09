import { DIRECCION_REGEX, normalizarTexto } from '../lib/campos.js'

const DIRECCION_CERO = `0x${'0'.repeat(40)}`

/**
 * Dónde está el contrato de la entrega: el desplegado en Sepolia el 09-12-2026
 * (docs/development/despliegue-remix.md, «Despliegue registrado»).
 */
export const CONFIG_DEFECTO = Object.freeze({
  red: 'sepolia',
  contrato: '0x3f98B931C6833fA4861D6093C45003CB05acAAbF',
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
