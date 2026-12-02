import Pagina from '../components/Pagina.jsx'

export default function NoEncontrada() {
  return (
    <Pagina>
      <section className="portada">
        <h1>Página no encontrada</h1>
        <p>
          La dirección que buscas no existe. <a href="/">Volver al inicio</a>.
        </p>
      </section>
    </Pagina>
  )
}
