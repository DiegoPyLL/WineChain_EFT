# WineChain

DApp de trazabilidad para la exportación de vino, desarrollada para la Evaluación Final Transversal de Fundamentos de Blockchain (BCY0010, Duoc UC). Parte del caso de estudio Viña WineChain: un lote de 50.000 botellas, valorado en USD 2,5 millones, rechazado en Shanghái y Singapur por daño térmico, y botellas clonadas que circulan con la marca.

Cada lote se convierte en un **acuerdo entre cuatro participantes** (viña, transportista, aduana y distribuidor) y en un **NFT ERC-721** que viaja con la custodia. El distribuidor deposita el pago al firmar; un oráculo registra la temperatura del contenedor; si el lote llega entre 12 y 16 °C, la viña cobra, y si no, el contrato deja escrito quién lo tenía cuando se rompió la cadena de frío. Cada botella se verifica con una prueba de Merkle y se vende una sola vez.

- **Aplicación:** [winechain-eft.pages.dev](https://winechain-eft.pages.dev) · la DApp está en [`/dapp`](https://winechain-eft.pages.dev/dapp)
- **Contrato:** [`contracts/WineChain.sol`](contracts/WineChain.sol), desplegado en Sepolia en [`0x3f98B931C6833fA4861D6093C45003CB05acAAbF`](https://sepolia.etherscan.io/address/0x3f98B931C6833fA4861D6093C45003CB05acAAbF). El registro del despliegue está en [`docs/development/despliegue-remix.md`](docs/development/despliegue-remix.md#despliegue-registrado)
- **Presentación:** el pitch NABC en [`docs/product/eft/pitch-nabc.pptx`](docs/product/eft/pitch-nabc.pptx), con las notas de cada presentador
- **Equipo:** Diego Peña y Lillo, Benjamín Mora y Harol Sarmiento

## Cómo correrlo

Requiere Node 20 o superior y pnpm (`corepack enable` lo activa).

```bash
pnpm install
pnpm dev       # el sitio en desarrollo: http://localhost:5173
pnpm lint
pnpm test      # pruebas del contrato (Hardhat) y del sitio (Vitest), con el 100 % de cobertura
pnpm gas       # gas por función y peso del contrato
pnpm build     # genera dist/, con un HTML por página
pnpm preview   # sirve dist/ para revisarlo
```

El contrato se despliega desde Remix con MetaMask, sin llaves privadas en el repositorio: el paso a paso está en [`docs/development/despliegue-remix.md`](docs/development/despliegue-remix.md).

## Estructura

```
.
├── contracts/
│   ├── WineChain.sol          El contrato: acuerdo, custodia, temperatura, pago y venta
│   └── mocks/                 Contrato malicioso que usan las pruebas
├── src/
│   ├── components/            El marco de cada página y los campos de formulario
│   ├── dapp/                  La DApp: wallet, red, contrato, certificado y Merkle
│   ├── lib/                   Metadatos, cabeceras, validación de campos y seguridad
│   ├── paginas/               Portada, DApp y 404; rutas.js las asocia a su URL
│   └── styles/main.css        Tokens de diseño y estilos de todo el sitio
├── tests/                     Pruebas del contrato y del sitio, con la estructura de src/
├── scripts/                   Prerender del sitio y control de cobertura
├── public/                    Favicon, imagen para compartir y redirecciones
├── docs/                      Documentación: producto, diseño, arquitectura y desarrollo
├── hardhat.config.js          Compilación y pruebas del contrato
└── vite.config.js             Compilación y pruebas del sitio
```

`pnpm build` compila el sitio y luego prerenderiza cada página a un HTML completo, con su `<head>` y su CSS incrustado: la portada llega pintada y sin JavaScript, y solo `/dapp` carga el código que conecta la wallet.

## Documentación

Toda la documentación está en [`docs/`](docs/README.md):

| Carpeta | Qué hay |
| --- | --- |
| [`product/`](docs/product/README.md) | La visión del proyecto y el material de la EFT: pauta, caso, rúbrica, informe, pitch y bancos de preguntas |
| [`design/`](docs/design/README.md) | Brief y sistema de diseño |
| [`architecture/`](docs/architecture/README.md) | El contrato, la DApp y las decisiones técnicas (ADR) |
| [`development/`](docs/development/README.md) | Pruebas, despliegue en Remix y Sepolia, y auditoría |

## Convenciones

- **Commits en español**, resumen en imperativo ("Corrige…", "Agrega…", "Actualiza…").
- **Documentos en kebab-case**, sin acentos ni ñ en los nombres de archivo.
- **Las decisiones técnicas se registran como ADR**, no se explican en un commit.
- **Todo código lleva su prueba** y la cobertura se mantiene en el 100 %.
