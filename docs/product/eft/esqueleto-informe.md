# Esqueleto del informe de la EFT

> Actualizado: 09-12-2026

Ordena el informe que pide la pauta ([eft-bcy0010-estudiante.pdf](eft-bcy0010-estudiante.pdf), ítem I): qué va en cada apartado, con qué datos, qué evidencia y quién lo escribe. **No es el informe.** La pauta lo da por válido solo si está desarrollado con al menos un 80 % de inteligencia humana (apartado 1.7): cada apartado se redacta con palabras propias a partir de esto.

Entrega: un solo archivo, PDF o DOCX, por AVA, junto con el enlace de la app y el del repositorio.

| Apartado | Responsable | Extensión orientativa |
| --- | --- | --- |
| Portada e índice | Benjamín | 1 página |
| 1.1 Resumen ejecutivo | Benjamín | 200 palabras exactas o muy cerca |
| 1.2 Introducción | Benjamín | 1 página |
| 1.3 Ruta de decisiones | Harol | 1 a 1,5 páginas |
| 1.4.A Análisis de tecnologías | Harol | 2 páginas, con tablas |
| 1.4.B Implementación | Diego | 2 a 3 páginas, con diagramas y capturas |
| 1.4.C Evaluación | Diego | 1,5 páginas, con tablas |
| 1.5 Conclusión | Benjamín | 1 página |
| 1.6 Bibliografía (APA 7) | Benjamín, con las fuentes de todos | — |
| 1.7 Declaración | Benjamín, firmada por los tres | ½ página |

**Formato común:** Arial o Calibri 11–12 pt, interlineado 1,5, figuras y tablas numeradas con título arriba (APA 7: «Figura 1», en negrita, y el título en cursiva). Cada figura se cita en el texto antes de aparecer. Los números de figura y tabla se revisan al final: en la EP3 se repitieron y faltaron cuatro.

---

## Portada

- Título: *WineChain: un contrato inteligente para la trazabilidad y la autenticidad de exportaciones de vino*.
- Asignatura: Fundamentos de Blockchain (BCY0010), sección. Evaluación Final Transversal: encargo.
- Integrantes: Diego Ignacio Peña y Lillo Luhrs, Benjamín Juliano Mora González, Harol Israel Sarmiento Fernández.
- Docente y fecha de entrega.
- Enlaces: la app (`https://winechain-eft.pages.dev`), la DApp (`/dapp`), el repositorio y el contrato en Sepolia Etherscan.

---

## 1.1 Resumen ejecutivo (200 palabras)

La pauta pide un resumen o *abstract* de 200 palabras. Se escribe **al final**, cuando el resto está listo. Debe responder, en este orden, una o dos frases por punto:

1. **Problema:** el lote de 50.000 botellas (USD 2,5 M) rechazado por daño térmico y las botellas clonadas; sin una versión única de los hechos.
2. **Solución:** un contrato en Solidity que convierte cada lote en un acuerdo de cuatro firmas y en un NFT ERC-721 que viaja con la custodia, con un oráculo de temperatura, pago en garantía y verificación de botellas con Merkle.
3. **Tecnologías y red:** Solidity 0.8.28 y OpenZeppelin 5, Sepolia para la demo y Besu permisionado como propuesta de producción; DApp en React con MetaMask.
4. **Resultados:** las cifras de 1.4.C (pruebas, cobertura, tamaño, gas por lote) y el despliegue en Sepolia.
5. **Hallazgo principal:** la idea central de la conclusión (1.5).

Datos que conviene usar (comprobados el 09-12-2026): 169 pruebas del contrato con el 100 % de cobertura, más 12 que recorren el acuerdo con la DApp sobre el contrato compilado; 896.279 de gas por lote completo, medido en Hardhat. El contrato está desplegado en Sepolia en `0x3f98B931C6833fA4861D6093C45003CB05acAAbF` (bloque 12.304.822), compilado con el optimizador: 12.820 bytes, bajo el límite de 24.576. Ya tiene el lote #1 y su NFT `WCL #1` ([despliegue registrado](../../development/despliegue-remix.md#despliegue-registrado)).

