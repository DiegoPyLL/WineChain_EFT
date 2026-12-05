# ADR 0006: Pruebas unitarias y de UI deterministas sin red mediante mock EIP-1193

* **Estado:** Aceptado
* **Fecha:** 2026-12-03

## Contexto
Las pruebas automatizadas de la DApp deben ejecutarse en entornos CI o locales aislados, sin depender de nodos RPC externos, faucets de Sepolia ni extensiones reales de navegador como MetaMask, garantizando repetibilidad y alta cobertura.

## Decisión
1. Diseñar todas las pruebas unitarias y de componentes (`tests/lib/**`, `tests/dapp/**`, `tests/components/**`, `tests/main.test.js`, `tests/paginas/**`) sin llamadas de red reales.
2. Simular wallets y proveedores mediante un objeto EIP-1193 falso determinista (`request` para `eth_requestAccounts`, `eth_chainId`, `wallet_switchEthereumChain` y `wallet_addEthereumChain`) y dobles inyectados para `contratoLectura` / `contratoEscritura`.
3. Probar explícitamente casos válidos, inválidos, valores límite y entradas hostiles en `campos.js`, cálculo/verificación SHA-256 y árboles de Merkle, traducciones de error y estados de UI/accesibilidad.

## Consecuencias
* **Positivas:** Ejecución rápida y determinista en cualquier entorno; control total sobre códigos de error (`4001`, `4902`, `INSUFFICIENT_FUNDS`, `NETWORK_ERROR` y custom errors).
* **Compensaciones:** Los mocks deben mantenerse alineados con las firmas y eventos acordados con el contrato del Lote 1; la validación contra un nodo real queda reservada para pruebas de integración/demo en Sepolia o red local.