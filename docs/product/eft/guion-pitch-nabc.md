# Guion del pitch NABC

> Actualizado: 08-12-2026

La defensa dura **5 minutos como máximo, por equipo**, en formato NABC, y presentan los tres (pauta, ítem II). Después, el docente pregunta a cada uno por separado sobre la implementación y la teoría de EA1, EA2 y EA3: ver los bancos de preguntas en esta carpeta.

Este guion ordena **qué** se dice y **cuándo**; cada uno lo dice con sus palabras. No se lee.

## Reparto y tiempos

| Bloque | Pauta | Quién | Tiempo | Acumulado |
| --- | --- | --- | ---: | ---: |
| **N** · Need + marco normativo | 2.4 · IE10 · IE11 | Benjamín | 1:30 | 1:30 |
| **A** · Approach: arquitectura y decisiones técnicas | 2.2 · IE6 · IE7 · IE9 | Diego | 1:30 | 3:00 |
| **B** · Benefits + demo | 2.1 y 2.3 · IE5 · IE7 | Harol | 1:20 | 4:20 |
| **C** · Competition, riesgos y cierre | IE8 | Harol *(a confirmar en el equipo)* | 0:40 | 5:00 |

La rúbrica evalúa en la presentación IE5 a IE10, el 80 % de la nota. Cada uno tiene su momento en el guion: la columna «Pauta» dice dónde.

Margen: el ensayo debe terminar en **4:40** como máximo, para absorber el cambio de presentador y un clic que falle.

---

## N · Need (Benjamín, 1:30)

**Diapositiva 1 — Portada (0:10).** WineChain, los tres nombres, la promesa: «lo que sale de la viña es lo que llega a la mesa».

**Diapositiva 2 — El problema (0:40).**

- 50.000 botellas, USD 2,5 M, rechazadas en Shanghái y Singapur: el vino se expuso a más de 30 °C cuando el contrato pedía 12 a 16 °C.
- Cuatro reportes térmicos, cuatro versiones. Nadie puede probar dónde se rompió la cadena de frío.
- Al mismo tiempo, botellas clonadas con la marca.
- Resultado: pagos congelados, contratos rescindidos, 60 % de la facturación perdida.
- La frase que cierra: **el problema no es el calor, es que no hay una sola versión de los hechos.**

**Diapositiva 3 — Marco normativo (0:40).** Lo que pide la pauta en 2.4: datos personales e infraestructura crítica.

- **Ley 21.719 (datos personales).** Publicada en diciembre de 2024; por la Ley 21.855 rige desde el **15 de octubre de 2027**. Una blockchain no se puede borrar, así que un dato personal en la cadena haría imposible rectificarlo o suprimirlo. Por eso el contrato guarda solo direcciones seudónimas, hashes y datos del lote ([ADR 0007](../../architecture/decisions/0007-sin-datos-personales-en-la-cadena.md)).
- **Ley 21.663 (ciberseguridad).** Publicada en abril de 2024. Si la aduana o la logística portuaria se califican como servicio esencial u operador de importancia vital, deben gestionar riesgos y reportar incidentes. Una red sin punto único de falla y con cada acción firmada ayuda.
- **Desafío de adopción** (IE11): que la naviera y la aduana acepten operar un nodo y firmar con una wallet. Por eso la producción es una red permisionada del consorcio.

**Transición a Diego:** «¿Cómo se construye esa única versión?».

---

## A · Approach (Diego, 1:30)

Lo que pide la pauta en 2.2: ruta crítica, pila de trabajo y código o seudocódigo.

**Diapositiva 4 — La arquitectura, la pila y la ruta crítica (0:40).**

- Arquitectura (IE6 e IE9), con el diagrama de [arquitectura-dapp.md](../../architecture/arquitectura-dapp.md): el contrato guarda las reglas; el lote es un **NFT** que pasa al que tiene la custodia; el **oráculo** es el sensor del contenedor, que escribe la temperatura con su wallet porque un contrato no puede leer un sensor; MetaMask firma; Etherscan audita.
- Pila: Solidity 0.8.28 y OpenZeppelin 5 · Hardhat para las pruebas · Remix y MetaMask para desplegar · Sepolia · DApp en React.
- Ruta crítica: contrato → pruebas al 100 % → despliegue en Sepolia → DApp conectada → demo.
- Red: Sepolia en la demo y Besu permisionado con QBFT en producción. El mismo contrato corre en las dos ([ADR 0002](../../architecture/decisions/0002-sepolia-para-la-demo-y-besu-en-produccion.md)).