---

## 1.2 Introducción

La pauta pide «toma de decisiones del proyecto, en relación a la problemática». Puntos que debe cubrir:

- **El caso**, con sus dos fallas ([vision.md](../vision.md)): la cadena de frío sin auditoría (reportes contradictorios de viña, transporte, naviera y almacén; rango de 12 a 16 °C, exposición a más de 30 °C) y la clonación de etiquetas y certificados.
- **Las consecuencias:** pagos congelados, contratos rescindidos, demandas, 60 % de la facturación anual perdida, sin auditoría neutral.
- **Por qué es un problema de confianza** entre partes que no se fían entre sí, y por qué eso lo vuelve un caso para blockchain (IE1 e IE10): la misma crisis de confianza que dio origen a Bitcoin (Nakamoto, 2008), aplicada a una cadena de suministro.
- **Las decisiones principales**, en una frase cada una, que el resto del informe desarrolla: contrato en Ethereum, NFT por lote y Merkle por botella, oráculo de temperatura, pago en garantía, red permisionada en producción.
- **Cómo se organiza el informe.**

---

## 1.3 Ruta de decisiones

La pauta pide «por qué implementaron esas tecnologías blockchain para solucionar el problema, en desmedro de otras semejantes». Fuente: ADR [0002](../../architecture/decisions/0002-sepolia-para-la-demo-y-besu-en-produccion.md) a [0007](../../architecture/decisions/0007-sin-datos-personales-en-la-cadena.md).

**Ojo con la coherencia con la EP1:** el informe técnico de la EP1 recomendaba **Hyperledger Fabric**. Ahora el equipo propone **Besu permisionado**. Hay que explicar el cambio, no esconderlo: Fabric no ejecuta la EVM, así que el contrato tendría que reescribirse en Go o Java y no habría una red pública para la demo (ADR 0002). Lo que se mantiene de la EP1: red permisionada en producción, consenso BFT y la elección CP del teorema CAP.

Decisiones a explicar, en orden:

| # | Decisión | Por qué | Descartado | Fuente |
| --- | --- | --- | --- | --- |
| 1 | Blockchain en vez de una base de datos central | Ninguna parte acepta que otra sea juez y parte; un registro compartido y firmado da una sola versión | Base central de la viña o del distribuidor | Portada `#recorrido`, [vision.md](../vision.md) |
| 2 | Ethereum (EVM) y Solidity | Lo enseña el curso; el mismo contrato corre en Sepolia y en Besu | Fabric (Go/Java), Corda | ADR 0002 |
| 3 | Sepolia para la demo, Besu QBFT en producción | Evidencia pública gratis en la demo; privacidad y miembros identificados en producción | Mainnet, Polygon, Besu ya en la demo | ADR 0002 |
| 4 | Un NFT ERC-721 por lote | El lote es único y cambia de dueño con la custodia | ERC-20 (fungible), ERC-1155, un NFT por botella | [contrato-winechain.md](../../architecture/contrato-winechain.md) § 1 |
| 5 | Árbol de Merkle para las botellas | 50.000 seriales en una raíz de 32 bytes; cada venta cuesta lo mismo | Un NFT por botella (≈ 2.500 millones de gas por lote) | contrato-winechain.md § 5 |
| 6 | Oráculo como rol del contrato | El contrato no puede leer un sensor; alguien debe llevar el dato a la cadena | Chainlink u otra red de oráculos (no hay un *feed* de temperatura de un contenedor) | contrato-winechain.md § 3 |
| 7 | Pago push con respaldo pull | Pago automático sin que un receptor malicioso bloquee el lote | Solo push, solo pull | ADR 0005 |
| 8 | Hardhat para probar, Remix para desplegar | Pruebas automáticas y cobertura; sin llaves en el repositorio | Solo Remix, Foundry | ADR 0003 |
| 9 | DApp en el sitio estático, con WebMCP | Sin servidor; la portada sin JavaScript | Una SPA aparte, un backend | ADR 0001 y 0004 |
| 10 | Ningún dato personal en la cadena | Ley 21.719: un dato inmutable no se puede rectificar ni suprimir | Nombres y RUT en el contrato, certificado completo | ADR 0007 |

