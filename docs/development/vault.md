# Vault

El Vault es un vault de Obsidian: la memoria del proyecto fuera del código. Guarda el contexto de negocio, las notas de trabajo y las decisiones, enlazadas entre sí. Este documento define qué se guarda, dónde y con qué forma.

## Dónde está y cuándo se consulta

La ruta se declara en [`.claude/CLAUDE.md`](../../.claude/CLAUDE.md), en la sección *Fuente de Información* (`{{RUTA_VAULT}}`). El orden de consulta es: `docs/`, las skills y, por último, el Vault.

| Fuente | Responde a |
| --- | --- |
| `docs/` | Cómo está construido el proyecto: es la verdad técnica |
| Vault | Para qué existe el proyecto y qué se decidió, con su contexto y sus relaciones |

Un dato vive en un solo lugar. Si ya está en `docs/`, el Vault lo enlaza o lo resume con un enlace; no lo reescribe.

## Regla de inicio

Antes de construir nada, el proyecto tiene su nota índice en el Vault, con su objetivo. Si no existe, se crea con la plantilla de más abajo y se avisa a quien responde por el proyecto. La documentación nace en el Vault y en `docs/`, nunca después del código.

## Organización

El Vault sigue el método PARA. Cada nota vive en la carpeta que dice su estado.

| Carpeta | Contiene | Una nota va aquí cuando |
| --- | --- | --- |
| `0. Inbox/` | Captura rápida | Aún no se sabe dónde va. Se procesa a diario. |
| `1. Projects/` | Proyectos activos | Tiene un resultado esperado y una fecha límite |
| `2. Areas/` | Responsabilidades continuas | No tiene fecha de término |
| `3. Resources/` | Temas de referencia | Es material de consulta, no una tarea |
| `4. Archives/` | Todo lo inactivo | El proyecto terminó o la nota ya no se usa |
| `Plantillas/` | Plantillas de notas | Se usa para crear notas nuevas |

Al terminar un proyecto, su `status` pasa a `done` y su carpeta se mueve a `4. Archives/`.

## Estructura de un proyecto

```
1. Projects/
└── Nombre del Proyecto/
    ├── Nombre del Proyecto.md     ← nota índice (folder note), type: project
    ├── Decisiones/                ← un archivo por ADR
    │   ├── 0001-titulo-en-kebab-case.md
    │   └── 0002-titulo-en-kebab-case.md
    ├── Notas/                     ← notas de trabajo, una idea por nota
    └── Recursos/                  ← material de referencia del proyecto
```

La nota índice lleva el mismo nombre que su carpeta. Es el punto de entrada: describe el objetivo y enlaza las demás notas.

## Propiedades

Toda nota empieza con un frontmatter con `type`. Ese campo agrupa las notas en las tablas del Vault, así que una nota sin `type` no aparece en ninguna.

| `type` | Para | Propiedades |
| --- | --- | --- |
| `project` | Nota índice de un proyecto | `title`, `status` (`active` o `done`), `created`, `deadline` |
| `adr` | Una decisión técnica | `number`, `title`, `status`, `project`, `author`, `created`, `supersedes`, `superseded_by` |
| `area` | Una responsabilidad continua | `title`, `created` |
| `resource` | Material de referencia | `title`, `created`, `source` |
| `meeting` | Acta de una reunión | `title`, `created`, `attendees` |
| `daily` | Nota del día | `created` |
| `index` | Índice de una carpeta | `title` |

Las fechas se escriben `AAAA-MM-DD`, aunque el resto del repositorio use `DD-MM-AAAA`: es el único formato que Obsidian reconoce como fecha para ordenar y filtrar. Los nombres de propiedades van en inglés y minúsculas; los valores de estado de un ADR, en español.

## Cómo se guarda la información

1. **Una idea, un nodo.** Cada nota trata una sola cosa y se puede enlazar sola. Si una nota crece hasta tener dos temas, se parte en dos.
2. **Se enlaza, no se copia.** Las relaciones entre notas son enlaces `[[Nota]]`. Una nota sin enlaces entrantes ni salientes está perdida.
3. **El nombre dice el contenido.** Nombres descriptivos y únicos en todo el Vault; los ADR llevan su número.
4. **Cada nota dice cuándo es verdad.** Lo que caduca lleva su fecha en el título de la sección, por ejemplo `## Estado actual (AAAA-MM-DD)`.
5. **Nada sensible.** Ni contraseñas, ni claves, ni datos personales de terceros, ni cadenas de conexión. Se escribe el nombre de la variable y dónde se configura.
6. **Los avisos usan callouts** (`> [!note]`, `> [!warning]`) y las tareas usan casillas `- [ ]`.
7. **Nada suelto.** Una nota que no está en la carpeta de su estado se mueve o se archiva.

## Cada ADR es un nodo aparte

Una decisión técnica con consecuencias se registra como ADR en [`docs/architecture/decisions/`](../architecture/decisions/), y ese mismo ADR es un nodo propio en el Vault. Nunca se junta con otros en una sola nota.

- **Un archivo por ADR.** En el repositorio, `docs/architecture/decisions/NNNN-titulo-en-kebab-case.md`. En el Vault, el mismo nombre dentro de `Decisiones/` del proyecto.
- **El contenido es idéntico.** El archivo del repositorio es la fuente; la nota del Vault es su copia, con las propiedades de `type: adr` y los enlaces `[[…]]`. Si cambia uno, cambia el otro.
- **Los ADR no se editan.** Una decisión que cambia se registra en un ADR nuevo. En el nuevo, `supersedes` apunta al anterior; en el anterior, `status` pasa a `reemplazada` y `superseded_by` apunta al nuevo.
- **El grafo cuenta la historia.** Cada ADR enlaza la nota índice del proyecto, y la nota índice enlaza todos sus ADR. Los reemplazos forman una cadena entre nodos.

### Plantilla de un ADR en el Vault

```markdown
---
type: adr
number: NNNN
title: "Título de la decisión"
status: aceptada
project: "[[Nombre del Proyecto]]"
author: Nombre Apellido
created: {{date:YYYY-MM-DD}}
supersedes:
superseded_by:
tags:
  - adr
---
# NNNN — Título de la decisión

## Contexto

## Decisión

## Alternativas descartadas

| Alternativa | Por qué se descartó |
| --- | --- |
| | |

## Consecuencias

**A favor:**

**En contra:**

**Coste de revertir:** bajo / medio / alto, y por qué.

## Ver también

- [[Nombre del Proyecto]]
- ADR relacionados: [[NNNN-otro-titulo]]
```

Estados de un ADR: `propuesta`, `aceptada` y `reemplazada`.

### Plantilla de la nota índice de un proyecto

```markdown
---
type: project
title: "Nombre del Proyecto"
status: active
created: {{date:YYYY-MM-DD}}
deadline:
tags:
  - project
---
# Nombre del Proyecto

> [!abstract] Objetivo
> Qué resultado concreto se busca y por qué.

## Estado actual ({{date:YYYY-MM-DD}})

- 

## Decisiones

- [[0001-titulo-en-kebab-case]]

## Notas

- 
```

## Flujo

1. Se captura todo en `0. Inbox/`.
2. Se procesa: se crea la nota con su plantilla y se mueve a su carpeta.
3. Al registrar un ADR en `docs/`, se crea en el mismo momento su nodo en `Decisiones/` y se enlaza desde la nota índice.
4. Al terminar el proyecto, `status: done` y la carpeta pasa a `4. Archives/`.
