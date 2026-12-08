# WineChain, Design System

> Actualizado: 06-12-2026 · Opción B (Etiqueta), propuesta en [`design-brief.md`](design-brief.md) § 6.

La fuente de verdad en código es [`src/styles/main.css`](../../src/styles/main.css). Ninguna regla escribe un color a mano y una prueba lo verifica ([`tests/styles/main.test.js`](../../tests/styles/main.test.js)).

---

## 1. Identidad

**Nombre:** WineChain. **Concepto:** la viña y la cadena de bloques en una sola palabra.

La marca debe transmitir: **origen, cuidado, evidencia y frío controlado.** No es una cripto especulativa ni una startup de neón: es un registro serio para un producto de bodega.

> Lo que sale de la viña es lo que llega a la mesa.

**Símbolo:** una copa sobre un bloque redondeado (`Simbolo` en `Pagina.jsx` y `public/favicon.svg`). Toma el color del texto que lo rodea.

---

## 2. Color

El burdeos es el vino; el azul frío es la temperatura. El azul se usa **solo** para lo que habla del frío y del sensor (lecturas, el rango 12–16 °C, el antetítulo de sección) y para el foco.

| Token | Claro | Oscuro | Uso |
| --- | --- | --- | --- |
| `--color-fondo` | `#fbf8f6` | `#161012` | Fondo de la página |
| `--color-superficie` | `#ffffff` | `#221a1d` | Tarjetas, formularios, paneles |
| `--color-borde` | `#8b7a80` | `#857279` | Bordes y separadores; también el borde de los campos |
| `--color-texto` | `#1f1418` | `#f5edef` | Texto principal |
| `--color-texto-secundario` | `#5b4a50` | `#cdbcc2` | Descripciones y ayudas |
| `--color-principal` | `#7a1f3d` | `#f0a7bb` | Marca, botones, enlaces, cifras |
| `--color-sobre-principal` | `#ffffff` | `#2b0b16` | Texto sobre el color principal |
| `--color-acento` | `#0b5f7c` | `#7fd0ec` | Temperatura, antetítulos y foco |
| `--color-exito` | `#1d6b3a` | `#86d9a0` | Wallet conectada, resultado correcto |
| `--color-advertencia` | `#8a4f00` | `#f2c06b` | Transacción pendiente |
| `--color-error` | `#b3261e` | `#ffa196` | Campo inválido, transacción revertida |

**Contraste verificado** (WCAG 2.2, lo calcula la prueba en cada `pnpm test`):

- Cada color de texto supera **4,5:1** sobre el fondo y sobre la superficie, en los dos temas. El menor es el texto secundario claro sobre el fondo, con 7,8:1.
- El texto de los botones supera 4,5:1 sobre el principal (10,0:1 en claro y 9,4:1 en oscuro).
- El borde supera **3:1** sobre el fondo y la superficie, como pide WCAG para los controles.

El tema oscuro redefine los mismos tokens y es idéntico si lo elige el sistema (`prefers-color-scheme`) o la persona (`data-theme='dark'`).

---

## 3. Tipografía

Solo fuentes del sistema: cero descargas y cero salto de maquetación.

| Uso | Pila | Pesos |
| --- | --- | --- |
| Titulares (`h1`–`h4`, cifras, marca) | `ui-serif, 'Iowan Old Style', 'Palatino Linotype', Palatino, Georgia, 'Times New Roman', serif` | 700 |
| Texto, botones y campos | `system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif` | 400 y 600 |
| Direcciones, hashes y lecturas | `ui-monospace, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace` | 400 |

| Elemento | Tamaño |
| --- | --- |
| `h1` de portada | `clamp(2.1rem, 6vw, 3.6rem)`, interlínea 1,08 |
| `h2` | `clamp(1.6rem, 4vw, 2.25rem)` |
| `h3`, `h4` | 1,2 rem |
| Texto | 1 rem, interlínea 1,6, máximo 65 caracteres por línea |
| Antetítulo | 0,875 rem, mayúsculas, espaciado 0,08 em, color acento |
| Campos | 16 px, para que iOS no haga zoom |

---

## 4. Espaciado y forma