---

## 1.4 Desarrollo

### A. Análisis de tecnologías

La pauta pide «evaluación de las tecnologías versus otras del mercado con sus ventajas y desventajas». Tablas comparativas sugeridas (los datos están en los ADR; las celdas se redactan):

**Tabla 1. Redes evaluadas**

| Red | Tipo | Consenso | Ejecuta el contrato | Privacidad | Costo en la demo | Ventaja | Desventaja |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Base de datos central | Centralizada | — | — | Del dueño | Ninguno | | |
| Ethereum mainnet | Pública | PoS | Sí | Pública | ETH real | | |
| Sepolia | Pública de prueba | PoS | Sí | Pública | ETH de faucet | | |
| Polygon PoS | Pública | PoS | Sí | Pública | Bajo | | |
| Hyperledger Fabric | Permisionada | Raft/BFT | No (Go/Java) | Canales | Nodos propios | | |
| Hyperledger Besu | Permisionada | QBFT | Sí (EVM) | Solo miembros | Nodos propios | | |

**Tabla 2. Representación del lote y de las botellas:** ERC-20, ERC-721 por lote, ERC-1155, NFT por botella, Merkle por botella. Columnas: unicidad, costo de gas, transferencia con la custodia, verificación de una botella.

**Tabla 3. Oráculos:** wallet con rol `Oraculo` (lo que se implementó), sensor IoT que firma sus lecturas, red de oráculos (Chainlink). Columnas: confianza, costo, complejidad, disponibilidad para el caso.

**Tabla 4. Herramientas:** Remix, Hardhat, Foundry. Columnas: pruebas, cobertura, despliegue con MetaMask, curva de aprendizaje.

Cada tabla termina con un párrafo que dice cuál se eligió y por qué, sin repetir la tabla.

### B. Implementación

La pauta pide «implementación de la tecnología, ruta técnica de la toma de decisiones». Fuente: [contrato-winechain.md](../../architecture/contrato-winechain.md) §§ 1 y 2, [despliegue-remix.md](../../development/despliegue-remix.md) y [arquitectura-dapp.md](../../architecture/arquitectura-dapp.md).

- Arquitectura de la DApp: contrato (backend), DApp en `/dapp` (interfaz), MetaMask (firma), Sepolia (red), Etherscan (auditoría). **Figura:** diagrama de componentes.
- Flujo del acuerdo. **Figura:** el diagrama de secuencia de contrato-winechain.md § 1.
- Estados del lote. **Figura:** el diagrama de estados.
- Lo que pide la pauta para la app, punto por punto: participantes, términos, funciones, estado y firma para iniciar. **Tabla:** la de [matriz-rubrica.md](matriz-rubrica.md) § «La aplicación funcional».
- Fragmentos de código comentados: `firmar` (firma y depósito), `_pagar` (push y pull) y `marcarVendida` (Merkle y doble venta).
- Despliegue: compilación en Remix con el optimizador, despliegue en Sepolia con MetaMask, registro de cuatro roles y el lote #1 con su NFT ([despliegue registrado](../../development/despliegue-remix.md#despliegue-registrado)). El acuerdo completo se muestra en Remix VM ([despliegue-remix.md](../../development/despliegue-remix.md) § 3): con plazos de 100 segundos, en el despliegue de Sepolia no alcanza.

**Evidencias (capturas, recortadas y legibles).** Las de Sepolia salen del despliegue registrado; las del acuerdo completo, de Remix VM:

