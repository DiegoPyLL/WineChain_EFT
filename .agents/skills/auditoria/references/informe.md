# Formato de entrega

Abrir con los hallazgos confirmados. Para cada uno:

- **ID, severidad y título:** efecto concreto, sin exageraciones.
- **Ubicación:** archivo y línea del snapshot revisado; rango pequeño si aporta contexto.
- **Activación e impacto:** quién puede activarlo, con qué entrada/estado y qué sucede.
- **Evidencia:** reproducción y resultado o traza estática completa; indicar cuál se utilizó.
- **Corrección propuesta:** cambio mínimo y comprobación que demostraría la solución.
- **Procedencia:** atribución si proviene de una discusión externa, enlace y estado del duplicado cuando estén disponibles.

Después incluir:

1. Recomendaciones de mantenibilidad ordenadas por impacto, con alternativa concreta.
2. Alcance: modo, base/HEAD/merge-base si aplica, cambios locales incluidos o excluidos, superficies revisadas y no revisadas.
3. Validación: comandos ejecutados, resultados, entorno y límites. «No ejecutado» no equivale a «aprobado». Distinguir análisis estático, fixtures, ejecución local, CI y producción.
4. Pendientes: hipótesis aún no confirmadas y dato/prueba necesario; no mezclarlas con defectos demostrados.
5. Resultado: con hallazgos, sin hallazgos confirmados o auditoría parcial. Separar ese resultado de cualquier aprobación de merge o publicación.

Si se guarda en `docs/`, comenzar el documento con `> Actualizado: DD-MM-AAAA` y referenciarlo desde el índice correspondiente.
