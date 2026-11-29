# Plan de diseño · Fundamentos y tokens v1 (Fase 3)

Autor: orquestador (criterio `frontend-design`). Estado: **propuesta para G3**. Los valores marcados «a validar» los confirma `color-validacion.md`.

## 1. Brief en una frase

Una terapeuta de habla abre AshaKids entre dos sesiones y necesita saber en segundos qué niño viene, a qué hora y qué le falta firmar. La interfaz es una mesa de trabajo clínica que conserva la calidez de la marca infantil: tinta violeta de ASHA, superficies claras y un verde hoja que solo marca lo seleccionado y lo que se hace a continuación.

## 2. Qué la hace reconocible (dónde se gasta la audacia)

Un solo rasgo memorable: **el marcador de selección**. Es el mismo en todo el portal: una barra vertical de 3 px en verde hoja, más un tinte salvia, en el día elegido de la agenda, el paciente abierto, el reporte en edición y el ítem activo del menú. Así, «dónde estoy» se reconoce sin color (barra + peso tipográfico) y con color (salvia). Todo lo demás es tranquilo: bordes antes que sombras, una sola familia tipográfica y cifras tabulares.

Revisión contra el brief (lo que era genérico y se cambió):
- Primera idea: tarjetas blancas idénticas con sombra suave para cada bloque (el kit SaaS del §F.5). **Cambio:** jerarquía por superficie y borde. Solo flotan los diálogos y los menús. Las listas son filas, no tarjetas.
- Primera idea: verde médico tipo teal, como R08 y R09. **Cambio:** verde hoja `#21654D`, de matiz más cálido y más oscuro, separado del teal de las referencias y del verde de éxito.
- Primera idea: una sola esquina de 16 px en todo. **Cambio:** radios por jerarquía (§5).

## 3. Color

### 3.1 Primitivos (comunes)

| Token | Hex | Uso |
| --- | --- | --- |
| `--ak-ink-900` | `#1C1135` | Texto principal (tinta ASHA actual) |
| `--ak-ink-700` | `#4B4264` | Texto fuerte secundario |
| `--ak-ink-600` | `#615274` | Texto secundario |
| `--ak-ink-500` | `#6E6386` | Texto atenuado (sustituye a `#9E95B7` y `#8C82A8`, que no llegan a 4.5:1; a validar ≥ 4.5:1 sobre blanco y sobre `--ak-paper`) |
| `--ak-ink-400` | `#9E95B7` | Solo deshabilitado e iconos decorativos (nunca texto informativo) |
| `--ak-line-200` | `#E8E5F4` | Borde sutil (actual) |
| `--ak-line-300` | `#D9D4EA` | Borde estándar |
| `--ak-line-500` | `#9389B2` | Borde fuerte y controles de formulario (3.25:1 sobre blanco, 3.02:1 sobre paper; ajustado desde `#A79FC0`, ver color-validacion.md) |
| `--ak-paper` | `#F7F6FB` | Fondo de página |
| `--ak-white` | `#FFFFFF` | Superficie de trabajo |
| `--ak-mist` | `#F1EFF8` | Superficie hundida (cabeceras de tabla, zonas inactivas) |

Escala verde hoja (Terapeuta), de 50 a 900: `#F1F8F3`, `#E5F2E9`, `#C6E2CF`, `#97C9A9`, `#5EA47E`, `#2F7F5D`, `#21654D` (base), `#1A5240`, `#143F31`, `#0D2B21`.

Los acentos de Administración (`#19596A`), Familia (`#6B46FE`) y Soporte (`#864320`) se derivarán con el mismo procedimiento en sus fases. En v1 solo se define la escala de Terapeuta y la violeta de Familia como referencia.

### 3.2 Semánticos (los consumen los componentes)

Se definen en `:root` con los valores **actuales violeta** (para que nada cambie) y se sobrescriben en `[data-role="terapeuta"]`.

