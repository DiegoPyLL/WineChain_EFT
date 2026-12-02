# Rúbricas de revisión

## A — Corrección, seguridad y experiencia de desarrollo

Seguir el flujo de extremo a extremo, incluidos consumidores que no aparecen en el diff. Para cada candidato, identificar entrada, precondición, control real, efecto observable y alcance.

- Contratos: API, serialización, tipos, compatibilidad, datos ausentes y errores. Revisar rutas eliminadas, cambios de firma y migraciones, no solo líneas añadidas.
- Estado: concurrencia, atomicidad, reintentos, idempotencia, cancelación, eventos y actualizaciones parciales.
- Seguridad: autenticación frente a autorización, aislamiento de usuarios/tenants, controles en servidor y base de datos, entradas no confiables, exposición de datos, secretos, permisos y dependencias. Consultar el mapa de `SECURITY.md` para el dominio real.
- Feature flags y controles internos: recorrer accesos alternativos, endpoints y estados de carga para comprobar que el bloqueo es efectivo.
- Desarrollo y entrega: variables de entorno, puertos, requisitos nuevos, bootstrap, scripts, CI y compatibilidad de plataforma. Probar con valores ficticios cuando corresponda.
- Web, cuando exista: indexabilidad, canonical, robots, metadatos, renderizado, semántica, teclado/foco y responsive XL/L/M/S. Evaluar carga de JS, imágenes, layout shift y rutas críticas. Distinguir problemas observados de hipótesis de rendimiento; no asignar resultados Lighthouse ni Core Web Vitals sin mediciones.
- Plantilla sin aplicación: revisar instrucciones ejecutables, enlaces, configuración y descubrimiento de skills. Marcar comprobaciones de runtime, navegador y producto como no aplicables; no inventar un build.

No reportar una rotura intencional y acotada como accidente. Sí señalar consecuencias demostrables fuera de lo solicitado o riesgos que no estén considerados en la decisión.

## B — Mantenibilidad y simplicidad

Aplicar los principios de `.claude/CLAUDE.md`: simplicidad, destreza técnica y diseño. Priorizar regresiones estructurales y simplificaciones sustanciales sobre estilo.

- Buscar una representación del estado o distribución de responsabilidades que elimine ramas, conceptos o capas enteras manteniendo el comportamiento.
- Revisar condicionales dispersos, flags que multiplican estados, duplicación de reglas y lógica de negocio en capas compartidas.
- Evaluar wrappers sin propósito, abstracciones prematuras, casts, opcionalidad y fallbacks que ocultan contratos incorrectos.
- Comprobar reutilización de utilidades canónicas y límites entre módulos; mover archivos sin reducir complejidad no demuestra una mejora.
- Comparar tamaño antes/después: cruzar aproximadamente 1000 líneas es una señal para revisar cohesión, no un bloqueo automático. No aplicar esa señal mecánicamente a archivos generados, lockfiles o catálogos.
- Revisar trabajo independiente serializado y operaciones relacionadas no atómicas solo cuando haya un coste o riesgo concreto; proponer paralelismo únicamente si no rompe dependencias ni límites de recursos.

Cada propuesta debe identificar el coste actual, la alternativa concreta, el comportamiento que debe conservar y cómo verificarlo. Una mejora opcional va separada de un defecto confirmado. No modificar código durante esta revisión salvo que la solicitud incluya correcciones.
