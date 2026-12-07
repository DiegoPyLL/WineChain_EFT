# Banco de Preguntas de Preparación — EA3 (DApp WineChain)

## 1. Arquitectura y configuración
* **¿Cómo funciona el modo espectador en `/dapp`?**
  Usa `crearProveedorLectura` (`JsonRpcProvider`) contra la red configurada (Sepolia por defecto) para leer lotes y eventos sin exigir conexión de wallet ni firma.
* **¿Cómo se configura la red o dirección del contrato sin recompilar?**
  Mediante `resolverConfiguracion` (`src/dapp/config.js`), que lee parámetros de consulta en la URL (`?red=local&contrato=0x...&bloque=...`) y aplica validaciones antes de instanciar el contrato.
* **¿Por qué no se usan CDNs ni scripts inline?**
  Por la política `Content-Security-Policy` (`script-src 'self'`), que exige cargar scripts desde el propio origen y empaquetar `ethers` v6 y `@openzeppelin/merkle-tree` por nombre.

## 2. Validación, criptografía y Merkle
* **¿Qué resguardos existen frente a entradas maliciosas o Unicode ambiguo?**
  `normalizarTexto` aplica `NFC` y `trim()`, y `CAMPOS` impone longitudes máximas, rangos numéricos, validación gregoriana de fechas y patrones explícitos antes de construir llamadas o hashes.
* **¿Cómo se calcula y verifica el hash de un certificado?**
  `certificado.js` codifica en UTF-8 el texto normalizado (`NFC`) y calcula el digest `SHA-256` con `crypto.subtle.digest`, comparándolo en formato `bytes32` contra el valor registrado del lote.
* **¿Cómo se verifica la pertenencia de una botella a un lote?**
  `merkle.js` genera la lista determinista de seriales del lote, construye un `StandardMerkleTree` (`['string']`), obtiene la prueba del serial buscado y verifica su inclusión contra `raizMerkle`.

## 3. Wallet, transacciones y accesibilidad / WebMCP
* **¿Qué ocurre si la wallet está en otra red o no tiene agregada la red objetivo?**
  `asegurarRedWallet` intenta `wallet_switchEthereumChain`; si recibe error `4902`, solicita `wallet_addEthereumChain` con los parámetros de `REDES` y reintenta el cambio.
* **¿Cómo se manejan errores de usuario, red y contrato?**
  `traducirErrorContrato` mapea rechazos (`4001` / `ACTION_REJECTED`), falta de fondos, fallos RPC y custom errors a mensajes comprensibles en español, mostrando el resultado en regiones `aria-live="polite"`.
* **¿Qué diferencia hay entre formularios de acción y de consulta respecto a WebMCP?**
  Todos declaran `toolname`, `tooldescription` y `toolparamdescription` en sus campos, pero `toolautosubmit="true"` solo se activa cuando `esConsulta` es `true` para evitar envíos automáticos no deseados de transacciones con efectos en cadena.