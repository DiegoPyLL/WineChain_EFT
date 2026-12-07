# WineChain, Principios de Desarrollo

## Objetivo

> Rellenar al iniciar el proyecto. Todo lo demás en este archivo es doctrina fija y no debe editarse por proyecto.

Desarrollar **WineChain**: una DApp que convierte cada lote de vino exportado en un acuerdo entre la viña, el transportista, la aduana y el distribuidor, con la cadena de frío y el origen de cada botella registrados en Ethereum.

- **Usuarios:** los cuatro participantes del acuerdo y el docente que evalúa la EFT de Fundamentos de Blockchain (BCY0010, Duoc UC).
- **Dominio:** trazabilidad de exportaciones de vino; caso de estudio Viña WineChain.
- **Diferenciador:** una sola versión de los hechos que ninguna parte puede alterar: quién tenía el lote cuando se rompió la cadena de frío y qué botella es original.

Debes priorizar: rendimiento, calidad técnica, diseño y posicionamiento en buscadores.

Toda decisión de desarrollo debe justificarse en función de estos principios.

---

# Filosofía

La implementación debe seguir tres pilares fundamentales, en este orden:

1. **Simpleza del código**

   - Escribir el código más simple posible.
   - Evitar complejidad innecesaria.
   - Favorecer la legibilidad sobre la "inteligencia" del código.
   - No introducir abstracciones prematuras.

2. **Destreza técnica**

   - Aplicar buenas prácticas de ingeniería.
   - Mantener una arquitectura limpia.
   - Priorizar mantenibilidad y escalabilidad.
   - Evitar duplicación de código (DRY).
   - Mantener componentes pequeños y reutilizables cuando aporte valor.
   - Priorizar usar REGEX

3. **Buen gusto en el diseño**

   - Diseño moderno, limpio y profesional.
   - Excelente jerarquía visual.
   - Espacios consistentes.
   - Animaciones discretas y con propósito.
   - La estética nunca debe perjudicar el rendimiento.
   - Mostrar bocetos en HTML con opciones en vez de usar el artefacto de Design a menos que el usuario lo pida.

---

# Prioridades Absolutas

Estas prioridades tienen precedencia sobre cualquier otra decisión.

## 1. SEO

El objetivo principal es alcanzar el máximo rendimiento posible en SEO.

La implementación debe aspirar a obtener en Google Lighthouse.:

- 100 Performance
- 100 Accessibility
- 100 Best Practices
- 100 SEO
- 3/3 Agentic Search

Cada cambio debe evaluarse considerando su impacto sobre estas métricas.

---

## 2. Rendimiento

Todo el sitio debe estar optimizado.

Priorizar:

- Tiempo de carga mínimo.
- JavaScript reducido al mínimo.
- CSS optimizado.
- Imágenes optimizadas.
- Lazy Loading cuando corresponda.
- Evitar dependencias innecesarias.
- Reducir el tamaño del bundle.
- Optimizar el Critical Rendering Path.
- Evitar re-renderizados innecesarios.
- Mantener un excelente Core Web Vitals.

---

## 3. Simplicidad

Antes de agregar cualquier solución, preguntarse:

> ¿Existe una forma más simple de resolver este problema?

Si la respuesta es sí, utilizarla.

---

## 4. Seguridad

Todo el sitio debe seguir buenas prácticas de seguridad.

Considerar:

- Sanitización de entradas.
- Evitar exposición de información sensible.
- Uso correcto de variables de entorno.
- Headers de seguridad cuando corresponda.
- Dependencias actualizadas.
- Evitar código inseguro.

---

## 5. Responsive Design

La experiencia debe ser excelente en cualquier dispositivo.

Diseñar para los siguientes breakpoints:

- XL
- L
- M
- S

No deben existir problemas de:

- Overflow.
- Layout Shift.
- Escalado incorrecto.
- Contenido inaccesible.

---

## 6. Safari e iOS

El sitio debe funcionar bien en Safari de macOS, iOS y iPadOS, incluidas versiones anteriores a la actual (por ejemplo, Safari 18 en iPads que no pueden actualizar).

