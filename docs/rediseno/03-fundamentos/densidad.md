# Densidad — Fundamentos v1 (Fase 3)

Derivado de `plan-diseno-tokens.md` (§6), `PLAN.md` (§3.2, §5.2 y tabla «Familias de tokens» de la Fase 3) y `frontend/src/shared/presentation/theme/tokens.css`.

## 1. Principio

La densidad **depende de la pantalla y la tarea**, no del rol (`PLAN.md` Fase 3). Una misma interfaz de Terapeuta combina vistas de exploración rápida (más filas visibles por pantalla) con vistas de lectura y documentación clínica (más aire vertical y lectura cómoda).

## 2. Modos y valores oficiales

Definidos en `frontend/src/shared/presentation/theme/tokens.css`:

| Modo | Selector CSS | Alto de fila (`--ak-row-h`) | Relleno vertical (`--ak-cell-py`) | Relleno horizontal (`--ak-cell-px`) | Uso general |
| --- | --- | ---: | ---: | ---: | --- |
| **Cómoda** *(por defecto)* | `:root` o `[data-density="comfortable"]` | `52 px` | `12 px` (`--ak-space-3`) | `16 px` (`--ak-space-4`) | Lectura, formularios, expediente y redacción clínica |
| **Compacta** | `[data-density="compact"]` | `40 px` | `8 px` (`--ak-space-2`) | `12 px` (`--ak-space-3`) | Tablas, grillas semanales y listados extensos |

## 3. Pantallas de Terapeuta por modo

### 3.1 Definidas en `plan-diseno-tokens.md` (§6)

| Modo | Pantallas de Terapeuta | Motivo operativo |
| --- | --- | --- |
| **Compacta** | **Agenda · vista semana** (`/terapeuta/agenda`) | Ver toda la semana laboral (08:00 a 17:00) sin desplazamiento excesivo. |
| **Compacta** | **Listado de pacientes** (`/terapeuta/pacientes`) | Explorar filas de pacientes, próximas sesiones y filtros de búsqueda con mayor densidad. |
| **Compacta** | **Analíticas** (`/terapeuta/analiticas`) | Tablas y series comparativas por mes o paciente. |
| **Cómoda** *(defecto)* | **Reportes** (`/terapeuta/reportes`) | Lectura cómoda (≤ 72 ch) y redacción de observaciones, objetivos, nivel de ayuda y próximos pasos. |
| **Cómoda** *(defecto)* | **Expediente del paciente** (`/terapeuta/pacientes`, vista detalle) | Revisión clínica reposada de historial, plan terapéutico y estado del tratamiento. |
| **Cómoda** *(defecto)* | **Configuración** (`/terapeuta/config`) | Edición de perfil, disponibilidad y preferencias de notificación. |
| **Cómoda** *(defecto)* | **Espacio profesional y sesión activa** (`/terapeuta/sesion`, `/terapeuta/sesion/:appointmentId`, `/terapeuta/sesion/espera/...`) | Atención directa de la sesión, controles de Meet, captura fonética y documentación. |

### 3.2 Otras vistas de Terapeuta en `AppRouter.tsx` (confirmación en G3)

Las siguientes pantallas no están listadas explícitamente en §6 de `plan-diseno-tokens.md`; heredan **Cómoda** por defecto salvo ajuste aprobado:

| Ruta / vista | Modo heredado | Nota para G3 |
| --- | --- | --- |
| `/terapeuta` (`OperationalDashboard.tsx`, Inicio) | Cómoda | Pendiente de G3: confirmar si las tablas internas de resumen usan compacta y los bloques principales cómoda. |
| `/terapeuta/agenda` · vista día | Cómoda | Solo la vista semana exige compacta en §6; confirmar vista día en G3. |
| `/terapeuta/datos-actividad` | Cómoda | Pendiente de G3: evaluar compacta si incorpora tabla extensa por fonema/mundo. |
| `/terapeuta/mensajes` | Cómoda | Conversación y lectura de mensajes. |
| `/terapeuta/valoraciones` | Cómoda | Tarjetas de reseñas familiares. |
| `/terapeuta/incidencias` | Cómoda / Compacta en tabla | Pendiente de G3: el formulario va en cómoda; confirmar compacta para `IncidentsTable`. |

## 4. Cómo se activa y se consume

1. **Activación por atributo `data-density`:**
   - Como `:root` ya define los valores de **Cómoda** (`--ak-row-h: 52px`, `--ak-cell-py: 12px`, `--ak-cell-px: 16px`), cualquier pantalla sin atributo opera en modo cómodo.
   - Para activar **Compacta** en una pantalla, contenedor o tabla específica, añadir `data-density="compact"` en el elemento contenedor correspondiente.
   - Si dentro de una pantalla compacta existe una subsección que debe volver a modo cómodo (por ejemplo, un detalle lateral o diálogo), añadir `data-density="comfortable"` en ese subcontenedor (pendiente de reflejar el selector explícito `[data-density="comfortable"]` en `tokens.css` si se anida dentro de `[data-density="compact"]`: **pendiente de G3** — actualmente `tokens.css` define cómoda solo en `:root`).
2. **Consumo en componentes:**
   - Filas de tabla/listado: `height: var(--ak-row-h)` (o `min-height: var(--ak-row-h)`).
   - Celdas: `padding: var(--ak-cell-py) var(--ak-cell-px)`.
   - Prohibido fijar alturas de fila o paddings de celda desconectados de estas tres variables en componentes compartidos de tabla o listado.
3. **Referencia viva:** `frontend/dev/fundamentos.html` (`#densidad`) permite alternar `comfortable` (52 px) y `compact` (40 px) en vivo sobre la tabla de citas.
