# Arquitectura de la DApp

> Actualizado: 09-12-2026

La DApp vive en `/dapp`, dentro del mismo sitio estático que la portada ([ADR 0004](decisions/0004-dapp-en-sitio-estatico-y-webmcp.md)). No tiene servidor: lee el contrato por un RPC público y firma con la wallet de cada participante. Cómo funciona el contrato: [contrato-winechain.md](contrato-winechain.md).

## Componentes

```mermaid
flowchart LR
  P[Persona o agente IA] -->|formularios WebMCP| D[DApp en /dapp<br>HTML prerenderizado + dapp.js]
  D -->|lee sin wallet| R[RPC público de Sepolia<br>Tenderly]
  D -->|firma cada acción| M[MetaMask<br>llave privada del rol]
  M -->|transacción firmada| S[Sepolia]
  R --> S
  S --> C[Contrato WineChain<br>ERC-721 + acuerdo + Merkle]
  C -->|eventos| E[Etherscan<br>auditoría pública]
```

| Pieza | Rol en una DApp | En WineChain |
| --- | --- | --- |
| Contrato | El *backend*: reglas y estado, que nadie puede editar por detrás | `contracts/WineChain.sol` en Sepolia |
| Token | Representa un activo y su dueño | El lote es un NFT ERC-721 que pasa al que tiene la custodia |
| Oráculo | Trae datos del mundo real | Una wallet con rol `Oraculo` registra la temperatura del contenedor |
| Wallet | Guarda la llave y firma | MetaMask, una cuenta por rol |
| Interfaz | Lee el contrato y arma las transacciones | `/dapp`, sin servidor |
| Explorador | Auditoría de cualquiera | Etherscan: transacciones, eventos y transferencias del NFT |

## Qué hace la página

1. **Red y wallet.** Muestra la red y el contrato. Sin wallet está en modo espectador: lee, pero no firma. Al conectar MetaMask muestra la cuenta, su rol y sus pagos pendientes, y ofrece retirarlos.
2. **Consultar y verificar**, sin wallet:
   - **Consultar un lote:** estado, términos, quién lo tiene, quién firmó, lecturas, plazo, responsable de una falla e historial con enlaces a Etherscan.
   - **Verificar una botella:** arma la prueba de Merkle del serial y pregunta a `verificarBotella` si es del lote y si ya se vendió.
   - **Verificar un certificado:** calcula el SHA-256 del texto y lo compara con `hashCertificado`.
3. **Operar el acuerdo**, cada acción con la wallet que corresponde: registrar participantes (consorcio), crear el lote (viña), firmar (transportista, aduana y distribuidor, que deposita el precio), entregar y recibir la custodia, registrar la temperatura (oráculo), vender una botella (distribuidor) y reclamar un plazo vencido (cualquiera).

Lo que pide la pauta para la aplicación, punto por punto:

| Ítem de la pauta | Dónde está en `/dapp` |
| --- | --- |
| Participantes | «Registrar un participante» y la cadena de cada lote en su ficha |
| Términos y condiciones | «Crear un lote» los fija; la ficha los muestra, con el rango de 12 a 16 °C |
| Funciones | Los ocho formularios de «Operar el acuerdo» |
| Estado | La ficha del lote: fase, custodio, firmas, lecturas e historial |
| Firma digital para iniciar | «Firmar el acuerdo»: con la cuarta firma el lote sale en ruta |

## Módulos