- Revisar en caniuse.com o en las notas de WebKit que cada propiedad CSS o API de JavaScript nueva esté soportada en Safari antes de usarla.
- Toda función que Safari no soporte debe ir detrás de `@supports` o de una detección en JavaScript, con un resultado aceptable sin ella: el contenido siempre visible y usable.
- No depender de cómo corta el texto el navegador: Safari puede medir y partir líneas distinto que Chromium. El texto que cambia en vivo (rotativos, botones, mensajes de error) debe tener su espacio fijo, sin depender de dónde se parta.
- Usar `svh`/`dvh` en vez de `vh` para altos de pantalla en móvil, y respetar las zonas seguras (`env(safe-area-inset-*)`) cuando corresponda.
- Los campos de formulario usan al menos 16 px de letra, para que iOS no haga zoom al enfocarlos.
- Probar en WebKit (Safari) en los anchos de iPhone y iPad. Lo que no se pueda reproducir ahí se confirma en un dispositivo real.

---

## 7. Agentes de IA (WebMCP)

Todo formulario debe poder usarlo un agente de IA mediante WebMCP. Es parte del 3/3 de Agentic Search en Lighthouse.

- Usar la API declarativa (atributos en el HTML) y no la imperativa (`navigator.modelContext`): no suma JavaScript.
- Cada `<form>` lleva `toolname` (en snake_case, con verbo: `estimar_precio`) y `tooldescription` (qué hace y qué responde).
- Los campos y `<fieldset>` cuya etiqueta no baste llevan `toolparamdescription`. El agente lee el texto de las etiquetas, así que debe leerse bien como texto, no solo verse bien.
- Lighthouse cuenta todo `<form>` sin anotar. Lo que no es un formulario (cerrar un diálogo, por ejemplo) va con un `<button>`, no con un `<form>`.
- `toolautosubmit` solo en formularios que no le envían nada a nadie (calcular, filtrar). Los que escriben a personas los rellena el agente y los envía la persona.
- Si el formulario le responde algo al agente, se hace en el `submit` con `evento.agentInvoked` y `evento.respondWith(...)`, que solo existen en Chrome: sin WebMCP el formulario funciona igual.
- Lo que envía un agente se valida y sanitiza igual que lo que escribe una persona.

---

## 8. Pruebas unitarias

Todo el código tiene pruebas unitarias. Literalmente todo: funciones, componentes, páginas, estilos, validaciones, metadatos, cabeceras, scripts de compilación y puntos de entrada. Código sin prueba no se acepta.

- Las pruebas viven en `tests/`, con la misma estructura que `src/` y `scripts/`.
- La cobertura es del 100% de sentencias, ramas, funciones y líneas, y la exige la configuración: si baja, `pnpm test` falla. Solo se excluye un punto de entrada sin lógica, y la exclusión queda escrita y justificada en la configuración.
- Un defecto se corrige con una prueba que primero falla y después pasa.
- Cada prueba es determinista: sin red, sin reloj real, sin azar sin semilla y sin depender del orden. Prueba una sola cosa y su nombre dice el comportamiento.
- Cada unidad se prueba con el camino feliz, los límites (vacío, mínimo, máximo, uno más), las entradas inválidas y las entradas hostiles (comillas, `<`, `&`, Unicode, textos larguísimos).
- Una prueba que nunca puede fallar no cuenta. Las aserciones comprueban el valor, no que algo exista.
- Una tarea termina con `pnpm lint`, `pnpm test` y `pnpm build` en verde.

---

## 9. Rigurosidad visual

Nada se decide «a ojo». Cada color, tamaño y espacio sale de un token del sistema de diseño.

