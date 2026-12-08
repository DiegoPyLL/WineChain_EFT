import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import Campo from '../../src/components/Campo.jsx'
import { CAMPOS } from '../../src/lib/campos.js'

const html = (nombre) => renderToStaticMarkup(<Campo nombre={nombre} formulario="crear-lote" />)

describe('Campo', () => {
  it('une la etiqueta visible con su campo por el id', () => {
    expect(html('codigo')).toContain('<label class="wc-campo__etiqueta" for="crear-lote-codigo">Código del lote</label>')
    expect(html('codigo')).toContain('id="crear-lote-codigo"')
  })

  it('lleva el contrato del campo: nombre, tipo, largo, teclado y ejemplo', () => {
    const codigo = html('botellas')
    expect(codigo).toContain('name="botellas"')
    expect(codigo).toContain('type="text"')
    expect(codigo).toContain('maxLength="5"')
    expect(codigo).toContain('inputMode="numeric"')
    expect(codigo).toContain('placeholder="4"')
    expect(codigo).toContain('required=""')
  })

  it('describe el campo a un agente (WebMCP) con el texto del contrato', () => {
    expect(html('serial')).toContain(`toolparamdescription="${CAMPOS.serial.descripcion}"`)
  })

  it('anuncia el error en un párrafo vacío enlazado al campo', () => {
    const codigo = html('cepa')
    expect(codigo).toContain('aria-describedby="crear-lote-cepa-error"')
    expect(codigo).toContain('<p class="wc-campo__error" id="crear-lote-cepa-error" role="alert"></p>')
  })

  it('no autocompleta ni corrige la ortografía de códigos y direcciones', () => {
    expect(html('transportista')).toContain('autoComplete="off"')
    expect(html('transportista')).toContain('spellCheck="false"')
  })

  it('la fecha usa el selector de fecha del sistema', () => {
    expect(html('embotellado')).toContain('type="date"')
  })

  it('el rol es una lista con sus opciones, la viña primero', () => {
    const rol = html('rol')
    expect(rol).toMatch(/^<div class="wc-campo"><label[^>]*>Rol<\/label><select /)
    expect(rol).toContain('<option value="1">Viña</option>')
    expect(rol.indexOf('value="1"')).toBeLessThan(rol.indexOf('value="0"'))
    expect(rol).not.toContain('<input')
  })

  it('falla al construir si el campo no tiene contrato', () => {
    expect(() => html('intruso')).toThrow('Campo sin contrato en lib/campos.js: intruso')
  })
})
