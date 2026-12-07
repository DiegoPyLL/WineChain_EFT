import React, { useId } from 'react';
import { CAMPOS } from '../lib/campos.js';

export function Campo({
    campo,
    nombreInput,
    valor = '',
    error = '',
    onChange,
    onBlur,
    className = 'wc-campo',
}) {
    const def = CAMPOS[campo];
    if (!def) {
        throw new Error(`Campo no registrado en CAMPOS: "${String(campo)}"`);
    }

    const reactId = useId();
    const inputName = nombreInput ?? def.nombre;
    const inputId = `campo-${inputName}-${reactId.replace(/:/g, '')}`;
    const errorId = `${inputId}-error`;
    const tieneError = Boolean(error);

    return (
        <div className={className} data-campo={def.nombre}>
            <label htmlFor={inputId} className="wc-campo__etiqueta">
                {def.etiqueta}
                {def.required ? <span aria-hidden="true"> *</span> : null}
            </label>

            <input
                id={inputId}
                name={inputName}
                type={def.type}
                inputMode={def.inputmode}
                autoComplete={def.autocomplete}
                maxLength={def.maxlength}
                required={def.required}
                value={valor}
                onChange={onChange}
                onBlur={onBlur}
                aria-invalid={tieneError ? 'true' : 'false'}
                aria-describedby={tieneError ? errorId : undefined}
                toolparamdescription={def.toolparamdescription}
                className="wc-campo__input"
            />

            {tieneError ? (
                <p id={errorId} role="alert" className="wc-campo__error">
                    {error}
                </p>
            ) : null}
        </div>
    );
}

export default Campo;