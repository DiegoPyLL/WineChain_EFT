import { describe, expect, it } from 'vitest'

import { CONFIG_DEFECTO, contratoConfigurado, resolverConfiguracion } from '../../src/dapp/config.js'

const DIRECCION = '0x5FbDB2315678afecb367f032d93F642f64180aa3'

describe('CONFIG_DEFECTO', () => {
  it('apunta al contrato desplegado en Sepolia', () => {
    expect(CONFIG_DEFECTO).toEqual({ red: 'sepolia', contrato: '0x3f98B931C6833fA4861D6093C45003CB05acAAbF' })
    expect(contratoConfigurado(CONFIG_DEFECTO.contrato)).toBe(true)
  })
})

describe('resolverConfiguracion', () => {
  it('sin parámetros usa la red y el contrato por defecto', () => {
    expect(resolverConfiguracion()).toEqual(CONFIG_DEFECTO)
    expect(resolverConfiguracion('')).toEqual({ red: 'sepolia', contrato: CONFIG_DEFECTO.contrato })
  })

  it('acepta la red local y otro contrato desde la dirección de la página', () => {
    expect(resolverConfiguracion(`?red=local&contrato=${DIRECCION}`)).toEqual({ red: 'local', contrato: DIRECCION })
  })

  it('normaliza los espacios del contrato', () => {
    expect(resolverConfiguracion(`?contrato=%20${DIRECCION}%20`).contrato).toBe(DIRECCION)
  })

  it.each(['?red=mainnet', '?red=LOCAL', '?red=', '?red=<script>'])('ignora una red desconocida: %s', (busqueda) => {
    expect(resolverConfiguracion(busqueda).red).toBe('sepolia')
  })

  it.each([
    '?contrato=0x123',
    `?contrato=${DIRECCION}00`,
    '?contrato=javascript:alert(1)',
    `?contrato=${encodeURIComponent('"><img src=x>')}`,
    '?contrato=',
  ])('ignora un contrato que no es una dirección: %s', (busqueda) => {
    expect(resolverConfiguracion(busqueda).contrato).toBe(CONFIG_DEFECTO.contrato)
  })

  it('no se puede modificar', () => {
    expect(Object.isFrozen(resolverConfiguracion()) && Object.isFrozen(CONFIG_DEFECTO)).toBe(true)
  })
})

describe('contratoConfigurado', () => {
  it('es falso con la dirección cero, la de un contrato sin desplegar', () => {
    expect(contratoConfigurado(`0x${'0'.repeat(40)}`)).toBe(false)
  })

  it('es verdadero con cualquier otra dirección', () => {
    expect(contratoConfigurado(DIRECCION)).toBe(true)
  })
})
