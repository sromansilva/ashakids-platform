# Tipografía — Fundamentos v1 (Fase 3)

Derivado de `plan-diseno-tokens.md` (§4 y §9), `PLAN.md` (§3.2 y §5.2) y `frontend/src/shared/presentation/theme/tokens.css`.

## 1. Familia tipográfica y licencia

- **Familia única:** `Nunito` (`"Nunito", system-ui, sans-serif`), cargada localmente desde `frontend/src/shared/presentation/assets/nunito-latin.woff2` (`@font-face` en `frontend/src/shared/presentation/theme/fonts.css`, rango de pesos `400 900`, `font-display: swap`).
- **Licencia:** SIL Open Font License (**OFL**).
- **Cobertura:** juego completo de caracteres del español y soporte nativo de cifras tabulares (`font-variant-numeric: tabular-nums`).
- **Disciplina de uso:** en Terapeuta la jerarquía se construye con tamaño, interlineado y peso de la misma familia. No se introduce una segunda familia ni fuente monoespaciada.
- **Reglas editoriales:**
  - Sin mayúsculas sostenidas en etiquetas ni cabeceras de sección.
  - Sin rótulos clasificatorios encima de cada título.

## 2. Escala por rol y tokens

Definida en `frontend/src/shared/presentation/theme/tokens.css` (con utilidades Tailwind `@theme inline` `--text-ak-*`):

| Rol | Tamaño / interlineado | Valor en `tokens.css` | Peso | Tokens | Uso |
| --- | --- | --- | ---: | --- | --- |
| `display` | `28 / 34 px` | `1.75rem / 2.125rem` | `800` | `--ak-text-display`, `--ak-leading-display`, `--ak-weight-display` | Título de página (uno por pantalla) |
| `title` | `20 / 28 px` | `1.25rem / 1.75rem` | `800` | `--ak-text-title`, `--ak-leading-title`, `--ak-weight-title` | Título de bloque |
| `subtitle` | `16 / 24 px` | `1rem / 1.5rem` | `700` | `--ak-text-subtitle`, `--ak-leading-subtitle`, `--ak-weight-subtitle` | Cabecera de fila y de tarjeta |
| `body` | `15 / 24 px` (`16 px` en móvil) | `0.9375rem / 1.5rem` | `500` | `--ak-text-body`, `--ak-leading-body`, `--ak-weight-body` | Texto general |
| `body-read` | `16 / 27 px` | `1rem / 1.6875rem` | `500` | `--ak-text-body-read`, `--ak-leading-body-read`, `--ak-weight-body-read` | Lectura de reportes (`max-width: 72ch`) |
| `small` | `13 / 20 px` | `0.8125rem / 1.25rem` | `600` | `--ak-text-small`, `--ak-leading-small`, `--ak-weight-small` | Metadatos |
| `micro` | `12 / 16 px` | `0.75rem / 1rem` | `700` | `--ak-text-micro`, `--ak-leading-micro`, `--ak-weight-micro` | Etiquetas de estado y contadores (mínimo absoluto) |
| `data` | Igual que su rol + `tabular-nums` | Hereda del rol | `700` | `--ak-weight-data` | Horas, fechas, contadores e indicadores |

> **Nota (pendiente de G3):** el ajuste de `body` a `16 px` en móvil (`< 768 px`) está en la especificación (`plan-diseno-tokens.md` §4) y aplicado por media query en `frontend/dev/fundamentos.tsx`, pero no cuenta con un token CSS responsivo separado en `tokens.css`. El rol `data` no define `--ak-text-data` propio porque adopta el tamaño del rol donde aparece.

## 3. Reglas operativas obligatorias

- **Cifras tabulares (`tabular-nums`):** aplicar `font-variant-numeric: tabular-nums` (clase `tabular-nums`) junto con peso `700` (`--ak-weight-data`) en horas de agenda, fechas numéricas, contadores de sesiones/citas, porcentajes, ejes/valores numéricos de analíticas e indicadores KPI. En columnas numéricas de tabla, alinear las cifras a la derecha.
- **Longitud de línea en lectura clínica:** en lectura de reportes (`body-read`), limitar la columna de texto a **≤ 72 caracteres** (`max-width: 72ch`; dentro del rango de 60 a 80 caracteres de `PLAN.md` §3.2), con el contenido alineado a la izquierda.
- **Tamaño mínimo en campos móviles:** todo control de entrada (`input`, `textarea`, `select`) en móvil debe tener tamaño de fuente **≥ 16 px** (`PLAN.md` §3.2) para evitar zoom automático en navegadores móviles y preservar la legibilidad.
- **Mínimo absoluto de 12 px:** ninguna etiqueta, metadato, contador o cabecera puede bajar de `12 px` (`micro`).

## 4. Inventario real de tamaños `< 12 px` a eliminar en Terapeuta

