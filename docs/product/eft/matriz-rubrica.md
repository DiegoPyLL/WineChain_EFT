# Matriz de rúbrica de la EFT

> Actualizado: 02-12-2026

Cada indicador de la pauta ([EFT_BCY0010_Estudiante.pdf](../../EFT_BCY0010_Estudiante.pdf)) con su peso, lo que pide el nivel de 100 % y dónde está la evidencia en el proyecto. La validación final de cada indicador, con nivel esperado y brecha, va en `validacion-rubrica.md`, cuando estén los tres lotes.

## Cómo se pondera

- La EFT vale el 40 % de la asignatura: **encargo 20 % (grupal)** y **defensa 80 % (individual)**.
- La pauta divide los indicadores en dos dimensiones:
  - **Presentación (80 %):** IE5, IE6, IE7, IE8, IE9 e IE10.
  - **Encargo (20 %):** IE1, IE2, IE3, IE4 e IE11.
- Cada indicador se califica con 100, 80, 60, 30 o 0 % de logro.
- **IE7 (contrato, 30 %) está en la dimensión de Presentación.** El contrato tiene que verse funcionando en la defensa, en Sepolia o en Remix, no solo descrito en el informe.

Estado: ✅ listo · 🟡 en curso · ⏳ pendiente de otro lote.

## Dimensión Presentación (80 %)

