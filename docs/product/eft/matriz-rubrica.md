# Matriz de rúbrica de la EFT

> Actualizado: 09-12-2026

Cada indicador de la pauta ([eft-bcy0010-estudiante.pdf](eft-bcy0010-estudiante.pdf)) con su peso, lo que pide el nivel de 100 %, dónde está la evidencia en el proyecto y qué falta.

## Cómo se pondera

- La EFT vale el 40 % de la asignatura: **encargo 20 % (grupal)** y **defensa 80 % (individual)**.
- La pauta divide los indicadores en dos dimensiones:
  - **Presentación (80 %):** IE5, IE6, IE7, IE8, IE9 e IE10.
  - **Encargo (20 %):** IE1, IE2, IE3, IE4 e IE11.
- Cada indicador se califica con 100, 80, 60, 30 o 0 % de logro.
- **IE7 (contrato, 30 %) está en la dimensión de Presentación.** El equipo decidió mostrarlo desplegado, sin demo en vivo: la diapositiva 7 del pitch presenta el contrato en Sepolia y el lote #1, con el enlace a Etherscan. Que funciona lo respaldan las 169 pruebas y las transacciones del [despliegue registrado](../../development/despliegue-remix.md#despliegue-registrado).

Estado: ✅ listo · 🟡 listo en el repositorio, falta desplegar o publicar · ⏳ lo redacta o lo hace el equipo.

## Dimensión Presentación (80 %)

| IE | Peso | Para el 100 % | Evidencia | Estado |
|----|-----:|---------------|-----------|:------:|
| **IE7** Contrato inteligente | 30 % | Contrato funcional, con lógica correcta y sintaxis limpia, que automatiza el proceso | [contracts/WineChain.sol](../../../contracts/WineChain.sol) · 169 pruebas del contrato al 100 % de cobertura ([tests/contracts](../../../tests/contracts/WineChain.test.js)) · 12 pruebas que recorren el acuerdo con la DApp sobre el contrato compilado ([dapp.test.js](../../../tests/contracts/dapp.test.js)) · gas y diagramas en [contrato-winechain.md](../../architecture/contrato-winechain.md) · desplegado en Sepolia con el lote #1 ([despliegue registrado](../../development/despliegue-remix.md#despliegue-registrado)) | 🟡 verificar el código en Etherscan ([despliegue-remix.md](../../development/despliegue-remix.md) § 5.3) |
| **IE10** Caso de uso | 15 % | Justifica la solución en el sector y muestra cómo mejora la trazabilidad y la confianza | Portada: `#problema`, `#recorrido` y la tabla contra una base de datos central · `responsableFalla` responde quién tenía el lote en la disputa de los USD 2,5 M · ficha del lote e historial en `/dapp` · [banco EA3](banco-preguntas-ea3.md) §§ 12 a 15 | 🟡 publicar el sitio |
| **IE5** Wallets, llaves y transacciones | 10 % | Configura el entorno, usa wallets y gestiona llaves para transacciones seguras sin errores | MetaMask en Sepolia: el consorcio desplegó el contrato y registró cuatro roles, y la viña creó el lote #1, cada transacción firmada con su llave ([despliegue registrado](../../development/despliegue-remix.md#despliegue-registrado)) · `/dapp` conecta MetaMask, cambia a Sepolia, se reconecta al cambiar de cuenta y traduce cada rechazo · llaves y firmas en [contrato-winechain.md](../../architecture/contrato-winechain.md) § 3 | ✅ |
| **IE6** Arquitectura DApp y tokens | 10 % | Arquitectura de la DApp que integra tokens o DAO de forma coherente con el caso | [arquitectura-dapp.md](../../architecture/arquitectura-dapp.md): diagrama de componentes, rol del token y del oráculo · el lote como NFT ERC-721 que viaja con la custodia · consorcio, con multisig o DAO como evolución · [ADR 0004](../../architecture/decisions/0004-dapp-en-sitio-estatico-y-webmcp.md) | ✅ |
| **IE8** Riesgos de tokens y NFT | 10 % | Riesgos y oportunidades del modelo de tokens o NFT, con su sostenibilidad | [riesgos-y-oportunidades.md](../riesgos-y-oportunidades.md): riesgos con mitigación, oportunidades, propiedad intelectual y sostenibilidad ambiental, económica, técnica y de adopción · [banco EA3](banco-preguntas-ea3.md) §§ 1 a 7 | ✅ |
| **IE9** Oráculos | 5 % | Integra o justifica los oráculos para conectar la solución con datos externos | Rol `Oraculo` y `registrarTemperatura` en el contrato · formulario «Registrar una temperatura» en `/dapp` · por qué no Chainlink y cómo sería en producción: [banco EA3](banco-preguntas-ea3.md) §§ 8 a 11 | ✅ |

## Dimensión Encargo (20 %)

