# Plan de espacio y estructura común (03/12/2026)

Objetivo: menos scroll, sin franjas vacías y la misma estructura base en los 4 roles. Medición de partida en `docs/rediseno-v2/_local/capturas/espacio-antes-1920/medicion.md` (1920×1080) y `espacio-antes/` (1440×900), con el script `docs/rediseno-v2/_local/entorno/medir-espacio.mjs`.

## Diagnóstico
- Tres anchos distintos para la misma estructura: admin limitado a ~1270 px (`admin.css` `max-width: 1320px`; usa el 69 % a 1920), familia ~1440–1490 px, terapeuta casi todo el ancho. Consentimientos (44 %), Ayuda (50 %) y Evaluación (31 %) son columnas angostas.
- Tres cabeceras distintas: admin con migas sin título, terapeuta con «Espacio profesional / título», soporte con su propio layout. En `/terapeuta/sesion` el título dice «Espacio profesional» dos veces.
- Más scroll (pantallas de alto a 1440×900): admin Citas 7,0 · admin Sesiones 3,9 · Consentimientos 2,6 · panel de sesión 2,3 · reportes familiares 1,6 · Para mi familia 1,5 · Actividad en casa 1,5.
- Patrones que gastan alto: una sola tarjeta KPI ocupando media fila; botón «Actualizar» solo en su fila; título de página repetido por un segundo encabezado; filas de lista de ~90 px con poca información; textos de ayuda repetidos en cada tarjeta (consentimientos); paneles de detalle que se alargan más que la lista y dejan la columna izquierda vacía; editor de reporte en una sola columna estrecha.
- Errores de flujo vistos en el recorrido:
  - La familia ve «Reporte guardado disponible» en reportes que aún no están firmados, y al abrirlos lee «Tu terapeuta aún está preparando el reporte».
  - La familia ve el botón «Actualizar estado» de la sesión.
  - Duraciones absurdas («12460 min») por sesiones que quedaron abiertas.

## Tesis espacial (reglas para todas las piezas)
1. **Marco único**: barra lateral + cabecera común (`PortalHeader`): a la izquierda, rótulo pequeño + título de la página; a la derecha, notificaciones (si el rol las tiene), tarjeta de usuario y «Salir». Admin, terapeuta y soporte usan la misma. La familia conserva su barra superior de pastillas y su barra lateral de íconos (ya comparte estructura).
2. **Ancho**: contenedor `PageShell`, ancho completo hasta 1600 px, centrado, padding `clamp(16px, 2vw, 32px)`. Nada de `max-w-5xl/6xl/7xl` en el contenedor de página. Los textos largos sí limitan su línea (~75ch), pero la página usa columnas para llenar el ancho.
3. **Encabezado compacto** (`PageHeader`): título + descripción a la izquierda y acciones (Actualizar, Nuevo…) a la derecha en la misma fila. Sin segundo encabezado que repita el título. Descripción de 1–2 líneas.
4. **KPIs en franja**: todos en una fila; si hay uno solo, va dentro del encabezado como chip/cifra, no como tarjeta de media fila.
5. **Listas densas**: filas de 56–64 px con la información en una línea en escritorio (nombre · fecha · chips · acción). Filtros en una sola barra junto a los chips de estado.
6. **Lista + detalle** (`SplitView`): en ≥1280 px, lista y panel lado a lado con alto limitado a la ventana y scroll propio en cada columna; el panel queda fijo. En móvil se apilan como hoy.
7. **Formularios y paneles largos a dos columnas** en ≥1280 px (p. ej., panel de sesión: control de la sesión y Meet a la izquierda, reporte a la derecha). Secciones secundarias plegables.
8. **Texto de ayuda una sola vez**: si se repite en cada tarjeta, va arriba una vez.
9. Sistema «Bloques de juguete» intacto: tokens, `Btn/Crd/Bdg/Inp/StateView`, relieve, Fredoka/Nunito, sin sombras grises ni degradados. Móvil (360–640 px) sin desbordes, táctil ≥ 44 px.
10. No cambiar lógica, rutas, contratos de API ni `data-testid`. Si un texto cambia y una prueba lo busca, actualizar la prueba y decirlo.

## Piezas
Ola 1 (en paralelo): **B0** base (Codex) · **BK** backend reportes (Codex).
Ola 2 (cuando B0 esté aprobada, en paralelo, archivos exclusivos):
- **A1** Admin Citas + Sesiones (`AdminModulosGenerales/AdminCitas.tsx`, `AdminSesiones.tsx`): SplitView, filas densas, filtros en una barra.
- **A2** Admin resto (`modules/admin/presentation/**` salvo A1 y `AdminIncidentDetailModal.tsx`).
- **T1** Panel de sesión (`ActiveClinicalSessionPage.tsx`, `TerapeutaEspacioProfesionalPage.tsx`, common: `SessionActions*`, `ActiveSessionOverview*`, `VirtualMeeting*`, `SessionLaunchControls*`, `ClinicalReportEditor*`, `ReportHelpLevel*`, `SessionPlan*`): dos columnas; «Actualizar estado» solo para el profesional.
- **T2** Terapeuta resto (`modules/terapeuta/presentation/**` salvo T1 y `TerapeutaIncidencias.tsx`).
- **F1** Familia reportes + «Para mi familia» (`modules/padre/presentation/reports/**`, `dashboard/FamilyCenter.tsx`, common: `FamilyTracking*`, `FamilyAppointmentDetail*`, `formatDuration` nuevo en `shared/domain`).
- **F2** Familia resto (`journey/**`, `settings/**`, `Padre/**`, `PadreAyuda.tsx`, `EvalInicial/**`, `dashboard/**` salvo FamilyCenter/FamilyTopNav/FamilyWorlds).
- **C1** Mensajes (common `MessagesCenter*` y sus hijos `Message*`/`Conversation*`, `PadreMensajes.tsx`, `TerapeutaMensajes.tsx`).
- **C2** Incidencias y soporte (`modules/soporte/**` salvo `SoporteLayout.tsx`, common `Incident*`, `IncidentsTable*`, `PadreIncidencias.tsx`, `TerapeutaIncidencias.tsx`, `AdminIncidentDetailModal.tsx`).
Fuera de alcance: juegos del Mundo ASHA y landing (ya pulidos).

## Verificación
- Por pieza: diff, `typecheck`, `check:frontend`, pruebas de componentes de la zona.
- Al final: suite completa, `build`, nueva medición con `medir-espacio.mjs` a 1440 y 1920 y capturas a 375 px. Meta: ninguna página de lista/panel por encima de ~1,3 pantallas a 1440×900 sin que el scroll sea dentro de una columna propia; ancho usado ≥ 85 % a 1920.
