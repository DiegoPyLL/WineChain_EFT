# Auditoría con doble revisión

La [skill auditoria](../../.agents/skills/auditoria/SKILL.md) hace dos revisiones independientes, de corrección y seguridad y de mantenibilidad, y consolida los resultados. Incluye los criterios de la plantilla sobre SEO, rendimiento, accesibilidad y diseño cuando existe una aplicación a la que aplicarlos.

## Invocación

| Entorno | Ejemplo |
| --- | --- |
| Codex | `$auditoria audita este repo` |
| Claude Code | `/auditoria repo` |
| Cambios locales en Claude Code | `/auditoria cambios locales` |
| Rama en Claude Code | `/auditoria rama respecto de develop` |
| Otro agente | Pedir que lea `.agents/skills/auditoria/SKILL.md` y aplique sus referencias |

La skill se guarda en `.agents/skills/auditoria/`. El comando `.claude/commands/auditoria.md` remite al mismo procedimiento y pasa los argumentos del usuario. Ambos se versionan en la plantilla; no dependen de la biblioteca de `.claude/skills/`.

## Alcance y resultados

Sin alcance específico, revisa el repositorio completo. Para una rama o PR identifica la base y revisa sus cambios; distingue los cambios locales. Para cambios locales contempla archivos preparados, no preparados y no rastreados pertinentes.

Las dos revisiones pueden ejecutarse con agentes en paralelo si la sesión lo autoriza y dispone de herramientas. En otro caso se hacen dos pasadas secuenciales, indicando esa limitación. El informe separa defectos confirmados, recomendaciones de mantenibilidad, hipótesis pendientes y cobertura. Exige evidencia y distingue pruebas locales de CI o producción. Los comentarios de un PR se consultan después de la revisión independiente para evitar condicionar el análisis.

Auditar no concede autorización para corregir, publicar issues o comentarios, desplegar ni hacer merge. Esas acciones deben estar incluidas en la solicitud. La salida se entrega en la conversación; si se pide un archivo, se guarda en esta categoría con fecha e índice.

## Mantenimiento

Al modificar la skill, validar el frontmatter, los enlaces de sus referencias, el comando de entrada y la inclusión de los archivos en Git. Ese chequeo valida estructura, no la calidad de una auditoría real. Su licencia está en [LICENSE](../../.agents/skills/auditoria/LICENSE).
