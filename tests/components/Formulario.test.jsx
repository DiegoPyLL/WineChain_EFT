import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import Formulario from '../../src/components/Formulario.jsx'

const BASE = {
  accion: 'firmar-acuerdo',
  titulo: 'Firmar el acuerdo',
  ayuda: 'Firman el transportista, la aduana y el distribuidor.',
  toolname: 'firmar_acuerdo',
  tooldescription: 'Firma el acuerdo de un lote. Responde si la firma quedó registrada.',
  campos: ['idLote'],
  boton: 'Firmar',
}

const html = (props = {}) => renderToStaticMarkup(<Formulario {...BASE} {...props} />)

describe('Formulario', () => {
  it('se anota para WebMCP con el nombre y la descripción de la herramienta', () => {
    expect(html()).toMatch(
      /^<form class="wc-formulario" data-accion="firmar-acuerdo" aria-labelledby="titulo-firmar-acuerdo" noValidate="" toolname="firmar_acuerdo" tooldescription="Firma el acuerdo de un lote. Responde si la firma quedó registrada.">/,
    )
  })

  it('una acción que firma no se envía sola: la envía la persona', () => {
    expect(html()).not.toContain('toolautosubmit')
  })

  it('una consulta se puede enviar sola, porque solo lee', () => {
    expect(html({ consulta: true })).toContain('toolautosubmit=""')
  })

  it('se titula con su h3, que también le da nombre al formulario', () => {
    expect(html()).toContain('<h3 id="titulo-firmar-acuerdo">Firmar el acuerdo</h3>')
    expect(html()).toContain('<p class="wc-ayuda">Firman el transportista, la aduana y el distribuidor.</p>')
  })

  it('pinta sus campos con ids propios del formulario', () => {
    expect(html({ campos: ['idLote', 'serial'] })).toContain('id="firmar-acuerdo-idLote"')
    expect(html({ campos: ['idLote', 'serial'] })).toContain('id="firmar-acuerdo-serial"')
  })

  it('tiene un botón de envío y una región que anuncia el resultado', () => {
    expect(html()).toContain('<button type="submit" class="wc-boton">Firmar</button>')
    expect(html()).toContain('<p class="wc-formulario__resultado" data-resultado="firmar-acuerdo" role="status" aria-live="polite"></p>')
  })

  it('el formulario ancho ocupa toda la fila', () => {
    expect(html({ ancho: true })).toMatch(/^<form class="wc-formulario wc-formulario--ancho"/)
  })

  it('pone el contenido extra antes del botón', () => {
    const conExtra = html({ children: <p data-extra="">extra</p> })
    expect(conExtra.indexOf('data-extra')).toBeLessThan(conExtra.indexOf('<button'))
  })

  it('escapa los textos', () => {
    expect(html({ titulo: '<script>alert(1)</script>' })).toContain('&lt;script&gt;alert(1)&lt;/script&gt;')
  })
})