**Diapositiva 5 — El código que importa (0:50).** Un fragmento por idea, resaltado:

- `firmar`: el lote no sale sin las cuatro firmas, y el distribuidor deposita el precio en garantía.
- El traspaso de dos firmas (`entregarCustodia` y `recibirCustodia`): el contrato sabe quién está demorando el lote.
- `marcarVendida`: la prueba de Merkle y la segunda venta que revierte.

Cifras para nombrar: 169 pruebas del contrato con el 100 % de cobertura, más 12 que recorren el acuerdo con la DApp sobre el contrato compilado; 22.393 bytes; 896.279 de gas por lote.

**Transición a Harol:** «Veámoslo funcionando».

---

## B · Benefits (Harol, 1:20)

Lo que pide la pauta en 2.1 y 2.3: los resultados y las ventajas de blockchain.

**Diapositiva 6 — Demo en vivo (0:55).** En `/dapp`, con las wallets ya registradas y dos lotes listos (no se crean en vivo: es lo más caro y lento): `GR2023A` entregado y `GR2023B` en ruta.

1. **Momento 1 (0:15):** «Consultar un lote» con `GR2023A`: la ficha muestra el estado, quién lo tiene, las cuatro firmas y el historial con enlaces a Etherscan.
2. **Momento 2 (0:20):** con la wallet del oráculo, «Registrar una temperatura» de `31` en `GR2023B` → la ficha pasa a «Comprometido» y nombra al responsable.
3. **Momento 3 (0:20):** «Verificar una botella» `GR2023A-00001` → original y sin vender. Con la wallet del distribuidor, «Vender una botella» dos veces → la segunda muestra «Esa botella ya se vendió: un serial que se vende dos veces es una botella clonada».

Para cambiar de rol basta cambiar de cuenta en MetaMask: la DApp se reconecta sola.

**Plan B:** si la red o MetaMask fallan, se muestran las capturas de la misma secuencia en Etherscan (diapositiva oculta, lista antes del ensayo).

**Diapositiva 7 — Ventajas (0:25).** Una por cada falla del caso:

- Trazabilidad: quién tenía el lote cuando se rompió la cadena de frío, firmado y con fecha.
- Autenticidad: cada botella se vende una vez; el certificado se verifica con su hash.
- Confianza: el pago se libera solo según las reglas, sin intermediario.

---

## C · Competition, riesgos y cierre (0:40)

**Diapositiva 8 — Frente a las alternativas.** Una tabla de tres filas:

| Alternativa | Lo que no resuelve |
| --- | --- |
| Planillas y certificados en papel (hoy) | Se modifican sin rastro; cada parte tiene su versión |
| Una base de datos de la viña o la naviera | Una parte es juez y parte en la disputa |
| Etiquetas físicas (hologramas, sellos) | Se copian; no dicen nada de la temperatura |

**Riesgos y sostenibilidad (IE8), en dos frases** ([riesgos-y-oportunidades.md](../riesgos-y-oportunidades.md)):

- El riesgo principal es el oráculo: el contrato cree lo que registra el sensor. En producción, el sensor firma cada lectura y se comparan varias fuentes.
- Es sostenible: Ethereum usa prueba de participación, un lote completo cuesta ≈ 0,0009 ETH y en producción Besu no cobra comisión. La oportunidad que sigue: seguros que pagan solos cuando la temperatura sale de rango.

Cierre en una frase, de vuelta a la promesa. Luego: «¿Preguntas?».

---

## Antes de la defensa

- [ ] Contrato desplegado en Sepolia y su dirección en `src/dapp/config.js` ([despliegue-remix.md](../../development/despliegue-remix.md) § 5.7). El sitio publicado.
- [ ] Deck NABC con estas 8 diapositivas, más la oculta del plan B.
- [ ] Wallets de la demo con ETH de Sepolia y los roles registrados; `GR2023B` en ruta para el momento 2 y `GR2023A` entregado para el momento 3.
- [ ] Ensayo con cronómetro: los tres, de corrido, ≤ 4:40.
- [ ] Cada uno estudia los tres bancos de preguntas, [EA1](banco-preguntas-ea1.md), [EA2](banco-preguntas-ea2.md) y [EA3](banco-preguntas-ea3.md), y el análisis de [riesgos y oportunidades](../riesgos-y-oportunidades.md).