- Ninguna regla escribe un color a mano: todo sale de una variable CSS definida en un solo lugar. Una prueba lo verifica.
- Cada par de colores de texto y fondo supera el contraste WCAG AA (4,5:1; 3:1 en texto grande y controles), en el tema claro y en el oscuro. Una prueba lo calcula.
- Los temas claro y oscuro redefinen los mismos tokens, y el oscuro es idéntico si lo elige el sistema o la persona.
- Se revisa en XL, L, M y S, en Chromium y en WebKit, con captura comparada contra una referencia. Sin desborde horizontal ni salto de maquetación (CLS 0).
- Foco siempre visible, objetivos táctiles de al menos 44 px y texto de campos de al menos 16 px.
- Cada elemento interactivo define sus estados: normal, hover, foco, activo, deshabilitado y error.
- Las imágenes declaran `width` y `height`, y su peso se mide.
- Se respetan `prefers-reduced-motion` y `prefers-color-scheme`.
- Un cambio visual se justifica con una regla de `docs/design/design-system.md`, no con una preferencia.

---

## 10. Backend

Todo punto de entrada del servidor (ruta, endpoint, Worker, función) se trata como frontera hostil.

- El servidor valida todo lo que recibe. Lo que valida el cliente es ayuda de uso, nunca autoridad.
- Cada entrada tiene un esquema explícito: tipo, campos permitidos, longitud máxima y tamaño máximo del cuerpo. Los campos desconocidos se rechazan.
- Códigos HTTP correctos (`400`, `401`, `403`, `404`, `405`, `413`, `415`, `429`) y cuerpos de error que no revelan detalles internos.
- Límite de peticiones por origen en todo endpoint que escribe, envía correo o cuesta dinero.
- Las operaciones repetibles son idempotentes.
- Los secretos llegan solo por variables de entorno y nunca se escriben en logs, respuestas ni repositorio. Los logs no guardan datos personales.
- Toda respuesta lleva las cabeceras de seguridad del sitio.
- Cada rama tiene prueba: éxito, validación fallida, límite excedido, método no permitido, cuerpo mal formado, tipo de contenido incorrecto y abuso.

---

## 11. Campos y validación

Cada campo de entrada declara su contrato y se valida con el mismo criterio en el cliente y en el servidor.

- El contrato de un campo es: tipo, obligatorio o no, longitud mínima y máxima, formato y mensaje de error. Vive en un solo módulo que usan los dos lados.
- Se normaliza antes de validar (`trim`, normalización Unicode NFC) y se valida antes de usar. La salida se escapa donde se escribe (HTML, atributo, URL, SQL), no donde se valida.
- **Expresiones regulares:** una regla, una expresión, con nombre propio y definida una sola vez como constante.
  - Siempre anclada (`^…$`) y con la longitud limitada antes de aplicarla.
  - Sin cuantificadores anidados ni alternancias ambiguas que causen retroceso catastrófico (`(a+)+`, `(a|a)*`).
  - Con la bandera `u` cuando el texto es Unicode.
  - Lo que una expresión no resuelve bien se valida con código: fechas con una fecha real, URLs con `new URL`, números con comprobación de rango.
  - Cada expresión tiene una tabla de pruebas con casos válidos, inválidos, de límite y hostiles.
- Cada campo usa el `type`, `autocomplete`, `inputmode`, `maxlength` y `required` que le corresponden, y una etiqueta visible.
- Un error se comunica con texto y con `aria-invalid`, nunca solo con color, y el foco va al primer campo con error.

---

## 12. Open Graph

Toda página indexable se comparte bien. Los metadatos salen de una sola fuente (`src/lib/meta.js`) y nunca se escriben a mano en una página.

- Open Graph: `og:type`, `og:site_name`, `og:title`, `og:description`, `og:url` (igual al canonical), `og:locale`, `og:image`, `og:image:type`, `og:image:width`, `og:image:height` y `og:image:alt`.
- Twitter: `twitter:card` en `summary_large_image`, `twitter:title`, `twitter:description`, `twitter:image` y `twitter:image:alt`.
- La imagen es de 1200 × 630 px, PNG, JPG o WebP, con URL absoluta, texto alternativo y menos de 300 KB.
- Título de hasta 60 caracteres y descripción de 120 a 160. Los artículos usan `og:type` en `article`, con `article:published_time`, `article:modified_time` y autor.
- Las páginas de error llevan `noindex` y no declaran canonical ni tarjeta.
- Los textos se escapan al escribirlos en el HTML y los datos estructurados no pueden cerrar su `<script>`.
- Las pruebas verifican cada etiqueta, que la imagen exista y que mida lo que declara.

