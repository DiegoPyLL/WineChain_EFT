import { describe, expect, it } from 'vitest'

import { DISTRIBUIDOR, ESTADOS, PUESTOS, RANGO, ROLES, nombreEstado, nombreRol } from '../../src/dapp/dominio.js'

describe('dominio', () => {
  it('ROLES sigue el orden de enum Rol del contrato', () => {
    expect(ROLES).toEqual(['Sin rol', 'Viña', 'Transportista', 'Aduana', 'Distribuidor', 'Oráculo'])
  })

  it('ESTADOS sigue el orden de enum Estado del contrato', () => {
    expect(ESTADOS).toEqual(['Pendiente de firmas', 'En ruta', 'Entregado', 'Comprometido', 'Cancelado'])
  })

  it('los puestos de la cadena son los cuatro participantes en orden de custodia, y el último es el distribuidor', () => {
    expect(PUESTOS).toEqual(['Viña', 'Transportista', 'Aduana', 'Distribuidor'])
    expect(PUESTOS[DISTRIBUIDOR]).toBe('Distribuidor')
  })

  it('el rango térmico es de 12,0 a 16,0 °C en décimas', () => {
    expect(RANGO).toEqual({ min: 120, max: 160 })
  })

  it.each([
    [1, 'Viña'],
    [5n, 'Oráculo'],
    ['0', 'Sin rol'],
    [6, 'Rol desconocido'],
    [-1, 'Rol desconocido'],
  ])('nombreRol(%s) es %s', (rol, nombre) => {
    expect(nombreRol(rol)).toBe(nombre)
  })

  it.each([
    [0, 'Pendiente de firmas'],
    [3n, 'Comprometido'],
    [5, 'Estado desconocido'],
  ])('nombreEstado(%s) es %s', (estado, nombre) => {
    expect(nombreEstado(estado)).toBe(nombre)
  })

  it('no se pueden modificar', () => {
    expect(Object.isFrozen(ROLES) && Object.isFrozen(ESTADOS) && Object.isFrozen(PUESTOS) && Object.isFrozen(RANGO)).toBe(true)
  })
})