| Archivo | Qué hace |
| --- | --- |
| `src/paginas/Dapp.jsx` | El HTML de la página, prerenderizado. Cada formulario declara su acción y sus anotaciones WebMCP |
| `src/components/Formulario.jsx`, `Campo.jsx` | Formularios y campos a partir del contrato de cada campo |
| `src/lib/campos.js` | El contrato de cada campo: etiqueta, largo, formato y mensaje de error, con las reglas del contrato inteligente. Devuelve el valor ya convertido: wei, décimas de °C, segundos Unix |
| `src/dapp/dapp.js` | Une la página con el contrato: valida, firma, pinta la ficha y responde a los agentes |
| `src/dapp/contrato.js` | El ABI que usa la DApp: funciones, eventos y errores |
| `src/dapp/cadena.js` | El proveedor de lectura, la conexión con MetaMask, el envío de transacciones y los eventos de un lote |
| `src/dapp/merkle.js` | Los seriales de un lote (`<código>-00001`…) y su árbol de Merkle, el mismo `StandardMerkleTree` que verifica el contrato |
| `src/dapp/certificado.js` | El SHA-256 del certificado, con Web Crypto |
| `src/dapp/vista.js` | Formatos (`Intl`, es-CL), la ficha del lote, el texto de cada evento y los mensajes de cada error del contrato |
| `src/dapp/dominio.js`, `redes.js`, `config.js` | Los nombres del contrato, las redes y la dirección del contrato desplegado |

`src/main.js` importa `dapp.js` solo si la página tiene `[data-dapp]`: la portada descarga 1,5 KB de JavaScript y no los 420 KB de ethers y Merkle.

## Decisiones de diseño

- **Lo que firma, lo decide el contrato.** La DApp valida antes para no gastar gas, con las mismas reglas, pero cada rechazo del contrato se traduce a un mensaje claro: `BotellaYaVendida` se lee «Esa botella ya se vendió: un serial que se vende dos veces es una botella clonada».
- **El distribuidor no escribe el depósito.** Al firmar, la DApp lee el precio del lote y lo agrega si la wallet es la del distribuidor.
- **Un serial ajeno no tiene prueba.** La DApp manda una prueba vacía y es el contrato quien responde `BotellaAjena`.
- **Nada de la cadena se interpreta como HTML.** La ficha y el historial se escriben con `textContent` y nodos.
- **Con la wallet conectada, se lee por su nodo**, para ver al instante lo que se acaba de firmar. Sin wallet, por el RPC de Tenderly, que guarda el historial completo ([ADR 0009](decisions/0009-rpc-de-lectura-con-historial-completo.md)).
- **Al cambiar de cuenta en MetaMask**, la DApp se reconecta con la nueva: en la demo se pasa de un rol a otro sin recargar.
- **WebMCP declarativo.** Cada formulario lleva `toolname` y `tooldescription`, y cada campo `toolparamdescription`. Las tres consultas llevan `toolautosubmit`; las acciones que firman las envía la persona. A un agente se le responde con `respondWith` el mismo mensaje que ve la persona.

## Límites conocidos

- **Árboles grandes.** Armar el árbol de 50.000 botellas toma unos 5 segundos y bloquea la página. La raíz se calcula en vivo hasta 1.000 botellas; más allá, al crear el lote, con un aviso antes. Cada árbol se calcula una vez por lote. El siguiente paso sería un Web Worker.
- **El historial depende del RPC.** Si no responde, la ficha sigue funcionando y remite a Etherscan.

## Configuración

La dirección del contrato está en `src/dapp/config.js` (`CONFIG_DEFECTO`): la del contrato desplegado en Sepolia, `0x3f98B931C6833fA4861D6093C45003CB05acAAbF` ([despliegue registrado](../development/despliegue-remix.md#despliegue-registrado)). Para probar otra sin compilar: `/dapp?contrato=0x…`, o `/dapp?red=local&contrato=0x…` contra un nodo de Hardhat. Un valor inválido se ignora.

## Pruebas

- `tests/contracts/dapp.test.js` (Hardhat) recorre el acuerdo completo con el ABI y los módulos de la DApp sobre el contrato compilado ([ADR 0008](decisions/0008-la-dapp-se-prueba-contra-el-contrato-compilado.md)).
- `tests/dapp/` (Vitest) prueba cada módulo sin red, con dobles de la wallet y del contrato ([ADR 0006](decisions/0006-pruebas-sin-red-y-mock-eip1193.md)). `dapp.test.js` monta el HTML real de `Dapp.jsx` en jsdom.
