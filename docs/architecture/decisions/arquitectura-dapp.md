# Arquitectura de la DApp — WineChain (`/dapp`)

## 1. Propósito y alcance
La ruta `/dapp` implementa la interfaz web de operación y verificación para la trazabilidad de lotes vitivinícolas exportados sobre Ethereum (Sepolia y red local Hardhat), manteniendo la misma arquitectura de sitio estático prerenderizado y sin dependencias de CDN.

## 2. Capas y módulos

* **Validación y normalización (`src/lib/campos.js`):**
  * Aplica normalización Unicode `NFC` y `trim()` antes de evaluar cualquier entrada.
  * Centraliza `LIMITES`, `PATRONES` y `CAMPOS` con `Object.freeze`, devolviendo `{ valido, valor, error }` y tipos normalizados (`BigInt`, centésimas de °C, mayúsculas, etc.).
  * Expone `validarFormulario(datos, nombresCampos)` para validar conjuntos de campos y reportar `primerError`.
* **Criptografía y verificación (`src/dapp/certificado.js` y `src/dapp/merkle.js`):**
  * `certificado.js` calcula digests SHA-256 mediante Web Crypto (`crypto.subtle.digest`) sobre texto normalizado (`NFC`) y verifica correspondencia contra hashes `bytes32`.
  * `merkle.js` genera seriales deterministas (`CODIGO:CORRELATIVO`), construye árboles con `StandardMerkleTree.of(hojas, ['string'])` de `@openzeppelin/merkle-tree`, extrae pruebas de inclusión y verifica seriales contra la raíz.
* **Configuración, contrato y red (`src/dapp/config.js`, `src/dapp/contrato.js`, `src/dapp/cadena.js`):**
  * `config.js` resuelve `red`, `direccionContrato` y `bloqueDespliegue` desde valores por defecto y query params (`?red=local&contrato=0x...&bloque=...`).
  * `contrato.js` define enums de estado y rol, catálogo de redes (`sepolia` y `local`), `redPorChainId`, `ABI_WINECHAIN` y `conectarContrato(runner, opciones)` con `ethers` v6 importado por nombre.
  * `cadena.js` separa el proveedor de solo lectura (`crearProveedorLectura` con `JsonRpcProvider` para modo espectador) de la conexión con wallet (`conectarWallet` con `BrowserProvider` y cambio/alta automática de red EIP-1193 `4902`), envío de transacciones (`enviarTransaccion`) y lectura de eventos (`leerEventosDesdeDespliegue`).
* **Presentación y traducción de errores (`src/dapp/vista.js`):**
  * Formatea direcciones cortas, enlaces al explorador, cantidades, temperaturas en centésimas (`°C`), montos en ETH/wei, fechas y CLP con `Intl`.
  * Traduce rechazos de wallet (`4001` / `ACTION_REJECTED`), fallos de fondos/RPC y errores de contrato a mensajes claros en español.
* **Componentes UI y WebMCP (`src/components/Campo.jsx`, `src/components/Formulario.jsx`, `src/paginas/Dapp.jsx`, `src/dapp/dapp.js`):**
  * `Campo.jsx` vincula etiquetas, inputs, `aria-invalid`, `aria-describedby`, `role="alert"` y `toolparamdescription` desde `CAMPOS`.
  * `Formulario.jsx` expone `data-accion`, `toolname`, `tooldescription`, `toolautosubmit="true"` solo en consultas (`esConsulta`), y región `aria-live="polite"`.
  * `Dapp.jsx` y `dapp.js` orquestan el modo espectador, conexión de wallet, creación/firma/custodia/oráculo/venta/retiro, consulta de lote (estado, custodio, firmas, lecturas y eventos) y verificación de botella y certificado.
* **Sitio, prerender y seguridad (`src/lib/meta.js`, `src/lib/seguridad.js`, `src/paginas/rutas.js`, `src/main.js`):**
  * `meta.js` registra `/dapp` con `archivo: 'dapp.html'`, `actualizada` en `DD-MM-AAAA`, título `<= 60` caracteres y descripción de `120–160` caracteres.
  * `seguridad.js` mantiene `script-src 'self'` (sin CDN ni scripts inline) y añade `https://ethereum-sepolia-rpc.publicnode.com` a `connect-src`.
  * `rutas.js` asocia `'/dapp'` a `Dapp` en `COMPONENTES`.
  * `main.js` inicializa la DApp únicamente cuando existe `[data-dapp]` en el DOM.

## 3. Flujos operativos clave
1. **Modo espectador y consulta:** Carga `/dapp` sin wallet, instancia proveedor de lectura para la red configurada y permite consultar lotes y verificar certificados/botellas.
2. **Creación y trazabilidad:** Valida entradas, calcula hash SHA-256 y raíz de Merkle, envía la transacción con `BrowserProvider` + `Signer`, espera recibo y refresca estado y eventos.
3. **Alineación con Lote 1:** Cuando entre el artefacto final del contrato del Lote 1, se actualizan dirección/bloque por defecto en `config.js`, firmas/eventos en `ABI_WINECHAIN` (`contrato.js`) y nombres de custom errors en `vista.js`.