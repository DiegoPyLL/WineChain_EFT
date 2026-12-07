import Pagina, { RUTA_DAPP } from '../components/Pagina.jsx'

export default function NoEncontrada() {
  return (
    <Pagina>
      <section className="portada">
        <h1>Página no encontrada</h1>
        <p>La dirección que buscas no existe o cambió de lugar.</p>
        <div className="acciones">
          <a className="boton" href="/">
            Volver al inicio
          </a>
          <a className="boton boton--secundario" href={RUTA_DAPP}>
            Abrir la DApp
          </a>
        </div>
      </section>
    </Pagina>
  )
}
