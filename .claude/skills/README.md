# Skills

Biblioteca de skills del proyecto. Claude Code las invoca solo cuando la conversación lo pide, o a mano con `/<nombre>`. La plantilla trae únicamente lo que todo sitio usa; el resto se agrega cuando el proyecto lo necesita (ver [Agregar una skill](#agregar-una-skill)).

## Qué hay

| Skill | Carpeta | Origen | Enfoque |
| --- | --- | --- | --- |
| `/seo` | [`seo/`](seo/SKILL.md) | Propia | Auditoría de SEO técnico |
| `/impeccable:impeccable` | `impeccable/` | Submódulo: [pbakaus/impeccable](https://github.com/pbakaus/impeccable), Apache 2.0 | Diseñar, auditar, criticar y pulir interfaces |
| `/emil:<skill>` | `emil/` | Submódulo: [emilkowalski/skills](https://github.com/emilkowalski/skills), MIT | Animación, gestos y criterio de interfaz, en 20 skills (`/emil:animate`, `/emil:review-animations`…) |
| `/auditoria` | [`.agents/skills/auditoria/`](../../.agents/skills/auditoria/SKILL.md) | Propia | Doble revisión: corrección y seguridad, y mantenibilidad |

`frontend-ux-ui/` está reservada y vacía: sin `SKILL.md`, no se descubre.

## Cómo las descubre Claude Code

Cada skill es una carpeta en el primer nivel de `.claude/skills/`, de una de dos formas:

- **Skill suelta:** `<nombre>/SKILL.md`, con cabecera `name` y `description`. La carpeta se llama igual que el `name`, en minúsculas, dígitos y guiones. La `description` es lo único que decide la invocación automática: nombra temas concretos y dice cuándo se usa.
- **Plugin:** una carpeta con `.claude-plugin/plugin.json`, que agrupa varias skills bajo un prefijo (`/emil:animate`). Así cargan las skills base, sin instalar nada. Para que carguen, Claude Code se abre desde la raíz del repositorio y con la carpeta marcada como de confianza.

`claude plugin list` muestra los plugins cargados.

## /seo

[`SKILL.md`](seo/SKILL.md) enruta, y el conocimiento vive en [`seo-master.md`](seo/seo-master.md). Tiene cinco modos (`AUDITAR`, `DIAGNOSTICAR`, `VERIFICAR`, `MIGRAR`, `PRIORIZAR`) sobre la cadena **rastrear → renderizar → indexar → posicionar**. Su regla de oro es **umbral o no entra**: cada ítem tiene un criterio medible, un método de medición y una severidad (P0–P3). Los umbrales están en el [Anexo A](seo/seo-master.md#anexo-a-tabla-maestra-de-umbrales) y los comandos, en el [Anexo B](seo/seo-master.md#anexo-b-comandos-y-consultas-útiles).

## Skills base

`impeccable/` y `emil/` son submódulos de Git fijados a un commit, con clon superficial. Un clon nuevo los trae con `git clone --recurse-submodules`; uno existente, con `git submodule update --init`.

- **No se editan.** Un cambio va al repositorio de origen.
- **Se actualizan a propósito:** se mueve el submódulo, se lee el diff de origen y se versiona el nuevo commit en un cambio revisado, como pide [`SECURITY.md`](../../SECURITY.md) (§18).

  ```bash
  git submodule update --remote .claude/skills/emil
  git add .claude/skills/emil
  ```

- **Su `CLAUDE.md` no se carga.** Los repositorios externos traen instrucciones para quien los desarrolla; `claudeMdExcludes`, en [`.claude/settings.json`](../settings.json), las deja fuera.
- **impeccable descarga un binario** la primera vez que corre: su motor, en la versión que fija el submódulo, desde los releases de su repositorio.
- **impeccable lee y escribe `PRODUCT.md` y `DESIGN.md` en la raíz**, mientras que esta plantilla guarda el brief y el sistema de diseño en [`docs/design/`](../../docs/design/). Antes de usar sus comandos `init` o `document`, decidir cuál manda.

## Agregar una skill

Solo cuando el proyecto la necesita: cada skill de más gasta contexto y se activa donde no corresponde. Las candidatas, con el momento en que entra cada una, están en la [etapa 11 del roadmap](../../ROADMAP.md#etapa-11-skills-y-agentes-claude-code).

- **Propia:** se copia la carpeta a `.claude/skills/<nombre>/` y se versiona como cualquier otro archivo. Las que la plantilla tuvo antes (`backend`, `security`, `cloud`, `indice`) se recuperan de su historial:

  ```bash
  git fetch https://github.com/VolutusDevelopment/template-pagina-web 4fa83cc
  git checkout FETCH_HEAD -- .claude/skills/<nombre>
  ```

- **De terceros:** entra como submódulo fijado a un commit, nunca copiada a mano:

  ```bash
  git submodule add --depth 1 --name <nombre> <url> .claude/skills/<nombre>
  git config -f .gitmodules submodule.<nombre>.shallow true
  ```

  Si el repositorio no tiene `SKILL.md` ni `.claude-plugin/plugin.json` en su raíz, Claude Code no lo descubre, y hay que traerlo de otra forma.

Después se añade su fila a [Qué hay](#qué-hay) y se comprueba que carga.

## Convenciones de las skills propias

- El `SKILL.md` **enruta y define el protocolo de razonamiento**; el conocimiento va en módulos `.md` aparte.
- **El conocimiento vive en un solo lugar**; el resto enlaza.
- Nunca se inventa un dato duro (un umbral, una métrica, el comportamiento de un buscador): si no está en el módulo, se dice y se nombra dónde verificarlo.
