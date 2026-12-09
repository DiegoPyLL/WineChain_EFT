# Contrato WineChain

> Actualizado: 09-12-2026

Contrato inteligente en Solidity que convierte cada lote de vino exportado en un **acuerdo entre cuatro participantes** (viña, transportista, aduana y distribuidor) y en un **NFT ERC-721** que viaja de wallet en wallet con la custodia. El distribuidor deposita el pago al firmar. Si el lote llega en el rango de 12 a 16 °C, el pago se libera a la viña; si un oráculo registra una falla térmica o vence el plazo, se le devuelve al distribuidor. Cada botella se verifica con una prueba de Merkle y se vende una sola vez.

- **Código:** [contracts/WineChain.sol](../../contracts/WineChain.sol)
- **Pruebas:** [tests/contracts/WineChain.test.js](../../tests/contracts/WineChain.test.js)
- **Despliegue paso a paso:** [development/despliegue-remix.md](../development/despliegue-remix.md)
- **Desplegado en Sepolia:** [`0x3f98B931C6833fA4861D6093C45003CB05acAAbF`](https://sepolia.etherscan.io/address/0x3f98B931C6833fA4861D6093C45003CB05acAAbF), con sus datos y transacciones en el [despliegue registrado](../development/despliegue-remix.md#despliegue-registrado)
- **Decisiones:** ADR [0002](decisions/0002-sepolia-para-la-demo-y-besu-en-produccion.md) (red), [0003](decisions/0003-hardhat-para-pruebas-y-remix-para-desplegar.md) (herramientas) y [0005](decisions/0005-pagos-push-con-respaldo-pull.md) (pagos)

---

## 1. Flujo del acuerdo

```mermaid
sequenceDiagram
    autonumber
    actor V as Viña
    actor T as Transportista
    actor A as Aduana
    actor D as Distribuidor
    actor O as Oráculo (sensor)
    participant C as Contrato

    rect rgba(100, 150, 255, 0.12)
    Note over V,C: ACUERDO — LAS CUATRO FIRMAS
    V->>C: crearLote(términos)
    Note right of C: acuña el NFT a la viña<br/>cuenta su firma<br/>abre el plazo de firmas
    T->>C: firmar(id)
    A->>C: firmar(id)
    D->>C: firmar(id) + precio
    Note right of C: guarda el depósito<br/>estado EnRuta<br/>abre el plazo de entrega
    end

    rect rgba(255, 200, 80, 0.12)
    Note over V,C: EN RUTA — CUSTODIA Y TEMPERATURA
    loop viña → transportista → aduana
        O->>C: registrarTemperatura(id, décimas)
        Note right of C: fuera de 12–16 °C → Comprometido<br/>responsable = custodio actual<br/>reembolso al distribuidor
        V->>C: entregarCustodia(id) (quien tiene el lote)
        T->>C: recibirCustodia(id) (el siguiente)
        Note right of C: el NFT pasa a quien recibe
    end
    end

    rect rgba(80, 200, 120, 0.12)
    Note over V,C: ENTREGA — PAGO AUTOMÁTICO
    A->>C: entregarCustodia(id)
    D->>C: recibirCustodia(id)
    C->>V: precio (pago a la viña)
    end

    rect rgba(200, 120, 255, 0.12)
    Note over V,C: VENTA — UNA VEZ POR BOTELLA
    D->>C: marcarVendida(id, serial, prueba)
    Note right of C: prueba de Merkle contra raizBotellas<br/>la segunda venta del mismo serial revierte
    end
```

### Paso a paso

| # | Paso | Quién | Qué ocurre en el contrato |
|---|------|-------|---------------------------|
| 1 | **Registrar participantes** | Consorcio (la wallet que despliega) | `registrarParticipante(cuenta, rol)` asigna a cada wallet su rol: viña, transportista, aduana, distribuidor u oráculo. `Rol.Ninguno` da de baja. |
| 2 | **Crear el lote** | Viña | `crearLote(...)` fija los términos: código, cepa, botellas, fecha de embotellado, hash del certificado, raíz de Merkle de los seriales, la cadena de custodia y el precio. La viña recibe el NFT y su firma queda contada. Empieza el plazo de firmas. |
| 3 | **Firmar** | Transportista, aduana y distribuidor | Cada uno llama `firmar(id)` con su wallet, en cualquier orden. El distribuidor envía **exactamente** el precio, que queda en garantía en el contrato. |
| 4 | **Salida** | Automática | Con la cuarta firma, el lote pasa a `EnRuta` y empieza el plazo de entrega. |
| 5 | **Lecturas** | Oráculo | `registrarTemperatura(id, décimas)` guarda la lectura. Si está fuera de [120, 160] décimas, el lote queda `Comprometido`, el custodio de ese momento queda como responsable y el depósito vuelve al distribuidor. |
| 6 | **Custodia** | Quien entrega y quien recibe | Cada cambio de manos lleva dos firmas: quien tiene el lote llama `entregarCustodia(id)` y el siguiente de la cadena confirma con `recibirCustodia(id)`. El orden es viña → transportista → aduana → distribuidor, y el NFT pasa a la wallet de quien recibe. |
| 7 | **Entrega y pago** | Automático | Cuando el distribuidor recibe, el lote queda `Entregado` y el contrato le paga el precio a la viña. |
| 8 | **Venta** | Distribuidor | `marcarVendida(id, serial, prueba)` comprueba que el serial pertenece al lote y lo marca como vendido. Un serial clonado se detecta en la segunda venta. |
| 9 | **Timeout** | Cualquiera | Vencido un plazo, `reclamarTimeout(id)` aplica las reglas de abajo. El dinero va a la viña o al distribuidor según quién falló, nunca a quien llama. |

### Reglas de término

| Situación | Resultado |
|-----------|-----------|
| El lote llega al distribuidor dentro del plazo y sin fallas | `Entregado`: la viña cobra el precio |
| El oráculo registra una temperatura bajo 12,0 °C o sobre 16,0 °C | `Comprometido`: quien tiene el NFT queda como responsable y el distribuidor recupera su depósito |
| Vence el plazo de entrega y nadie ofreció el lote al siguiente | `Comprometido`: el custodio queda como responsable y el distribuidor recupera su depósito |
| Vence el plazo de entrega con un traspaso ofrecido que nadie recibió | `Comprometido`: quien debía recibirlo queda como responsable. Si es el distribuidor, la viña cobra; si no, el distribuidor recupera su depósito |
| Vence el plazo de firmas sin las cuatro | `Cancelado`: si el distribuidor ya había depositado, lo recupera |
| El lote terminó (`Entregado`, `Comprometido` o `Cancelado`) | Ninguna función de escritura lo vuelve a mover; `reclamarTimeout` revierte con `EstadoIncorrecto` |

- **Por qué el traspaso lleva dos firmas:** si bastara con que el siguiente confirme, el distribuidor podría recibir el vino y no confirmarlo nunca. Al vencer el plazo recuperaría su depósito y la aduana quedaría como responsable. Con la oferta de por medio, el contrato sabe quién está demorando el lote, y el dinero va contra ese responsable.
- **Los plazos valen hasta su último segundo:** en `block.timestamp == plazo` todavía se puede firmar, ofrecer, recibir o registrar, y `reclamarTimeout` exige `block.timestamp > plazo`. Así no hay un instante en que valgan las dos cosas.

### Diagrama de estados

```mermaid
stateDiagram-v2
    direction TB
    [*] --> PendienteFirmas: crearLote (firma la viña)
    PendienteFirmas --> PendienteFirmas: firmar (faltan firmas)
    PendienteFirmas --> EnRuta: cuarta firma
    PendienteFirmas --> Cancelado: timeout de firmas
    EnRuta --> EnRuta: entregar y recibir (tramos 1 y 2) · lectura en rango
    EnRuta --> Entregado: el distribuidor recibe
    EnRuta --> Comprometido: lectura fuera de rango
    EnRuta --> Comprometido: timeout de entrega

    note right of Entregado
        Pago a la viña.
        Se pueden vender las botellas.
    end note
    note right of Comprometido
        Queda el responsable.
        Paga contra el responsable.
    end note
    note right of Cancelado
        Reembolso si hubo depósito.
    end note
```

### Venta única por botella (árbol de Merkle)

Un NFT por botella costaría 50.000 acuñaciones por lote. En su lugar, la viña publica **una sola raíz de 32 bytes** que resume todos los seriales:

1. Los seriales son `<código>-<n>`, con `n` de 1 a `botellas` en 5 dígitos: `GR2023A-00001`, `GR2023A-00002`…
2. La viña arma el árbol con `StandardMerkleTree` de `@openzeppelin/merkle-tree`, tipo `string`, y guarda la raíz en `raizBotellas`.
3. Para vender, el distribuidor envía el serial y su **prueba** (unos 16 hashes para 50.000 botellas). El contrato calcula la hoja `keccak256(bytes.concat(keccak256(abi.encode(serial))))` y la verifica con `MerkleProof.verifyCalldata`.
4. La hoja vendida queda marcada en `_vendidas[id][hoja]`: una segunda venta del mismo serial revierte con `BotellaYaVendida`.

- **El doble hash de la hoja** impide hacer pasar un nodo interno del árbol por una hoja (ataque de segunda preimagen).
- **El código de lote es único**, así que un mismo serial no puede existir en dos lotes.

---

## 2. Estructura del contrato

Hereda de `ERC721("WineChain Lote", "WCL")` y `ReentrancyGuard`, de OpenZeppelin 5. El consorcio es la wallet que lo despliega y queda fija en `consorcio`.

| Elemento | Descripción |
|----------|-------------|
| `enum Rol { Ninguno, Vina, Transportista, Aduana, Distribuidor, Oraculo }` | Rol de cada wallet, que asigna el consorcio |
| `enum Estado { PendienteFirmas, EnRuta, Entregado, Comprometido, Cancelado }` | Fase del lote |
| `struct Lote` | Términos y estado del lote: `codigo`, `cepa`, `botellas`, `embotellado`, `hashCertificado`, `raizBotellas`, `cadena` (viña, transportista, aduana y distribuidor), `firmas` (un bit por participante), `tramo` (índice del custodio actual), `estado`, `precio`, `responsableFalla`, `ultimaTemperatura`, `lecturas`, `plazo` y `enTraspaso` (el custodio ofreció el lote y el siguiente aún no lo recibe). Los campos chicos comparten slot de 32 bytes |
| `TEMP_MIN`, `TEMP_MAX` | 120 y 160 décimas de °C |
| `MAX_BOTELLAS` | 50.000 botellas por lote |
| `LARGO_MIN_CODIGO`, `LARGO_MAX_CODIGO`, `LARGO_MAX_CEPA` | 3 y 20 caracteres de código (A–Z, 0–9 y `-`); 40 bytes de cepa |
| `consorcio` | Wallet que registra y da de baja a los participantes. Es inmutable: nadie puede renunciar a ella ni traspasarla por error |
| `duracionFirmas`, `duracionEntrega` | Segundos de cada plazo. Se fijan en el constructor, de 60 s a 365 días |
| `bloqueDespliegue` | Bloque del despliegue: desde ahí la DApp busca los eventos |
| `totalLotes` | Lotes creados; los ids van de 1 a `totalLotes` |
| `rolDe[address]` | Rol de cada wallet |
| `pendientes[address]` | Pagos que no se pudieron entregar automáticamente |
| `registrarParticipante(cuenta, rol)` | Solo el consorcio |
| `crearLote(...)` | Solo una viña. Valida los términos, acuña el NFT y abre el plazo de firmas |
| `firmar(id) payable` | Cada participante de la cadena, una vez. El distribuidor deposita el precio |
| `entregarCustodia(id)` | Solo quien tiene la custodia. Ofrece el lote al siguiente de la cadena |
| `recibirCustodia(id)` | Solo el siguiente de la cadena, con el traspaso ofrecido. En el último tramo, entrega y paga |
| `registrarTemperatura(id, decimas)` | Solo un oráculo |
| `reclamarTimeout(id)` | Cualquiera, con el plazo vencido |
| `marcarVendida(id, serial, prueba)` | Solo el distribuidor del lote, con el lote entregado |
| `retirar()` | Cobra un saldo de `pendientes` |
| `lote(id)`, `verificarBotella(id, serial, prueba)` | Consultas gratis. El hash del certificado está en `lote(id).hashCertificado` |
| `approve`, `setApprovalForAll` (sobrescritas) | Revierten: nadie puede autorizar a otro a mover el NFT |
| `_update` (sobrescrita) | El NFT solo se mueve con `recibirCustodia`; `transferFrom` y `safeTransferFrom` revierten |
| `_pagar` (interna) | Pago push con 50.000 de gas y respaldo en `pendientes` |
| `_exigirRol`, `_exigirPuesto` y `_exigirFase` (internas) | Quien actúa debe tener el rol y el puesto de la cadena que pide la acción, y el lote debe estar en la fase y dentro del plazo. Un participante dado de baja deja de actuar en todos sus lotes |
| Eventos | `ParticipanteRegistrado`, `LoteCreado`, `Firmado`, `AcuerdoIniciado`, `CustodiaOfrecida`, `CustodiaRecibida`, `Lectura`, `FallaTermica`, `EntregaVencida`, `LoteEntregado`, `LoteCancelado`, `BotellaVendida`, `PagoPendiente` y `Retiro`, más `Transfer` del ERC-721. Todos llevan el id del lote para la trazabilidad en Etherscan |

**Errores.** Cada rechazo es un error personalizado (`error`) con nombre en español. Remix y Etherscan lo muestran decodificado, y la DApp lo traduce a un mensaje para la persona. Pesan y gastan menos que un texto en cada `require`: así el contrato cabe en Remix sin optimizador.

| Error | Cuándo |
|-------|--------|
| `PlazoInvalido()` | Al desplegar, un plazo bajo 60 s o sobre 365 días |
| `SoloConsorcio()` | `registrarParticipante` desde otra wallet |
| `DireccionVacia()` | Registrar la dirección cero |
| `RolIncorrecto(cuenta, esperado)` | `cuenta` no tiene el rol que pide la acción, o se lo revocaron: crear sin ser viña, una cadena con roles equivocados, un oráculo que no es oráculo |
| `CodigoInvalido()`, `CodigoUsado()`, `CepaInvalida()`, `BotellasInvalidas()`, `FechaInvalida()`, `HashVacio()`, `PrecioInvalido()` | Los términos de `crearLote` |
| `LoteInexistente()` | Un id que es 0 o mayor que `totalLotes` |
| `EstadoIncorrecto(actual)` | La acción no corresponde a la fase del lote |
| `PlazoVencido()`, `PlazoVigente()` | Actuar después del plazo, o reclamar antes |
| `NoTeCorresponde()` | Quien llama no ocupa el puesto de la cadena que pide la acción |
| `YaFirmaste()`, `MontoIncorrecto(esperado)` | Firmar dos veces, o depositar otro monto |
| `TraspasoYaOfrecido()`, `TraspasoNoOfrecido()` | Ofrecer dos veces, o recibir sin oferta |
| `BotellaAjena()`, `BotellaYaVendida()` | Un serial que no es del lote, o que ya se vendió |
| `SinSaldo()`, `TransferenciaFallida()` | `retirar` sin saldo, o con un receptor que rechaza el ETH |
| `NoTransferible()` | `transferFrom`, `safeTransferFrom`, `approve` o `setApprovalForAll` |

**Validaciones de `crearLote`**, en orden: quien llama es viña; el código tiene de 3 a 20 caracteres A–Z, 0–9 o `-` y no se usó antes; la cepa tiene de 1 a 40 bytes; hay de 1 a 50.000 botellas; la fecha de embotellado no es cero ni futura; los dos hashes no son cero; el precio es mayor que cero; y el transportista, la aduana y el distribuidor tienen ese rol. La cepa se guarda tal cual: escaparla al mostrarla es tarea de la DApp.

**Manejo del Ether:**

- El precio entra con `msg.value` en la firma del distribuidor y queda en el balance del contrato, en garantía.
- El contrato no tiene `receive` ni `fallback`, así que no acepta ETH por otra vía.
- El ETH sale solo por `_pagar` (pago a la viña o reembolso al distribuidor) o por `retirar`.
- `_pagar` usa `call` con un máximo de 50.000 de gas. Si la transferencia falla, el monto queda en `pendientes` y el lote igual cambia de estado (ADR [0005](decisions/0005-pagos-push-con-respaldo-pull.md)).
- Cada lote terminado deja su parte del balance en cero: el balance del contrato es siempre la suma de los depósitos de lotes activos más los `pendientes`.

---

## 3. Seguridad

| Riesgo | Mitigación |
|--------|------------|
| Alguien ajeno firma, mueve o vende el lote | La cadena de cada lote es fija desde `crearLote`. `firmar` solo acepta a sus cuatro wallets, `entregarCustodia` solo al custodio, `recibirCustodia` solo al siguiente y `marcarVendida` solo al distribuidor del lote |
| El siguiente no confirma la recepción para culpar al anterior, o el distribuidor para no pagar | El traspaso lleva dos firmas. Si el plazo vence con un traspaso ofrecido, el responsable es quien no lo recibió; si es el distribuidor, la viña cobra |
| Una wallet robada sigue actuando | El consorcio la da de baja y desde ese momento no actúa en ningún lote |
| Un plazo absurdo al desplegar (un error al escribirlo en Remix) | El constructor exige de 60 s a 365 días; así `block.timestamp + plazo` cabe en `uint64` |
| Un acuerdo sin consentimiento de alguna parte | El lote no sale sin las cuatro firmas, cada una con la wallet de su dueño |
| El distribuidor paga menos o la viña no cobra | El depósito debe ser exactamente el precio y queda en el contrato. Se libera solo según las reglas de término |
| Fondos bloqueados por un lote abandonado | Plazos de firmas y de entrega, y `reclamarTimeout`, que puede llamar cualquiera. El dinero va contra el responsable, nunca a quien llama |
| Un participante inventa lecturas de temperatura | Solo una wallet con rol `Oraculo` registra temperaturas |
| Botella clonada (doble gasto) | Cada serial se vende una vez: `_vendidas` marca la hoja y la segunda venta revierte |
| Serial inventado | La prueba de Merkle debe llevar a `raizBotellas` |
| Un nodo interno del árbol usado como hoja | La hoja usa doble hash, como `StandardMerkleTree` |
| El mismo serial en dos lotes | El código del lote es único |
| Certificado de origen alterado | Su hash SHA-256 queda en `lote(id).hashCertificado`; la DApp calcula el del documento y los compara |
| Sacar el NFT de la cadena (venderlo o regalarlo) | `_update` revierte cualquier movimiento que no sea acuñar o `recibirCustodia`, y `approve` y `setApprovalForAll` revierten |
| El consorcio renuncia al control o lo traspasa por error | `consorcio` es inmutable: no existen `renounceOwnership` ni `transferOwnership` |
| Reentrancy al transferir | Todas las funciones siguen el orden comprobar, actualizar y transferir. Las cuatro que envían ETH (`recibirCustodia`, `registrarTemperatura`, `reclamarTimeout` y `retirar`) llevan además `nonReentrant`. Las demás no hacen llamadas externas, y una reentrada en ellas ve el estado ya actualizado |
| Un receptor que rechaza el ETH o consume todo el gas (DoS) | `_pagar` limita el gas a 50.000 y, si el pago falla, deja el monto en `pendientes` para `retirar()`. El lote no se bloquea |
| Quien llama envía poco gas para que el pago falle y quede pendiente | No funciona. Por la regla 63/64 de EIP-150, si al pago le falta gas, al contrato le queda menos de 1/64 (unos 800), que no alcanza para guardar el monto en `pendientes`, y toda la transacción revierte |
| Una llamada externa al acuñar | Se usa `_mint` y no `_safeMint`, que llamaría a la wallet de la viña |
| Entradas hostiles (minúsculas, `<`, Unicode, textos larguísimos) | El código acepta solo A–Z, 0–9 y `-`; la cepa tiene largo máximo; los números tienen rango |
| Manipulación de `block.timestamp` por los validadores | Los plazos son de minutos u horas (mínimo 60 s) y la variación posible es de segundos |
| ETH enviado por error al contrato | No hay `receive` ni `fallback`, así que la transacción revierte |
| Contrato demasiado grande para desplegar | Con los ajustes por defecto de Remix, sin optimizador, pesa 22.393 bytes, bajo el límite de 24.576 de EIP-170. Una prueba lo verifica en cada `pnpm test`, compilado sin la instrumentación de la cobertura. El desplegado en Sepolia se compiló con el optimizador y pesa 12.820 bytes |

Las reglas se pueden comprobar a mano en Remix VM ([despliegue-remix.md](../development/despliegue-remix.md), paso 4) y están todas en las pruebas, incluido un contrato malicioso que rechaza el pago, consume el gas e intenta reentrar.

**Riesgos residuales:**

- **El oráculo es de confianza.** El contrato cree lo que registra una wallet con rol `Oraculo`: es el servicio de sensores del consorcio, que lo registra y lo da de baja si falla, y reporta sobre cualquier lote en ruta. En producción las lecturas vendrían firmadas por el sensor del contenedor o de una red de oráculos con varias fuentes.
- **El consorcio es una sola dirección.** Puede registrar participantes falsos o dar de baja a uno legítimo. En producción se despliega desde una multisig o una DAO del consorcio, que queda como `consorcio`.
- **Dar de baja a un participante detiene sus lotes.** Sus lotes no pueden avanzar y se resuelven con `reclamarTimeout` al vencer el plazo.
- **Una oferta de traspaso no prueba la entrega física.** Si la aduana ofrece el lote sin entregarlo y el distribuidor no lo recibe, el distribuidor queda como responsable y la viña cobra. Fuera de la cadena hace falta un acta de entrega o el registro del sensor.
- **Una wallet de contrato que necesite más de 50.000 de gas para recibir** no cobra en el momento: su pago queda en `pendientes` y lo cobra con `retirar`.
- **La cantidad de botellas no se puede comprobar contra la raíz.** El contrato no sabe cuántas hojas tiene el árbol; la DApp lo arma con `codigo` y `botellas`, así que una raíz con otros seriales solo perjudica a la propia viña.
- **Todo lo que guarda el contrato es público:** códigos, cepas, montos y direcciones. No guarda datos personales; las wallets son seudónimas.
- **Cerrar un lote vencido cuesta gas:** alguien debe llamar `reclamarTimeout`. El incentivo lo tiene el distribuidor, que recupera su depósito.

**Llaves y wallets:**

- **Firma:** cada transacción se firma con la llave privada de su dueño (ECDSA sobre secp256k1). En Sepolia firma MetaMask; en Remix VM, las cuentas del simulador. La red verifica la firma y el contrato obtiene la identidad con `msg.sender`, la dirección derivada de la llave pública (los últimos 20 bytes de su `keccak256`).
- **Una wallet por rol:** consorcio, viña, transportista, aduana, distribuidor y oráculo. El contrato no tiene contraseñas: el rol va unido a la dirección.
- **El pago va a la wallet que firmó:** el precio sale de la wallet del distribuidor y llega a la de la viña registrada en el lote.
- **Solo cuentas de prueba:** las wallets de Sepolia no tienen fondos reales, y su frase semilla no se comparte ni se sube al repositorio.

---

## 4. Pruebas

```bash
pnpm test   # contrato (Hardhat) y sitio (Vitest), con cobertura del 100 %
pnpm gas    # gas por función y peso del bytecode
```

- **169 pruebas** del contrato con Mocha, Chai y `@openzeppelin/merkle-tree`, la misma biblioteca que usa la DApp.
- **12 pruebas de la DApp contra el contrato** (`tests/contracts/dapp.test.js`): el ABI de la DApp existe igual en el contrato compilado, y el acuerdo completo funciona con los valores que arma la DApp ([ADR 0008](decisions/0008-la-dapp-se-prueba-contra-el-contrato-compilado.md)).
- Cada rechazo se comprueba por el nombre del error y sus argumentos.
- Cada `require` se prueba en sus dos sentidos, con casos válidos, límites (119, 120, 160 y 161 décimas; 0, 1, 50.000 y 50.001 botellas; 2, 3, 20 y 21 caracteres de código; 40 y 41 bytes de cepa; el plazo justo en el límite y un segundo después) y entradas hostiles.
- `contracts/mocks/ReceptorMalicioso.sol` actúa como viña o distribuidor y, al recibir ETH, lo rechaza, consume todo el gas o intenta reentrar.
- **Cobertura del 100 %** de líneas y sentencias en los dos contratos. Hardhat 3 no mide ramas, así que:
  - `scripts/exigir-cobertura.mjs` exige el 100 % de las líneas;
  - el cuerpo de cada `if` va en su propia línea, para que una rama sin probar deje una línea sin cubrir;
  - cada `require` se prueba en sus dos sentidos.
- **La prueba del tamaño corre aparte.** La cobertura instrumenta el bytecode y lo agranda, así que `pnpm test` la salta en esa corrida y la repite sin instrumentar.

---

## 5. Costos de gas

Medido en Hardhat, con Solidity 0.8.28 sin optimizador y EVM `cancun`, los ajustes por defecto de Remix ([despliegue-remix.md](../development/despliegue-remix.md), paso 1). Es el gas total de cada transacción, incluidos los 21.000 de base, en el flujo del lote de ejemplo (4 botellas). En Remix se ve en la terminal como *transaction cost*. Sirve para comparar funciones entre sí; lo que cobra Sepolia hoy está al final de esta sección.

| Operación | Gas |
|-----------|----:|
| Desplegar el contrato | 4.961.898 |
| `registrarParticipante` | 46.203 |
| `crearLote`, el primero | 405.524 |
| `crearLote`, los siguientes | 371.348 |
| `firmar` sin depósito, sin cerrar las firmas | 41.721 |
| `firmar` sin depósito, cerrando las firmas | 47.027 |
| `firmar` del distribuidor con depósito, sin cerrar las firmas | 48.379 |
| `firmar` del distribuidor con depósito, cerrando las firmas | 53.685 |
| `registrarTemperatura` en rango (primera y siguientes) | 61.427 / 44.327 |
| `registrarTemperatura` fuera de rango, con reembolso | 80.723 |
| `entregarCustodia` | 41.531 |
| `recibirCustodia` del transportista / de la aduana | 84.912 / 80.112 |
| `recibirCustodia` del distribuidor, con pago a la viña | 95.915 |
| `marcarVendida` | 62.581 |
| `reclamarTimeout` que cancela y reembolsa | 49.539 |

- **Un lote completo cuesta 896.279 de gas en Hardhat** entre todos: crear, tres firmas y tres traspasos de dos firmas cada uno. A 1 gwei serían ≈ 0,0009 ETH, pero Sepolia cobra más (abajo).
- **Sin optimizador, desplegar cuesta más, pero una sola vez:** 4,96 millones de gas, contra 2,90 millones con el optimizador (200 runs). Cada función cuesta a lo más un 2 % más, y el contrato se compila igual en Remix y en las pruebas, sin ajustes que recordar.
- **`crearLote` es lo más caro** porque guarda dos textos y ocupa unos 12 slots nuevos (unos 22.100 de gas cada uno), además de acuñar el NFT. El primero cuesta más porque `totalLotes` y el saldo de NFT de la viña pasan de cero a uno.
- **50.000 botellas cuestan casi lo mismo que 4.** El lote guarda solo la raíz de Merkle, así que crearlo cuesta lo mismo. Vender una botella cuesta 62.581 de gas en un lote de 4 (prueba de 2 hashes) y 73.128 en uno de 50.000 (prueba de 15). Un NFT por botella costaría unos 2.500 millones de gas por lote, decenas de bloques llenos.
- **El costo no crece con el número de lotes.** Ninguna función recorre listas: leer o escribir un `mapping` cuesta lo mismo sin importar cuántas entradas tenga.
- **El historial va en eventos.** Las lecturas de temperatura no se guardan una por una: el lote guarda solo la última y la cuenta, y cada lectura queda en el evento `Lectura`, mucho más barato y visible en Etherscan.
- **Quién paga:** cada transacción la paga quien la envía; el contrato no paga gas. En Sepolia se paga con ETH de faucet y en Remix VM con ETH falso.

### En Sepolia

El gas que cobró Sepolia el 09-12-2026, leído de los recibos de las transacciones del [despliegue registrado](../development/despliegue-remix.md#despliegue-registrado), junto al que mide Hardhat con el mismo compilado (optimizador con 200 runs) y los mismos datos:

| Operación | Gas en Hardhat | Gas en Sepolia | ETH a 1,5 gwei |
|-----------|---------------:|---------------:|---------------:|
| Desplegar el contrato | 2.901.850 | 20.373.416 | 0,0306 |
| `crearLote`, el primero | 404.334 | 2.020.226 | 0,0030 |
| `registrarParticipante`, a través de la cuenta inteligente de MetaMask | 45.851 | 307.243 | 0,0005 |

- **Crear estado cuesta en Sepolia de 5 a 7 veces más** que en Hardhat: desplegar y `crearLote`, que escriben código y slots nuevos, gastaron 7 y 5 veces el gas medido aquí.
- **Los registros pasaron por la cuenta inteligente de MetaMask** (EIP-7702), que suma su propia ejecución: por eso no se comparan uno a uno con los 46.203 de una llamada directa.
- **El precio lo pone sobre todo la propina.** La tarifa base de Sepolia rondaba los 100 wei; los 1,5 gwei pagados son la propina que MetaMask propone por defecto. Bajarla a 0,01 gwei abarata cada transacción unas 150 veces.
