# Plantilla de páginas web

Punto de partida para sitios web nuevos, sin contenido de proyecto. Trae el stack (React 19 y Vite 7, con prerender a HTML estático por ruta para SEO y rendimiento), la doctrina de desarrollo para Claude, pruebas unitarias con cobertura del 100%, la biblioteca de skills y una estructura de documentación con sus plantillas en blanco.

## Inicio rápido

Requiere Node 20 o superior y pnpm (`corepack enable` lo activa). Las [skills base](.claude/skills/README.md#skills-base) son submódulos de Git: se clona con `git clone --recurse-submodules`, o en un clon ya hecho se traen con `git submodule update --init`.

```bash
pnpm install
pnpm dev       # desarrollo: http://localhost:5173
pnpm lint
pnpm test      # pruebas con cobertura; exige el 100%
pnpm build     # genera dist/, con un HTML por ruta
pnpm preview   # sirve dist/ para revisarlo
```

## Primeros pasos en un proyecto nuevo

1. Crear la nota del proyecto en el Vault, según [`docs/development/vault.md`](docs/development/vault.md), y poner su ruta en `{{RUTA_VAULT}}`.
2. Completar el bloque `Objetivo` de [`.claude/CLAUDE.md`](.claude/CLAUDE.md). Es lo único que se edita por proyecto; el resto es doctrina fija.
3. Rellenar la cabecera de [`ROADMAP.md`](ROADMAP.md), borrar los puntos de los niveles no contratados y agregar las skills que el proyecto necesite ([etapa 11](ROADMAP.md#etapa-11-skills-y-agentes-claude-code)).
4. Rellenar el [`design-brief.md`](docs/design/design-brief.md) y los `{{PLACEHOLDER}}` de [`design-system.md`](docs/design/design-system.md).
5. En [`src/lib/meta.js`](src/lib/meta.js), poner el nombre, el dominio, la imagen para compartir y los títulos y descripciones de cada página.
6. Crear el componente de cada página nueva, registrarlo en [`src/paginas/rutas.js`](src/paginas/rutas.js) y escribir su prueba en `tests/`. Si una ruta de `meta.js` no tiene componente, el build y las pruebas fallan.
7. Registrar la primera decisión técnica como ADR `0001`, con su nodo en el Vault.
8. Borrar lo que el proyecto no use.

## Estructura

```
.
├── .claude/
│   ├── CLAUDE.md            Doctrina de desarrollo (versionado)
│   ├── settings.json        Configuración compartida (versionado)
│   ├── settings.local.json  Configuración personal (ignorado)
│   ├── commands/            Comandos de Claude Code (auditoria.md)
│   └── skills/              Biblioteca de skills — ver .claude/skills/README.md
│       ├── seo/             SEO técnico (propia)
│       ├── impeccable/      Diseño de interfaces (submódulo)
│       └── emil/            Animación e interfaz (submódulo)
├── .agents/skills/auditoria Skill de auditoría
├── .github/
│   └── copilot-instructions.md
├── .gitmodules              Submódulos: las skills base
├── docs/                    Documentación del proyecto — ver docs/README.md
├── public/                  Archivos estáticos: favicon, imagen para compartir, _redirects
├── scripts/
│   ├── generar-sitio.mjs    Escribe un HTML por ruta, sitemap, robots y _headers
│   └── prerender.mjs        Punto de entrada del anterior
├── src/
│   ├── components/          Piezas reutilizables (Pagina.jsx: el marco de cada página)
│   ├── lib/
│   │   ├── meta.js          Sitio, rutas y metadatos: la única fuente de títulos
│   │   ├── cabecera.js      El <head> de cada página, con Open Graph y datos estructurados
│   │   ├── archivos.js      Sitemap, robots y cabeceras HTTP
│   │   ├── seguridad.js     Cabeceras de seguridad y política de contenido
│   │   └── ruta.js          Ruta de una dirección del navegador
│   ├── paginas/             Una página por archivo; rutas.js las asocia a su URL
│   ├── styles/main.css      Tokens de color y estilos base
│   ├── dev.jsx              Modo desarrollo: pinta la página en el navegador
│   ├── entry-server.jsx     Modo build: genera el HTML de cada ruta
│   └── main.js              Punto de entrada del navegador
├── tests/                   Pruebas unitarias, con la estructura de src/ y scripts/
├── index.html               Plantilla común a todas las páginas
├── ROADMAP.md               Estándar Volutus: de cero a producción, por etapas y niveles
├── SECURITY.md              Política de seguridad y reporte de vulnerabilidades
└── vite.config.js           Compilación y pruebas
```

Reglas de raíz: **ningún documento suelto fuera de `docs/`** salvo este README, `ROADMAP.md`, que se rellena por proyecto, y `SECURITY.md`, que GitHub muestra desde la raíz. Los scripts van a `scripts/`, no a la raíz. Todo lo generado (`node_modules/`, `dist/`, `.prerender/`, `coverage/`, `.env`) está cubierto por [`.gitignore`](.gitignore).

## Cómo funciona el build

`pnpm build` hace tres pasos. Vite compila el sitio para el navegador; luego compila `src/entry-server.jsx` para Node; por último, `scripts/prerender.mjs` renderiza cada ruta de `PAGINAS` en un HTML completo, con su `<head>` y su CSS incrustado. El navegador recibe la página ya pintada y no descarga JavaScript mientras no haya comportamiento que añadir.

## Documentación

La organización de `docs/` y sus reglas están en [`docs/README.md`](docs/README.md). En resumen:

| Carpeta | Responde a |
| --- | --- |
| `product/` | Qué construimos y para quién |
| `design/` | Cómo se ve y se siente |
| `architecture/` | Cómo está construido y por qué (incluye ADRs) |
| `development/` | Cómo se trabaja en él: Vault, pruebas, auditoría |
| `performance-seo/` | Cómo se mide la calidad |
| `operations/` | Cómo vive en producción |

El contexto de negocio y las decisiones viven además en el Vault. Cada ADR es un nodo aparte, tanto en `docs/architecture/decisions/` como en el Vault: ver [`docs/development/vault.md`](docs/development/vault.md).

## Skills

La plantilla trae solo las skills que todo sitio usa. Las demás se agregan cuando el proyecto las necesita, según la [etapa 11 del roadmap](ROADMAP.md#etapa-11-skills-y-agentes-claude-code). Cómo se descubren, cómo se actualizan y cómo se agrega una: [`.claude/skills/README.md`](.claude/skills/README.md).

| Skill | Origen | Enfoque |
| --- | --- | --- |
| `/seo` | Propia | Auditoría de SEO técnico |
| `/impeccable:impeccable` | Submódulo: [pbakaus/impeccable](https://github.com/pbakaus/impeccable) | Diseñar, auditar, criticar y pulir interfaces |
| `/emil:<skill>` | Submódulo: [emilkowalski/skills](https://github.com/emilkowalski/skills) | Animación, gestos y criterio de interfaz, en 20 skills |
| `/auditoria` | Propia | Doble revisión del código (ver abajo) |

## Auditoría del proyecto

La [skill `auditoria`](.agents/skills/auditoria/SKILL.md) hace una doble revisión, de corrección y seguridad y de mantenibilidad, con evidencia y deduplicación. Vive en `.agents/skills/`, separada de la biblioteca de `.claude/skills/`.

- **Codex:** `$auditoria revisa este repo` o `$auditoria revisa los cambios de esta rama respecto de main` (sustituir por la base real).
- **Claude Code:** `/auditoria repo`, `/auditoria cambios locales` o `/auditoria rama respecto de main`.
- **Otros agentes:** leer `.agents/skills/auditoria/SKILL.md` y seguir sus referencias.

Permite revisión de cambios o del repositorio completo. La delegación requiere autorización aplicable; en su ausencia realiza dos pasadas secuenciales. Auditar no publica issues ni modifica código por sí solo. Uso y límites en [la guía de auditoría](docs/development/auditoria.md).

## Convenciones

- **Commits en español**, resumen en imperativo ("Corrige…", "Agrega…", "Actualiza…"). Ver [`.github/copilot-instructions.md`](.github/copilot-instructions.md).
- **Documentos en kebab-case**, sin acentos ni ñ en los nombres de archivo.
- **Las decisiones técnicas se registran como ADR**, no se explican en un commit.
- **Todo código lleva su prueba** y la cobertura se mantiene en el 100%.
