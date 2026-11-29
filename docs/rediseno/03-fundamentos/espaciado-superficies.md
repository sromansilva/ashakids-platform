# Espaciado, superficies, radios, elevación, capas, movimiento y foco — Fundamentos v1 (Fase 3)

Derivado de `plan-diseno-tokens.md` (§2, §3.2, §5 y §9), `PLAN.md` (§3.2, §3.5 y §7.8), `color-validacion.md` y `frontend/src/shared/presentation/theme/tokens.css`. Todos estos tokens son **comunes a los cuatro roles** salvo el color del anillo de foco, que toma `--ak-accent` cuando cumple contraste ≥ 3:1.

## 1. Escala de espaciado (base 4)

| Token | Valor | Uso operativo |
| --- | ---: | --- |
| `--ak-space-1` | `4 px` | Separación mínima entre icono y texto o etiqueta y valor |
| `--ak-space-2` | `8 px` | Separación entre chips, botones agrupados o relleno vertical compacto (`--ak-cell-py`) |
| `--ak-space-3` | `12 px` | Relleno de controles, separación interna de filas y relleno cómodo vertical / compacto horizontal |
| `--ak-space-4` | `16 px` | Relleno de subbloques, relleno cómodo horizontal (`--ak-cell-px`) y separación estándar entre campos |
| `--ak-space-5` | `20 px` | Separación interna entre secciones dentro de un panel |
| `--ak-space-6` | `24 px` | Relleno principal de paneles (`ak-panel`) y separación entre bloques mayores |
| `--ak-space-7` | `32 px` | Márgenes amplios en escritorio o separación entre secciones |
| `--ak-space-8` | `40 px` | Espaciado de cabeceras amplias o vacíos con ilustración |
| `--ak-space-9` | `48 px` | Espaciado mayor entre bloques de página |
| `--ak-space-10` | `64 px` | Márgenes máximos de página o respiración de estados vacíos grandes |

## 2. Superficies

| Token semántico | Primitivo / valor | Cuándo usarla |
| --- | --- | --- |
| `--ak-surface-page` | `--ak-paper` (`#F7F6FB`) | Lienzo base de la vista sobre el que apoyan los paneles principales y los subbloques en reposo. |
| `--ak-surface-card` | `--ak-white` (`#FFFFFF`) | Superficie de trabajo activa: paneles principales, tarjetas internas, filas interactivas, campos editables y cuerpo de diálogos. |
| `--ak-surface-sunken` | `--ak-mist` (`#F1EFF8`) | Zonas hundidas o de soporte: cabeceras de tabla (`thead`), contenedores de controles segmentados y áreas inactivas. |
| `--ak-surface-overlay` | `rgba(28, 17, 53, 0.45)` | Velo modal sobre la pantalla al abrir diálogos, confirmaciones o cajones laterales móviles. |

## 3. Radios por jerarquía

Se abandona el radio único de 16 px en favor de cuatro niveles que reflejan la contención visual:

| Token | Valor | Equivalencia | Dónde va en Terapeuta |
| --- | ---: | --- | --- |
| `--ak-radius-panel` | `24 px` | `rounded-3xl` | Contenedor principal de página o sección (panel de Agenda, cabecera/resumen del expediente en `TerapeutaPacientes`, panel del editor en `TerapeutaReportes`, diálogos modales). |
| `--ak-radius-card` | `16 px` | `rounded-2xl` | Bloques internos (ej. «Sesiones por redactar» y «Reportes guardados», tarjeta de historia clínica, bloques de observaciones/objetivos o configuración). |
| `--ak-radius-control` | `12 px` | `rounded-xl` | Controles y filas contenidas (botones, campos de texto, selectores Día/Semana, bloques de cita en grilla o filas de lista). |
| `--ak-radius-pill` | `999 px` | `rounded-full` | **Solo** etiquetas de estado y chips/contadores (nunca botones de acción ni tarjetas). |

## 4. Elevación (borde por defecto, sombra solo al flotar)

Las listas son filas separadas por borde (`--ak-border-subtle` `#E8E5F4` o `--ak-border` `#D9D4EA`), no tarjetas con sombra repetida. Para bordes de controles de formulario usar `--ak-border-strong` (`#9389B2`, validado a 3.25:1 sobre blanco y 3.02:1 sobre paper en `color-validacion.md`).

| Token | Valor | Cuándo usarla |
| --- | --- | --- |
| `--ak-shadow-0` | `none` | Por defecto en bloques internos, filas, tarjetas en reposo y celdas. La separación se resuelve con superficie y borde. |
| `--ak-shadow-1` | `0 1px 2px rgba(28, 17, 53, 0.06)` (`shadow-sm`) | Solo en paneles principales de primer nivel apoyados sobre `--ak-surface-page`. |
| `--ak-shadow-pop` | `0 12px 32px rgba(28, 17, 53, 0.16)` | **Solo** elementos flotantes sobre la interfaz: diálogos modales, menús desplegables (`NotificationCenter`) y popovers. |

## 5. Capas `z-index`

Sustituyen a los valores sueltos actuales (`z-50`, `z-[60]`, `z-[70]`, `z-[80]`):

| Token | Valor | Uso |
| --- | ---: | --- |
| `--ak-z-sticky` | `20` | Cabeceras adhesivas y barras de herramientas fijas |
| `--ak-z-drawer` | `40` | Cajones laterales y menú de navegación móvil |
| `--ak-z-dialog` | `60` | Diálogos modales y su velo `--ak-surface-overlay` |
| `--ak-z-toast` | `80` | Notificaciones flotantes (toasts) y confirmaciones por encima de diálogo |

## 6. Objetivo táctil

- **Mínimo absoluto (WCAG AA):** `24 × 24 px`.
- **Recomendado en controles interactivos:** `44 px` (`--ak-hit: 44px` en `tokens.css`).
- **Mundo ASHA (Fase 9):** se proponen botones principales de `64 px` para uso infantil (a validar con niños y familias en Fase 9; sin token dedicado aún en v1 — pendiente de G3/Fase 9 si se tokeniza aparte).

## 7. Movimiento y movimiento reducido

- `--ak-dur-fast`: `120 ms` (estados hover, pulsado, selección de fila y toggles).
- `--ak-dur`: `180 ms` (apertura y cierre de paneles o menús).
- `--ak-ease`: `cubic-bezier(0.2, 0, 0, 1)`.
- **Regla de comportamiento:** en Terapeuta (igual que Administración y Soporte), el movimiento **solo responde a acciones de la persona** (abrir, expandir, confirmar). No se usan animaciones ambientales continuas ni entradas automáticas decorativas.
- **Movimiento reducido (`prefers-reduced-motion: reduce`):** en `tokens.css`, dentro de `@media (prefers-reduced-motion: reduce)`, `--ak-dur-fast` y `--ak-dur` pasan a `0ms`, eliminando transiciones y animaciones.

## 8. Foco visible

- Anillo de `2 px` con color `--ak-focus` y separación blanca de `2 px` (`--ak-focus-offset: 2px`), aplicado exclusivamente con `:focus-visible`.
- En `[data-role="terapeuta"]`, `--ak-focus` toma `#21654D` (contraste verificado en `color-validacion.md`: `6.92:1` sobre blanco, `6.44:1` sobre paper y `6.00:1` sobre salvia).
- En `:root` actual (heredado por Familia hasta su fase), `--ak-focus` mantiene `#6B46FE`.
- Ningún contenedor con `overflow` o cabecera fija debe recortar ni tapar el anillo de foco.
