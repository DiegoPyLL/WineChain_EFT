---
type: adr
number: 0003
title: "Hardhat para las pruebas y Remix para desplegar"
status: aceptada
project: WineChain
author: Diego Peña y Lillo
created: 2026-12-02
supersedes:
superseded_by:
tags:
  - adr
---
# 0003 — Hardhat para las pruebas y Remix para desplegar

> Estados posibles: propuesta · aceptada · reemplazada

## Contexto

El proyecto exige pruebas unitarias con el 100 % de cobertura, deterministas, que corran igual en Windows, macOS y Linux con `pnpm test`. Remix no automatiza pruebas ni mide cobertura.

El despliegue en Sepolia, en cambio, necesita la llave privada de quien despliega. El proyecto prohíbe que un secreto llegue al repositorio, a un log o a un archivo de entorno que pueda filtrarse.

En la EP2 (Cachipún) el equipo ya desplegó con Remix y MetaMask, y ese flujo es el que se evalúa en IE5 (wallets y llaves).

## Decisión

Usamos **Hardhat 3** solo para compilar y probar:

- Mocha, Chai y ethers.
- Cobertura con `hardhat test --coverage`, con el mínimo exigido por `scripts/exigir-cobertura.mjs`. La prueba del límite de EIP-170 corre aparte, sin la instrumentación de la cobertura, que agranda el bytecode.
- Gas con `hardhat test --gas-stats`.

Usamos **Remix con MetaMask** para desplegar y operar en Sepolia, siguiendo [despliegue-remix.md](../../development/despliegue-remix.md).

Los dos compilan con los ajustes por defecto de Remix: Solidity 0.8.28, EVM `cancun` y sin optimizador. Así el contrato pesa 22.393 bytes, bajo el límite de 24.576 de EIP-170, y en Remix no hay que marcar nada. Para caber sin optimizador, el contrato usa errores personalizados en vez de textos en los `require`.

## Alternativas descartadas

| Alternativa | Por qué se descartó |
| --- | --- |
| Solo Remix, como en Cachipún | Sin pruebas automáticas, sin cobertura y sin reporte de gas: no cumple la regla de pruebas del proyecto |
| Desplegar desde Hardhat con la llave en `.env` | Pone una llave privada en un archivo del equipo de desarrollo. Con Remix, la llave nunca sale de MetaMask |
| Toolbox completo de Hardhat (`hardhat-toolbox-mocha-ethers`) | Trae Ignition, verify, keystore y typechain, que no usamos: más dependencias sin beneficio. Se instalaron solo los cuatro plugins necesarios |
| Foundry | Pruebas en Solidity y muy rápido, pero suma una cadena de herramientas fuera de Node, más difícil de instalar en Windows, y el resto del proyecto ya prueba en JavaScript |
| Truffle y Ganache | Descontinuados desde 2023 |
| Optimizador con 200 runs | Baja el despliegue de 4,96 a 2,90 millones de gas y cada función a lo más un 2 %, pero obliga a marcar un ajuste en Remix y en la verificación de Etherscan. Si se olvida, el contrato no cabe o el código no se verifica. Sin él, los ajustes son los que trae Remix |

## Consecuencias

**A favor:**

- 169 pruebas del contrato, deterministas, con el 100 % de líneas y sentencias, en el mismo `pnpm test` que el sitio.
- El reporte de gas por función, con los mismos ajustes que Remix, así que el gas medido es el que se ve al desplegar.
- Nada que configurar en Remix: el compilador por defecto produce el mismo bytecode que las pruebas.
- Ninguna llave privada en el repositorio ni en el entorno.

**En contra:**

- Dos herramientas, y sus ajustes del compilador deben coincidir. Son los de Remix por defecto, con la versión 0.8.28 elegida a mano.
- `pnpm test` corre las pruebas del contrato dos veces: con cobertura todas menos la del tamaño, y sin cobertura solo esa.
- Hardhat 3 mide líneas y sentencias, pero no ramas. Se compensa escribiendo el cuerpo de cada `if` en su propia línea, para que una rama sin probar deje una línea sin cubrir, y probando cada `require` en sus dos sentidos.
- Remix descarga la última versión 5.x de OpenZeppelin y las pruebas usan la 5.6.1, así que el gas puede variar unas decenas.

**Coste de revertir:** bajo. Las pruebas usan ethers y Chai, que también funcionan con otras herramientas, y el contrato no depende de Hardhat.

## Nota del 09-12-2026: el despliegue en Sepolia

El contrato registrado en Sepolia ([despliegue-remix.md](../../development/despliegue-remix.md#despliegue-registrado)) se compiló en Remix con el optimizador activado (200 runs), no con los ajustes por defecto: pesa 12.820 bytes y no 22.393. Es el riesgo que anticipaba la tabla de alternativas, al revés. Se comprobó compilando el repositorio con esos ajustes (`hardhat build --build-profile production`): el código es idéntico, salvo los valores inmutables y los metadatos.

La decisión sigue en pie para las pruebas y el reporte de gas. La consecuencia es práctica: para verificar ese despliegue en Etherscan o cargarlo con **At Address**, hay que compilar con el optimizador y 200 runs.
