import { SITIO } from '../lib/meta.js'

/** El marco de todas las páginas: el salto al contenido, el `main` y el pie. */
export default function Pagina({ children }) {
  return (
    <>
      <a className="salto" href="#contenido">
        Saltar al contenido
      </a>
      <main id="contenido">{children}</main>
      <footer className="pie">{`© ${new Date().getFullYear()} ${SITIO.nombre}`}</footer>
    </>
  )
}
