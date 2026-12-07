# Banco de preguntas EA1

> Actualizado: 06-12-2026

Preguntas probables de la defensa sobre la EA1: confianza digital y doble gasto (IL1.1, IE1), criptografía (IL1.2, IE2), sistemas distribuidos y P2P (IL1.3, IE3) y bloques, UTXO y Merkle (IL1.4, IE4). Cada respuesta tiene los puntos clave y cómo se aplican en WineChain.

La defensa es individual: cada integrante debe poder responder todas. Las respuestas se dicen con palabras propias; esto es una guía para estudiar, no un guion.

Las preguntas marcadas con ⚠ tocan un error o una contradicción de la EP1 que el docente puede recordar.

---

## Confianza digital y doble gasto (IL1.1 · IE1)

### 1. ¿Qué problema resolvió Bitcoin y qué tiene que ver con WineChain?

- Antes de 2008, cualquier intercambio de valor digital necesitaba un intermediario de confianza (un banco) que llevara el registro. Si el intermediario falla o miente, no hay a quién recurrir.
- Nakamoto propuso un registro que mantiene una red de pares, ordenado por consenso y enlazado con hashes, para que desconocidos se pongan de acuerdo sin intermediario.
- **En WineChain:** la viña, la naviera, la aduana y el distribuidor no se fían entre sí y cada uno tenía su versión. Ninguno acepta que otro sea el árbitro. La solución no es un intermediario mejor, sino un registro que ninguno controla solo.

### 2. ¿Qué es el doble gasto?

- Un archivo digital se copia gratis. Sin control, el mismo token se podría gastar dos veces enviando dos transacciones que lo usan.
- Blockchain lo evita porque toda la red acepta un solo orden de las transacciones: la segunda que intenta gastar lo mismo es rechazada.
- **En WineChain:** el equivalente es la botella clonada. Una etiqueta copiada es una «segunda vez» del mismo serial. `marcarVendida` marca cada serial como vendido; la segunda venta revierte con `BotellaYaVendida`.

### 3. ¿Por qué no basta una base de datos central?

- Quien la administra es juez y parte: puede cambiar un registro sin dejar rastro, y las demás partes tienen que creerle.
- Si esa parte no coopera (por ejemplo, en un juicio), las demás pierden el acceso a la evidencia.
- **En WineChain:** si la base fuera de la naviera, la viña nunca aceptaría su reporte de temperatura en la disputa de los USD 2,5 M.

### 4. ¿Qué significa que la confianza pasa «de las instituciones a la matemática»?

- No hace falta creerle a una persona o empresa: cualquiera puede comprobar las firmas, los hashes y las reglas del contrato.
- El código del contrato es público y verificado en Etherscan; sus reglas se aplican igual para todos.
- Límite honesto: hay que confiar en el oráculo que lleva la temperatura a la cadena (ver EA3).

---

## Criptografía (IL1.2 · IE2)

### 5. ¿Qué diferencia hay entre criptografía simétrica y asimétrica?

- **Simétrica:** una sola llave para cifrar y descifrar (AES). Es rápida, pero las dos partes deben compartir la llave antes.
- **Asimétrica:** un par de llaves relacionadas: la privada, secreta, y la pública, que se comparte (RSA, curvas elípticas). Sirve para firmar y para cifrar sin compartir un secreto antes.
- **En WineChain:** se usa asimétrica para firmar (cada wallet). No se cifra nada en la cadena: todo es público por diseño, y por eso no se guardan datos personales.

### 6. ¿Qué es una función hash y qué propiedades tiene?

- Toma una entrada de cualquier tamaño y devuelve una salida de tamaño fijo (SHA-256: 256 bits, 64 caracteres hexadecimales).
- **Determinista:** la misma entrada da siempre la misma salida.
- **Efecto avalancha:** un cambio mínimo cambia la salida por completo.
- **Unidireccional:** no se puede recuperar la entrada desde el hash.
- **Resistente a colisiones:** no se conocen dos entradas con el mismo hash.
- **En WineChain:** el SHA-256 del certificado de origen queda en el lote. La DApp calcula el hash del documento recibido y lo compara. En la EP1 el hash de «Lote: 100 Cabernet 2023» era `653b7e55…fc525e`, y lo comprobamos.

### 7. ⚠ ¿Cómo funciona una firma digital? ¿Se «cifra con la llave privada»?

- En la EP1 la explicamos como «cifrar el hash con la llave privada y descifrarlo con la pública». **Eso solo describe a RSA, y simplificado.**
- Ethereum usa **ECDSA sobre secp256k1**: no se cifra nada. Con la llave privada y el hash del mensaje se calcula una firma (los valores *r* y *s*). Cualquiera con la llave pública puede **verificar** que la firma corresponde a ese mensaje.
- La firma prueba **autenticidad** (la hizo el dueño de la llave), **integridad** (el mensaje no cambió) y **no repudio** (no puede negar que firmó).
- **En WineChain:** cada transacción va firmada por MetaMask. El contrato obtiene la dirección de quien firmó con `msg.sender` y solo deja actuar a quien ocupa ese puesto en la cadena del lote.

### 8. ¿Qué diferencia hay entre llave privada, llave pública y dirección?

- La llave privada es un número secreto de 256 bits. La pública se calcula desde la privada con la curva elíptica, y no al revés.
- La dirección de Ethereum son los últimos 20 bytes del keccak256 de la llave pública.
- **En WineChain:** el rol de cada empresa va unido a su dirección; no hay usuario ni contraseña.

### 9. ¿Por qué el contrato usa keccak256 si el certificado usa SHA-256?