- [ ] Compilación en Remix con 0.8.28 y el ✓ verde.
- [ ] Sepolia: la transacción de despliegue en Etherscan, con la dirección del contrato y el código verificado.
- [ ] Sepolia: los eventos `ParticipanteRegistrado` de los cuatro roles y `LoteCreado` del lote #1, en la pestaña *Events*.
- [ ] Sepolia: el NFT `WCL #1` en la pestaña *Token Transfers (ERC-721)*.
- [ ] Remix VM: las cuatro firmas y el evento `AcuerdoIniciado`.
- [ ] Remix VM: un traspaso de custodia (oferta y recepción) y el NFT cambiando de dueño.
- [ ] Remix VM: una lectura en rango y una fuera de rango (`FallaTermica`, con el responsable).
- [ ] Remix VM: `LoteEntregado` y el pago a la viña.
- [ ] Remix VM: `marcarVendida` correcta y la segunda venta revirtiendo con `BotellaYaVendida`.
- [ ] La DApp en `/dapp` con la wallet conectada y la ficha de un lote: estado, cadena con las firmas e historial.
- [ ] La DApp verificando una botella original, y la segunda venta rechazada con su mensaje.
- [ ] La DApp verificando el certificado de origen: el hash coincide, y con un carácter cambiado ya no.

### C. Evaluación

La pauta pide «evaluación de la implementación». Fuente: contrato-winechain.md §§ 3, 4 y 5.

- **Pruebas:** 169 del contrato, 12 de la DApp contra el contrato compilado ([ADR 0008](../../architecture/decisions/0008-la-dapp-se-prueba-contra-el-contrato-compilado.md)) y las del sitio; 100 % de cobertura; casos límite y hostiles; contrato malicioso.
- **Riesgos y sostenibilidad del modelo de tokens:** [riesgos-y-oportunidades.md](../riesgos-y-oportunidades.md).
- **Seguridad:** la tabla de riesgos y mitigaciones, y los riesgos residuales (oráculo de confianza, consorcio de una sola dirección, una oferta no prueba la entrega física).
- **Costos:** tabla de gas por función, costo de un lote completo y comparación con un NFT por botella.
- **Tamaño:** 22.393 bytes sin optimizador y 12.820 con él, que es como se desplegó en Sepolia. Los dos bajo el límite de 24.576 de EIP-170.
- **Costos reales en Sepolia:** desplegar gastó 20.373.416 de gas y `crearLote` 2.020.226, de 5 a 7 veces lo que mide Hardhat ([contrato-winechain.md](../../architecture/contrato-winechain.md) § 5). Es un hallazgo para 1.5: el simulador sirve para comparar funciones, no para presupuestar en la red.
- **La DApp:** Lighthouse de la portada (100 en las cuatro categorías) y pruebas del sitio.
- **Qué no se logró o qué se haría distinto:** honesto y concreto.

---

## 1.5 Conclusión

La pauta pide «principales hallazgos del equipo de trabajo en el proceso de implementación». Preguntas que la conclusión debe responder (con palabras propias, no como lista):

- ¿Resuelve la solución las dos fallas del caso? ¿Qué parte no resuelve (el sensor, la entrega física, la etiqueta que se copia)?
- ¿Qué aprendimos al pasar de la EP1 (diseño) y la EP2/EP3 (Cachipún) a este contrato? Por ejemplo: el traspaso de dos firmas nació de buscar quién podía hacer trampa.
- ¿Qué decisión cambiaríamos?
- ¿Qué falta para producción: oráculos firmados, consorcio como multisig o DAO, la red Besu y los desafíos de adopción (que las navieras y aduanas acepten operar un nodo)?

---

## 1.6 Bibliografía (APA 7)

Ordenada alfabéticamente, con sangría francesa. Antes de entregar: abrir cada enlace, borrar las fuentes que no se citaron y agregar las que cada uno usó en su apartado.

Anthropic. (2026). *Claude* (versión Opus 5.5) [Modelo de lenguaje de gran tamaño]. https://claude.ai

Biblioteca del Congreso Nacional de Chile. (2023). *Ley 21.521: Promueve la competencia e inclusión financiera a través de la innovación y tecnología en la prestación de servicios financieros, Ley Fintec*. https://www.bcn.cl/leychile/navegar?idLey=21521

Biblioteca del Congreso Nacional de Chile. (2024a). *Ley 21.663: Ley marco de ciberseguridad*. https://www.bcn.cl/leychile/navegar?idNorma=1202434