| Token | `:root` (actual) | `[data-role="terapeuta"]` |
| --- | --- | --- |
| `--ak-accent` | `#6B46FE` | `#21654D` |
| `--ak-accent-hover` | `#5833EA` | `#1A5240` |
| `--ak-accent-pressed` | `#4C2AD0` | `#143F31` |
| `--ak-accent-soft` | `#EDE9FE` | `#E5F2E9` |
| `--ak-accent-soft-hover` | `#DDD6FE` | `#C6E2CF` |
| `--ak-accent-text` (texto sobre suave) | `#5B21B6` | `#1A5240` |
| `--ak-on-accent` | `#FFFFFF` | `#FFFFFF` |
| `--ak-focus` | `#6B46FE` | `#21654D` |
| `--ak-select-bar` | `#6B46FE` | `#21654D` |

Comunes (no varían por rol): `--ak-surface-page` = paper, `--ak-surface-card` = white, `--ak-surface-sunken` = mist, `--ak-surface-overlay` = `rgba(28,17,53,.45)`, `--ak-text` = ink-900, `--ak-text-2` = ink-600, `--ak-text-muted` = ink-500, `--ak-text-disabled` = ink-400, `--ak-border-subtle` = line-200, `--ak-border` = line-300, `--ak-border-strong` = line-500.

### 3.3 Estados (comunes; siempre con icono y texto)

| Estado | Icono lucide | Fondo | Borde | Texto/icono | Nota |
| --- | --- | --- | --- | --- | --- |
| Éxito | `CircleCheck` | `#EEF6E3` | `#B9D99A` | `#3A6B12` | Verde amarillento, separado en matiz del verde hoja (157° frente a 95°) |
| Atención | `TriangleAlert` | `#FEF4DC` | `#F1CF7A` | `#7A4A00` | |
| Error | `CircleAlert` | `#FDECEC` | `#F2B8B5` | `#B3261E` | |
| Información | `Info` | `#E8F1FC` | `#B3CFF2` | `#1C5BA6` | Azul luminoso, distinto del petróleo de Administración |

### 3.4 Datos (gráficas, comunes)

`--ak-data-1..6`: `#21654D`, `#6B46FE`, `#C2620A`, `#1C5BA6`, `#B0306A`, `#5E7A0E`. Todas las series llevan además forma o etiqueta directa (a validar con simulación de daltonismo).

## 4. Tipografía

Se conserva **Nunito** (valor por defecto del §5.2). Licencia OFL, español completo, ya cargada y con cifras tabulares (`font-variant-numeric: tabular-nums`). Su terminal redondeado es la voz de ASHA. En Terapeuta se disciplina con pesos y tamaños, no con otra familia.

| Rol | Tamaño / interlineado | Peso | Uso |
| --- | --- | --- | --- |
| `display` | 28/34 | 800 | Título de página (uno por pantalla) |
| `title` | 20/28 | 800 | Título de bloque |
| `subtitle` | 16/24 | 700 | Cabecera de fila y de tarjeta |
| `body` | 15/24 | 500 | Texto general (16 en móvil) |
| `body-read` | 16/27 | 500 | Lectura de reportes, ≤ 72 caracteres por línea |
| `small` | 13/20 | 600 | Metadatos |
| `micro` | 12/16 | 700 | Etiquetas de estado y contadores (mínimo absoluto: se eliminan `text-[9px]` a `text-[11px]`) |
| `data` | igual que su rol + `tabular-nums` | 700 | Horas, fechas, contadores e indicadores |

Sin mayúsculas sostenidas en etiquetas y sin rótulos encima de cada título.

Alternativas para G3: (A) **Nunito sola** (recomendada: continuidad, cero peso nuevo). (B) Nunito para títulos y Atkinson Hyperlegible Next para cuerpo y datos (más legibilidad clínica, +2 archivos de fuente). (C) Figtree para todo (más sobria, pierde la voz de ASHA).

## 5. Escalas