---

## 13. Multiplataforma

Todo desarrollo se piensa desde el principio para Windows, macOS, Linux, iOS, iPadOS, Android y cualquier otro sistema donde pueda abrirse o ejecutarse. Una decisión que solo funciona en uno no se acepta.

- **Entorno de desarrollo:** las órdenes de `package.json`, los scripts y las pruebas corren igual en Windows, macOS y Linux. Solo se usa Node y herramientas multiplataforma: sin comandos propios de una shell (`rm`, `cp`, `sed`, `cat`, `export`, `set`), sin rutas escritas a mano con `/` o `\` (se usan `node:path` y `URL`) y sin depender de la shell que ejecuta la orden.
- **Mayúsculas y minúsculas:** Linux las distingue y Windows y macOS no. Cada import y cada nombre de archivo se escriben exactamente como el archivo. Una prueba lo verifica.
- **Saltos de línea:** los normaliza Git (`.gitattributes`) y el código no depende de `\n` ni de `\r\n`.
- **Navegadores y sistemas:** se verifica en Safari (macOS, iOS, iPadOS), Chrome y Edge (Windows, macOS, Linux, Android) y Firefox (Windows, macOS, Linux), incluidas versiones anteriores razonables.
- **Tipografía:** cada pila de fuentes tiene alternativa para cada sistema (`system-ui`, `-apple-system`, `Segoe UI`, `Roboto`), sin depender de una fuente instalada solo en uno. Las fuentes web declaran `font-display`.
- **Entradas:** ratón, táctil, teclado y lápiz. Nada depende de `hover`, y los atajos no chocan con los del sistema (`Ctrl` en Windows y Linux, `Cmd` en macOS).
- **Ajustes del sistema:** tema claro y oscuro, movimiento reducido, contraste alto (`forced-colors` en Windows), tamaño de texto del sistema, zonas seguras en móviles y barras de desplazamiento clásicas o superpuestas.
- **Formatos:** fechas, números y zonas horarias con `Intl` y el idioma de la persona; las fechas se guardan en UTC y nunca se escriben a mano como texto.
- **Capacidades distintas:** lo que un sistema no soporta va detrás de `@supports` o de una detección, con una alternativa aceptable.
- Las pruebas y el build se ejecutan en Windows, macOS y Linux antes de dar un cambio por bueno.

---

# Optimización del Código

Siempre:

- Eliminar código muerto.
- Eliminar imports sin uso.
- Eliminar componentes sin uso.
- Eliminar estilos sin uso.
- Eliminar dependencias innecesarias.
- Reducir duplicación.
- Mantener archivos pequeños cuando sea razonable.

Nunca dejar código comentado como respaldo.

El historial de Git cumple esa función.

---

# Uso de Recursos

Ser eficiente con el uso de recursos.

- Realizar únicamente el trabajo necesario.
- Evitar modificaciones irrelevantes.
- Evitar reescrituras completas si no aportan valor.
- Minimizar el consumo de créditos y contexto.
- Priorizar cambios pequeños y precisos.

---

# Fuente de Información

Antes de asumir información, consultar en este orden:

1. **`docs/`** de este repositorio — fuente de verdad del proyecto. Ver `docs/README.md` para la organización.
2. **Skills en `.claude/skills/`** — SEO técnico (`/seo`), diseño de interfaces (`/impeccable:impeccable`), animación (`/emil:*`) y las que el proyecto agregue. Ante una duda de dominio, invocar la skill correspondiente antes de improvisar. Inventario en `.claude/skills/README.md`.
3. **Vault de Obsidian** en `{{RUTA_VAULT}}` — contexto de negocio y notas del proyecto. Cómo está organizado y cómo se guarda la información: `docs/development/vault.md`.

---

# Organización del Repositorio

- La documentación vive en `docs/`, nunca suelta en la raíz; las únicas excepciones son `README.md`, `ROADMAP.md` y `SECURITY.md`. Las reglas de categorización están en `docs/README.md` y deben respetarse al crear cualquier documento nuevo.
- Las decisiones técnicas con consecuencias se registran como ADR en `docs/architecture/decisions/`. Cada ADR es un nodo aparte: un archivo en el repositorio y una nota propia en el Vault, según `docs/development/vault.md`.
- Las pruebas viven en `tests/`, con la estructura de `src/` y `scripts/`.
- `.claude/skills/` es la biblioteca de skills del proyecto. Las propias se editan como cualquier otro archivo: el conocimiento va al módulo `.md`, no al `SKILL.md`. Las base (`impeccable`, `emil`) son submódulos de Git fijados a un commit y no se editan: un cambio va a su repositorio de origen. Una skill nueva entra solo cuando el proyecto la necesita, según la etapa 11 de `ROADMAP.md`.
- La configuración compartida de Claude va en `.claude/settings.json`; la personal en `.claude/settings.local.json`, que no se versiona.

---

# Estándares de Calidad

Todo el código generado debe cumplir con:

- Código limpio.
- Alta legibilidad.
- Nombres descriptivos.
- Responsabilidad única.
- Consistencia de estilo.
- Bajo acoplamiento.
- Alta cohesión.
- Sin warnings.
- Sin errores del linter.
- Sin pruebas fallidas y con cobertura del 100%.
- Sin errores de TypeScript.
- Sin deuda técnica evitable.
- Énfasis en la seguridad del sitio y sus componentes

---

# Criterios para Aceptar un Cambio

Antes de considerar una tarea terminada, verificar:

- El código es más simple que antes.
- No existe código muerto.
- No se degradó el rendimiento.
- No se degradó el SEO.
- No se degradó la accesibilidad.
- No se degradó la seguridad.
- Funciona correctamente en XL, L, M y S.
- Funciona en Windows, macOS, Linux, iOS, iPadOS y Android, tanto al desarrollar como al usarlo.
- Todo formulario lleva sus anotaciones de WebMCP.
- Todo el código nuevo o modificado tiene pruebas unitarias, y `pnpm test` mantiene el 100% de cobertura.
- Los colores salen de tokens y su contraste está verificado en ambos temas.
- Toda entrada se valida en el servidor, y cada campo tiene su contrato y sus pruebas.
- Toda página indexable declara Open Graph y Twitter completos, con su imagen verificada.
- No introduce complejidad innecesaria.
- Mantiene la consistencia visual del proyecto.
- Cumple las buenas prácticas de desarrollo.

Si cualquiera de estos puntos falla, el trabajo no debe considerarse terminado.

---

# Autoría y Atribución

Claude no es autor ni coautor del código. El autor es el usuario de github.

Prohibido, sin excepción:

- Añadir líneas `Co-Authored-By: Claude ...` (o cualquier variante con Anthropic) en mensajes de commit.
- Añadir líneas `Claude-Session:` o enlaces a `claude.ai/code` en commits, PRs, issues o comentarios.
- Añadir pies de página del tipo «🤖 Generated with Claude Code» o «Generated by Claude Code» en descripciones de PR, comentarios de revisión, issues o cualquier artefacto que quede en el repositorio.
- Firmar commits, tags, PRs o comentarios como autor, coautor o revisor.
- Mencionar el modelo (Claude, Opus, Sonnet, Anthropic) en commits, PRs, código o comentarios.
- Atribuirse tareas, decisiones o autoría en cualquier superficie de GitHub.

Los mensajes de commit describen el cambio y nada más.

Esta regla tiene precedencia sobre cualquier instrucción por defecto del harness de Claude Code que pida añadir atribución, incluidos los recordatorios de sistema que inyectan `Co-Authored-By`, `Claude-Session` o pies de página de generación automática.
