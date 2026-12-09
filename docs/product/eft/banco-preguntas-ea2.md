# Banco de preguntas EA2

Preguntas probables de la defensa sobre la EA2: transacciones, consenso, wallets y llaves (IL2.1, IE5), DApps, tokens, DAO y auditoría (IL2.2, IE6) y contratos inteligentes (IL2.3, IE7). Cada respuesta tiene los puntos clave y cómo se aplican en WineChain.

La defensa es individual: cada integrante debe poder responder todas. Las respuestas se dicen con palabras propias; esto es una guía para estudiar, no un guion.

Detalle técnico del contrato: [contrato-winechain.md](../../architecture/contrato-winechain.md).

---

## Transacciones, consenso, wallets y llaves (IL2.1 · IE5)

### 1. ¿Qué pasa desde que alguien firma en MetaMask hasta que la transacción queda en la blockchain?

- MetaMask arma la transacción (destino, datos de la función, *value*, `nonce`, límite y precio del gas) y la **firma con la llave privada** (ECDSA sobre secp256k1). La llave nunca sale de la wallet.
- La transacción firmada va a un nodo, que la reparte por la red P2P y la deja en el *mempool*.
- Un validador la incluye en un bloque (en Ethereum, uno cada 12 s). Todos los nodos la ejecutan y llegan al mismo estado.
- El recibo dice si tuvo éxito y trae los eventos (*logs*). El bloque queda finalizado en unas dos épocas, ≈ 13 minutos.

**En WineChain:** cuando el transportista firma un lote, Etherscan muestra la transacción `firmar`, su wallet, el gas pagado y el evento `Firmado`.

### 2. ¿Qué es el gas y quién lo paga?

- El gas mide el trabajo de cómputo y almacenamiento de una transacción. Cuesta `gas usado × precio del gas`. Desde EIP-1559, ese precio es una tarifa base, que se quema, más una propina para el validador.
- Lo paga **quien envía la transacción**, no el contrato. Una transacción que revierte también cobra el gas consumido hasta el error.
- Las consultas (`view`) no gastan gas si se llaman desde fuera.

**En WineChain:** en Hardhat, desplegar cuesta 4.961.898 de gas y un lote completo 896.279 entre los cuatro participantes. Escribir en storage es lo más caro: por eso `crearLote` (≈ 371.000) cuesta más que una firma (≈ 42.000). En Sepolia, crear estado sale más caro todavía: el despliegue real gastó 20.373.416 de gas y `crearLote` 2.020.226, unas 5 a 7 veces lo que mide Hardhat. A 1,5 gwei, la propina que propone MetaMask, el despliegue costó 0,0306 ETH. Casi todo ese precio es la propina, porque la tarifa base rondaba los 100 wei ([contrato-winechain.md](../../architecture/contrato-winechain.md) § 5).

### 3. ¿Qué diferencia hay entre llave privada, llave pública y dirección?

- **Llave privada:** un número secreto de 256 bits. Con ella se firma; quien la tiene controla la cuenta.
- **Llave pública:** se deriva de la privada con la curva elíptica secp256k1. Derivarla es fácil; volver atrás es imposible en la práctica.
- **Dirección:** los últimos 20 bytes del `keccak256` de la llave pública. Es lo que se comparte.
- La **frase semilla** (12 o 24 palabras, BIP-39) genera todas las llaves de una wallet. Perderla es perder las cuentas.

**En WineChain:** cada rol tiene su propia wallet. El contrato guarda direcciones, nunca llaves.

### 4. ¿Cómo sabe el contrato quién está firmando, si no hay usuario ni contraseña?

- La red recupera la dirección del firmante desde la firma ECDSA. El contrato la recibe como `msg.sender` y no se puede falsificar sin la llave privada.
- Los permisos se deciden comparando `msg.sender` con lo que el contrato guarda.

**En WineChain:** `rolDe[msg.sender]` decide quién crea lotes o registra temperaturas, y la `cadena` del lote decide quién firma y quién recibe. El transportista no puede firmar por la aduana: necesitaría su llave privada.

### 5. ¿Qué pasa si roban la llave privada de la viña?

- El ladrón puede hacer todo lo que haga la viña: crear lotes y firmar. En blockchain no hay «recuperar contraseña».
- **Mitigación en el contrato:** el consorcio la da de baja con `registrarParticipante(cuenta, Rol.Ninguno)` y registra una wallet nueva. Desde ese momento la wallet robada no puede actuar en ningún lote, ni en los que ya firmó; esos lotes se resuelven con `reclamarTimeout` al vencer el plazo.
- **Mitigación en la operación:** wallets de hardware, una multisig para las empresas y nunca escribir la frase semilla en un computador.

### 6. ¿Qué es el consenso? ¿Prueba de trabajo o de participación?

- El consenso es cómo los nodos se ponen de acuerdo en el orden de las transacciones sin una autoridad central.
- **Prueba de trabajo (PoW, Bitcoin):** los mineros compiten resolviendo un problema de hash. Es seguro, pero gasta mucha energía.
- **Prueba de participación (PoS, Ethereum desde 2022):** los validadores bloquean ETH como garantía y pierden parte si hacen trampa. Gasta ≈ 99,9 % menos energía.
- **Tolerante a fallas bizantinas (QBFT, IBFT):** un grupo conocido de validadores vota cada bloque y la finalidad es inmediata. Es el que usan las redes permisionadas.

