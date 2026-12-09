# Guion del pitch NABC

> Actualizado: 09-12-2026 · El deck está en [`pitch-nabc.html`](pitch-nabc.html): se abre en el navegador, sin conexión. Flechas para avanzar, N para las notas y F para la pantalla completa.

La defensa dura **5 minutos como máximo, por equipo**, en formato NABC, y presentan los tres (pauta, ítem II). Después, el docente pregunta a cada uno por separado sobre la implementación y la teoría de EA1, EA2 y EA3: ver los bancos de preguntas en esta carpeta.

Este guion ordena **qué** se dice y **cuándo**; cada uno lo dice con sus palabras. No se lee.

## Reparto y tiempos

| Bloque | Pauta | Quién | Tiempo | Acumulado |
| --- | --- | --- | ---: | ---: |
| **N** · Need + marco normativo | 2.4 · IE10 · IE11 | Benjamín | 1:30 | 1:30 |
| **A** · Approach: arquitectura y decisiones técnicas | 2.2 · IE6 · IE7 · IE9 | Diego | 1:30 | 3:00 |
| **B** · Benefits: el contrato en Sepolia y las ventajas | 2.1 y 2.3 · IE5 · IE7 | Harol | 1:00 | 4:00 |
| **C** · Competition, riesgos y cierre | IE8 | Harol *(a confirmar en el equipo)* | 0:40 | 4:40 |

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

**Diapositiva 4 — El viaje de un lote (0:30).** Todo el proceso de un vistazo, en cuatro pasos:

- Acuerdo: las cuatro partes firman y el distribuidor deja el pago en garantía.
- En ruta: el NFT pasa de mano en mano, con dos firmas por traspaso, y el sensor registra la temperatura.
- Entrega: cuando el distribuidor recibe, el contrato le paga a la viña.
- Venta: cada botella se verifica con su prueba de Merkle y se vende una sola vez.
- Debajo, las dos reglas de falla: fuera de 12 a 16 °C queda el responsable y el distribuidor recupera su dinero; si alguien se demora, al vencer el plazo el dinero va contra quien falló.

**Diapositiva 5 — La arquitectura, la pila y la ruta crítica (0:30).**

- Arquitectura (IE6 e IE9), con el diagrama de [arquitectura-dapp.md](../../architecture/arquitectura-dapp.md): el contrato guarda las reglas; el lote es un **NFT** que pasa al que tiene la custodia; el **oráculo** es el sensor del contenedor, que escribe la temperatura con su wallet porque un contrato no puede leer un sensor; MetaMask firma; Etherscan audita.
- Pila: Solidity 0.8.28 y OpenZeppelin 5 · Hardhat para las pruebas · Remix y MetaMask para desplegar · Sepolia · DApp en React.
- Ruta crítica: contrato → pruebas al 100 % → DApp → despliegue en Sepolia.
- Red: Sepolia en la demo y Besu permisionado con QBFT en producción. El mismo contrato corre en las dos ([ADR 0002](../../architecture/decisions/0002-sepolia-para-la-demo-y-besu-en-produccion.md)).

**Diapositiva 6 — El código que importa (0:30).** Un fragmento por idea, resaltado:

- `firmar`: el lote no sale sin las cuatro firmas, y el distribuidor deposita el precio en garantía.
- El traspaso de dos firmas (`entregarCustodia` y `recibirCustodia`): el contrato sabe quién está demorando el lote.
- `marcarVendida`: la prueba de Merkle y la segunda venta que revierte.

Cifras para nombrar: 169 pruebas del contrato con el 100 % de cobertura, más 12 que recorren el acuerdo con la DApp sobre el contrato compilado; el contrato desplegado pesa 12.820 bytes, bajo el límite de 24.576.

**Transición a Harol:** «Y ya está desplegado en la red».

---

## B · Benefits (Harol, 1:00)

Lo que pide la pauta en 2.1 y 2.3: los resultados y las ventajas de blockchain.

**Diapositiva 7 — El contrato en Sepolia (0:35).** El resultado, sin demo en vivo: el contrato desplegado, con lo que cualquiera puede comprobar en Etherscan.

- Dirección: `0x3f98B931C6833fA4861D6093C45003CB05acAAbF`, con un botón que abre su página en Sepolia Etherscan.
- Bloque 12.304.822, desplegado por la wallet del consorcio desde Remix y firmado con MetaMask.
- 12.820 bytes de código, compilado con Solidity 0.8.28 y el optimizador.
- La transacción de despliegue: `0xc652da34dc2b836aadd11dc0f5c7dbf5de62dde74f73db76453e9997bd208d08`.
- El lote #1, `ESTO-ES-UN-LOTE`, con 12 botellas: el contrato acuñó el NFT `WCL #1` a la viña (transacción `0x7ccf392d39480e7e3ab02f1a0d03bbbe8d099f064635d56067bae329a44092ce`, bloque 12.304.940). Con plazos de 100 segundos y sin las otras tres firmas, el acuerdo no llegó a empezar.

**Diapositiva 8 — Ventajas (0:25).** Una por cada falla del caso:

- Trazabilidad: quién tenía el lote cuando se rompió la cadena de frío, firmado y con fecha.
- Autenticidad: cada botella se vende una vez; el certificado se verifica con su hash.
- Confianza: el pago se libera solo según las reglas, sin intermediario.

---

## C · Competition, riesgos y cierre (0:40)

**Diapositiva 9 — Frente a las alternativas (0:30).** Una tabla de tres filas:

| Alternativa | Lo que no resuelve |
| --- | --- |
| Planillas y certificados en papel (hoy) | Se modifican sin rastro; cada parte tiene su versión |
| Una base de datos de la viña o la naviera | Una parte es juez y parte en la disputa |
| Etiquetas físicas (hologramas, sellos) | Se copian; no dicen nada de la temperatura |

**Riesgos y sostenibilidad (IE8), en dos frases** ([riesgos-y-oportunidades.md](../riesgos-y-oportunidades.md)):

- El riesgo principal es el oráculo: el contrato cree lo que registra el sensor. En producción, el sensor firma cada lectura y se comparan varias fuentes.
- Es sostenible: Ethereum usa prueba de participación, sin minería, y en producción Besu no cobra comisión. La oportunidad que sigue: seguros que pagan solos cuando la temperatura sale de rango.

**Diapositiva 10 — Cierre (0:10).** En una frase, de vuelta a la promesa. Luego: «¿Preguntas?».

---

## Antes de la defensa

- [x] Contrato desplegado en Sepolia: `0x3f98B931C6833fA4861D6093C45003CB05acAAbF`, con el lote #1 ([despliegue registrado](../../development/despliegue-remix.md#despliegue-registrado)).
- [x] Deck NABC en [`pitch-nabc.html`](pitch-nabc.html): 10 diapositivas, con sus notas.
- [ ] Código del contrato verificado en Etherscan, para que el botón de la diapositiva 7 muestre el código y los eventos con su nombre ([despliegue-remix.md](../../development/despliegue-remix.md) § 5.3).
- [ ] Sitio publicado, porque el cierre muestra `winechain-eft.pages.dev`: `pnpm build` y subir `dist/` a Cloudflare Pages.
- [ ] Ensayo con cronómetro: los tres, de corrido, ≤ 4:40.
- [ ] Cada uno estudia los tres bancos de preguntas, [EA1](banco-preguntas-ea1.md), [EA2](banco-preguntas-ea2.md) y [EA3](banco-preguntas-ea3.md), y el análisis de [riesgos y oportunidades](../riesgos-y-oportunidades.md).