| IE | Peso | Para el 100 % | Evidencia | Estado |
|----|-----:|---------------|-----------|:------:|
| **IE7** Contrato inteligente | 30 % | Contrato funcional, con lógica correcta y sintaxis limpia, que automatiza el proceso | [contracts/WineChain.sol](../../../contracts/WineChain.sol) · 169 pruebas con el 100 % de cobertura ([tests/contracts](../../../tests/contracts/WineChain.test.js)) · tabla de gas y diagramas en [contrato-winechain.md](../../architecture/contrato-winechain.md) · demo en Remix VM ([despliegue-remix.md](../../development/despliegue-remix.md), pasos 3 y 4) | 🟡 falta el despliegue en Sepolia (#2) |
| **IE10** Caso de uso | 15 % | Justifica la solución en el sector y muestra cómo mejora la trazabilidad y la confianza | Reglas de término del contrato: `responsableFalla` responde quién tenía el lote cuando se rompió la cadena de frío, la disputa de los USD 2,5 M. Portada (#4) y demo en `/dapp` (#3) | ⏳ #3 y #4 |
| **IE5** Wallets, llaves y transacciones | 10 % | Configura el entorno, usa wallets y gestiona llaves para transacciones seguras sin errores | 6 wallets de prueba en MetaMask, una por rol ([despliegue-remix.md](../../development/despliegue-remix.md), paso 5) · llaves y firmas en [contrato-winechain.md](../../architecture/contrato-winechain.md) § 3 · `msg.sender` y `rolDe` en el contrato · conexión de wallet en `/dapp` (#3) | 🟡 despliegue (#2) y DApp (#3) |
| **IE6** Arquitectura DApp y tokens | 10 % | Arquitectura de la DApp que integra tokens o DAO de forma coherente con el caso | El lote como NFT ERC-721 que viaja con la custodia (`recibirCustodia`, `_update`) · el consorcio (`consorcio`), con multisig o DAO como evolución (riesgos residuales) · `arquitectura-dapp.md` y ADR 0004 (#3) | ⏳ #3 |
| **IE8** Riesgos de tokens y NFT | 10 % | Riesgos y oportunidades del modelo de tokens o NFT, con su sostenibilidad | NFT no transferible fuera de la cadena · Merkle en vez de un NFT por botella (gas, en § 5 de [contrato-winechain.md](../../architecture/contrato-winechain.md)) · ADR 0004 y banco EA3 (#3) | ⏳ #3 |
| **IE9** Oráculos | 5 % | Integra o justifica los oráculos para conectar la solución con datos externos | Rol `Oraculo` y `registrarTemperatura` en el contrato · riesgo del oráculo de confianza · formulario del oráculo en `/dapp` y ADR 0006 (#3) | ⏳ #3 |

## Dimensión Encargo (20 %)

| IE | Peso | Para el 100 % | Evidencia | Estado |
|----|-----:|---------------|-----------|:------:|
| **IE1** Confianza y doble gasto | 4 % | Explica cómo el proyecto aborda la confianza digital y el doble gasto | `marcarVendida`: una botella se vende una vez y la clonada revierte · el acuerdo exige las cuatro firmas · sección `#problema` de la portada y banco EA1 (#4) | ⏳ #4 |
| **IE2** Criptografía | 4 % | Explica el uso de hash, firmas y criptografía asimétrica en la seguridad de la propuesta | SHA-256 del certificado (`hashCertificado` en `lote(id)`) · keccak256 en el árbol de Merkle · firmas ECDSA de cada transacción · módulos `certificado` y `merkle` (#3) · sección `#seguridad` (#4) | ⏳ #3 y #4 |
| **IE3** P2P y sistemas distribuidos | 4 % | Justifica la arquitectura P2P o distribuida y su importancia para la descentralización | [ADR 0002](../../architecture/decisions/0002-sepolia-para-la-demo-y-besu-en-produccion.md): Sepolia para la demo y Besu permisionado entre los miembros del consorcio · sección `#recorrido` (#4) | ⏳ #4 |
| **IE4** Bloques, Merkle y UTXO | 4 % | Describe con precisión cómo la estructura de bloques (UTXO y Merkle) asegura la inmutabilidad | `raizBotellas` y `MerkleProof.verifyCalldata` · cada serial se gasta una vez, como una salida UTXO · módulo `merkle` (#3) | 🟡 #3 |
| **IE11** Normativa | 4 % | Defiende los aspectos éticos y legales e identifica desafíos de adopción reales | El contrato no guarda datos personales: solo direcciones seudónimas y datos del lote · sección `#seguridad` y ADR 0007 (#4) | ⏳ #4 |

## La aplicación funcional

La pauta pide que la app incluya participantes, términos y condiciones, funciones, estado y firma digital para iniciar.

| Ítem | En el contrato | En la app |
|------|----------------|-----------|
| Participantes | `registrarParticipante`, `rolDe` y `cadena` de cada lote | `/dapp` (#3) |
| Términos y condiciones | Parámetros de `crearLote`, `TEMP_MIN`, `TEMP_MAX`, `duracionFirmas`, `duracionEntrega` y `precio` | `/dapp` (#3) |
| Funciones | `firmar`, `entregarCustodia`, `recibirCustodia`, `registrarTemperatura`, `reclamarTimeout`, `marcarVendida` y `retirar` | `/dapp` (#3) |
| Estado | `lote(id)`, `enum Estado` y los eventos | `/dapp` (#3) |
| Firma digital para iniciar | `firmar`: con la cuarta firma se emite `AcuerdoIniciado` | MetaMask en `/dapp` (#3) |

## Informe y defensa

| Parte | Responsable | Material de apoyo |
|-------|-------------|-------------------|
| 1.1 Resumen, 1.2 Introducción, 1.5 Conclusión, 1.6 Bibliografía y 1.7 Declaración | Benjamín (#4) | Esqueleto del informe (#4) |
| 1.3 Ruta de decisiones y 1.4.A Análisis de tecnologías | Harol (#3) | ADR 0002 a 0007 |
| 1.4.B Implementación | Diego (#2) | [contrato-winechain.md](../../architecture/contrato-winechain.md) §§ 1 y 2 · [ADR 0003](../../architecture/decisions/0003-hardhat-para-pruebas-y-remix-para-desplegar.md) y [ADR 0005](../../architecture/decisions/0005-pagos-push-con-respaldo-pull.md) · capturas de [despliegue-remix.md](../../development/despliegue-remix.md) § 6 |
| 1.4.C Evaluación | Diego (#2) | [contrato-winechain.md](../../architecture/contrato-winechain.md) §§ 3, 4 y 5: seguridad, pruebas, cobertura y gas |
| 2.1 Resultados | Todos | Demo de los tres casos ([despliegue-remix.md](../../development/despliegue-remix.md) § 5.5) |
| 2.2 Decisiones técnicas: ruta crítica, pila de trabajo y código | Diego (Approach) | Código para mostrar: `firmar` (firma y depósito), `_pagar` (push y pull) y `marcarVendida` (Merkle y doble venta) |
| 2.3 Ventajas de blockchain | Harol (Benefits) | Demo en `/dapp` (#3) |
| 2.4 Marco normativo: datos personales e infraestructura crítica | Benjamín (Need) | Sección `#seguridad` y ADR 0007 (#4) |

El informe lo redacta el equipo: la pauta lo da por válido solo si es al menos 80 % humano. Este material sirve para ordenar y comprobar, no para copiar.
