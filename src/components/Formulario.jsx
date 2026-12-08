import Campo from './Campo.jsx'

/**
 * Un formulario de la DApp, anotado para WebMCP: `toolname` y `tooldescription`
 * le dicen a un agente qué hace y qué responde. Las consultas llevan
 * `toolautosubmit` porque solo leen. Las que firman las rellena el agente y las
 * envía la persona, que además confirma en su wallet.
 */
export default function Formulario({
  accion,
  titulo,
  ayuda,
  toolname,
  tooldescription,
  campos,
  boton,
  consulta = false,
  ancho = false,
  children,
}) {
  const idTitulo = `titulo-${accion}`
  const anotaciones = { toolname, tooldescription, ...(consulta && { toolautosubmit: '' }) }
  return (
    <form
      className={ancho ? 'wc-formulario wc-formulario--ancho' : 'wc-formulario'}
      data-accion={accion}
      aria-labelledby={idTitulo}
      noValidate
      {...anotaciones}
    >
      <h3 id={idTitulo}>{titulo}</h3>
      <p className="wc-ayuda">{ayuda}</p>
      <div className="wc-formulario__campos">
        {campos.map((nombre) => (
          <Campo key={nombre} nombre={nombre} formulario={accion} />
        ))}
      </div>
      {children}
      <button type="submit" className="wc-boton">
        {boton}
      </button>
      <p className="wc-formulario__resultado" data-resultado={accion} role="status" aria-live="polite" />
    </form>
  )
}