- **Margen lateral:** `--espacio`, `clamp(1rem, 4vw, 2.5rem)`.
- **Ancho máximo:** `--ancho`, 64 rem.
- **Radio:** `--radio`, 10 px en botones, campos y tarjetas; 999 px solo en las píldoras de estado.
- **Sin sombras:** la profundidad la da el borde. Funciona igual en contraste alto.
- **Rejillas:** `repeat(auto-fit, minmax(min(100%, 15rem), 1fr))`, sin puntos de quiebre manuales.

---

## 5. Componentes

### Botones (`.boton`, `.wc-boton`)

| Variante | Fondo | Texto | Borde |
| --- | --- | --- | --- |
| Principal | `principal` | `sobre-principal` | `principal`, 2 px |
| Secundario (`--secundario`) | transparente | `principal` | `principal`, 2 px |

| Estado | Regla |
| --- | --- |
| Normal | Alto mínimo `--tactil` (44 px) |
| Hover | `filter: brightness(1.12)` |
| Foco | Contorno de 3 px en `acento`, separado 3 px |
| Activo | Baja 1 px |
| Deshabilitado | Opacidad 0,5 y cursor `not-allowed` |

### Campos (`.wc-campo`)

Etiqueta visible en 600; campo de 44 px de alto, 16 px de letra y borde `borde`. En hover el borde pasa a `texto-secundario`. Con error: `aria-invalid="true"`, borde de 2 px en `error` y el mensaje en texto debajo (`.wc-campo__error`, con `role="alert"`). Nunca solo color. El ejemplo (`placeholder`) va en `texto-secundario`, que cumple el contraste. El rol es una lista (`select`) con el mismo estilo que un campo.

### Tarjetas y cifras (`.tarjeta`, `.cifra`)

Superficie, borde de 1 px y radio de 10 px. La cifra va en serif y `principal`; la de temperatura (`.cifra--frio`) en `acento`.

### Resultados de la DApp (`.wc-formulario__resultado`)

Franja izquierda de 4 px según `data-estado`: `ok` en éxito, `pendiente` en advertencia y `error` en error. Vacío, no ocupa espacio.

### Barra de la wallet (`.wc-barra-wallet`)

Franja izquierda en `borde` en modo espectador y en `exito` con la wallet conectada (`data-estado-wallet`).

### Formularios de la DApp (`.wc-formulario`, `.wc-rejilla`)

Tarjeta de superficie, como `.tarjeta`, con su `h3`, una línea de ayuda que dice qué wallet firma, los campos, el botón y el resultado. Van en una rejilla `repeat(auto-fit, minmax(min(100%, 20rem), 1fr))`: más ancha que la de las tarjetas porque los campos necesitan espacio. Crear un lote ocupa la fila completa (`--ancho`).

### Ficha del lote (`.wc-ficha`, `.wc-datos`)

Tarjeta de superficie. Cada dato es una fila con su nombre en 600 y el valor al lado; si no cabe, el valor baja, sin puntos de quiebre. Los hashes van en `code` y se cortan en cualquier carácter para no desbordar.

### Aviso (`.wc-aviso`)

Franja izquierda de 4 px en `advertencia` sobre superficie, con el texto que explica: sin contrato desplegado, la DApp lo dice en vez de fallar en silencio.

### Vista previa (`.wc-vista-previa`)

Fondo `fondo` dentro de la tarjeta, letra de 0,9 rem: el hash y la raíz de Merkle que se van a firmar, antes de firmarlos.

---

## 6. Movimiento

Solo transiciones de 0,1 a 0,15 s en hover y al presionar. Con `prefers-reduced-motion: reduce` desaparecen.

---

## 7. Accesibilidad

- Foco siempre visible; salto al contenido como primer elemento.
- Objetivos táctiles de 44 px: botones, enlaces de navegación, marca y campos.
- Un solo `h1` por página y títulos sin saltar niveles (lo verifica la prueba de las páginas).
- Las tablas llevan `caption` y encabezados con `scope`, y se desplazan dentro de su contenedor en pantallas angostas.
- **Contraste alto (`forced-colors`):** botones, campos y resultados conservan su borde con los colores del sistema, y el símbolo se pinta con `CanvasText`.
- Revisado en XL (1440), L (1024), M (768) y S (375), en los dos temas, sin desborde horizontal: Lighthouse da 100 en rendimiento, accesibilidad, buenas prácticas y SEO en la portada.

---

## 8. Principio rector

> ¿Esto ayuda al docente a entender el caso y a probar el acuerdo?