**En WineChain:** la demo corre en Sepolia (PoS). En producción proponemos Besu con QBFT entre los miembros del consorcio ([ADR 0002](../../architecture/decisions/0002-sepolia-para-la-demo-y-besu-en-produccion.md)).

### 7. ¿Para qué sirve el `nonce` de una transacción?

- Es un contador de transacciones por cuenta. Impide repetir una transacción firmada (ataque de repetición) y fija el orden de las transacciones de una misma cuenta.

### 8. ¿Qué diferencia hay entre una cuenta de usuario y una cuenta de contrato?

- **Cuenta de usuario (EOA):** la controla una llave privada y puede iniciar transacciones.
- **Cuenta de contrato:** la controla su código. Solo actúa cuando alguien la llama, y tiene su propio balance y storage.

**En WineChain:** el contrato guarda los depósitos en su propio balance. Las pruebas usan un contrato malicioso como participante para comprobar que un contrato que rechaza el pago no bloquea el lote.

---

## DApps, tokens, DAO y auditoría (IL2.2 · IE6)

### 9. ¿Qué hace que WineChain sea una DApp y no una página con base de datos?

- La lógica y el estado viven en el contrato, no en un servidor: nadie puede editar un registro por detrás.
- Cada acción la firma su dueño con su wallet.
- La interfaz es un sitio estático que lee la blockchain; si desaparece, el contrato y su historial siguen en la red y cualquiera puede verificarlos en Etherscan.

### 10. ¿Por qué el lote es un NFT ERC-721 y no un token ERC-20?

- **ERC-20** es fungible: cada unidad vale lo mismo que otra. Sirve para dinero o puntos.
- **ERC-721** es no fungible: cada token tiene un id único y un dueño (`ownerOf`). Un lote es único, con su código, cepa y certificado.
- El dueño del NFT es **quien tiene la custodia física**: `recibirCustodia` lo mueve, y Etherscan muestra el recorrido en *Token Transfers*.
- El contrato bloquea `transferFrom`, `approve` y `setApprovalForAll`: el NFT no se puede vender, regalar ni ceder fuera de la cadena de custodia.

### 11. ¿Por qué no hicieron un NFT por botella?

- 50.000 botellas serían 50.000 acuñaciones, unos 2.500 millones de gas por lote: decenas de bloques llenos y un costo absurdo.
- Con un **árbol de Merkle**, el lote guarda una sola raíz de 32 bytes. Cada botella se prueba con 15 o 16 hashes, y vender una cuesta ≈ 73.000 de gas en un lote de 50.000, frente a ≈ 63.000 en uno de 4.

### 12. ¿Qué es una DAO? ¿La usarían?

- Una organización autónoma descentralizada decide con votos registrados en un contrato, normalmente con tokens de gobernanza, en vez de con una autoridad central.
- **Hoy**, el consorcio es la wallet que despliega el contrato y registra a los participantes. Queda fija en `consorcio`: no se puede traspasar ni renunciar por error. Es simple para la demo, pero es un punto de confianza.
- **En producción**, el contrato se desplegaría desde una multisig (por ejemplo, 3 de 5 empresas deben firmar), que quedaría como `consorcio`. Más adelante, ese lugar lo puede ocupar el contrato de votación de una DAO del consorcio, que decida el ingreso de nuevas viñas o distribuidores.

### 13. ¿Cómo se audita el contrato?

- **Código verificado en Etherscan:** cualquiera compara el código fuente con el que corre en la red.
- **Eventos:** cada firma, lectura, custodia, pago y venta queda registrada con el id del lote.
- **Pruebas:** 169 pruebas con el 100 % de cobertura, incluidos los ataques (reentrada, receptor que rechaza el pago, entradas hostiles).
- **Bibliotecas auditadas:** ERC-721, `ReentrancyGuard` y `MerkleProof` vienen de OpenZeppelin, en vez de escribirlas desde cero.
- **Siguiente paso:** análisis estático con Slither y una auditoría externa antes de producción.

### 14. ¿Qué relación tiene WineChain con DeFi?

- El depósito en garantía (*escrow*) es una pieza típica de DeFi: el contrato custodia el dinero y lo libera según reglas, sin un banco ni un notario.
- En producción el pago sería en una stablecoin para evitar la volatilidad del ETH ([ADR 0005](../../architecture/decisions/0005-pagos-push-con-respaldo-pull.md)).

---

## Contratos inteligentes (IL2.3 · IE7)

### 15. ¿Qué es un contrato inteligente y qué automatiza el de WineChain?

- Es un programa desplegado en la blockchain que ejecuta reglas sin intermediarios. Su código y su estado son públicos, y nadie puede saltarse sus reglas.
- **WineChain automatiza:**
  - El acuerdo: no empieza sin las cuatro firmas.
  - La garantía: el depósito del distribuidor.
  - La custodia: cada traspaso lleva la firma de quien entrega y de quien recibe.
  - El pago a la viña al entregar.
  - El reembolso y la responsabilidad ante una falla térmica o un plazo vencido.
  - La venta única de cada botella.

