---
name: auditoria
description: Auditoría profunda de cambios, ramas, PRs o repositorios que combina corrección y seguridad con mantenibilidad, consolida hallazgos verificables y evalúa SEO, rendimiento y accesibilidad cuando corresponde. Usar para auditorías o revisiones integrales.
---

# Auditoría con doble revisión

Dos perspectivas independientes, investigación completa y síntesis sin duplicados. Auditar no autoriza corregir, publicar comentarios, crear issues, desplegar ni hacer merge. Si el usuario también pidió correcciones, mantener la revisión y la validación de los cambios como etapas distinguibles.

## Alcance y contexto común

1. Leer las instrucciones aplicables, `docs/`, `SECURITY.md`, `.claude/CLAUDE.md` y, si afecta a interfaz, `docs/design/design-system.md`. Las rutas del proyecto se resuelven desde la raíz del repositorio. Consultar los módulos pertinentes de `.claude/skills/`. Si faltan fuentes, registrar la limitación; no inventar requisitos, stack ni resultados.
2. Registrar rama, SHA de HEAD, estado del árbol y submódulos. Preservar cambios previos. No imprimir `.env`, credenciales ni datos privados; filtrar la evidencia antes de incluirla en contexto o informes.
3. Elegir y declarar el alcance:
   - **Rama/PR:** usar la base solicitada o la base real del PR. Resolver su SHA y el merge-base; revisar `git diff <base>...HEAD`. Si no hay base verificable, pedirla, sin asumir `main` ni cambiar de rama. Incluir eliminaciones, renombres, configuración, tests y efectos en consumidores. Separar cambios locales del diff del PR.
   - **Cambios locales:** revisar por separado `git diff`, `git diff --cached` y archivos no rastreados pertinentes obtenidos con `git ls-files --others --exclude-standard`. Un diff vacío no demuestra que no haya cambios.
   - **Repositorio completo:** inventariar las superficies reales, priorizarlas por riesgo e indicar cobertura revisada y pendiente; pueden reportarse problemas preexistentes. Si el usuario solo dice «audita este repo», usar este modo.
4. En revisión de cambios, reportar defectos introducidos o agravados por esos cambios. Leer código no modificado para seguir contratos y efectos, sin convertir problemas históricos ajenos en regresiones. Considerar la intención declarada, pero comprobar consecuencias no previstas.
5. Preparar el mismo contexto para ambas revisiones: alcance, SHAs, diff, archivos completos relevantes, contratos, pruebas disponibles y restricciones. No pasar conclusiones de una revisión a la otra antes de que termine. En repositorios grandes, trabajar por superficies y declarar archivos omitidos.

## Dos perspectivas

Leer las dos rúbricas de [referencias de revisión](references/revisiones.md).

- **A — Corrección y seguridad:** seguir entradas, controles efectivos, efectos y consumidores hasta confirmar o descartar cada hipótesis.
- **B — Mantenibilidad:** evaluar estructura, simplicidad, límites, tipos, crecimiento y alternativas que preserven comportamiento.

Si el usuario o las instrucciones aplicables autorizan delegación y hay herramientas, ejecutar dos revisores en paralelo sobre el contexto común. Pedir hallazgos con evidencia, cobertura y pruebas, sin ediciones, publicaciones ni delegación adicional. La coincidencia entre revisores aumenta la atención, no la severidad automáticamente.

En otros entornos, ejecutar dos pasadas separadas en el mismo agente y declarar que no hubo independencia entre agentes. No depender de nombres de herramientas o tipos de subagentes exclusivos de un entorno.

## Verificación y síntesis

- Antes de confirmar, investigar las defensas y consumidores accesibles. No dejar «si el backend no valida» cuando el backend se puede inspeccionar. Si falta una dependencia externa, registrar la hipótesis como pendiente, separada de hallazgos confirmados.
- Preferir una reproducción mínima local o prueba existente que demuestre el fallo. Una traza estática completa puede confirmar un defecto, pero no equivale a una prueba ejecutada. Registrar comando, entorno y resultado real; no ejecutar pruebas destructivas ni interactuar con producción por defecto.
- Acabadas ambas revisiones, si hay un PR y hallazgos de riesgo medio o superior, leer sus discusiones mediante las herramientas disponibles. Validar y atribuir aportes externos; deduplicar contra comentarios/issues accesibles. Si no hay acceso, declararlo. No publicar automáticamente.
- Consolidar por causa raíz y comportamiento afectado. Resolver discrepancias con código o pruebas, no por mayoría. Descartar hipótesis refutadas y sugerencias cosméticas sin impacto.
- Calibrar severidad por impacto, alcance y condiciones de activación: crítica (compromiso o pérdida grave de alcance amplio), alta (riesgo grave verificable), media (fallo significativo acotado), baja (impacto menor). Una preferencia de diseño, un archivo grande o una métrica sin medir no son vulnerabilidades por sí mismos.
- Terminar al cubrir el alcance acordado y resolver las hipótesis investigables; si falta entorno, tiempo acordado o acceso, entregar cobertura parcial explícita. No prometer ausencia absoluta de fallos.

## Entrega

Usar [el formato de informe](references/informe.md). Hallazgos primero, ordenados por riesgo; después mejoras estructurales, cobertura, comprobaciones y pendientes. Distinguir confirmado, pendiente y recomendación. Si no hay hallazgos, decir «sin hallazgos confirmados en el alcance revisado», junto con sus límites.

Entregar en la conversación salvo que se solicite archivo. En ese caso usar `docs/development/auditoria-DD-MM-AAAA.md`, fecha de actualización y una entrada en el índice de la categoría. No incluir secretos ni datos personales en evidencia.

## Licencia

La licencia MIT de la que deriva esta skill se conserva en [LICENSE](LICENSE).
