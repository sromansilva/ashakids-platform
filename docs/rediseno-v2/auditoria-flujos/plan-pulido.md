# Plan de pulido para la presentación (03/12/2026)

Fuente: informes de esta carpeta (`familia.md`, `terapeuta.md`, `admin-publico.md`, `juegos.md`, `textos.md`, `visual.md`). 114 hallazgos: P0 1 (JUE-01) · P1 ~47 · P2 ~50 · P3 ~16. Las reglas de AGENTS.md se cumplen en vivo (puerta de Meet, registro cerrado).

## Decisiones aplicadas por defecto (reversibles)
- **D1** Testimonios de la landing (PUB-01): se quitan. La sección muestra cómo funciona en 3 pasos, sin personas inventadas.
- **D2** `/admin/contenido` (ADM-04): sale del menú; la página muestra un estado vacío honesto («El catálogo de contenido llegará en una próxima versión»), sin datos de ejemplo.
- **D3** Cuentas vs Usuarios (ADM-01): «Cuentas» es la entrada principal. «Usuarios» se queda solo con lo que Cuentas no hace (rol y estado), se renombra «Roles y acceso» y deja de tener botón de alta.
- **D4** Bloque «Modo prueba» en la reserva familiar (FAM-19): solo aparece si `VITE_SESSION_TEST_MODE=true`; texto sin jerga («Cita inmediata de prueba»). Para la demo pública se recomienda compilar sin esa variable.
- **D5** Mascota y celebración (JUE-05): Ashi es la guía y la celebración común en los 5 mundos (un solo componente); las mascotas propias de cada escena se quedan como arte dentro del juego.
- **D6** Analíticas (TER-11): «Analítica clínica» y «Actividad en casa» en el menú y en los títulos.
- **D7** Nivel de ayuda (TER-06, FAM-28): un solo nombre, «Nivel de apoyo (1–5)», escala explicada en una línea, sin estrellas.
- **D8** Zona horaria (TER-01): se dice «Hora de Lima» en todas partes.
- Datos demo visibles (FAM-18, PUB-02): no es código. Ver «Pendiente del usuario».

