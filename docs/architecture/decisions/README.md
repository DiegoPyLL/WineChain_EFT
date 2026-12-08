# Decisiones de arquitectura (ADR)

Un ADR registra **una** decisión técnica con consecuencias: por qué se tomó, qué se descartó y qué cuesta revertirla.

## Reglas

1. Un archivo por decisión: `NNNN-titulo-en-kebab-case.md`, numeración correlativa desde `0001`. [`0000-plantilla.md`](0000-plantilla.md) es el modelo y no es una decisión.
2. **Cada ADR es un nodo aparte.** Además del archivo, tiene su propia nota en el Vault, con el mismo contenido y los enlaces del proyecto. Ver [`development/vault.md`](../../development/vault.md).
3. **Los ADR no se editan.** Una decisión que cambia se registra en un ADR nuevo: el nuevo indica `supersedes` y el anterior pasa a `reemplazada`, con `superseded_by`.
4. Se escribe en pasado y en concreto: qué se decidió, no qué se está evaluando.
5. Si una decisión no tiene alternativas descartadas, probablemente no era una decisión y no necesita ADR.
6. Cada ADR nuevo se añade al índice de abajo.

## Cuándo escribir uno

Elección de framework, base de datos o proveedor · estrategia de renderizado (SSG/SSR/ISR) · modelo de autenticación · introducción de una dependencia difícil de quitar · cualquier cosa que en seis meses alguien preguntará "¿por qué está hecho así?".

## Índice

| # | Decisión | Estado |
| --- | --- | --- |
| [0000](0000-plantilla.md) | Plantilla | Plantilla |
| [0001](0001-stack-web-react-y-vite-prerenderizados.md) | Stack web: React y Vite, prerenderizados a HTML estático | Aceptada |
| [0002](0002-sepolia-para-la-demo-y-besu-en-produccion.md) | Sepolia para la demo y Besu permisionado en producción | Aceptada |
| [0003](0003-hardhat-para-pruebas-y-remix-para-desplegar.md) | Hardhat para las pruebas y Remix para desplegar | Aceptada |
| [0004](0004-dapp-en-sitio-estatico-y-webmcp.md) | La DApp en el mismo sitio estático, con WebMCP | Aceptada; el punto 3, reemplazado por 0009 |
| [0005](0005-pagos-push-con-respaldo-pull.md) | Pagos push con respaldo pull | Aceptada |
| [0006](0006-pruebas-sin-red-y-mock-eip1193.md) | Pruebas de la DApp sin red, con un mock EIP-1193 | Aceptada |
| [0007](0007-sin-datos-personales-en-la-cadena.md) | Ningún dato personal en la cadena: solo hashes y direcciones | Aceptada |
| [0008](0008-la-dapp-se-prueba-contra-el-contrato-compilado.md) | La DApp se prueba contra el contrato compilado | Aceptada |
| [0009](0009-rpc-de-lectura-con-historial-completo.md) | RPC de lectura con historial completo | Aceptada |
