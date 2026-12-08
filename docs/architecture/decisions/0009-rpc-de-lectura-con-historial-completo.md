---
type: adr
number: 0009
title: "RPC de lectura con historial completo"
status: aceptada
project: WineChain
author: Diego Peña y Lillo
created: 2026-12-08
supersedes: 0004 (punto 3)
superseded_by:
tags:
  - adr
---
# 0009 — RPC de lectura con historial completo

> Estados posibles: propuesta · aceptada · reemplazada

## Contexto

Sin wallet, la DApp lee Sepolia por un RPC público. El [ADR 0004](0004-dapp-en-sitio-estatico-y-webmcp.md) eligió `ethereum-sepolia-rpc.publicnode.com`.

El historial de un lote sale de sus eventos (`eth_getLogs`), desde el bloque en que se desplegó el contrato. Al probarlo el 08-12-2026, publicnode respondió `pruned history unavailable` para bloques de hace más de unos 15.000 (≈ 2 días), y limita cada consulta a 50.000 bloques. Si el contrato se despliega días antes de la defensa, el historial no se podría leer.

Otros públicos probados ese día: dRPC y 1RPC limitan `eth_getLogs` a 100 y 50 bloques; Blast API cerró; rpc.sepolia.org no responde. El gateway público de Tenderly devolvió eventos de hace 300.000 bloques, con rangos de 40.000 bloques y CORS abierto.

## Decisión

La DApp lee Sepolia por `https://gateway.tenderly.co/public/sepolia`. La dirección vive en `src/dapp/redes.js`, y la política de seguridad (`src/lib/seguridad.js`) la autoriza en `connect-src` desde ahí, para que no se separen.

Con la wallet conectada, todo se lee por el nodo de la wallet: así lo que se acaba de firmar ya se ve. Si el historial no se puede leer, la ficha del lote se muestra igual (sale del estado del contrato, no de los eventos) y remite a Etherscan.

## Alternativas descartadas

| Alternativa | Por qué se descartó |
| --- | --- |
| Seguir con publicnode | Pierde el historial a los dos días |
| Infura o Alchemy con una API key | La llave quedaría en el JavaScript público del sitio |
| La API de Etherscan | También pide una llave, y no es un nodo: habría que escribir otro cliente |
| Leer los eventos por tramos | No sirve contra un nodo que ya borró el historial |

## Consecuencias

**A favor:** el historial completo se lee en modo espectador, sin importar cuándo se desplegó el contrato.

**En contra:** el modo espectador depende de un servicio gratuito de terceros, con límites de uso que no controlamos. Si falla, la ficha sigue funcionando y el historial está en Etherscan.

**Coste de revertir:** bajo. Es una dirección en `redes.js`.
