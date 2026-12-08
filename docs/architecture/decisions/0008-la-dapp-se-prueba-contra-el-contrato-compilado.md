---
type: adr
number: 0008
title: "La DApp se prueba contra el contrato compilado"
status: aceptada
project: WineChain
author: Diego Peña y Lillo
created: 2026-12-08
supersedes:
superseded_by:
tags:
  - adr
---
# 0008 — La DApp se prueba contra el contrato compilado

> Estados posibles: propuesta · aceptada · reemplazada

## Contexto

La DApp y el contrato se escribieron en lotes distintos. Las pruebas de la DApp usaban dobles del contrato ([ADR 0006](0006-pruebas-sin-red-y-mock-eip1193.md)), y esos dobles respondían a un contrato que no existía. Funciones como `firmarLote`, `comprarLote` o `consultarLote`, los estados y la unidad de la temperatura no eran los de `contracts/WineChain.sol`. Las pruebas pasaban con el 100 % de cobertura y, aun así, ninguna transacción de la DApp habría funcionado en Sepolia.

Un doble prueba que la DApp hace lo que se espera del doble, no lo que acepta el contrato.

## Decisión

La DApp se verificó en Hardhat contra el contrato compilado, en `tests/contracts/dapp.test.js`. Esa prueba:

- comprueba que cada función, evento y error del ABI de `src/dapp/contrato.js` exista igual, en su forma mínima, en el contrato compilado;
- recorre el acuerdo completo con ese ABI y con los módulos de la DApp: los campos que escribe la persona (`lib/campos.js`), el hash del certificado (`certificado.js`), la raíz y las pruebas de Merkle (`merkle.js`), el historial (`cadena.js`) y la traducción de los rechazos (`vista.js`).

Los dobles de ADR 0006 siguen sirviendo para la interfaz, la wallet y los errores de red.

## Alternativas descartadas

| Alternativa | Por qué se descartó |
| --- | --- |
| Importar el ABI completo desde `artifacts/` en el sitio | El build dependería de compilar el contrato, y el bundle llevaría todo el ABI de ERC-721, que la DApp no usa |
| Solo revisar a mano el ABI | Es justo lo que falló: nadie lo notó hasta la auditoría |
| Probar la DApp en Sepolia | Depende de la red, de un faucet y de llaves; no cabe en `pnpm test` ([ADR 0006](0006-pruebas-sin-red-y-mock-eip1193.md)) |

## Consecuencias

**A favor:** si el contrato cambia una firma, un evento o un error y la DApp no, `pnpm test` falla antes de la demo. Los valores de la demo de Remix (hash del certificado y raíz de Merkle) quedan comprobados contra los que arma la DApp.

**En contra:** `src/dapp/contrato.js` repite a mano una parte del ABI. Es el precio de un bundle chico, y la prueba lo mantiene honesto.

**Coste de revertir:** bajo. Es un archivo de pruebas.