## Reglas comunes para cada pieza
- Lee completos: `AGENTS.md`, `docs/rediseno-v2/sistema.md`, `C:\Users\sergi\.claude\skills\frontend-design\SKILL.md`, el glosario (`docs/rediseno-v2/auditoria/RESUMEN.md` §5) y, de los informes, las filas de los IDs de tu pieza (ahí está el archivo:línea y la propuesta).
- Solo los archivos de tu pieza. Si necesitas otro, no lo toques: repórtalo.
- Tokens y componentes del sistema (`Btn`, `Crd`, `Bdg`, `Inp`, `StateView`); nada de hex nuevos, sombras grises ni degradados decorativos; títulos en `font-display`; sin mayúsculas sostenidas.
- Modales de tu pieza: `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, cierre con Escape y botón X con `aria-label="Cerrar"` (VIS-06).
- No cambies lógica, props públicas, rutas, `data-testid`, ni contratos de API salvo que el hallazgo lo pida. No debilites pruebas; si cambias un texto que una prueba busca, actualiza la prueba en `tests/frontend/` (y dilo).
- UTF-8 sin BOM; revisa tildes. Sin commits.
- Responsive a 360 px; objetivos táctiles ≥ 44 px.

## Piezas (archivos exclusivos)

### P1 · Navegación y layouts (Antigravity)
Archivos: `frontend/src/core/layouts/**`, `frontend/src/core/router/routeTitles.ts`, `routeCapabilities.ts`, `RoleRoute.tsx`, `frontend/src/modules/soporte/presentation/SoporteLayout.tsx`, `frontend/src/modules/padre/presentation/dashboard/FamilyTopNav.tsx`.
IDs: VIS-01, VIS-02, VIS-03, VIS-05, VIS-11, VIS-16, TXT-02, TXT-11, TXT-17 (solo layouts), FAM-17, FAM-25, JUE-01 (quitar laberinto de UPCOMING), SOP-09, D2 y D3 (entradas de menú), D6 (menú y títulos).

### P2 · Componentes base (Antigravity)
Archivos: `frontend/src/shared/presentation/components/common/Inp.tsx`, `Crd.tsx`, `Btn.tsx`.
IDs: VIS-08, VIS-10, VIS-16 (Btn sm ≥ 44 px táctil).

### P3 · Portal familiar (Antigravity)
Archivos: `frontend/src/modules/padre/presentation/**` EXCEPTO `Sessions/**`, `MundoAsha*`, `MundoAshaCuentos/**`, `SoundGames/WordGames/FluencyGames`, `GamesShared*`, `PadreIncidencias.tsx`, `dashboard/FamilyTopNav.tsx`; en common: `BookingDialog*`, `IntroductionStatus*`, `FamilyConsentPrompt*`, `FamilyPhoneticCaptureWidget*`, `FamilySessionNotice*`, `FamilyTrackingPanel*`, `SavedPlanSummary*`; `frontend/src/shared/domain/statusLabels.ts`.
IDs: FAM-11, FAM-12 (presentación: si no hay solicitud, no mostrar error; un 403/404 = «sin solicitud pendiente»), FAM-13, FAM-14, FAM-15, FAM-16, FAM-19 (D4), FAM-20, FAM-21, FAM-22, FAM-23, FAM-26, FAM-28 (fecha legible), FAM-29, FAM-31, FAM-33, FAM-35, FAM-09 (vacío de reportes con «Ir a la agenda»), TXT-01, TXT-04, TXT-05, TXT-13 (FamilyTrackingPanel), VIS-04, VIS-12.

### P4 · Portal terapeuta y sesión clínica (Antigravity)
Archivos: `frontend/src/modules/terapeuta/**` EXCEPTO `TerapeutaIncidencias.tsx` (es de P7); en common: `SessionLaunchControls*`, `VirtualMeeting*`, `ActiveSessionOverview*`, `SessionActions*`, `SessionPlan*`, `MLServiceUnavailableBanner*`, `ReportHelpLevel*`, `ClinicalReportEditor*`, `reportFormGuidance*`, `OperationalDashboard*`; `frontend/src/shared/application/hooks/useAppointments.ts`.
IDs: TER-01 a TER-19 (TER-11 solo títulos de página; el menú lo hace P1), TXT-12, TXT-14 (SessionActions), VIS-07 (OperationalDashboard), VIS-13, D7, D8.

### P5 · Administración (Antigravity)
Archivos: `frontend/src/modules/admin/**`.
IDs: ADM-01 (D3 en pantalla), ADM-02, ADM-03 (ocultar «Desactivar» en la propia cuenta), ADM-04 (D2), ADM-05, ADM-06, ADM-07, ADM-08, ADM-09, TXT-03, TXT-07, TXT-14 (AdminSesiones), TXT-15, VIS-06 (modales admin), VIS-07 (Auditoría), VIS-09, VIS-14, VIS-15 (AdminPacientes).

### P6 · Landing, acceso y asistente (Antigravity)
Archivos: `frontend/src/modules/public/**`, `frontend/src/modules/auth/**`, `frontend/src/shared/presentation/components/assistant/**`.
IDs: PUB-01 (D1), PUB-03, PUB-04 / FAM-32 («Solicitar acceso» en todas partes; boletín «Recibir novedades»), PUB-05, PUB-07, PUB-08, FAM-34, TXT-16.

### P7 · Incidencias y soporte, frontend (Antigravity)
Archivos: `frontend/src/modules/soporte/**` (menos `SoporteLayout.tsx`), `frontend/src/modules/padre/presentation/PadreIncidencias.tsx`, `frontend/src/modules/terapeuta/presentation/TerapeutaIncidencias.tsx`, en common: `Incident*`, `IncidentsTable*`, `IncidentForm*`; `frontend/src/modules/admin/presentation/AdminIncidentDetailModal.tsx` (P5 no lo toca).
IDs: SOP-02, SOP-03, SOP-04, SOP-05, SOP-06, SOP-07, SOP-08, FAM-30, TXT-10, VIS-06 (modales de incidencias), VIS-07 (SoporteDetalle), VIS-15 (IncidentsTable). SOP-01 lo hace P9 en backend; aquí solo mostrar el título si llega.

### P8 · Juegos: coherencia y accesibilidad (Antigravity)
Archivos: `frontend/src/modules/padre/presentation/Sessions/**` EXCEPTO `CreativeWorlds/**`; `MundoAsha*.tsx`, `MundoAshaCuentos/**`, `GamesShared*`; `frontend/src/modules/mundo_asha/**`.
IDs: JUE-03 (worldArt.ts), JUE-04, JUE-05 (D5: celebración común con Ashi en `shared/WorldJourney`), JUE-06, JUE-07, JUE-08, JUE-09, JUE-10, JUE-11, JUE-12 (borrar solo archivos sin importación: comprobar con grep), TXT-06, TXT-08, TXT-09, FAM-24 («Volver a Mi mundo» con texto visible).

### P9 · Mundos Voz y Orofacial (Antigravity)
Archivos: `frontend/src/modules/padre/presentation/Sessions/CreativeWorlds/**`.
IDs: JUE-02, JUE-03 (creative-world.css). Llevar los 2 mundos a la altura de los otros 3 sin backend: escenas ilustradas, interacción real en cada ronda (tocar, arrastrar, imitar con temporizador visual), iconos distintos por emoción, audio con «Escuchar instrucción», usar la celebración común de P8 (`shared/WorldJourney`) cuando exista; registrar participación como hoy.

### P10 · Backend (Codex, corre pruebas)
Archivos: `backend/src/modules/incidencias/incidencias.service.ts`, `backend/src/modules/citas/citas.service.ts` (solo el texto de notificación), módulo de sesiones (captura familiar pendiente), servicio de usuarios/admin (desactivar), servicio público de especialistas; pruebas en `tests/backend/`.
IDs: SOP-01 (guardar y devolver el título), FAM-27 (doble punto), FAM-12 (GET de captura familiar pendiente: si no hay solicitud, 200/204 sin error en vez de 403 para el padre dueño), ADM-03 (impedir desactivar la propia cuenta, 409), PUB-02 (la lista pública de especialistas excluye perfiles incompletos o de demostración, sin romper contratos).

## Orden
Ola única en paralelo (P1–P9 Antigravity, P10 Codex): no comparten archivos. Después Opus revisa cada diff, corre la suite y toma capturas de cierre.

## Pendiente del usuario
- Datos de la base que se use en la presentación: renombrar o desactivar «Terapeuta Sin Datos» (T00002), «Tutor Local», niños «Prueba/Demo», valoraciones «ficticias».
- Compilar la demo pública sin `VITE_SESSION_TEST_MODE` y con `SESSION_TEST_MODE_ENABLED=false` si no se va a usar el modo prueba en vivo.
