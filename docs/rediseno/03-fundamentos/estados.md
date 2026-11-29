# Estados semánticos y correspondencia clínica — Fundamentos v1 (Fase 3)

Derivado de `plan-diseno-tokens.md` (§3.3), `PLAN.md` (§3.4, §4 regla 7 y §6.3), `color-validacion.md`, `frontend/src/shared/presentation/theme/tokens.css`, `frontend/src/shared/domain/statusLabels.ts`, `frontend/src/modules/clinica/domain/clinical.ts` y las vistas de Terapeuta.

## 1. Tokens de estado (comunes a todos los roles)

Los cuatro estados semánticos **no varían por rol**. Conservan exactamente el mismo significado en Terapeuta, Administración, Familia y Soporte:

| Estado | Icono lucide | Fondo (token / hex) | Borde (token / hex) | Texto e icono (token / hex) | Nota de contraste y colisión |
| --- | --- | --- | --- | --- | --- |
| **Éxito** | `CircleCheck` | `--ak-success-bg` `#EEF6E3` | `--ak-success-border` `#B9D99A` | `--ak-success-fg` `#3A6B12` | Verde amarillento separado en matiz (95° frente a 157° del verde hoja clínico). |
| **Atención** | `TriangleAlert` | `--ak-warning-bg` `#FEF4DC` | `--ak-warning-border` `#F1CF7A` | `--ak-warning-fg` `#7A4A00` | Reservado para alertas y pendientes; Soporte no usa cobre para atención. |
| **Error** | `CircleAlert` | `--ak-danger-bg` `#FDECEC` | `--ak-danger-border` `#F2B8B5` | `--ak-danger-fg` `#B3261E` | Errores de operación, cancelaciones y fallos que requieren acción. |
| **Información** | `Info` | `--ak-info-bg` `#E8F1FC` | `--ak-info-border` `#B3CFF2` | `--ak-info-fg` `#1C5BA6` | Azul luminoso distinto del azul petróleo de Administración. |

> **Validación de bordes:** en `color-validacion.md`, ningún borde de estado (`1.51:1` a `1.71:1`) alcanza `3:1` sobre blanco; por diseño se consideran informativos y **no deben ser el único indicador visual** de límites ni de significado. Los textos/iconos sí superan `4.5:1` sobre su fondo y sobre blanco (`5.72:1` a `7.48:1`).

## 2. Patrón obligatorio: icono + texto

- **Regla inviolable:** ningún estado se comunica solo con color ni con un punto de color aislado (sustituir puntos tipo `● Activo` sin icono semántico).
- **Pastilla de estado (`micro`):**
  - Icono lucide correspondiente al estado (`14 px`, `aria-hidden="true"`) + etiqueta textual en rol `micro` (`12/16 px`, peso `700`), radio `--ak-radius-pill` (`999 px`), relleno `4px 12px` (`--ak-space-1` y `--ak-space-3`) y borde de `1 px`.
- **Bloque o aviso de estado:**
  - Icono lucide (`20 px`, `aria-hidden="true"`) + encabezado corto y mensaje legible (`body`), con fondo, borde y texto del estado.
- **Accesibilidad:** el icono lleva `aria-hidden="true"` porque la etiqueta textual ya comunica el estado completo a lectores de pantalla y en simulación de daltonismo o escala de grises.

## 3. Correspondencia con los estados reales de AshaKids

La **terminología clínica existente no se modifica**: los textos visibles provienen de `frontend/src/shared/domain/statusLabels.ts`, `frontend/src/modules/terapeuta/presentation/TerapeutaPacientes/PatientTreatmentStatus.tsx`, `useTerapeutaPacientes.ts`, `TerapeutaReportes.tsx` y `ClinicalReportEditor.tsx`.

### 3.1 Citas (`estado_reserva`)

| Valor real en datos | Texto visible real (`statusLabels.ts`) | Estado semántico | Icono lucide | Observaciones |
| --- | --- | --- | --- | --- |
| `PENDIENTE` | `Por confirmar` | Atención | `TriangleAlert` | Citas del flujo anterior pendientes de confirmación en Agenda. |
| `CONFIRMADA` | `Confirmada` | Información | `Info` | Cita confirmada pendiente de atención o inicio. |
| `COMPLETADA` | `Completada` | Éxito | `CircleCheck` | Atención concluida. |
| `CANCELADA` | `Cancelada` | Error | `CircleAlert` | Reserva cancelada. |

