# Despliegue en Remix

Todo se hace en **[Remix IDE](https://remix.ethereum.org)**, en el navegador. Hardhat solo corre las pruebas ([ADR 0003](../architecture/decisions/0003-hardhat-para-pruebas-y-remix-para-desplegar.md)); el despliegue lo firma MetaMask, así que ninguna llave privada pasa por el repositorio.

- **Remix VM** (pasos 1 a 4): una blockchain simulada en el navegador, con cuentas de 100 ETH falsos. Sirve para aprender el flujo y probar las reglas gratis.
- **Sepolia** (paso 5): la red de prueba pública donde queda el contrato de la entrega ([ADR 0002](../architecture/decisions/0002-sepolia-para-la-demo-y-besu-en-produccion.md)). Se usa el mismo Remix, cambiando el entorno a MetaMask.

Cómo funciona el contrato: [architecture/contrato-winechain.md](../architecture/contrato-winechain.md).

---

## 1. Abrir y compilar

1. **Crear el archivo:** en el explorador de archivos de Remix, crea `contracts/WineChain.sol` y pega el contenido de [contracts/WineChain.sol](../../contracts/WineChain.sol). Los imports de OpenZeppelin se descargan solos.
2. **Ajustar el compilador:** en *Solidity Compiler*:
   - *Compiler*: `0.8.28`.
   - *Advanced Configurations* queda como viene: **Enable optimization** sin marcar y *EVM Version* en *default*, que en 0.8.28 es `cancun`.

   Así el contrato pesa 22.393 bytes, bajo el límite de 24.576 que acepta cualquier red (EIP-170). El despliegue registrado en Sepolia se compiló, en cambio, con el optimizador activado (200 runs) y pesa 12.820 bytes: para cargarlo con **At Address** o verificarlo, compila con esos ajustes.
3. **Compilar:** presiona *Compile WineChain.sol*. Debe aparecer un ✓ verde en el ícono.

Son los mismos ajustes de [hardhat.config.js](../../hardhat.config.js), así que el gas que muestra Remix es el de la tabla de costos. Las pruebas usan OpenZeppelin 5.6.1; Remix descarga la última versión 5.x, lo que puede mover el gas en unas decenas.

---

## 2. Conocer Remix

El panel **Deploy & Run Transactions** (ícono *Deploy* en la barra izquierda) tiene todo lo necesario:

| Parte | Para qué sirve |
|-------|----------------|
| **Environment** | La red. **Remix VM** para practicar; **Injected Provider – MetaMask** para Sepolia. **Reset** reinicia Remix VM. |
| **Account** | Quién envía la transacción. Cada participante usa su propia cuenta (tabla del paso 3). |
| **Value** | El ETH que se envía con la transacción, con su unidad (`wei`, `gwei`, `finney` o `ether`). Solo la firma del distribuidor lleva *Value*; todo lo demás va con `0`. |
| Pestaña **Deployed Contracts** | Los botones del contrato. Los naranjos y rojos escriben en la blockchain y gastan gas; los azules (`lote`, `rolDe`, `verificarBotella`…) son consultas gratis. Con la flechita **▾** de cada función se ven sus campos por separado. |
| **Terminal** (abajo) | El resultado de cada acción. Con la flechita **▾** se ve el detalle: *decoded input* (lo que enviaste), *decoded output* (la respuesta) y *logs* (los eventos). |

---

## 3. Un lote de ejemplo en Remix VM

### Cuentas

En *Environment* elige **Remix VM** y presiona **Reset**. Cada rol usa una cuenta del selector *Account*:

| Cuenta | Rol | Dirección |
|--------|-----|-----------|
| Account 1 | Consorcio (despliega y registra) | `0x5B38Da6a701c568545dCfcB03FcB875f56beddC4` |
| Account 2 | Viña | `0xAb8483F64d9C6d1EcF9b849Ae677dD3315835cb2` |
| Account 3 | Transportista | `0x4B20993Bc481177ec7E8f571ceCaE8A9e22C02db` |
| Account 4 | Aduana | `0x78731D3Ca6b7E34aC0F824c42a7cC18A495cabaB` |
| Account 5 | Distribuidor | `0x617F2E2fD72FD9D5503197092aC168c91465E7f2` |
| Account 6 | Oráculo | `0x17F6AD8Ef982297579C203069C1DbfFE4348c372` |

Son las cuentas por defecto de Remix VM. Si tu Remix muestra otras, copia cada una con el ícono junto al selector y reemplázalas en los datos de abajo.

### Desplegar y registrar

1. Con **Account 1**, escribe junto a *Deploy* los plazos `1800, 1800` (30 minutos para firmar y 30 para entregar, para practicar sin apuro), deja *Value* en `0` y presiona **Deploy**.
2. Con **Account 1**, llama `registrarParticipante` una vez por rol. Los roles son números: `1` Viña, `2` Transportista, `3` Aduana, `4` Distribuidor y `5` Oráculo.

   ```
   0xAb8483F64d9C6d1EcF9b849Ae677dD3315835cb2, 1
   0x4B20993Bc481177ec7E8f571ceCaE8A9e22C02db, 2
   0x78731D3Ca6b7E34aC0F824c42a7cC18A495cabaB, 3
   0x617F2E2fD72FD9D5503197092aC168c91465E7f2, 4
   0x17F6AD8Ef982297579C203069C1DbfFE4348c372, 5
   ```

3. **Comprobación:** `rolDe` con la dirección de Account 2 debe devolver `1`.

### Datos del lote `GR2023A`

Lote de 4 botellas de Cabernet Sauvignon, embotellado el 15-03-2025, por 1 finney (0,001 ETH).

| Dato | Valor | De dónde sale |
|------|-------|---------------|
| `codigo` | `GR2023A` | Mayúsculas, dígitos y `-`, de 3 a 20 caracteres |
| `cepa` | `Cabernet Sauvignon` | Hasta 40 bytes |
| `botellas` | `4` | De 1 a 50.000 |
| `embotellado` | `1741996800` | 15-03-2025 00:00 UTC en segundos Unix |
| `hashCertificado` | `0x653b7e552a36697552f7f09a116553f5cb998d56018fb0ed6b29f519f8fc525e` | SHA-256 del texto `Lote: 100 Cabernet 2023` |
| `raizBotellas` | `0xe1c30023db3598b7e8a16fdabf8c72722845bb2fb39b0c7a0078f8ee5ccb9356` | Raíz de Merkle de los seriales `GR2023A-00001` a `GR2023A-00004` |
| `transportista`, `aduana`, `distribuidor` | Accounts 3, 4 y 5 | Deben tener ese rol |
| `precio` | `1000000000000000` | 1 finney en wei |

Con **Account 2** (viña), llama `crearLote` con esta línea:

```
"GR2023A", "Cabernet Sauvignon", 4, 1741996800, 0x653b7e552a36697552f7f09a116553f5cb998d56018fb0ed6b29f519f8fc525e, 0xe1c30023db3598b7e8a16fdabf8c72722845bb2fb39b0c7a0078f8ee5ccb9356, 0x4B20993Bc481177ec7E8f571ceCaE8A9e22C02db, 0x78731D3Ca6b7E34aC0F824c42a7cC18A495cabaB, 0x617F2E2fD72FD9D5503197092aC168c91465E7f2, 1000000000000000
```

En los *logs* aparecen `LoteCreado`, `Firmado` y `Transfer` (el NFT del lote acuñado a la viña). `totalLotes` debe decir `1` y `ownerOf(1)` la dirección de Account 2.

### Firmas

| # | Cuenta | Función | *Value* |
|---|--------|---------|---------|
| 1 | Account 3 (transportista) | `firmar(1)` | `0` |
| 2 | Account 4 (aduana) | `firmar(1)` | `0` |
| 3 | Account 5 (distribuidor) | `firmar(1)` | `1 finney` |

El orden no importa. Con la tercera firma aparece `AcuerdoIniciado` en los *logs*, y `lote(1)` muestra `estado` = `1` (*EnRuta*) y `firmas` = `15` (los cuatro bits).

### Custodia y temperatura

Cada cambio de manos lleva dos firmas: quien tiene el lote lo ofrece con `entregarCustodia` y el siguiente lo acepta con `recibirCustodia`.

| # | Cuenta | Función | Resultado |
|---|--------|---------|-----------|
| 1 | Account 6 (oráculo) | `registrarTemperatura(1, 140)` | Lectura de 14,0 °C, en rango |
| 2 | Account 2 (viña) | `entregarCustodia(1)` | `CustodiaOfrecida`: `lote(1)` muestra `enTraspaso` = `true` |
| 3 | Account 3 (transportista) | `recibirCustodia(1)` | `ownerOf(1)` pasa a Account 3 |
| 4 | Account 6 | `registrarTemperatura(1, 152)` | Lectura en rango |
| 5 | Account 3 | `entregarCustodia(1)` | Ofrece el lote a la aduana |
| 6 | Account 4 (aduana) | `recibirCustodia(1)` | `ownerOf(1)` pasa a Account 4 |
| 7 | Account 4 | `entregarCustodia(1)` | Ofrece el lote al distribuidor |
| 8 | Account 5 (distribuidor) | `recibirCustodia(1)` | `LoteEntregado`: `estado` = `2` y Account 2 recibe 0,001 ETH |

### Venta de una botella

Con **Account 5**, llama `marcarVendida` con el serial y su prueba:

| Serial | Prueba de Merkle |
|--------|------------------|
| `GR2023A-00001` | `["0xe7cdad07a71cfe3e0af0fe7eca140825a5650a30902b0b1c649ecddf140c3d68","0x7301d2a2363e5c2e4840873e11684bb8aa0547c7b8238f3b3aa027faced771fc"]` |
| `GR2023A-00002` | `["0x044e5378de32459ffa4bceae1976059ae0882541bbe07a1fef5471db8a42b301","0x4633ab548332a41b36bf47c98c0974884ab43b254b948728b157ac7bf3c12402"]` |
| `GR2023A-00003` | `["0x62674f9ccb164b333e129add1dca2b029d93fab47d9b77f38979c957e8caa966","0x7301d2a2363e5c2e4840873e11684bb8aa0547c7b8238f3b3aa027faced771fc"]` |
| `GR2023A-00004` | `["0x1fbf0ae3d710290771953e2c13eca3addc89e7611cb0dc54f2faec228b077b31","0x4633ab548332a41b36bf47c98c0974884ab43b254b948728b157ac7bf3c12402"]` |

Por ejemplo:

```
1, "GR2023A-00001", ["0xe7cdad07a71cfe3e0af0fe7eca140825a5650a30902b0b1c649ecddf140c3d68","0x7301d2a2363e5c2e4840873e11684bb8aa0547c7b8238f3b3aa027faced771fc"]
```

- `verificarBotella` con la misma línea devuelve `autentica: true` y `vendida: false` antes de la venta, y `true, true` después.
- La misma llamada a `marcarVendida` por segunda vez revierte con `BotellaYaVendida`: así se detecta una botella clonada.
- `lote(1)` muestra `hashCertificado` = `0x653b…525e`, el SHA-256 de `Lote: 100 Cabernet 2023`. Un certificado alterado no coincide: el de `Lote: 100 Cabernet 2024` da `0xc428bf80f105af1aab37999462f60273f49eaafd202d052308713dd91143e772`.

Los seriales, la raíz y las pruebas salen de `StandardMerkleTree` de `@openzeppelin/merkle-tree`, igual que en la DApp y en las pruebas, que los verifican contra el contrato.

### Leer el estado

| Consulta | Qué muestra |
|----------|-------------|
| `lote(id)` | Todos los datos del lote. `estado`: `0` esperando firmas · `1` en ruta · `2` entregado · `3` comprometido · `4` cancelado. `tramo`: índice del custodio en `cadena` (`0` viña … `3` distribuidor). `enTraspaso`: `true` si el custodio ofreció el lote y el siguiente aún no lo recibe. `plazo`: hora límite de la fase, en segundos Unix |
| `ownerOf(id)` | Quién tiene la custodia del lote (el dueño del NFT) |
| `rolDe(dirección)` | Rol de la cuenta |
| `pendientes(dirección)` | Pagos que quedaron por retirar con `retirar` |
| `totalLotes` | Lotes creados |

El historial completo (cada firma, lectura, custodia y venta) queda en los eventos, en los *logs* de la terminal.

---

## 4. Probar las reglas

Cada prueba parte del estado que indica. Para crear lotes nuevos usa la línea de `crearLote` con otro código (`GR2023B`, `GR2023C`…), porque un código no se repite. El rechazo aparece en la terminal como *Error provided by the contract*, con el nombre del error y sus parámetros. Qué significa cada uno: [contrato-winechain.md](../architecture/contrato-winechain.md) § 2.

| Prueba | Cómo | Resultado |
|--------|------|-----------|
| Crear sin ser viña | Account 3 llama `crearLote` | `RolIncorrecto`: Account 3 no tiene el rol `1` |
| Repetir el código | Account 2 crea otra vez `GR2023A` | `CodigoUsado` |
| Código inválido | `crearLote` con `"gr2023a"` | `CodigoInvalido` |
| Firmar sin ser parte | Account 6 llama `firmar` | `NoTeCorresponde` |
| Firmar dos veces | Account 3 firma de nuevo | `YaFirmaste` |
| Depositar otro monto | Account 5 firma con *Value* `2 finney` | `MontoIncorrecto`, con `esperado` = `1000000000000000` |
| Recibir sin oferta | Con el lote en ruta, Account 3 recibe antes de que la viña lo ofrezca | `TraspasoNoOfrecido` |
| Ofrecer sin tener el lote | Con el lote en ruta, Account 3 llama `entregarCustodia` | `NoTeCorresponde` |
| Recibir fuera de orden | La viña ofreció el lote y Account 4 lo recibe | `NoTeCorresponde` |
| Participante dado de baja | Account 1 registra a Account 3 con rol `0` y Account 3 firma o recibe | `RolIncorrecto`: Account 3 ya no tiene el rol `2` |
| Lectura falsa | Account 3 llama `registrarTemperatura` | `RolIncorrecto`: Account 3 no tiene el rol `5` |
| Falla térmica | Con un lote en ruta, Account 6 registra `170` | `FallaTermica`, `estado` = `3`, `responsableFalla` = custodio y Account 5 recupera el depósito |
| Vender sin entregar | Account 5 llama `marcarVendida` con el lote en ruta | `EstadoIncorrecto`, con `actual` = `1` (en ruta) |
| Serial falso | `marcarVendida(1, "GR2023A-00005", <prueba de la 00001>)` | `BotellaAjena` |
| Sacar el NFT de la cadena | Account 2 llama `transferFrom(Account 2, Account 6, 1)` | `NoTransferible` |
| Autorizar a otro a moverlo | Account 2 llama `approve(Account 6, 1)` | `NoTransferible` |
| Reclamar antes de tiempo | `reclamarTimeout` con el plazo vigente | `PlazoVigente` |

**Timeouts.** Despliega otro contrato con plazos cortos, `60, 180` (1 minuto para firmar y 3 para entregar, que alcanzan para varios traspasos), y registra de nuevo a los participantes. Remix VM usa la hora real, así que hay que esperar a que venza el plazo antes de llamar `reclamarTimeout`, que puede llamar cualquier cuenta:

| Caso | Cómo | Resultado |
|------|------|-----------|
| Firmas incompletas, sin depósito | Solo la viña crea el lote | `LoteCancelado`, `estado` = `4` |
| Firmas incompletas, con depósito | La viña crea y Account 5 firma con `1 finney` | `estado` = `4` y Account 5 recupera el depósito |
| Entrega vencida | Las cuatro firmas y el traspaso de la viña a Account 3; nadie más | `EntregaVencida`, `estado` = `3`, `responsableFalla` = Account 3 y Account 5 recupera el depósito |
| Traspaso sin recibir | Lo mismo, y Account 3 ofrece el lote a la aduana, que no lo recibe | `responsableFalla` = Account 4 (aduana) y Account 5 recupera el depósito |
| El distribuidor no recibe | El lote llega hasta la aduana, que lo ofrece, y Account 5 no lo recibe | `responsableFalla` = Account 5 y **Account 2 (viña) cobra**: no confirmar la recepción no le sirve al distribuidor |

---

## 5. Desplegar en Sepolia (entrega)

Es lo mismo que en Remix VM, pero en una red pública: cada transacción la firma MetaMask y queda visible en Etherscan.

### 5.1 Preparar MetaMask

1. **Activar Sepolia:** instala la extensión MetaMask y, en el selector de redes, activa *Mostrar redes de prueba* y elige **Sepolia**.
2. **Crear las cuentas:** crea **6 cuentas solo de prueba**, una por rol: consorcio, viña, transportista, aduana, distribuidor y oráculo. Ponles ese nombre en MetaMask. No uses cuentas con fondos reales.
3. **Pedir ETH de Sepolia** (gratis) para la cuenta del consorcio en un faucet, por ejemplo:
   - [Google Cloud Web3 Faucet](https://cloud.google.com/application/web3/faucet/ethereum/sepolia): solo pide iniciar sesión con Google.
   - [Sepolia PoW Faucet](https://sepolia-faucet.pk910.de): se «mina» en el navegador unos minutos y no pide cuenta.
4. **Repartir:** desde la cuenta del consorcio, envía una parte a cada cuenta. El distribuidor necesita además el precio de cada lote.

**¿Cuánto se necesita?** Sepolia cobra bastante más gas que lo que mide Hardhat ([contrato-winechain.md](../architecture/contrato-winechain.md) § 5). El despliegue registrado gastó 20.373.416 de gas y `crearLote` 2.020.226. Con la propina que pone MetaMask por defecto (1,5 gwei), eso es 0,031 ETH y 0,003 ETH.

- **Casi todo el precio es la propina.** La tarifa base de Sepolia ronda los 100 wei. Si al confirmar en MetaMask editas el gas y bajas la propina (*priority fee*) a 0,01 gwei, cada transacción cuesta unas 150 veces menos y entra igual, porque los bloques no van llenos.
- **Con 0,05 ETH alcanza** para desplegar con la propina por defecto y registrar los roles y un lote. Los depósitos no se pierden: el precio vuelve a una de tus cuentas.
- **Usa cuentas estándar, no la cuenta inteligente de MetaMask.** Con la cuenta inteligente (EIP-7702), cada llamada pasa primero por un contrato de MetaMask: gasta más gas (unos 307.000 por registro, contra 46.203 directo) y en Etherscan la transacción figura dirigida a ese contrato, no a WineChain (§ 5.6).

### 5.2 Desplegar

1. Compila como en el paso 1.
2. En *Environment*, elige **Injected Provider – MetaMask** y acepta la conexión. *Account* debe mostrar la cuenta del consorcio y la red debe ser Sepolia (`11155111`).
3. Escribe los plazos `1800, 3600` (30 minutos para firmar y 1 hora para entregar). Si en la demo quieres mostrar un timeout, despliega aparte con `120, 120`. El despliegue registrado usó `100, 100`: sirve para mostrar el contrato y que un lote sin las cuatro firmas no sale, pero no alcanza para recorrer un acuerdo completo, que necesita unas diez transacciones dentro de los plazos.
4. Deja *Value* en `0`, presiona **Deploy** y confirma en MetaMask.
5. Copia la **dirección del contrato** desde *Deployed Contracts*. En la terminal está el enlace a la transacción en Sepolia Etherscan.

### 5.3 Verificar el código

En el *Plugin Manager* de Remix, activa **Contract Verification**. Elige Sepolia, pega la dirección y los argumentos del constructor (los plazos que usaste) y verifica en Etherscan. Etherscan pide una [API key gratuita](https://etherscan.io/myapikey). Los ajustes del compilador deben ser los mismos del despliegue. El registrado (tabla al final) se compiló con 0.8.28, EVM `cancun` y el **optimizador activado con 200 runs**, y sus argumentos del constructor son `100, 100`. Se comprobó compilando el repositorio con esos ajustes: el código desplegado es idéntico, salvo los valores inmutables y los metadatos.

Con el código verificado, cualquiera puede leer en Etherscan el contrato que guarda los depósitos y llamar sus consultas desde la pestaña *Read Contract*.

### 5.4 Registrar a los participantes

Desde la cuenta del consorcio, llama `registrarParticipante` con la dirección de cada cuenta de MetaMask y su rol (`1` a `5`, como en el paso 3). Para cambiar de cuenta, elígela en MetaMask: el *Account* de Remix se actualiza solo. Si alguien participa desde otro computador, abre Remix, compila, elige *Injected Provider – MetaMask* y carga el contrato con **At Address** pegando la dirección.

### 5.5 Demo: los tres casos

Necesita un despliegue con plazos largos (paso 5.2): con los `100, 100` del despliegue registrado no alcanza, y para eso está Remix VM (paso 3). Usa los datos del paso 3 cambiando las direcciones por las de MetaMask. La raíz y las pruebas de Merkle sirven igual, porque dependen solo de los seriales.

1. **Un lote que llega bien:** `GR2023A`, las cuatro firmas (el distribuidor con *Value* `1 finney`), dos lecturas en rango y los tres traspasos, cada uno con `entregarCustodia` y `recibirCustodia`. La viña recibe el pago.
2. **Un lote con falla térmica:** `GR2023B`, las cuatro firmas, un traspaso y una lectura de `170`. El distribuidor recupera el depósito y el custodio queda como responsable.
3. **Una venta doble rechazada:** en el lote `GR2023A`, `marcarVendida` con `GR2023A-00001` dos veces. La segunda revierte con `BotellaYaVendida`. Remix avisa antes de enviarla que va a fallar: para que la transacción fallida quede en Etherscan, envíala igual.

Cada transacción en Sepolia tarda unos 12 segundos en confirmarse. Espera la confirmación antes de la siguiente.

### 5.6 Revisar en Etherscan

En `https://sepolia.etherscan.io/address/<DIRECCION>`:

- **Transactions:** cada `crearLote`, `firmar`, `entregarCustodia`, `recibirCustodia` y `marcarVendida`, con la wallet que la firmó.
- **Events:** todos los eventos del contrato, con el id del lote (trazabilidad).
- **Internal Txns:** el pago a la viña y los reembolsos al distribuidor (pago automático).
- **Token Transfers (ERC-721):** el NFT `WCL` pasando de la viña al transportista, a la aduana y al distribuidor.
- **Contract:** el código verificado (✓).

Las transacciones enviadas con la cuenta inteligente de MetaMask no aparecen en *Transactions*: figuran dirigidas al contrato de MetaMask, que llamó a WineChain por dentro. Sus efectos sí se ven en *Events* y *Token Transfers*. Así ocurrió con los registros y el lote del despliegue registrado.

### 5.7 Registrar el despliegue

1. Completa la tabla de abajo.
2. Pon la dirección del contrato en `src/dapp/config.js`, en `CONFIG_DEFECTO.contrato`, y la misma dirección en las pruebas que la comprueban (`tests/dapp/config.test.js`, `tests/dapp/dapp.test.js` y `tests/main.test.js`). Después publica el sitio. Desde ahí `/dapp` lee ese contrato y deja de mostrar el aviso de contrato sin desplegar.
3. Antes de publicar, se puede probar sin tocar el código: abre `/dapp?contrato=<DIRECCION>`.
4. En `/dapp`, consulta el lote 1: la ficha debe mostrar los mismos datos que `lote(1)` en Remix, y el historial, los mismos eventos que Etherscan.

La DApp arma los seriales, la raíz de Merkle y el hash del certificado igual que esta guía, así que un lote creado en Remix se verifica en la DApp y al revés.

---

## 6. Capturas para el informe

El despliegue registrado en Sepolia muestra el contrato, los roles y la creación de un lote. Con plazos de 100 segundos no alcanza para el acuerdo completo, así que esas capturas salen de Remix VM (pasos 3 y 4), con el mismo contrato.

**En Sepolia (despliegue registrado):**

- [ ] Remix con el contrato compilado (✓) y el despliegue en Sepolia con la dirección.
- [ ] La transacción de despliegue en Sepolia Etherscan.
- [ ] La pestaña *Contract* de Etherscan con el código verificado (✓), después del paso 5.3.
- [ ] La pestaña *Events* con `ParticipanteRegistrado` y `LoteCreado`.
- [ ] La pestaña *Token Transfers (ERC-721)* con el NFT `WCL #1` acuñado a la viña.

**En Remix VM (el acuerdo completo):**

- [ ] Las cuatro firmas, con la del distribuidor llevando el depósito (*Value*), y `AcuerdoIniciado` en los *logs*.
- [ ] Los traspasos de custodia con `CustodiaOfrecida`, `CustodiaRecibida` y `Transfer` del NFT.
- [ ] `LoteEntregado` y el pago a la viña (el saldo de su cuenta sube en el precio).
- [ ] La falla térmica: `FallaTermica` con el responsable y el reembolso al distribuidor.
- [ ] La venta doble rechazada con `BotellaYaVendida` (doble gasto).
- [ ] Las pruebas del paso 4, con el error en la terminal.

---

## 7. Solución de problemas

| Problema | Solución |
|----------|----------|
| *"invalid BytesLike value"* o *"invalid address"* | Un hash o una dirección quedaron incompletos. Un `bytes32` es `0x` seguido de 64 caracteres; una dirección, de 40 |
| Un `bytes32[]` no se acepta | La prueba va entre corchetes y cada hash entre comillas: `["0x…","0x…"]` |
| `RolIncorrecto` | La `cuenta` del error no tiene el rol `esperado`: el consorcio no la registró, la registró con otro rol o la dio de baja. Revisa `rolDe` |
| `NoTeCorresponde` | La cuenta elegida no ocupa el puesto que pide la acción: ofrece quien tiene el lote (`ownerOf(id)`), recibe el siguiente de la cadena y vende el distribuidor del lote |
| `EstadoIncorrecto` | La acción no corresponde a la fase del lote. `actual` es la fase, como en `lote(id).estado` |
| `MontoIncorrecto` | El *Value* no es el `esperado`: el distribuidor deposita el precio exacto, cuidando la unidad (`finney` y no `ether`), y los demás firman con `0` |
| `FechaInvalida` | La fecha de embotellado es `0` o está en el futuro |
| `PlazoVencido` | Pasó el plazo: llama `reclamarTimeout` y crea otro lote |
| `TraspasoNoOfrecido` | Quien tiene el lote todavía no lo ofrece: primero `entregarCustodia` desde su cuenta |
| `PlazoInvalido` | Un plazo del constructor está fuera de 60 a 31.536.000 segundos (365 días) |
| `BotellaAjena` | El serial y la prueba no corresponden, o la raíz del lote es otra |
| Remix avisa que la estimación de gas falló | La transacción va a revertir: lee el error y presiona *Cancel*, salvo que quieras dejarla en Etherscan |
| Remix VM: desaparecieron el contrato y los saldos | Se recargó la página o se presionó *Reset*: Remix VM parte de cero y hay que desplegar de nuevo |
| Sepolia: Remix no muestra la cuenta de MetaMask | Elige *Injected Provider – MetaMask*, acepta la conexión y revisa que MetaMask esté en Sepolia |
| Sepolia: falta ETH para el gas | Pide más en un faucet o baja la propina de MetaMask a 0,01 gwei (paso 5.1) |
| Sepolia: las transacciones no aparecen en *Transactions* del contrato | MetaMask usa la cuenta inteligente: cada llamada va a su contrato y llega a WineChain por dentro. Míralas en *Events*, o vuelve a una cuenta estándar en los ajustes de la cuenta (paso 5.6) |
| Remix: `At Address` carga el contrato pero las llamadas fallan o Etherscan no lo verifica | Compila con los mismos ajustes del despliegue: el registrado usa el optimizador con 200 runs |

---

## Despliegue registrado

| Dato | Valor |
|------|-------|
| Red | Sepolia (`11155111`) |
| Dirección del contrato | [`0x3f98B931C6833fA4861D6093C45003CB05acAAbF`](https://sepolia.etherscan.io/address/0x3f98B931C6833fA4861D6093C45003CB05acAAbF) |
| Bloque de despliegue (`bloqueDespliegue`) | 12.304.822 |
| Transacción de despliegue | [`0xc652da34dc2b836aadd11dc0f5c7dbf5de62dde74f73db76453e9997bd208d08`](https://sepolia.etherscan.io/tx/0xc652da34dc2b836aadd11dc0f5c7dbf5de62dde74f73db76453e9997bd208d08) |
| Plazos del constructor | `100, 100`: 100 segundos para firmar y 100 para entregar |
| Compilador | Solidity 0.8.28, EVM `cancun`, optimizador activado con 200 runs: 12.820 bytes |
| Consorcio | `0x6cAE120E7711897868cC76A12F375BbC2Fb324cc`, que desplegó desde Remix con MetaMask |
| Gas del despliegue | 20.373.416, a 1,5 gwei: 0,0306 ETH |
| Fecha | 09-12-2026, 21:51 UTC |
| Código verificado en Etherscan | Pendiente (paso 5.3) |

### Transacciones después del despliegue

Las cinco se enviaron con la cuenta inteligente de MetaMask, así que en Etherscan figuran dirigidas a su contrato (`0xdb9B1e94B5b69Df7e401DDbedE43491141047dB3`) y no aparecen en *Transactions* de WineChain (paso 5.6). Sus eventos sí.

| Bloque | Acción | Transacción | Gas |
|-------:|--------|-------------|----:|
| 12.304.906 | `registrarParticipante`: el consorcio como viña (`1`) | `0xf7a2a40a25f68675f28b01026a159082d4e5e5cd0f94b39b6e5d85199df4374f` | 350.261 |
| 12.304.908 | `registrarParticipante`: `0x89C9…1502` como distribuidor (`4`) | `0x10024f54f62a42f72fe03c67615e650d5c9f51036b9972083462a575949e1647` | 307.243 |
| 12.304.910 | `registrarParticipante`: `0xbdd2…4359` como transportista (`2`) | `0xc3e949d8cf6f9fb0d95b5c55eb16cba03e038b003e7d21ac2027c68bfeef82ad` | 307.231 |
| 12.304.913 | `registrarParticipante`: `0xC1F8…9597` como aduana (`3`) | `0x67d7a18bbc9cd524817860f0dd1dfa84f9add811322f72880bd242d9b99c39f9` | 307.255 |
| 12.304.940 | `crearLote`: lote #1 `ESTO-ES-UN-LOTE`, 12 botellas, y el NFT `WCL #1` acuñado a la viña | `0x7ccf392d39480e7e3ab02f1a0d03bbbe8d099f064635d56067bae329a44092ce` | 2.020.226 |

El lote #1 quedó en `PendienteFirmas`: el transportista, la aduana y el distribuidor no firmaron dentro de los 100 segundos, así que el acuerdo no empezó. Su plazo venció el 09-12-2026 a las 22:18 UTC; `reclamarTimeout(1)` lo pasaría a `Cancelado`.