| IE | Peso | Para el 100 % | Evidencia | Estado |
|----|-----:|---------------|-----------|:------:|
| **IE1** Confianza y doble gasto | 4 % | Explica cómo el proyecto aborda la confianza digital y el doble gasto | `marcarVendida`: una botella se vende una vez y la clonada revierte · el acuerdo exige las cuatro firmas · portada `#problema` y `#seguridad` · [banco EA1](banco-preguntas-ea1.md) §§ 1 a 4 | ⏳ redactarlo en el informe |
| **IE2** Criptografía | 4 % | Explica el uso de hash, firmas y criptografía asimétrica en la seguridad de la propuesta | SHA-256 del certificado (`hashCertificado`), que `/dapp` calcula y compara · keccak256 en el árbol de Merkle · firmas ECDSA de cada transacción · portada `#seguridad` · [banco EA1](banco-preguntas-ea1.md) §§ 5 a 9 | ⏳ redactarlo en el informe |
| **IE3** P2P y sistemas distribuidos | 4 % | Justifica la arquitectura P2P o distribuida y su importancia para la descentralización | [ADR 0002](../../architecture/decisions/0002-sepolia-para-la-demo-y-besu-en-produccion.md): Sepolia para la demo y Besu permisionado entre los miembros del consorcio · portada `#recorrido` (teorema CAP) · [banco EA1](banco-preguntas-ea1.md) §§ 10 a 13 | ⏳ redactarlo en el informe |
| **IE4** Bloques, Merkle y UTXO | 4 % | Describe con precisión cómo la estructura de bloques (UTXO y Merkle) asegura la inmutabilidad | `raizBotellas` y `MerkleProof.verifyCalldata` · cada serial se gasta una vez, como una salida UTXO · `/dapp` muestra la raíz en vivo al crear un lote · [banco EA1](banco-preguntas-ea1.md) §§ 14 a 18 | ⏳ redactarlo en el informe |
| **IE11** Normativa | 4 % | Defiende los aspectos éticos y legales e identifica desafíos de adopción reales | Ningún dato personal en la cadena ([ADR 0007](../../architecture/decisions/0007-sin-datos-personales-en-la-cadena.md)) · portada `#seguridad` (Leyes 21.719 y 21.663) · firma electrónica (Ley 19.799), Fintec, MiCA, ética y adopción en el [banco EA3](banco-preguntas-ea3.md) §§ 16 a 21 | ⏳ redactarlo en el informe |

## La aplicación funcional

La pauta pide que la app incluya participantes, términos y condiciones, funciones, estado y firma digital para iniciar.

| Ítem | En el contrato | En `/dapp` |
|------|----------------|-----------|
| Participantes | `registrarParticipante`, `rolDe` y `cadena` de cada lote | «Registrar un participante» y la cadena en la ficha del lote |
| Términos y condiciones | Parámetros de `crearLote`, `TEMP_MIN`, `TEMP_MAX`, `duracionFirmas`, `duracionEntrega` y `precio` | «Crear un lote» y los datos de la ficha |
| Funciones | `firmar`, `entregarCustodia`, `recibirCustodia`, `registrarTemperatura`, `reclamarTimeout`, `marcarVendida` y `retirar` | Un formulario por función, más «Retirar pagos» |
| Estado | `lote(id)`, `enum Estado` y los eventos | Ficha del lote: fase, custodio, firmas, lecturas, plazo, responsable e historial |
| Firma digital para iniciar | `firmar`: con la cuarta firma se emite `AcuerdoIniciado` | «Firmar el acuerdo» con MetaMask; el distribuidor deposita al firmar |

## Lo que falta para entregar

| Qué | Quién | Dónde está el paso a paso |
|-----|-------|---------------------------|
| Verificar el código del contrato en Etherscan: optimizador con 200 runs y argumentos `100, 100` | El equipo, con una API key gratuita de Etherscan | [despliegue-remix.md](../../development/despliegue-remix.md) § 5.3 |
| Publicar el sitio en `winechain-eft.pages.dev`, que ya apunta al contrato desplegado | El equipo, con su cuenta de Cloudflare Pages | `pnpm build` y subir `dist/` |
| Sacar las capturas del informe | El equipo | [despliegue-remix.md](../../development/despliegue-remix.md) § 6 |
| Redactar el informe (PDF o DOCX) | El equipo: la pauta exige al menos 80 % de autoría humana | [esqueleto-informe.md](esqueleto-informe.md) |
| Ensayar el pitch y la demo con el deck | El equipo | [guion-pitch-nabc.md](guion-pitch-nabc.md) y [pitch-nabc.pptx](pitch-nabc.pptx) |

## Informe y defensa

| Parte | Responsable | Material de apoyo |
|-------|-------------|-------------------|
| 1.1 Resumen, 1.2 Introducción, 1.5 Conclusión, 1.6 Bibliografía y 1.7 Declaración | Benjamín | [Esqueleto del informe](esqueleto-informe.md) |
| 1.3 Ruta de decisiones y 1.4.A Análisis de tecnologías | Harol | ADR 0002 a 0009 |
| 1.4.B Implementación | Diego | [contrato-winechain.md](../../architecture/contrato-winechain.md) §§ 1 y 2 · [arquitectura-dapp.md](../../architecture/arquitectura-dapp.md) · capturas de [despliegue-remix.md](../../development/despliegue-remix.md) § 6 |
| 1.4.C Evaluación | Diego | [contrato-winechain.md](../../architecture/contrato-winechain.md) §§ 3, 4 y 5 · [riesgos-y-oportunidades.md](../riesgos-y-oportunidades.md) |
| 2.1 Resultados | Todos | El contrato desplegado en Sepolia ([guion-pitch-nabc.md](guion-pitch-nabc.md), diapositiva 7) |
| 2.2 Decisiones técnicas: ruta crítica, pila de trabajo y código | Diego (Approach) | Código para mostrar: `firmar` (firma y depósito), el traspaso de dos firmas y `marcarVendida` (Merkle y doble venta) |
| 2.3 Ventajas de blockchain | Harol (Benefits) | Diapositiva 8 de [pitch-nabc.pptx](pitch-nabc.pptx) |
| 2.4 Marco normativo: datos personales e infraestructura crítica | Benjamín (Need) | Portada `#seguridad`, ADR 0007 y [banco EA3](banco-preguntas-ea3.md) §§ 16 a 18 |

El informe lo redacta el equipo: la pauta lo da por válido solo si es al menos 80 % humano. Este material sirve para ordenar y comprobar, no para copiar.