### 3.2 Sesiones y asistencia (`estado_sesion` y `asistencia`)

| Valor real en datos | Texto visible real (`statusLabels.ts`) | Estado semántico | Icono lucide | Observaciones |
| --- | --- | --- | --- | --- |
| `PROGRAMADA` | `Programada` | Información | `Info` | Sesión creada aún no iniciada. |
| `EN_CURSO` | `En curso` | Información | `Info` | Sesión activa en tiempo real *(si aparece como elemento seleccionado o en curso en cabecera, puede acompañarse del marcador de selección; confirmar detalle visual en G3)*. |
| `FINALIZADA` | `Finalizada` | Éxito | `CircleCheck` | Sesión cerrada. |
| `ASISTIO` | `Asistió` | Éxito | `CircleCheck` | Asistencia confirmada al cierre. |
| `NO_ASISTIO` | `No asistió` | Atención | `TriangleAlert` | Cierre sin asistencia *(confirmar en G3 entre Atención y Error si se requiere mayor severidad)*. |

### 3.3 Expediente / Paciente y Plan terapéutico (`activo` y `estado_tratamiento`)

| Entidad y valor real | Texto visible real en código | Estado semántico | Icono lucide | Observaciones |
| --- | --- | --- | --- | --- |
| Paciente `activo: true` | `Activo` (`TerapeutaPacientes.tsx`, `useTerapeutaPacientes.ts`) | Éxito | `CircleCheck` | Reemplaza el punto verde `● Activo` por icono `CircleCheck` + texto. |
| Paciente `activo: false` | `Inactivo` (`useTerapeutaPacientes.ts`) | *Pendiente de G3* (propuesta: Atención o etiqueta neutra) | `TriangleAlert` *(o `Info` si es neutro)* | En `plan-diseno-tokens.md` no existe aún variante neutra en tokens de estado; confirmar en G3/Fase 4. |
| Tratamiento `ACTIVO` | `Plan activo` (`PatientTreatmentStatus.tsx`) | Información | `Info` | Plan terapéutico vigente del paciente. |
| Tratamiento `ALTA` | `Alta terapéutica` (`PatientTreatmentStatus.tsx`) | Éxito | `CircleCheck` | Desenlace clínico favorable al cerrar tratamiento. |
| Tratamiento `ABANDONO` | `Abandono` (`PatientTreatmentStatus.tsx`) | Atención | `TriangleAlert` | Desenlace al cerrar por abandono *(confirmar en G3 entre Atención y Error)*. |
| Sin tratamiento (`null`) | `Sin plan publicado` (`PatientTreatmentStatus.tsx`) | *Pendiente de G3* (propuesta: Atención o neutro) | `TriangleAlert` | Expediente sin plan publicado todavía; confirmar en G3 si lleva estado Atención o neutro. |

### 3.4 Reportes clínicos (`estado_reporte`)

| Valor real en datos | Texto visible real en código | Estado semántico | Icono lucide | Observaciones |
| --- | --- | --- | --- | --- |
| Sin reporte aún (`!reporte_disponible` y elegible) | `Redactar ahora` (`TerapeutaReportes.tsx`) / `Sin reporte` (`PatientClinicalHistory.tsx`) | Atención | `TriangleAlert` | Sesión documentable aún sin borrador guardado. |
| `BORRADOR` | `Borrador` / `Pendiente de firma` *(en edición; `ClinicalReportEditor.tsx`)* | Atención | `TriangleAlert` | Reporte guardado aún editable, pendiente de firma y publicación. |
| `FIRMADO` | `Firmado` / `Reporte firmado` (`ClinicalReportEditor.tsx`; en listado `TerapeutaReportes.tsx` figura `Guardado` cuando `reporte_disponible`) | Éxito | `CircleCheck` | Reporte bloqueado, firmado y publicado para la familia. |