Biblioteca del Congreso Nacional de Chile. (2024b). *Ley 21.719: Regula la protección y el tratamiento de los datos personales y crea la Agencia de Protección de Datos Personales*. https://www.bcn.cl/leychile/navegar?idLey=21719

Biblioteca del Congreso Nacional de Chile. (2026). *Ley 21.855: Modifica la Ley 21.719, que regula la protección y el tratamiento de los datos personales y crea la Agencia de Protección de Datos Personales*. https://www.bcn.cl/leychile/navegar?idLey=21855

Brewer, E. (2012). CAP twelve years later: How the "rules" have changed. *Computer, 45*(2), 23–29. https://doi.org/10.1109/MC.2012.37

Buterin, V. (2014). *A next-generation smart contract and decentralized application platform* [Ethereum whitepaper]. https://ethereum.org/en/whitepaper/

Entriken, W., Shirley, D., Evans, J. y Sachs, N. (2018). *ERC-721: Non-fungible token standard* (Ethereum Improvement Proposal 721). https://eips.ethereum.org/EIPS/eip-721

Hyperledger Foundation. (s.f.). *Hyperledger Besu documentation*. https://besu.hyperledger.org/

Merkle, R. C. (1988). A digital signature based on a conventional encryption function. En C. Pomerance (Ed.), *Advances in Cryptology — CRYPTO '87* (pp. 369–378). Springer. https://doi.org/10.1007/3-540-48184-2_32

Nakamoto, S. (2008). *Bitcoin: A peer-to-peer electronic cash system*. https://bitcoin.org/bitcoin.pdf

National Institute of Standards and Technology. (2015). *Secure Hash Standard (SHS)* (FIPS PUB 180-4). https://doi.org/10.6028/NIST.FIPS.180-4

OpenZeppelin. (s.f.). *OpenZeppelin Contracts 5.x documentation*. https://docs.openzeppelin.com/contracts/5.x/

Remix Project. (s.f.). *Remix IDE documentation*. https://remix-ide.readthedocs.io/

Solidity Team. (2024). *Solidity documentation* (versión 0.8.28). https://docs.soliditylang.org/en/v0.8.28/

**Cómo citar en el texto:** (Nakamoto, 2008), (Brewer, 2012), (Biblioteca del Congreso Nacional de Chile, 2024b). Las leyes también se pueden citar por su nombre: «la Ley 21.719 (2024)».

**Datos verificados de la normativa** (06-12-2026, en BCN y estudios jurídicos):

| Ley | Publicación | Vigencia |
| --- | --- | --- |
| 21.719, datos personales | 13-12-2024 | **15-10-2027.** Estaba fijada para el 01-12-2026, pero la Ley 21.855 (publicada el 23-11-2026) la postergó sin cambiar sus obligaciones |
| 21.663, ciberseguridad | 08-04-2024 | Por etapas. Las normas sobre operadores de importancia vital (arts. 5 y 8) rigen desde el 01-03-2025 (DFL 1-21.663) |
| 21.521, Fintec | 04-01-2023 | Desde el 03-02-2023, salvo los títulos de servicios Fintec y finanzas abiertas, con plazos propios |

---

## 1.7 Declaración

La pauta exige declarar que el informe está desarrollado con al menos un 80 % de inteligencia humana. La declaración debe ser **verdadera**: el equipo la completa según cómo trabajó. Estructura sugerida:

- Qué herramientas de IA se usaron, con versión (por ejemplo, Claude, de Anthropic, y las que haya usado cada integrante).
- **Para qué** se usaron, apartado por apartado: por ejemplo, ordenar el material, revisar ortografía, generar pruebas o depurar código, sugerir la estructura del sitio.
- **Qué hizo el equipo:** el análisis, las decisiones, la redacción de cada apartado y la revisión de todo lo que propuso la IA.
- La afirmación de que el contenido del informe es al menos un 80 % de autoría humana, y que el equipo responde por su exactitud.
- Fecha y nombre de los tres integrantes.
