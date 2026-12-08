import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { CONFIG_DEFECTO, contratoConfigurado } from '../../src/dapp/config.js'
import Dapp, { CONSULTA, OPERACIONES, VERIFICACIONES } from '../../src/paginas/Dapp.jsx'

const html = renderToStaticMarkup(<Dapp />)
const formularios = [...html.matchAll(/<form [^>]*>/g)].map(([etiqueta]) => etiqueta)
const atributo = (etiqueta, nombre) => etiqueta.match(new RegExp(`${nombre}="([^"]*)"`))?.[1]
const SNAKE_CASE_CON_VERBO = /^(?:consultar|verificar|registrar|crear|firmar|entregar|recibir|vender|reclamar)(?:_[a-z]+)+$/

describe('Dapp', () => {
  it('va dentro del marco del sitio y lleva el atributo que monta la DApp', () => {
    expect(html).toContain('<main id="contenido"><div data-dapp="">')
    expect(html).toContain('<footer class="pie">')
  })

  it('tiene un único h1, el de su portada', () => {
    expect(html.match(/<h1[ >]/g)).toHaveLength(1)
    expect(html).toMatch(/<section class="portada"><h1>[^<]+<\/h1>/)
  })

  it('no salta niveles de título', () => {
    const niveles = [...html.matchAll(/<h([1-6])[ >]/g)].map(([, n]) => Number(n))
    for (let i = 1; i < niveles.length; i++) {
      expect(niveles[i] - niveles[i - 1]).toBeLessThanOrEqual(1)
    }
  })

  it('cada id es único', () => {
    const ids = [...html.matchAll(/ id="([^"]+)"/g)].map(([, id]) => id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('lista las once acciones del acuerdo, una por formulario', () => {
    const acciones = [CONSULTA, ...VERIFICACIONES, ...OPERACIONES].map(({ accion }) => accion)
    expect(formularios.map((etiqueta) => atributo(etiqueta, 'data-accion'))).toEqual(acciones)
    expect(acciones).toHaveLength(11)
  })

  it.each(formularios.map((etiqueta) => [atributo(etiqueta, 'data-accion'), etiqueta]))(
    '%s se anota para WebMCP con un nombre en snake_case con verbo y una descripción de lo que responde',
    (_accion, etiqueta) => {
      expect(atributo(etiqueta, 'toolname')).toMatch(SNAKE_CASE_CON_VERBO)
      expect(atributo(etiqueta, 'tooldescription')).toMatch(/Responde /)
    },
  )

  it('solo las consultas se envían solas: las acciones que firman las envía la persona', () => {
    const automaticas = formularios.filter((etiqueta) => etiqueta.includes('toolautosubmit')).map((e) => atributo(e, 'data-accion'))
    expect(automaticas).toEqual(['consultar-lote', 'verificar-botella', 'verificar-certificado'])
  })

  it('cada acción que firma dice quién la firma', () => {
    for (const { accion, ayuda } of OPERACIONES) {
      expect(ayuda, accion).toMatch(/^(?:Firma |Firman |Lo puede firmar cualquiera)/)
    }
  })

  it('cada campo tiene etiqueta visible y descripción para agentes', () => {
    const campos = [...html.matchAll(/<(?:input|select) ([^>]*)>/g)].map(([, atributos]) => atributos)
    expect(campos.length).toBeGreaterThan(20)
    for (const campo of campos) {
      const id = atributo(campo, 'id')
      expect(html, id).toContain(`for="${id}"`)
      expect(atributo(campo, 'toolparamdescription'), id).toBeTruthy()
    }
  })

  it('crear un lote muestra en vivo el hash del certificado y la raíz de Merkle', () => {
    const crear = html.slice(html.indexOf('data-accion="crear-lote"'), html.indexOf('data-accion="firmar-acuerdo"'))
    expect(crear).toContain('<code data-vista="hash">—</code>')
    expect(crear).toContain('<code data-vista="raiz">—</code>')
    expect(html).toContain('<form class="wc-formulario wc-formulario--ancho" data-accion="crear-lote"')
  })

  it('empieza en modo espectador: conectar a la vista y retirar oculto', () => {
    expect(html).toContain('data-estado-wallet="espectador"')
    expect(html).toContain('data-boton="conectar">Conectar wallet</button>')
    expect(html).toMatch(/data-boton="retirar" hidden="">/)
  })

  it('enlaza el contrato por defecto en Etherscan', () => {
    expect(html).toContain(`href="https://sepolia.etherscan.io/address/${CONFIG_DEFECTO.contrato}"`)
    expect(html).toContain(`href="https://sepolia.etherscan.io/address/${CONFIG_DEFECTO.contrato}#events"`)
  })

  it('avisa solo mientras el contrato no esté desplegado', () => {
    const oculto = /<p class="wc-aviso" data-aviso-contrato="" hidden="">/.test(html)
    expect(html).toContain('El contrato todavía no está desplegado en esta red')
    expect(oculto).toBe(contratoConfigurado(CONFIG_DEFECTO.contrato))
  })

  it('la ficha del lote empieza oculta, hasta la primera consulta', () => {
    expect(html).toMatch(/<article class="wc-ficha" data-ficha="" aria-labelledby="titulo-ficha" hidden="">/)
  })
})
