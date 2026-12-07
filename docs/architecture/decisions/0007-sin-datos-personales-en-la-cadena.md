---
type: adr
number: 0007
title: "Ningún dato personal en la cadena: solo hashes y direcciones"
status: aceptada
project: WineChain
author: Benjamín Mora
created: 2026-12-06
supersedes:
superseded_by:
tags:
  - adr
---
# 0007 — Ningún dato personal en la cadena: solo hashes y direcciones

> Estados posibles: propuesta · aceptada · reemplazada

## Contexto

Todo lo que se escribe en una blockchain es público y permanente: no se puede borrar ni corregir. En Sepolia lo puede leer cualquiera, y en una red permisionada lo leen todos los miembros del consorcio.

La **Ley 21.719** de protección de datos personales, publicada el 13 de diciembre de 2024, reemplaza casi por completo la Ley 19.628. Le da a cada titular los derechos de acceso, rectificación, supresión y oposición, y crea la Agencia de Protección de Datos Personales. La **Ley 21.855**, publicada el 23 de noviembre de 2026, postergó su entrada en vigencia del 1 de diciembre de 2026 al **15 de octubre de 2027**, sin cambiar sus obligaciones.

Un registro inmutable choca con los derechos de rectificación y supresión: si un dato personal entra en la cadena, no hay forma de cumplirlos.

El acuerdo, en cambio, no necesita saber quién es cada persona: necesita saber qué empresa firmó, qué lote es y qué temperatura tuvo.

## Decisión

El contrato **no guarda datos personales**. Guarda solo:

- **Direcciones** de las wallets de cada empresa participante, que son seudónimas.
- **Hashes**: el SHA-256 del certificado de origen y la raíz de Merkle de los seriales.
- **Datos del lote**: código, cepa, cantidad de botellas, fecha de embotellado, precio, temperaturas y estado.

Quién está detrás de cada wallet (razón social, representante, contacto) y el documento completo del certificado quedan **fuera de la cadena**, en manos de cada empresa. La DApp no pide ni envía nombres, RUT, correos ni teléfonos.

## Alternativas descartadas

| Alternativa | Por qué se descartó |
| --- | --- |
| Guardar el nombre y RUT de cada participante en el contrato | Datos personales permanentes y públicos: imposible rectificarlos o suprimirlos |
| Guardar el certificado completo en la cadena | Puede incluir nombres y firmas manuscritas, y cuesta mucho gas. Basta su hash para probar que no cambió |
| Cifrar los datos personales y guardarlos en la cadena | El cifrado de hoy puede romperse mañana y el dato sigue ahí para siempre. Sigue siendo un dato personal |
| Guardar los datos en IPFS y su enlace en la cadena | IPFS tampoco garantiza el borrado: cualquier nodo puede conservar una copia |

## Consecuencias

**A favor:**

- El contrato cumple la Ley 21.719 por diseño: no hay datos personales que rectificar ni suprimir.
- El certificado se verifica igual: quien tiene el documento calcula su hash y lo compara.
- Menos gas por lote.

**En contra:**

- Una dirección puede volverse un dato personal si alguien la vincula con una persona natural (por ejemplo, un transportista independiente). Las wallets del consorcio deben ser de empresas, no de personas.
- Para saber qué empresa está detrás de una wallet hay que consultar el registro del consorcio, fuera de la cadena.

**Coste de revertir:** alto. Cualquier dato personal que llegue a la cadena queda ahí para siempre.
