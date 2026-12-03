---
type: adr
number: 0002
title: "Sepolia para la demo y Besu permisionado en producción"
status: aceptada
project: WineChain
author: Diego Peña y Lillo
created: 2026-12-02
supersedes:
superseded_by:
tags:
  - adr
---
# 0002 — Sepolia para la demo y Besu permisionado en producción

> Estados posibles: propuesta · aceptada · reemplazada

## Contexto

La EFT pide una DApp funcional con el contrato desplegado, y la nota la pone un docente que debe poder abrir la app y ver las transacciones sin instalar nada. El caso, en cambio, es un consorcio de empresas (viña, transportista, aduana y distribuidores) que comparte datos comerciales y necesita una sola versión de los hechos entre partes que no se confían del todo.

Restricciones:

- El curso trabaja con Solidity, Remix y MetaMask sobre Ethereum.
- La demo no puede costar dinero real.
- La evidencia debe ser pública y verificable: transacciones, eventos y código.

## Decisión

Desplegamos el contrato en **Sepolia**, la red de prueba pública de Ethereum, para la demo y la entrega. Para producción propusimos una red **Hyperledger Besu permisionada** entre los miembros del consorcio, con consenso QBFT, que ejecuta el mismo contrato sin cambios porque es compatible con la EVM.

## Alternativas descartadas

| Alternativa | Por qué se descartó |
| --- | --- |
| Base de datos central de la viña o del distribuidor | Es justamente el problema del caso: una parte controla el registro y las demás deben creerle. No resuelve la disputa por los USD 2,5 M |
| Ethereum mainnet | Cada lote costaría dinero real y los datos comerciales quedarían públicos para siempre |
| Hyperledger Fabric | Permisionada y con canales privados, pero sin EVM: el contrato tendría que reescribirse en Go o Java, fuera de lo que enseña el curso, y no hay una red pública para la demo |
| Polygon PoS (testnet Amoy) | Compatible con la EVM y más barata, pero suma otra red, otro faucet y otro explorador sin ganar nada para la demo; en producción tiene el mismo problema de datos públicos que mainnet |
| Besu permisionado ya en la demo | Exige levantar y mantener nodos propios, y el docente no podría ver las transacciones en un explorador público |

## Consecuencias

**A favor:**

- El mismo código Solidity sirve en la demo y en producción.
- Etherscan da evidencia pública de cada firma, lectura, custodia y pago, con el código verificado.
- MetaMask y Remix funcionan sin configuración extra.

**En contra:**

- En Sepolia todo es público, incluidos los términos de cada lote. En la demo se usan datos de ejemplo.
- El consenso de Sepolia lo hacen validadores ajenos al consorcio, y el ETH de prueba depende de faucets.
- La red de producción queda como propuesta: no se despliega ni se mide en esta evaluación.

**Coste de revertir:** bajo. Cualquier red compatible con la EVM acepta el mismo contrato; cambiar de red es desplegar de nuevo y actualizar la dirección en la DApp.
