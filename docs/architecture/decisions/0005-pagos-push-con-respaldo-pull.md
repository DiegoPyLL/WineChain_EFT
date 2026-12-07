---
type: adr
number: 0005
title: "Pagos push con respaldo pull"
status: aceptada
project: WineChain
author: Diego Peña y Lillo
created: 2026-12-02
supersedes:
superseded_by:
tags:
  - adr
---
# 0005 — Pagos push con respaldo pull

> Estados posibles: propuesta · aceptada · reemplazada

## Contexto

El distribuidor deposita el precio al firmar y el contrato lo guarda en garantía. Al terminar el lote, el contrato le paga al que corresponde:

- A la viña, si el lote se entregó, o si el distribuidor no recibió un lote que le ofrecieron.
- De vuelta al distribuidor, si hubo falla térmica, otra demora o cancelación.

El destinatario puede ser un contrato, como la multisig de una empresa, que rechace el ETH o gaste todo el gas que recibe. Si el pago falla y la transacción revierte, el lote queda atascado: el distribuidor no puede recibir la custodia y el oráculo no puede registrar la falla. Eso es un ataque de denegación de servicio.

La rúbrica valora además que el pago sea automático (IE7).

## Decisión

Pagamos con **push y respaldo pull**:

- `_pagar` envía el monto con `call` y un máximo de 50.000 de gas.
- Si el envío falla, el monto queda en `pendientes[destinatario]`, se emite `PagoPendiente` y el lote igual cambia de estado.
- El destinatario lo cobra después con `retirar()`.
- Todas las funciones siguen el orden comprobar, actualizar y transferir, y las cuatro que envían ETH llevan además `nonReentrant`.

## Alternativas descartadas

| Alternativa | Por qué se descartó |
| --- | --- |
| Push con `transfer` (2.300 de gas) | Falla con muchas wallets de contrato y, al fallar, revierte toda la transacción: el lote queda bloqueado |
| Push con `call` sin límite y `require(ok)` | Un destinatario que rechaza el ETH bloquea la entrega o la falla, y uno que consume el gas encarece la transacción de otro |
| Solo pull: cada parte llama `retirar()` | Seguro, pero obliga a una transacción más y el pago deja de ser automático, que es lo que muestra la demo |
| Pagar en una stablecoin ERC-20 | Es lo que usaría el caso real para evitar la volatilidad, pero suma un contrato de token y aprobaciones, fuera del alcance de la evaluación |

## Consecuencias

**A favor:**

- En el caso normal el pago llega solo, en la misma transacción que entrega o reembolsa.
- Ningún destinatario puede bloquear un lote.
- La reentrada está bloqueada, y hay pruebas con un contrato que lo intenta.
- Nadie puede forzar un pago a `pendientes` enviando poco gas. Por la regla 63/64 de EIP-150, si al pago le falta gas, al contrato le queda menos de 1/64, que no alcanza para guardar el monto, y toda la transacción revierte.

**En contra:**

- Una wallet de contrato que necesite más de 50.000 de gas para recibir debe cobrar con `retirar()`.
- Más código y más estado: `pendientes`, `retirar` y dos eventos.

**Coste de revertir:** medio. Cambiar el modelo de pagos cambia la interfaz del contrato: hay que desplegar de nuevo y ajustar la DApp.
