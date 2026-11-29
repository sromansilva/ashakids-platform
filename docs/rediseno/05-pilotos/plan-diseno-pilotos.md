# Plan de diseño de los pilotos (Fase 5, §F.6)

Orquestador, 2026-11-28. Base: tokens v1 (G3), componentes de la Fase 4 (G4), `02-referencias/analisis.md` y `01-referencia/terapeuta/hallazgos-ux.md`. Todo bajo `data-role="terapeuta"`; Administración, Familia y Soporte no cambian.

Componentes disponibles (en `shared/presentation/components/common/`): `Btn` (variantes con tokens bajo Terapeuta, `loading`, `iconOnly`), `StatusBadge` + `statusTone.ts`, `Field` + `FormControls`, `Dialog` (incluye `size="sheet"`) + `ConfirmDialog`, `Tabs` + `TabPanel`, `EmptyState`, `ErrorState`, `Skeleton`/`SkeletonList`, `Notice`, `StatTile`.

Reglas comunes a todos los pilotos:
- Ningún hex ni color de paleta de Tailwind nuevo en código de Terapeuta: tokens `ak-`.
- El rasgo memorable es el **marcador de selección** (tinte `--ak-accent-soft` + barra de 3 px `--ak-select-bar` + texto 700): ítem activo del menú, día elegido, paciente abierto, sesión o reporte seleccionado.
- Estados con `StatusBadge` (icono + texto); nada de puntos de color.
- Cada pantalla tiene vacío (`EmptyState` con acción), carga (`Skeleton`) y error (`ErrorState` con «Reintentar»).
- Tipografía mínima de 12 px; horas, fechas y contadores con `tabular-nums`.
- No se tocan llamadas a la API, permisos, rutas ni reglas clínicas. Las propuestas de nivel 3 no se implementan.

## 5.1 Armazón (Sidebar, DashLayout, MobileTopBar, NotificationCenter)

Tarea: orientarse y llegar a cualquier apartado; ver y abrir notificaciones también en móvil.

```
┌──────┬──────────────────────────────────────────────────────┐
│ logo │ Título de la ruta (no «Espacio profesional» genérico)  │
│      │                       [Notificaciones ●3] [Usuario ▾] │
│▌Inic │──────────────────────────────────────────────────────│
│ Ses  │ contenido (paper)                                    │
│ Agen │                                                      │
└──────┴──────────────────────────────────────────────────────┘
móvil: [≡] Título        [🔔3]   ← la campana sí existe en móvil
```

- Ítem activo del menú: el marcador de selección (sustituye la pastilla violeta rellena), con `aria-current="page"`.
- Cabecera: el título es el nombre de la ruta activa (H-MAR-03); se retira el rótulo en mayúsculas «ESPACIO PROFESIONAL».
- `NotificationCenter` por encima del contenido (H-MAR-01: capa `--ak-z-sticky`/`--ak-z-dialog`), con foco gestionado y Escape; presente también en `MobileTopBar` (H-MAR-05).
- Enlace «Saltar al contenido principal» (H-FOC-02).
- Dock flotante de Ashi y WhatsApp: en Terapeuta no debe tapar acciones (H-MAR-02). Opción elegida (nivel 2): bajo `data-role="terapeuta"`, el contenido reserva un margen inferior suficiente en móvil y tablet, y el dock se compacta (solo icono, 44 px). Si el dock se monta fuera de `DashLayout`, se usa el atributo del rol más cercano o se añade la excepción en su componente, sin cambiar el comportamiento en otros roles.
- `therapist.css`: sus reglas del ítem activo (degradado violeta) y de cabecera pasan a tokens bajo `[data-role="terapeuta"]`.

## 5.2 Agenda (`TerapeutaAgenda.tsx`), densidad compacta

Tarea: encontrar la próxima cita y abrirla sin perder de vista la semana.

```
Agenda   [Día|Semana] (Tabs segmented)   ‹ Hoy ›   [Horarios]
┌────┬────────┬────────┬────────┬────────┬────────┬──┬──┐
│    │ Lun 30 │▌Mar 01 │ Mié 02 │ Jue 03 │ Vie 04 │Sá│Do│  ← fin de semana atenuado y estrecho
├────┼────────┼────────┼────────┼────────┼────────┼──┼──┤
│8:00│        │[Lunara  ]                                  ← bloque a su hora real (08:40),
│    │▒bloqueo▒│ 08:40 · Presencial  ✓Confirmada            alto = 40 min
└────┴────────┴────────┴────────┴────────┴──────── ┘
Al abrir una cita en escritorio: Dialog size="sheet" a la derecha; la semana sigue visible.
```