- keccak256 es el hash nativo de Ethereum: barato dentro de la EVM. Se usa en el árbol de Merkle de las botellas y en las direcciones.
- SHA-256 es el estándar más común fuera de la cadena (lo calcula cualquier herramienta), así que sirve para que un comprador o una aduana verifique el certificado sin nada especial.
- Los dos cumplen las mismas propiedades; se elige el que conviene a quien verifica.

---

## Sistemas distribuidos y P2P (IL1.3 · IE3)

### 10. ¿Qué diferencia hay entre una red cliente-servidor y una P2P?

- **Cliente-servidor:** un servidor central guarda los datos y los clientes le piden. Si el servidor cae o miente, todos dependen de él.
- **P2P:** cada nodo es par de los demás, guarda una copia y valida. No hay un punto único de falla ni de control.
- **En WineChain:** la viña, el transportista, la aduana y el distribuidor son pares. En producción, cada uno opera un nodo de la red Besu del consorcio.

### 11. ¿Qué dice el teorema CAP y qué eligieron?

- Un sistema distribuido no puede garantizar a la vez **consistencia** (todos ven el mismo dato), **disponibilidad** (siempre responde) y **tolerancia a particiones** (sigue funcionando si se corta la red). Cuando hay una partición, debe elegir entre C y A.
- Entre Chile y Asia la red se va a partir, así que P es obligatoria.
- **Elegimos CP:** un registro de temperatura que muestre valores distintos según el nodo no sirve como prueba. Aceptamos unos segundos de espera para confirmar.
- El consenso QBFT de Besu es coherente con esa elección: un bloque es final cuando lo acepta más de dos tercios de los validadores, y no se revierte.

### 12. ⚠ En la EP1 propusieron Hyperledger Fabric. ¿Por qué ahora Besu?

- Mantuvimos lo esencial: red **permisionada** en producción, consenso BFT y la elección CP.
- Cambiamos Fabric por Besu porque Fabric no ejecuta la EVM: el contrato tendría que escribirse en Go o Java, fuera de lo que enseña el curso, y no habría una red pública para la demo.
- Besu ejecuta el mismo contrato que probamos en Sepolia ([ADR 0002](../../architecture/decisions/0002-sepolia-para-la-demo-y-besu-en-produccion.md)).

### 13. ¿Red pública o permisionada?

- **Pública** (Ethereum, Sepolia): cualquiera participa y lee. Máxima transparencia, pero los datos comerciales quedan expuestos y cada transacción cuesta.
- **Permisionada** (Besu del consorcio): solo miembros identificados escriben y validan. Privacidad comercial, costos predecibles y cumplimiento aduanero.
- **En WineChain:** Sepolia para la demo, porque el docente puede verlo todo en Etherscan sin instalar nada; Besu en producción.

---

## Bloques, UTXO y Merkle (IL1.4 · IE4)

### 14. ¿Qué tiene un bloque y por qué no se puede alterar uno antiguo?

- **Cabecera:** el hash del bloque anterior, la marca de tiempo, la raíz de Merkle de las transacciones y, en prueba de trabajo, el *nonce*.
- **Cuerpo:** las transacciones.
- Si se cambia una transacción antigua, cambia la raíz de Merkle, cambia el hash de ese bloque y deja de coincidir con el «hash anterior» del siguiente: toda la cadena posterior queda rota y la red la rechaza.
- ⚠ En la EP1 pusimos el *nonce* en la cabecera de una red BFT. En QBFT no hay minería y el *nonce* de la prueba de trabajo no se usa; lo que da la finalidad son las firmas de los validadores.

### 15. ⚠ ¿Qué es el modelo UTXO? ¿Ethereum lo usa?

- **UTXO** (Bitcoin): no hay saldos, hay salidas no gastadas. Una transacción consume salidas completas y crea otras nuevas; una salida gastada no se puede volver a usar.
- **Ethereum usa el modelo de cuentas:** cada dirección tiene un saldo y un estado que las transacciones modifican.
- **En WineChain:** el contrato corre sobre cuentas, pero **cada botella se comporta como una UTXO**: su serial se «gasta» una vez en `marcarVendida` y queda marcado. El diagrama UTXO del pitch de la EP1 es una analogía, no la implementación.

### 16. ¿Qué es un árbol de Merkle?

- Se calcula el hash de cada dato (las hojas), se combinan de a pares y se vuelve a calcular el hash, hasta llegar a una sola **raíz**.
- Si cambia una hoja, cambia la raíz.
- **Prueba de inclusión:** para probar que un dato está en el árbol basta su hoja y un hash por nivel (unos 16 para 50.000 hojas), sin el árbol completo.
- **En WineChain:** la viña publica una sola raíz de 32 bytes con los 50.000 seriales (`raizBotellas`). El distribuidor vende cada botella con su prueba, y el contrato la verifica con `MerkleProof.verifyCalldata`.

### 17. ¿Por qué la hoja usa doble hash?

- Sin doble hash, alguien podría presentar un nodo interno del árbol como si fuera una hoja y «probar» un serial que no existe (ataque de segunda preimagen).
- La hoja es `keccak256(keccak256(abi.encode(serial)))`, como hace `StandardMerkleTree` de OpenZeppelin, así que nunca coincide con un nodo interno.

### 18. ¿Por qué no un NFT por botella?

- 50.000 acuñaciones por lote: unos 2.500 millones de gas, decenas de bloques llenos.
- Con Merkle, crear el lote cuesta lo mismo con 4 o con 50.000 botellas, y vender una cuesta unos 73.000 de gas.
- El lote sí es un NFT: es único y cambia de dueño con la custodia.