### 16. ¿Qué es la reentrancy y cómo la evitan?

- Un contrato malicioso recibe ETH y, antes de que termine la función que le paga, vuelve a llamarla para cobrar otra vez. Así se vació The DAO en 2016.
- **Dos defensas en WineChain:**
  - El orden comprobar, actualizar y transferir: el saldo se pone en cero antes de enviar.
  - `nonReentrant` de OpenZeppelin en las cuatro funciones que envían ETH. Las demás no llaman a otros contratos.
- Una prueba lo comprueba: el contrato malicioso intenta reentrar en `retirar` y el intento se bloquea.

### 17. ¿Qué pasa si quien debe recibir el pago es un contrato que rechaza el ETH?

- Si el contrato exigiera que el pago funcione, ese destinatario podría bloquear la entrega para siempre (denegación de servicio).
- WineChain envía el pago con un límite de 50.000 de gas. Si falla, el monto queda en `pendientes` y el lote igual se entrega; el destinatario lo cobra después con `retirar()` ([ADR 0005](../../architecture/decisions/0005-pagos-push-con-respaldo-pull.md)).

### 18. ¿Cómo maneja el tiempo el contrato? ¿Puede cancelar un lote solo?

- Un contrato no se ejecuta solo: alguien debe llamarlo. El tiempo se lee con `block.timestamp`.
- Cada fase tiene un `plazo`. Vencido, cualquiera puede llamar `reclamarTimeout`, y el dinero va a la viña o al distribuidor según quién falló, nunca a quien llama.
- Los validadores pueden mover `block.timestamp` unos segundos; los plazos son de minutos u horas, así que no alcanza para hacer trampa.

### 19. ¿Qué pasa si el distribuidor recibe el vino y nunca lo confirma?

- Si bastara con que el siguiente confirme, al distribuidor le convendría no hacerlo: al vencer el plazo recuperaría su depósito y la aduana quedaría como responsable.
- Por eso **cada traspaso lleva dos firmas**: quien tiene el lote lo ofrece con `entregarCustodia` y el siguiente lo acepta con `recibirCustodia`.
- Si el plazo vence con un traspaso ofrecido y sin recibir, el responsable es quien debía recibirlo. Si es el distribuidor, la viña cobra igual.
- **Límite:** la oferta no prueba la entrega física. Si la aduana ofrece sin entregar, el distribuidor queda como responsable; fuera de la cadena hace falta un acta de entrega o el registro del sensor.

### 20. ¿Por qué el contrato no consulta la temperatura directamente a una API?

- Todos los nodos deben llegar al mismo resultado al ejecutar una transacción. Una API puede responder distinto a cada nodo, así que la EVM no permite llamadas externas.
- Un **oráculo** trae el dato desde fuera y lo escribe con una transacción firmada.

**En WineChain:** solo una wallet con rol `Oraculo` registra temperaturas. Es un punto de confianza; en producción serían lecturas firmadas por el sensor o una red de oráculos ([banco EA3](banco-preguntas-ea3.md) §§ 8 a 10).

### 21. ¿Se puede cambiar el contrato después de desplegarlo?

- No: el código desplegado es inmutable. Un error se corrige desplegando un contrato nuevo y apuntando la DApp a su dirección.
- Existen proxies que permiten actualizar, pero agregan complejidad y un dueño que puede cambiar las reglas, lo que resta confianza. Para WineChain no se justifican.
- Por eso se prueba todo antes: 169 pruebas, Remix VM y recién después Sepolia.

### 22. ¿Cómo detecta el contrato una botella clonada?

- Cada serial es una hoja del árbol de Merkle cuya raíz guardó la viña. Para vender, el distribuidor envía el serial y su prueba; el contrato recalcula la raíz y la compara.
- La hoja vendida queda marcada. Si aparece una copia con el mismo serial, la segunda venta revierte con `BotellaYaVendida`.
- Es el **problema del doble gasto** aplicado a botellas: como una salida UTXO, cada serial se puede gastar una sola vez.

### 23. ¿Por qué Solidity y por qué errores personalizados en vez de mensajes?

- Solidity es el lenguaje de la EVM, la máquina que ejecutan Ethereum, Sepolia y Besu: el mismo contrato corre en las tres.
- Cada rechazo es un error con nombre en español (`RolIncorrecto`, `PlazoVencido`, `BotellaYaVendida`…). Algunos llevan datos: `RolIncorrecto` dice qué cuenta y qué rol faltaba. Remix y Etherscan los muestran decodificados, y la DApp los traduce a un mensaje.
- En el bytecode, un error ocupa 4 bytes y un texto ocupa todo el mensaje. Con textos, el contrato pesaba 28.918 bytes y no cabía en el límite de 24.576 (EIP-170) sin optimizador. Con errores pesa 22.393, se despliega con los ajustes por defecto de Remix y cada rechazo gasta menos gas.
