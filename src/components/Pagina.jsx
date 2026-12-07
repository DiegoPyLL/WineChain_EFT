import { SITIO } from '../lib/meta.js'

/** Las secciones de la portada a las que lleva la navegación. */
export const SECCIONES = [
  { id: 'problema', nombre: 'Problema' },
  { id: 'recorrido', nombre: 'Recorrido' },
  { id: 'acuerdo', nombre: 'Acuerdo' },
  { id: 'seguridad', nombre: 'Seguridad' },
]

/** La ruta de la DApp, a la que llevan la navegación y el llamado de la portada. */
export const RUTA_DAPP = '/dapp'

/** El símbolo de la marca: una copa sobre un bloque. Toma el color del texto que la rodea. */
function Simbolo() {
  return (
    <svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true" focusable="false">
      <rect width="32" height="32" rx="7" fill="currentColor" />
      <path className="copa" d="M10 7h12v4a6 6 0 0 1-12 0zM15 16.5h2V23h4v2H11v-2h4z" />
    </svg>
  )
}

/** El marco de todas las páginas: el salto al contenido, la cabecera, el `main` y el pie. */
export default function Pagina({ children }) {
  return (
    <>
      <a className="salto" href="#contenido">
        Saltar al contenido
      </a>
      <header className="cabecera">
        <a className="marca" href="/">
          <Simbolo />
          {SITIO.nombre}
        </a>
        <nav className="navegacion" aria-label="Secciones">
          <ul>
            {SECCIONES.map(({ id, nombre }) => (
              <li key={id}>
                <a href={`/#${id}`}>{nombre}</a>
              </li>
            ))}
            <li>
              <a className="navegacion__app" href={RUTA_DAPP}>
                Abrir la DApp
              </a>
            </li>
          </ul>
        </nav>
      </header>
      <main id="contenido">{children}</main>
      <footer className="pie">
        <p>{`© ${new Date().getFullYear()} ${SITIO.nombre}`}</p>
        <p>Proyecto académico de Fundamentos de Blockchain (BCY0010), Duoc UC. Viña WineChain es un caso de estudio.</p>
      </footer>
    </>
  )
}
