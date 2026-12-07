# DESIGN — WineChain

> Actualizado: 06-12-2026
> **Documento de trabajo.** `[x]` cerrado, `[~]` propuesta que espera validación del equipo, `[ ]` pendiente. Este documento manda sobre el código: el diseño se ajusta a él, no al revés.

---

## 0. Ficha

| Campo | Valor |
| --- | --- |
| Proyecto | WineChain — EFT de Fundamentos de Blockchain (BCY0010), Duoc UC |
| Repositorio | `WineChain_EFT` · rama del diseño: `lote-3/sitio-eft` |
| Dominio previsto | `winechain-eft.pages.dev` |
| Personas que deciden | Diego Peña y Lillo, Benjamín Mora y Harol Sarmiento |
| Fecha objetivo | La entrega de la EFT (semanas 17–18) |
| Última actualización | 06-12-2026 |

---

## 1. Qué es y qué tiene que pasar `[x]`

**Qué es, en una frase:** la portada y la DApp de un acuerdo en blockchain que registra la cadena de frío y el origen de cada botella de vino exportada.

**Para qué existe:** para que el docente entienda el caso y la solución en un minuto, y luego la pruebe en `/dapp` con una wallet.

**Qué tiene que pasar cuando alguien llega:** lee el problema (USD 2,5 M y botellas clonadas), entiende que cuatro partes comparten un registro, y abre la DApp.

**Consecuencia sobre la prioridad de SEO:** el sitio es académico, pero la doctrina del repositorio pide 100 en Lighthouse. La portada va prerenderizada y sin JavaScript; solo `/dapp` carga código.

---

## 2. A quién le hablamos `[x]`

**Personas:** el docente que evalúa (lee todo, con criterio técnico), los compañeros de curso y, dentro del caso, los cuatro participantes del acuerdo.

**Qué saben ya cuando llegan:** qué es una blockchain, un hash y una wallet. No conocen el caso ni el contrato.

**Qué buscan:** ver que la solución resuelve las dos fallas del caso y que el contrato funciona.

**Dispositivo y contexto de uso:** un computador en la defensa, proyectado; el teléfono para revisar después. Los dos temas, claro y oscuro.

---

## 3. La promesa y la prueba `[x]`

**Promesa en una frase:** lo que sale de la viña es lo que llega a la mesa.

**Prueba que la sostiene:** el contrato desplegado en Sepolia, las cuatro firmas, las lecturas de temperatura y la prueba de Merkle de cada botella, verificables en Etherscan.

**Lo que no prometemos:** que la blockchain evite una falla de refrigeración, ni que el sensor mida bien. Prometemos que la evidencia no se puede alterar después y que queda claro quién tenía el lote.

---

## 4. Arquitectura de la página `[x]`

| # | Sección | Objetivo | Contenido |
| --- | --- | --- | --- |
| 1 | Portada | Decir qué es y llevar a la DApp | h1, una frase, «Abrir la DApp» y «Ver cómo funciona» |
| 2 | `#problema` | Que se entienda el costo de no tener una sola versión | Cifras del caso y sus dos fallas |
| 3 | `#recorrido` | Justificar la red P2P (IE3) | Nodos, base central frente a registro compartido, elección CP del teorema CAP, Sepolia y Besu |
| 4 | `#acuerdo` | Mostrar lo que pide la pauta para la app | Participantes, términos, funciones, estado, firma y el recorrido del lote |
| 5 | `#seguridad` | Criptografía (IE2, IE4) y normativa (IE11) | SHA-256, ECDSA, Merkle, doble gasto, Ley 21.719 y Ley 21.663 |
| — | `/dapp` | Operar y verificar | La DApp del Lote 2 con los estilos de este sistema |

---

## 5. Voz y copy `[x]`

**Tono:** claro y concreto, sin jerga cuando hay una palabra común. Cada afirmación técnica dice qué resuelve del caso.

**Tratamiento:** impersonal o «tú» en la DApp; el equipo habla en primera persona plural («elegimos»).

**Palabras que usamos:** lote, botella, custodia, firma, cadena de frío, registro compartido. **Evitamos:** «revolucionario», «100 % seguro», «inmutable» sin explicar por qué.

**Titulares de referencia:** «Un lote de USD 2,5 millones y nadie que responda» · «Cuatro firmas, un NFT y un pago en garantía».

---

## 6. Identidad visual `[~]`

Se compararon tres opciones en [`bocetos.html`](bocetos.html). **Propuesta: B · Etiqueta**, la paleta burdeos con titulares en serif del sistema, que continúa la identidad del pitch de la EP1. Queda en `[~]` hasta que el equipo la confirme; cambiar a A o C es cambiar los tokens de `main.css`.

| Opción | Qué la distingue |
| --- | --- |
| A · Bodega | Burdeos y azul frío, todo en sans del sistema |
| **B · Etiqueta** | La paleta de A, con serif del sistema en los titulares |
| C · Cadena de frío | Fondo frío, acento verde azulado, esquinas más rectas |

El detalle de color, tipografía y componentes está en [`design-system.md`](design-system.md).

---

## 7. Preguntas abiertas

- ¿El equipo confirma la opción B?
- ¿La DApp agrega un selector de tema? Hoy sigue al sistema; los tokens ya soportan `data-theme`.
