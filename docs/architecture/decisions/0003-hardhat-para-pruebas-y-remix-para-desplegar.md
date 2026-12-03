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
- Cobertura con `hardhat test --coverage`, con el mínimo exigido por `scripts/exigir-cobertura.mjs`.
- Gas con `hardhat test --gas-stats`.

Usamos **Remix con MetaMask** para desplegar y operar en Sepolia, siguiendo [despliegue-remix.md](../../development/despliegue-remix.md).

Los dos compilan con los mismos ajustes: Solidity 0.8.28, EVM `cancun` y optimizador con 200 runs. Sin el optimizador el contrato pesa 28.918 bytes y supera el límite de 24.576 de EIP-170.

## Alternativas descartadas

| Alternativa | Por qué se descartó |
| --- | --- |
| Solo Remix, como en Cachipún | Sin pruebas automáticas, sin cobertura y sin reporte de gas: no cumple la regla de pruebas del proyecto |
| Desplegar desde Hardhat con la llave en `.env` | Pone una llave privada en un archivo del equipo de desarrollo. Con Remix, la llave nunca sale de MetaMask |
| Toolbox completo de Hardhat (`hardhat-toolbox-mocha-ethers`) | Trae Ignition, verify, keystore y typechain, que no usamos: más dependencias sin beneficio. Se instalaron solo los cuatro plugins necesarios |
| Foundry | Pruebas en Solidity y muy rápido, pero suma una cadena de herramientas fuera de Node, más difícil de instalar en Windows, y el resto del proyecto ya prueba en JavaScript |
| Truffle y Ganache | Descontinuados desde 2023 |

## Consecuencias

**A favor:**

- 168 pruebas del contrato, deterministas, con el 100 % de líneas y sentencias, en el mismo `pnpm test` que el sitio.
- El reporte de gas por función, con los mismos ajustes que Remix, así que el gas medido es el que se ve al desplegar.
- Ninguna llave privada en el repositorio ni en el entorno.

**En contra:**

- Dos herramientas, y sus ajustes del compilador deben coincidir. La guía de Remix dice cuáles marcar.
- Hardhat 3 mide líneas y sentencias, pero no ramas. Se compensa escribiendo el cuerpo de cada `if` en su propia línea, para que una rama sin probar deje una línea sin cubrir, y probando cada `require` en sus dos sentidos.
- Remix descarga la última versión 5.x de OpenZeppelin y las pruebas usan la 5.6.1, así que el gas puede variar unas decenas.

**Coste de revertir:** bajo. Las pruebas usan ethers y Chai, que también funcionan con otras herramientas, y el contrato no depende de Hardhat.
