import { CAMPOS } from '../lib/campos.js'

/**
 * Un campo de la DApp con su contrato de lib/campos.js: etiqueta visible, tipo,
 * largo máximo, ejemplo y la descripción que lee un agente (WebMCP). El párrafo
 * de error nace vacío y anunciado: dapp.js escribe ahí el mensaje y marca
 * `aria-invalid`, así el error nunca es solo color.
 */
export default function Campo({ nombre, formulario }) {
  const campo = CAMPOS[nombre]
  if (!campo) throw new Error(`Campo sin contrato en lib/campos.js: ${nombre}`)

  const id = `${formulario}-${nombre}`
  const comunes = {
    id,
    name: nombre,
    className: 'wc-campo__input',
    required: true,
    'aria-describedby': `${id}-error`,
    toolparamdescription: campo.descripcion,
  }
  return (
    <div className="wc-campo">
      <label className="wc-campo__etiqueta" htmlFor={id}>
        {campo.etiqueta}
      </label>
      {campo.opciones ? (
        <select {...comunes}>
          {campo.opciones.map(({ valor, texto }) => (
            <option key={valor} value={valor}>
              {texto}
            </option>
          ))}
        </select>
      ) : (
        <input
          {...comunes}
          type={campo.type}
          inputMode={campo.inputmode}
          maxLength={campo.maxlength}
          placeholder={campo.ejemplo}
          autoComplete="off"
          spellCheck="false"
        />
      )}
      <p className="wc-campo__error" id={`${id}-error`} role="alert" />
    </div>
  )
}
