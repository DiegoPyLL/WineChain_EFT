import React, { useId } from 'react';
import { Campo } from './Campo.jsx';
import { CAMPOS } from '../lib/campos.js';

export function Formulario({
    accion,
    toolname,
    tooldescription,
    esConsulta = false,
    textoBoton,
    campos,
    valores = {},
    errores = {},
    resultado = '',
    estadoResultado = 'idle',
    onChangeCampo,
    onSubmit,
    children,
}) {
    const formId = useId().replace(/:/g, '');
    const resultadoId = `resultado-${accion}-${formId}`;

    const formProps = {
        'data-accion': accion,
        toolname,
        tooldescription,
        onSubmit,
        className: 'wc-formulario',
        noValidate: true,
    };

    if (esConsulta) {
        formProps.toolautosubmit = 'true';
    }

    return (
        <form {...formProps}>
            <div className="wc-formulario__campos">
                {campos.map((item) => {
                    const configCampo = typeof item === 'string' ? { campo: item, name: item } : item;
                    const inputName = configCampo.name ?? CAMPOS[configCampo.campo]?.nombre;
                    return (
                        <Campo
                            key={inputName}
                            campo={configCampo.campo}
                            nombreInput={inputName}
                            valor={valores[inputName] ?? ''}
                            error={errores[inputName] ?? ''}
                            onChange={
                                onChangeCampo
                                    ? (e) => onChangeCampo(inputName, e.target.value)
                                    : undefined
                            }
                        />
                    );
                })}
            </div>

            {children ? <div className="wc-formulario__extra">{children}</div> : null}

            <div className="wc-formulario__acciones">
                <button type="submit" className="wc-boton">
                    {textoBoton}
                </button>
            </div>

            <div
                id={resultadoId}
                data-resultado={accion}
                data-estado={estadoResultado}
                role="status"
                aria-live="polite"
                aria-atomic="true"
                className="wc-formulario__resultado"
            >
                {resultado}
            </div>
        </form>
    );
}

export default Formulario;