Búsqueda realizada sobre `frontend/src/modules/terapeuta/` y sobre los layouts y componentes compartidos de `frontend/src/core/layouts/` y `frontend/src/shared/presentation/components/common/` que Terapeuta importa directa o transitivamente (excluidos `FamilySidebar.tsx` y `FamilyConsentManager.tsx`, exclusivos del rol `PADRE`):

- **Total a migrar a ≥ 12 px:** **88 ocurrencias** (`text-[9px]`: **3**, `text-[10px]`: **28**, `text-[11px]`: **57**).

### 4.1 Dentro de `frontend/src/modules/terapeuta/` (43 ocurrencias)

| Archivo | `text-[9px]` | `text-[10px]` | `text-[11px]` | Total |
| --- | ---: | ---: | ---: | ---: |
| `presentation/TerapeutaAgenda.tsx` | 2 | 5 | 2 | 9 |
| `presentation/TerapeutaEspacioProfesionalPage.tsx` | 0 | 1 | 8 | 9 |
| `presentation/TerapeutaAnaliticas.tsx` | 0 | 5 | 2 | 7 |
| `presentation/reports/ReportWorkspace.tsx` | 0 | 4 | 0 | 4 |
| `presentation/TerapeutaReportes.tsx` | 0 | 1 | 3 | 4 |
| `presentation/TerapeutaConfig.tsx` | 0 | 3 | 0 | 3 |
| `presentation/TerapeutaPacientes/TerapeutaPacientes.tsx` | 0 | 0 | 3 | 3 |
| `presentation/TerapeutaDatosActividad.tsx` | 0 | 0 | 2 | 2 |
| `presentation/TerapeutaFinanzas.tsx` | 0 | 1 | 1 | 2 |
| **Subtotal Terapeuta** | **2** | **20** | **21** | **43** |

### 4.2 En layouts y compartidos que usa Terapeuta (45 ocurrencias)

| Archivo | `text-[9px]` | `text-[10px]` | `text-[11px]` | Total |
| --- | ---: | ---: | ---: | ---: |
| `shared/presentation/components/common/IncidentsTable.tsx` | 0 | 1 | 7 | 8 |
| `shared/presentation/components/common/NotificationCenter.tsx` | 0 | 1 | 4 | 5 |
| `core/layouts/DashLayout.tsx` *(3 en Terapeuta, 1 en rama Admin)* | 0 | 4 | 0 | 4 |
| `shared/presentation/components/common/ActiveSessionOverview.tsx` | 0 | 0 | 4 | 4 |
| `shared/presentation/components/common/AudioDecibelMeter.tsx` | 0 | 1 | 3 | 4 |
| `shared/presentation/components/common/IncidentForm.tsx` | 0 | 0 | 4 | 4 |
| `shared/presentation/components/common/IncidentDateRangeFilter.tsx` | 0 | 0 | 3 | 3 |
| `shared/presentation/components/common/MLServiceUnavailableBanner.tsx` | 0 | 0 | 3 | 3 |
| `core/layouts/Sidebar.tsx` | 1 | 0 | 1 | 2 |
| `shared/presentation/components/common/PhoneticSupportIndicatorsPanel.tsx` | 0 | 0 | 2 | 2 |
| `shared/presentation/components/common/TreatmentPredictiveCard.tsx` | 0 | 0 | 2 | 2 |
| `shared/presentation/components/common/PlanStepper.tsx` | 0 | 0 | 1 | 1 |
| `shared/presentation/components/common/SessionActions.tsx` | 0 | 0 | 1 | 1 |
| `shared/presentation/components/common/SessionLaunchControls.tsx` | 0 | 0 | 1 | 1 |
| `shared/presentation/components/common/SessionPlan.tsx` | 0 | 1 | 0 | 1 |
| **Subtotal compartidos / layouts** | **1** | **8** | **36** | **45** |

## 5. Alternativas para G3

Decisión pendiente de confirmación en **G3** (`PLAN.md` §5.2 y `plan-diseno-tokens.md` §4):

| Alternativa | Ventajas | Desventajas |
| --- | --- | --- |
| **(A) Nunito sola** *(recomendada)* | Continuidad directa con la marca actual; ya está cargada en el repositorio (`nunito-latin.woff2`); cero peso nuevo; español completo y `tabular-nums`. | Su trazo redondeado exige disciplina estricta de tamaños y pesos para mantener claridad en vistas densas. |
| **(B) Nunito para títulos + Atkinson Hyperlegible Next para cuerpo y datos** | Mayor legibilidad clínica en lectura prolongada y diferenciación de caracteres ambiguos en datos. | Añade +2 archivos de fuente y mezcla dos familias con personalidad distinta. |
| **(C) Figtree para todo** | Estética más sobria y neutra para tablas y formularios clínicos. | Pierde la voz redondeada e infantil característica de AshaKids. |