- **Espaciado** (base 4): 4, 8, 12, 16, 20, 24, 32, 40, 48, 64 → `--ak-space-1..10`.
- **Radios por jerarquía:** `--ak-radius-panel` 24 px (contenedor de página, `rounded-3xl` de AGENTS.md), `--ak-radius-card` 16 px (bloques internos), `--ak-radius-control` 12 px (botones, campos), `--ak-radius-pill` 999 px (solo etiquetas de estado y chips).
- **Elevación:** `--ak-shadow-0` ninguna (por defecto, separación por borde); `--ak-shadow-1` `0 1px 2px rgba(28,17,53,.06)` (`shadow-sm`, paneles); `--ak-shadow-pop` `0 12px 32px rgba(28,17,53,.16)` (solo diálogos, menús y popovers).
- **Movimiento:** `--ak-dur-fast` 120 ms, `--ak-dur` 180 ms, `--ak-ease` `cubic-bezier(.2,0,0,1)`. Solo responde a acciones. Con `prefers-reduced-motion: reduce`, todas las duraciones pasan a 0.
- **Capas:** `--ak-z-sticky` 20, `--ak-z-drawer` 40, `--ak-z-dialog` 60, `--ak-z-toast` 80 (sustituyen a `z-50`, `z-[60]`, `z-[70]` y `z-[80]` sueltos).
- **Objetivo táctil:** mínimo 24×24 px; 44 px en táctil (`--ak-hit` 44 px); Mundo ASHA propone 64 px (Fase 9).
- **Foco:** anillo de 2 px `--ak-focus` con separación de 2 px blanca (`--ak-focus-offset`).

## 6. Densidad

| Modo | Alto de fila | Relleno de celda | Pantallas por defecto |
| --- | --- | --- | --- |
| Compacta `[data-density="compact"]` | 40 px | 8 × 12 | Agenda semana, listados de pacientes, analíticas |
| Cómoda `[data-density="comfortable"]` (por defecto) | 52 px | 12 × 16 | Reportes, expediente, configuración, espacio profesional |

## 7. Composición de referencia (armazón de Terapeuta)

```
┌────────────┬──────────────────────────────────────────────┐
│ ASHA logo  │ Título de página (display)    [acción 1ª]    │
│            ├──────────────────────────────────────────────┤
│▌Inicio     │ paper ─────────────────────────────────────  │
│ Agenda     │ ┌ panel blanco r24 ────────────────────────┐ │
│ Pacientes  │ │ filas con borde sutil; la fila elegida:  │ │
│ Reportes   │ │▌ salvia + barra 3 px verde + texto 700   │ │
│ …          │ └──────────────────────────────────────────┘ │
└────────────┴──────────────────────────────────────────────┘
▌ = marcador de selección (barra verde hoja de 3 px)
```

El contenido se alinea a la izquierda, con columna de lectura de 72 caracteres como máximo en reportes y cifras tabulares alineadas a la derecha en tablas.

## 8. Implementación

- Archivo nuevo `frontend/src/shared/presentation/theme/tokens.css`, importado en `Index.css` después de `theme.css`. Prefijo `--ak-` para no chocar con `--accent` (naranja actual, en uso).
- Utilidades Tailwind v4 con `@theme inline`: `bg-ak-accent`, `text-ak-text-2`, `border-ak-border`, `rounded-ak-card`, etc.
- `data-role` en la raíz de `DashLayout.tsx` (`terapeuta | admin | padre`), `SoporteLayout.tsx` (`soporte`) y `ScheduledSessionLaunchGate.tsx`. Hasta su fase, `admin`, `padre` y `soporte` heredan los valores actuales de `:root`.
- Referencia viva: página solo de desarrollo `frontend/dev/fundamentos.html` (fuera de la entrada de build, sin ruta nueva en la app).

## 9. Autocrítica (§F.5)

- Sin fondo crema, sin serifa display, sin terracota, sin fondo oscuro, sin columnas de periódico.
- Sin kit de tarjetas: filas y paneles con radio por jerarquía, sombra solo al flotar.
- Sin rótulos en mayúsculas, sin flechas «→», sin puntos medios en metadatos, sin monoespaciada.
- Un único rasgo memorable (marcador de selección), repetido con coherencia.
