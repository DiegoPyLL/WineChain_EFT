import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import Pagina, { RUTA_DAPP, SECCIONES } from '../../src/components/Pagina.jsx'
import { SITIO } from '../../src/lib/meta.js'

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2031-06-15T12:00:00Z'))
})

afterEach(() => {
  vi.useRealTimers()
})

describe('Pagina', () => {
  const html = renderToStaticMarkup(
    <Pagina>
      <p>contenido</p>
    </Pagina>,
  )

  it('empieza con el salto al contenido, lo primero que alcanza el teclado', () => {
    expect(html.startsWith('<a class="salto" href="#contenido">Saltar al contenido</a>')).toBe(true)
  })

  it('pone el contenido dentro de main#contenido, el destino del salto', () => {
    expect(html).toContain('<main id="contenido"><p>contenido</p></main>')
  })

  it('termina con el pie, con el año actual y el nombre del sitio', () => {
    expect(renderToStaticMarkup(<Pagina />)).toContain(`<footer class="pie"><p>© 2031 ${SITIO.nombre}</p>`)
  })

  it('aclara en el pie que es un proyecto académico sobre un caso de estudio', () => {
    expect(html).toMatch(/<footer class="pie">.*Proyecto académico de Fundamentos de Blockchain \(BCY0010\).*caso de estudio\.<\/p><\/footer>$/)
  })

  it('tiene un solo main y un solo pie', () => {
    expect(html.match(/<main[ >]/g)).toHaveLength(1)
    expect(html.match(/<footer[ >]/g)).toHaveLength(1)
  })

  it('lleva a cada sección de la portada por su ancla, en orden', () => {
    const anclas = [...html.matchAll(/<a href="\/#([a-z]+)">/g)].map(([, id]) => id)
    expect(anclas).toEqual(SECCIONES.map(({ id }) => id))
    expect(anclas).toEqual(['problema', 'recorrido', 'acuerdo', 'seguridad'])
  })

  it('termina la navegación con el enlace a la DApp, destacado', () => {
    expect(RUTA_DAPP).toBe('/dapp')
    expect(html).toMatch(/<li><a class="navegacion__app" href="\/dapp">Abrir la DApp<\/a><\/li><\/ul><\/nav>/)
  })

  it('la marca lleva al inicio y su símbolo no lo lee el lector de pantalla', () => {
    expect(html).toMatch(/<a class="marca" href="\/"><svg [^>]*aria-hidden="true"[^>]*>.*<\/svg>WineChain<\/a>/)
  })

  it('nombra la navegación para el lector de pantalla', () => {
    expect(html).toContain('<nav class="navegacion" aria-label="Secciones">')
  })
})