- Seleccionar un día en Semana **no** cambia a la vista Día (H-AGE-02): solo lo marca con el marcador de selección. Ir a Día es una acción explícita (doble clic o enlace «Ver día»).
- Citas posicionadas por minuto de inicio y con alto proporcional a la duración (H-AGE-07). Cada bloque: nombre y apellido, hora tabular, modalidad con icono (`Video` / `MapPin`) y `StatusBadge` compacto (H-AGE-01).
- Bloqueos visibles como franjas rayadas neutras con texto «Bloqueado» (H-AGE-06).
- Sábado y domingo atenuados y estrechos, no ocultos (H-AGE-08).
- Indicador del momento actual: línea fina `--ak-accent` con hora.
- Detalle de cita: `Dialog size="sheet"` (sustituye el modal `fixed inset-0`), con resumen, `StatusBadge` y las acciones existentes (`SessionActions`). La cancelación usa `ConfirmDialog tone="danger"`.
- Vista Día: «Ver detalle» y «Entrar» diferenciados (H-AGE-03): uno es `Btn variant="outline"` y el otro `Btn primary`, solo cuando la cita puede iniciarse.
- Teclado: flechas entre días en la cabecera; Enter abre la cita enfocada.
- Móvil (390 px): la Semana se muestra como lista agrupada por día con la tira de 7 días arriba (R06); la cita abierta va en sheet a pantalla completa (H-MOV-02).
- Estados: sin citas en la semana = `EmptyState` «No tienes citas esta semana» con acción «Configurar horarios»; carga = esqueleto de la rejilla; error = `ErrorState` con reintento.

## 5.3 Pacientes (`TerapeutaPacientes/*`), listado compacto y expediente cómodo

Tarea: abrir un expediente y revisar su estado sin perder de vista de qué niño se trata.

```
Pacientes  [buscar ________]  [Activos|Todos]
┌─────────────────────────────────────────────────────────────┐
│▌Lunara Ficticia   6 años   ✓Plan activo   Próx. 01/12 14:00  [Abrir expediente]
│ Nico Prueba       5 años   ◌Sin plan publicado                [Abrir expediente]
└─────────────────────────────────────────────────────────────┘
Expediente:
┌ banda contextual fija ───────────────────────────────────────┐
│ ‹ Pacientes   Lunara Ficticia · 6 años   ✓Plan activo   Próx. 01/12 14:00 │
├──────────────────────────────────────────────────────────────┤
│ [Resumen] [Sesiones 12] [Reportes 9]   (Tabs underline)       │
```

- Filas, no tarjetas; un único `Btn` «Abrir expediente» por fila.
- Banda contextual del paciente pegajosa (sticky) al desplazarse, con «Volver a Pacientes» (R08, H-PAC-04).
- Pestañas con `Tabs` y contadores; se eliminan los botones duplicados «Ver sesiones» (H-PAC-03).
- Estados del paciente y del plan con `statusTone` (inactivo y sin plan en neutro, abandono en atención).
- Se elimina el degradado de la cabecera del expediente.

## 5.4 Reportes (`TerapeutaReportes.tsx`, `reports/ReportWorkspace.tsx`, `ClinicalReportEditor.tsx`, `ReportHelpLevel.tsx`), densidad cómoda

Tarea: redactar un reporte y localizar sin dudas guardar, firmar o descargar el PDF según su estado.

```
┌ Sesiones por redactar (4) ┐ ┌ banda de sesión ─────────────────────────────┐
│▌#238 Solana · 27/11 14:40 │ │ Solana Ejemplo · 27/11/2026 14:40 · Terapeuta Local  ⚠Pendiente de firma │
│ #237 Lia · 27/11 10:40    │ ├──────────────────────────────────────────────┤
├ Reportes guardados (32) ──┤ │ Observaciones (≤72 caracteres por línea)     │
│ #234 Teodoro  ✓Firmado    │ │ Objetivos · Nivel de autosuficiencia · Próximos pasos │
└───────────────────────────┘ ├ pie fijo ─────────────────────────────────────┤
                              │ Guardado automático 14:52   [Vista previa] [Guardar] [Firmar y publicar] │
                              └──────────────────────────────────────────────┘
```

- Se conservan «Sesiones por redactar», «Reportes guardados», el contexto de la sesión seleccionada y las acciones según su estado.
- La cabecera duplicada y las 4 cajas iguales se sustituyen por una banda contextual única (R08, H-REP-03), sin teal.
- Pie de acciones fijo y ordenado por estado (H-REP-02): en BORRADOR, autoguardado (texto con hora) + Vista previa (outline) + Guardar (secondary) + Firmar y publicar (primary, con `ConfirmDialog`); en FIRMADO, `StatusBadge` Firmado + Descargar PDF (primary). El dock flotante no tapa este pie.
- «Nuevo reporte» deja de ser naranja (`Btn` en Terapeuta) y no compite con la sesión preseleccionada (H-REP-04).
- **Nivel de autosuficiencia** (terminología actual, escala de 1 a 5): estrellas con relleno según el valor guardado. Se corrige la comparación del valor guardado (H-REP-01/H-REP-05: el valor numérico guardado no encuentra su etiqueta) **sin cambiar el formato que se envía a la API**. Cada nivel muestra su número y su texto, además de las estrellas.
- Lectura y redacción en columna de 72 caracteres como máximo; campos de 16 px en móvil.
- `ClinicalReportEditor` lo usan también otras pantallas: los cambios visuales van bajo `in-data-[role=terapeuta]:` o con tokens cuyo valor en `:root` mantenga el aspecto actual.

## Autocrítica (§F.5)

- Sin kit de tarjetas: filas, una banda contextual y paneles con radio por jerarquía.
- Un solo rasgo memorable (marcador de selección), repetido con coherencia en los cuatro pilotos.
- Sin rótulos en mayúsculas, sin flechas «→», sin degradados, sin iconos de marca de agua.
