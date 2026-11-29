# Auditoría técnica y de rutas (Fase 0 · pasos 0.1 y 0.5)

Fecha de corte: 2026-11-28 · Rama base observada: `feat/rediseno-terapeuta`.  
Alcance: análisis estático de `frontend/` (368 archivos `.ts`, `.tsx`, `.css`, `.js`, `.jsx` bajo `frontend/src/`). No se ejecutaron comandos de Node/npm en esta auditoría (véase [linea-base-calidad.md](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/docs/rediseno/00-preparacion/linea-base-calidad.md)).

---

## 1. Inventario de rutas y contraste con §3 del Plan (paso 0.1)

### 1.1 Mecanismo de enrutamiento y guardias

- **Definición de rutas**: [AppRouter.tsx](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/core/router/AppRouter.tsx) carga las vistas de forma diferida desde [lazyPages.ts](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/core/router/lazyPages.ts) y mantiene un listado espejo en [routeManifest.ts](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/core/router/routeManifest.ts) (`routePaths`).
- **Guardia global (`RouteAccess`)**: [RouteAccess.tsx](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/core/router/RouteAccess.tsx) envuelve todas las rutas y consulta `getRequiredRoleForPath(pathname, role)` en [paths.ts](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/core/router/paths.ts). Si falta sesión redirige a `/login`; si `password_change_required` es verdadero renderiza `AccountActivation`; si el rol no coincide muestra la pantalla de acceso restringido; si ya está autenticado en `/login` redirige según `loginDestination()`.
- **Guardia redundante (`RoleRoute`)**: [RoleRoute.tsx](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/core/router/RoleRoute.tsx) solo se usa en **dos** puntos: [modules/terapeuta/presentation/DashboardPage.tsx](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/modules/terapeuta/presentation/DashboardPage.tsx) (`/terapeuta`) y [modules/admin/presentation/DashboardPage.tsx](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/modules/admin/presentation/DashboardPage.tsx) (`/admin`, `/admin/dashboard`). El resto de rutas autenticadas dependen exclusivamente de `RouteAccess`.
- **Marco de página (`PageFrame`)**: [PageFrame.tsx](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/core/layouts/PageFrame.tsx) envuelve casi todas las rutas (salvo las dos rutas de espera `/terapeuta/sesion/espera/...` y `/admin/sesion/espera/...`). Si `isUpcomingModule(pathname)` en [routeCapabilities.ts](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/core/router/routeCapabilities.ts) devuelve `true` (todas las subrutas `/mundo-asha/*` excepto `insignias` y `perfil`), sustituye el `<Outlet />` por `<ComingSoon />`. Si el rol requerido es `null`, renderiza sin layout; si `role === 'SOPORTE_TECNICO'`, usa `SoporteLayout`; en los demás casos usa `DashLayout`.

### 1.2 Todas las rutas por rol en `AppRouter.tsx`

#### Acceso común, autenticación y páginas públicas (`getRequiredRoleForPath` → `null`)

| Ruta | Componente renderizado | Notas |
| --- | --- | --- |
| `/` | `Landing` | Portada pública |
| `/login` | `LoginPage` | Redirige al home del rol si ya hay sesión |
| `/crear-contrasena`, `/reset-password` | `CreatePassword` | Activación y restablecimiento de contraseña |
| `/forgot-password` | `ForgotPassword` | Recuperación de contraseña |
| `/register` | `RegisterSelector` | Selector de registro |
| `/register/padre` | `RegisterPadre` | Flujo de solicitud/información familiar |
| `/register/verify` | `RegisterVerify` | Verificación de registro |
| `/register/terapeuta` | `RegisterTerapeuta` | Registro terapeuta |
| `/register/terapeuta/landing` | `TerapeutaLanding` | Landing informativa terapeuta |
| `/register/terapeuta/success` | `RegisterTerapeutaSuccess` | Confirmación terapeuta |
| `/onboarding` | `Onboarding` | Redirige al completar a `/padre/welcome` |
| `/especialistas` | `SpecialistsPage` | Directorio público |
| `/especialidades` | `PublicEspecialidades` | Especialidades |
| `/recursos` | `ResourcesPage` | Recursos públicos |
| `/ashi` | `PublicAshi` | Página informativa de Ashi |
| `/historias` | `PublicHistorias` | Testimonios / historias |
| `/sobre-nosotros`, `/nosotros` | `AboutUsPage` | Alias de «Sobre nosotros» |
| `/planes` | `PublicPlanes` | Planes |
| `/ayuda` | `PublicAyuda` | Ayuda pública |
| `/contacto` | `PublicContacto` | Contacto |
| `/trabaja` | `PublicTrabaja` | Trabaja con nosotros |
| `/mundo-asha` (sin rol `PADRE`) | `MundoASHAPage` | Vista informativa pública si `authRole !== "PADRE"` |
| `*` | `NotFoundPage` | Página 404 |

#### Rol `TERAPEUTA` (13 rutas)

| Ruta | Componente renderizado | Archivo origen (vía `lazyPages.ts`) | En `PageFrame` / `DashLayout` |
| --- | --- | --- | --- |
| `/terapeuta` | `TerapeutaDashboardPage` → `TerapeutaHome` → `OperationalDashboard` | [DashboardPage.tsx](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/modules/terapeuta/presentation/DashboardPage.tsx) | Sí (envuelto con `RoleRoute`) |
| `/terapeuta/sesion` | `TerapeutaEspacioProfesionalPage` | [TerapeutaEspacioProfesionalPage.tsx](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/modules/terapeuta/presentation/TerapeutaEspacioProfesionalPage.tsx) | Sí |
| `/terapeuta/sesion/:appointmentId` | `ActiveClinicalSessionPage` | [ActiveClinicalSessionPage.tsx](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/modules/terapeuta/presentation/ActiveClinicalSessionPage.tsx) | Sí |
| `/terapeuta/sesion/espera/:appointmentId/:destination` | `ScheduledSessionLaunchGate` | [ScheduledSessionLaunchGate.tsx](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/modules/terapeuta/presentation/ScheduledSessionLaunchGate.tsx) | **No** (fuera de `PageFrame`) |
| `/terapeuta/agenda` | `TerapeutaAgenda` | [TerapeutaAgenda.tsx](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/modules/terapeuta/presentation/TerapeutaAgenda.tsx) | Sí |
| `/terapeuta/pacientes` | `TerapeutaPacientes` | [TerapeutaPacientes.tsx](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/modules/terapeuta/presentation/TerapeutaPacientes/TerapeutaPacientes.tsx) | Sí |
| `/terapeuta/mensajes` | `TerapeutaMensajes` → `MessagesCenter` | [TerapeutaMensajes.tsx](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/modules/terapeuta/presentation/TerapeutaMensajes.tsx) | Sí |
| `/terapeuta/reportes` | `TerapeutaReportes` | [TerapeutaReportes.tsx](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/modules/terapeuta/presentation/TerapeutaReportes.tsx) | Sí |
| `/terapeuta/analiticas` | `TerapeutaAnaliticas` | [TerapeutaAnaliticas.tsx](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/modules/terapeuta/presentation/TerapeutaAnaliticas.tsx) | Sí |
| `/terapeuta/valoraciones` | `TerapeutaValoraciones` | [TerapeutaFinanzas.tsx](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/modules/terapeuta/presentation/TerapeutaFinanzas.tsx) | Sí |
| `/terapeuta/config` | `TerapeutaConfig` | [TerapeutaConfig.tsx](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/modules/terapeuta/presentation/TerapeutaConfig.tsx) | Sí |
| `/terapeuta/datos-actividad` | `TerapeutaDatosActividad` | [TerapeutaDatosActividad.tsx](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/modules/terapeuta/presentation/TerapeutaDatosActividad.tsx) | Sí |
| `/terapeuta/incidencias` | `TerapeutaIncidencias` | [TerapeutaIncidencias.tsx](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/modules/terapeuta/presentation/TerapeutaIncidencias.tsx) | Sí |

#### Rol `ADMIN` (15 rutas)

| Ruta | Componente renderizado | Notas |
| --- | --- | --- |
| `/admin`, `/admin/dashboard` | `AdminDashboardPage` | Envuelto con `RoleRoute` |
| `/admin/sesion/:appointmentId` | `ActiveClinicalSessionPage` | Reutiliza el componente de sesión de `modules/terapeuta` |
| `/admin/sesion/espera/:appointmentId/:destination` | `ScheduledSessionLaunchGate` | **Fuera** de `PageFrame` |
| `/admin/usuarios` | `AdminUsuarios` | En `AdminModulosGenerales/` |
| `/admin/pacientes` | `AdminPacientes` | En `AdminModulosGenerales/` |
| `/admin/citas` | `AdminCitas` | En `AdminModulosGenerales/` |
| `/admin/sesiones` | `AdminSesiones` | En `AdminModulosGenerales/` |
| `/admin/solicitudes` | `AdminSolicitudes` | Aprobación de solicitudes de acceso |
| `/admin/cuentas` | `AdminCuentas` | Gestión de cuentas y activación |
| `/admin/operacion` | `AdminOperacion` | Incidencias / operación |
| `/admin/contenido` | `AdminContenido` | Gestión de contenido |
| `/admin/ml` | `AdminML` | Panel ML |
| `/admin/auditoria` | `AdminAuditoria` | Bitácora de auditoría |
| `/admin/config` | `AdminConfig` | Configuración |

#### Rol `PADRE` · Familia y Niño (33 rutas, incluyendo alias y redirecciones)

- **Experiencia Familia (`/padre*`)**:
  - `/padre` → `PadreHome`
  - `/padre/welcome` → `PadreWelcome`
  - `/padre/dashboard` → `<Navigate to="/padre/welcome" replace />`
  - `/padre/camino`, `/padre/hijos`, `/padre/progreso`, `/padre/pacientes`, `/padre/mi-camino` → `RedirectToJourney` (`<Navigate to="/padre?section=journey..." replace />`)
  - `/padre/ayuda` → `PadreAyuda`
  - `/padre/recorrido` → `PadreRecorrido`
  - `/padre/consentimiento` → `PadreConsentimiento`
  - `/padre/seguimiento` → `PadreSeguimiento`
  - `/padre/evaluacion` → `EvaluacionInicial`
  - `/padre/reportes` → `PadreReportes`
  - `/padre/config`, `/padre/perfil` → `PadreConfig`
  - `/padre/psicologos` → `PadrePsicologos`
  - `/padre/agenda` → `PadreAgenda`
  - `/padre/mensajes` → `PadreMensajes`
  - `/padre/recompensas` → `MundoAshaHome`
  - `/padre/incidencias` → `PadreIncidencias`
- **Experiencia Niño (`/mundo-asha*`)**:
  - `/mundo-asha` (con `authRole === "PADRE"`) → `MundoAshaHome`
  - `/mundo-asha/insignias` → `MundoAshaInsignias`
  - `/mundo-asha/perfil` → `MundoAshaPerfil`
  - `/mundo-asha/isla` → `<Navigate to="/mundo-asha" replace />`
  - `/mundo-asha/cuentos`, `/mundo-asha/canciones`, `/mundo-asha/trabalenguas`, `/mundo-asha/adivinanzas`, `/mundo-asha/juegos`, `/mundo-asha/laberinto`, `/mundo-asha/academia`, `/mundo-asha/retos` → en `AppRouter.tsx` apuntan a `MundoAshaCuentos`, `MundoAshaCanciones`, `MundoAshaTrabalenguas`, `MundoAshaAdivinanzas`, `MundoAshaJuegos`, `MundoAshaLaberinto`, `MundoAshaAcademia`, `MundoAshaRetos`, pero **`PageFrame` las intercepta vía `isUpcomingModule()` y muestra `<ComingSoon />`** en todas ellas.

#### Rol `SOPORTE_TECNICO` (4 rutas)

| Ruta | Componente renderizado | Layout |
| --- | --- | --- |
| `/soporte` | `SoporteIncidencias` | `SoporteLayout` |
| `/soporte/incidencias` | `SoporteIncidencias` | `SoporteLayout` |
| `/soporte/incidencias/:id` | `SoporteDetalle` | `SoporteLayout` |
| `/soporte/config` | `SoporteConfig` | `SoporteLayout` |

### 1.3 Contraste con la tabla del §3 de `PLAN.md`

| Aspecto | Qué dice el §3 de `PLAN.md` | Qué existe realmente en `AppRouter.tsx` / `lazyPages.ts` |
| --- | --- | --- |
| **Terapeuta · `/terapeuta/valoraciones` y finanzas** | La tabla §3 lista `/terapeuta/valoraciones` (no lista `/terapeuta/finanzas` ni `/terapeuta/ingresos`). | `/terapeuta/valoraciones` **sí existe** (`AppRouter.tsx:88`) y renderiza `TerapeutaValoraciones`, exportado desde [TerapeutaFinanzas.tsx](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/modules/terapeuta/presentation/TerapeutaFinanzas.tsx). En ese mismo archivo existe `export function TerapeutaIngresos()` (`<ComingSoon title="Ingresos"/>`) y en [navigation.ts](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/shared/domain/types/navigation.ts#L10) figura `"terapeuta/ingresos"` en el tipo `View`, pero **no hay ruta** `/terapeuta/ingresos` ni `/terapeuta/finanzas` en `AppRouter.tsx`. |
| **Terapeuta · `/terapeuta/sesion/:appointmentId` y sala de espera** | La tabla §3 lista `/terapeuta/sesion`; la nota bajo la tabla cita `/terapeuta/sesion/:appointmentId` y menciona «la espera previa». | `/terapeuta/sesion/:appointmentId` **sí existe** (`AppRouter.tsx:82` → `ActiveClinicalSessionPage`). Además existe la ruta explícita `/terapeuta/sesion/espera/:appointmentId/:destination` (`AppRouter.tsx:21` → `ScheduledSessionLaunchGate`), que no figura en la tabla §3 y corre fuera de `PageFrame`. |
| **Administración · rutas de sesión** | La tabla §3 lista 13 rutas (`/admin`, `/admin/dashboard`, `/admin/usuarios`, `/admin/cuentas`, `/admin/pacientes`, `/admin/citas`, `/admin/sesiones`, `/admin/solicitudes`, `/admin/operacion`, `/admin/contenido`, `/admin/ml`, `/admin/auditoria`, `/admin/config`). | Existen **2 rutas adicionales** en `AppRouter.tsx` no listadas en la tabla §3: `/admin/sesion/:appointmentId` (`ActiveClinicalSessionPage`, línea 93) y `/admin/sesion/espera/:appointmentId/:destination` (`ScheduledSessionLaunchGate`, línea 22). Además, `navigation.ts` y `AdminModulosGenerales/` contienen módulos sin ruta (`AdminAnaliticas.tsx`, `AdminModeracion.tsx`, `AdminReportes.tsx`, `AshaCore.tsx`). |
| **Familia (`PADRE`)** | La tabla §3 lista 6 rutas (`/padre/welcome`, `/padre/camino`, `/padre/agenda`, `/padre/psicologos`, `/padre/reportes`, `/padre/config`). | Existen además `/padre`, `/padre/ayuda`, `/padre/recorrido`, `/padre/consentimiento`, `/padre/seguimiento`, `/padre/evaluacion`, `/padre/mensajes`, `/padre/incidencias`, `/padre/recompensas` y 6 alias/redirecciones (`/padre/dashboard`, `/padre/hijos`, `/padre/progreso`, `/padre/pacientes`, `/padre/perfil`, `/padre/mi-camino`). |
| **Niño (`PADRE` · Mundo ASHA)** | La tabla §3 lista 5 rutas (`/mundo-asha`, `laberinto`, `retos`, `insignias`, `perfil`). | Existen además `/mundo-asha/cuentos`, `canciones`, `trabalenguas`, `adivinanzas`, `juegos`, `academia` e `isla` (redirect), aunque `PageFrame` muestra `ComingSoon` en todas las subrutas salvo `insignias` y `perfil`. |
| **Soporte Técnico** | La tabla §3 lista 4 rutas (`/soporte`, `/soporte/incidencias`, `/soporte/incidencias/:id`, `/soporte/config`). | **Coincide exactamente** con `AppRouter.tsx:24-27`. |
| **Acceso común** | La tabla §3 solo lista `/login`. | Existen además `/`, `/crear-contrasena`, `/reset-password`, `/forgot-password`, `/register/*`, `/onboarding`, 11 rutas públicas informativas, `/mundo-asha` público y `*`. |

### 1.4 Diálogos, modales y vistas de detalle en Terapeuta por ruta

> **Alcance transversal (`DashLayout.tsx` + `Sidebar.tsx`)**: en todas las rutas de Terapeuta dentro de `PageFrame` están presentes:
> - **`NotificationCenter.tsx`** (`open` state, popover `aria-expanded` / `aria-controls`, cierra con `Escape` o clic fuera): incluye filtro «Solo sin leer», paginación y botón «Preparar inicio de reunión» (abre 2 pestañas hacia `/terapeuta/sesion/espera/:id/panel` y `/meet`).
> - **Cajón móvil de navegación** (`DashLayout.tsx:77-112`, estado `mob`, cierre con `Escape` o backdrop) y **confirmación inline de cierre de sesión** (`Sidebar.tsx:280-301`, estado `showLogoutConfirm`, aunque solo visible en el drawer móvil porque en escritorio `hideUserFooter` es `true` para Terapeuta).

| Ruta | Vistas de detalle, pestañas y desplegables | Diálogos, modales y confirmaciones |
| --- | --- | --- |
| `/terapeuta` | Sin modales propios (`OperationalDashboard mode="terapeuta"`). Navega a `terapeuta/pacientes`, `terapeuta/agenda`, `terapeuta/reportes` y `terapeuta/citas` (error: el botón «Ver en agenda» funciona, el de «Continuar atención» va a `terapeuta/pacientes`). | Ninguno. |
| `/terapeuta/sesion` | Dos modos según sesión `EN_CURSO`: **pantalla en espera** (citas de hoy + pasos) o **panel clínico activo** (`SessionActions activeSessionPanel`). | Dentro de `SessionActions`: confirmación inline `closing` (`role="group"`, «¿Finalizar la sesión...?» / «¿Registrar inasistencia...?»), edición inline de URL en `VirtualMeeting`, `<details>` «Evaluación fonológica opcional» (`TherapistVoiceAIWidget`), confirmación inline `confirmingSign` (`role="alertdialog"` en `ClinicalReportEditor`) y sub-bloque `SessionPlan`. |
| `/terapeuta/sesion/:appointmentId` | `ActiveClinicalSessionPage` → `SessionActions activeSessionPanel` con `ActiveSessionOverview`, `VirtualMeeting`, `ClinicalReportEditor` y `SessionPlan`. | Los mismos subflujos interactivos de `SessionActions`: `closing` inline, edición inline de enlace Meet, `<details>` `TherapistVoiceAIWidget`, `confirmingSign` (`role="alertdialog"`). |
| `/terapeuta/sesion/espera/:appointmentId/:destination` | Vista autónoma (sin `DashLayout`) con estados de carga, cuenta regresiva (`aria-live="polite"`) y pantalla de error `LaunchMessage` (`role="alert"`). | Ninguno. |
| `/terapeuta/agenda` | Selector `Día` / `Semana` (`agView`), navegación de fechas (`selDate`), bloque de citas pendientes del flujo anterior (`pendingRequests`). | 1) **Modal «Detalle de la atención»** (`selectedEvent`, `role="dialog" aria-modal="true"`, trap de foco y `Escape`, `TerapeutaAgenda.tsx:352-405`): monta `<SessionActions compact />` con enlace al editor completo o toggle inline `showInPlaceEditor` (`ClinicalReportEditor`) y `<details>` de `SessionPlan`.<br>2) **Modal «Motivo de cancelación»** (`showCancelModal`, `role="dialog" aria-modal="true"`, trap de foco y `Escape`, `TerapeutaAgenda.tsx:408-444`): textarea obligatorio antes de confirmar cancelación. |
| `/terapeuta/pacientes` | Alterna entre **listado con buscador** (`selected === null`) y **vista de detalle del expediente** (`selected !== null`) con 3 pestañas (`resumen`, `sesiones`, `reportes`) y **acordeón por sesión** (`PatientClinicalHistory.tsx`, estado `expanded`) que despliega `<SessionActions />`. | **Modal «Cerrar tratamiento»** (`CloseTreatmentDialog` en [PatientTreatmentStatus.tsx:18-81](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/modules/terapeuta/presentation/TerapeutaPacientes/PatientTreatmentStatus.tsx#L18-L81), `role="dialog" aria-modal="true"`): selector `ALTA` / `ABANDONO`, observación opcional, paso final de confirmación con aviso de citas futuras. |
| `/terapeuta/reportes` | Maestro-detalle: izquierda («Sesiones por redactar» + «Reportes guardados»); derecha (`ReportWorkspace` con `ClinicalReportEditor` a 2 columnas y botón `ReportDownload`). | 1) **Modal «Nuevo reporte»** (`newReportOpen`, `role="dialog"`, `TerapeutaReportes.tsx:191-240`): selector de sesión elegible.<br>2) **Modal «Vista previa del reporte»** (`previewOpen`, `role="dialog"`, `TerapeutaReportes.tsx:243-264`): renderiza `ReportWorkspace readOnly`.<br>3) **Modal «Plan de continuidad / Plan de trabajo»** (`planOpen` en `ReportWorkspace.tsx` → `<SessionPlan modal open={planOpen} />`, `role="dialog" aria-modal="true"`, cierra con `Escape`): asistente de 4 pasos (`PlanStepper` + `PlanDataStep` + `PlanClinicalFocus` + `TreatmentPredictiveCard`).<br>4) `<details>` `TherapistVoiceAIWidget` y confirmación inline `confirmingSign` (`role="alertdialog"`) dentro de `ClinicalReportEditor`. |
| `/terapeuta/mensajes` | Maestro-detalle de conversaciones (`MessagesCenter mode="TERAPEUTA"`) + panel lateral de contexto (`xl:flex`) + accesos rápidos en pantalla vacía. | **Modal «Compartir un archivo»** (`showAttachmentModal` en `MessageThread.tsx:64`, `role="dialog" aria-modal="true"`): carga y validación de adjunto hasta 10 MB. |
| `/terapeuta/analiticas` | Filtros `año`/`mes`, gráfica anual y selector de paciente para evolución fonológica. | Ninguno. |
| `/terapeuta/valoraciones` | Resumen de calificación media + listado de opiniones (o `ComingSoon` si `reviewsPending`). | Ninguno. |
| `/terapeuta/datos-actividad` | Selector de paciente, comparativa clínica vs práctica en juegos y tabla de actividades adaptativas. | Ninguno. |
| `/terapeuta/config` | 4 pestañas (`perfil`, `disponibilidad` → `AvailabilityEditor`, `notificaciones` → `NotificationPreferences`, `seguridad` con toggles de contraseña) + input de foto oculto (`photoInput`). | En `AvailabilityEditor`: añadir/quitar bloqueos horarios inline (sin modal). |
| `/terapeuta/incidencias` | 3 pestañas (`RECIBIDAS`, `ENVIAR` → `IncidentForm`, `HISTORIAL` → `IncidentsTable`). | 1) **Popover «Rango de fechas»** (`IncidentDateRangeFilter.tsx:142-237`, estado `isOpen`).<br>2) **Modal de detalle de incidencia** (`IncidentsTable.tsx:327-420`, estado `selected` — **sin `role="dialog"` ni `aria-modal`**): muestra ficha, `IncidentThread` y botones para cambiar estado (`canUpdateStatus`). |

---

## 2. Tecnología de estilos y recursos visuales

- **Motor CSS**: **Tailwind CSS v4.1.12** integrado mediante `@tailwindcss/vite` (`4.1.12`) en [vite.config.ts](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/vite.config.ts) y [package.json](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/package.json). **No existe `tailwind.config.*`**; la configuración de fuentes de escaneo y tema vive en CSS nativo.
- **Archivo `components.json`**: **No existe** en `frontend/` ni en la raíz del repositorio (`Test-Path frontend/components.json` → `False`). Por tanto, no hay configuración de catálogos `shadcn/ui` inicializada.
- **Cadena de entrada CSS** ([main.tsx](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/main.tsx) → [Index.css](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/Index.css)):
  1. [fonts.css](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/shared/presentation/theme/fonts.css) (82 líneas):
     - Carga **una única familia tipográfica**: `'Nunito'` variable (`font-weight: 400 900`, `font-display: swap`) desde `../assets/nunito-latin.woff2`. No se cargan otras fuentes en `fonts.css` ni en [index.html](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/index.html).
     - Define reglas globales fuera de `@layer`: `overflow-x: hidden` en `html, body, #root`, animación `skeleton-shimmer`, estilos de scrollbar webkit (`#D4CCEC`/`#B5ACDC`), anillo global `*:focus-visible { outline: 2px solid #7C3AED; outline-offset: 2px; }`, override `.family-sidebar { background: #fff !important; }`, `select { appearance: none; }` e insets `env(safe-area-inset-*)` para móvil.
  2. [tailwind.css](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/shared/presentation/theme/tailwind.css) (5 líneas):
     - `@import 'tailwindcss' source(none);`
     - `@source '../../../**/*.{js,ts,jsx,tsx}';`
     - `@import 'tw-animate-css';` (dependencia `1.3.8` para utilidades de animación `animate-in`, `fade-in`, etc.).
  3. [theme.css](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/shared/presentation/theme/theme.css) (185 líneas):
     - Define `@custom-variant dark (&:is(.dark *));`, variables CSS en `:root` (paleta base, radios, sidebar, tipografía `--font-size: 16px`, `--font-family: "Nunito", system-ui, sans-serif`, `--chart-1..5`), un bloque `.dark` en escala `oklch` (no utilizado por la aplicación) y el mapeo `@theme inline` de Tailwind v4 (`--color-primary`, `--color-background`, `--radius-sm/md/lg/xl`, etc.).
     - Incluye `@layer base` con `@apply border-border outline-ring/50;` en `*`, `body` con `@apply bg-background text-foreground;` y tamaños base para `html`, `h1–h4`, `label`, `button`, `input` (aunque referencia `var(--text-2xl)`..`var(--text-base)`).
- **Constantes JS paralelas**: [B.tsx](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/shared/presentation/theme/brand/B.tsx) exporta un objeto `B` con 22 hex fijos que **no coinciden del todo con `theme.css`** ni con el uso mayoritario (p. ej. `B.violet` es `#7C3AED`, mientras el código usa `#6B46FE`).
- **Archivos CSS de módulo y compartidos** (28 archivos `.css` en `frontend/src/`, 3,522 líneas combinadas):
  - **Layout de roles** (importados juntos en `DashLayout.tsx`):
    - [therapist.css](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/modules/terapeuta/presentation/therapist.css) (465 líneas, 28 hex): gobierna `.asha-professional`, fondo radial, selección, `caret-color: #6B46FE`, `focus-visible`, colapsado/hover de `.therapist-sidebar` (88 px → 264 px), gradiente activo de navegación (`#6b46fe` → `#824eff`), overrides sobre tarjetas `.bg-white.rounded-*`, inputs y tablas dentro de `.professional-content`, reglas de densidad de `OperationalDashboard`, animaciones `therapist-page-enter`/`therapist-chart-grow` (respetando `prefers-reduced-motion`) y grid de `.session-actions--agenda`.
    - [admin.css](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/modules/admin/presentation/admin.css) (230 líneas, 26 hex): estructura paralela bajo `.asha-admin`, `.admin-sidebar` y `.admin-content`, más `account-select.css` (12 líneas).
    - [family.css](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/modules/padre/presentation/family.css) (263 líneas, 46 hex) + `dashboard/family-center.css` (212 líneas, 93 hex), `dashboard/family-top-nav.css` (146 líneas, 25 hex) y `dashboard/family-sub-nav.css` (92 líneas, 13 hex).
  - **Componentes comunes**:
    - [workspace.css](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/shared/presentation/components/common/workspace.css) (176 líneas, 119 hex): estiliza `MessagesCenter`, `MessageThread` (incluido su modal de adjuntos) y `AvailabilityEditor` (con `@container` y `prefers-reduced-motion`).
    - [booking-dialog.css](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/shared/presentation/components/common/booking-dialog.css) (276 líneas, 115 hex): estiliza `BookingDialog` (modal, stepper, selector de horarios y sección debug).
  - **Mundo ASHA (juegos)**: 6 archivos CSS con alta carga de hex fijos (`sound-ui.css` 318 l./280 hex, `word-world.css` 251 l./247 hex, `fluency-world.css` 152 l./132 hex, `world-map.css` 126 l./76 hex, `sound-world.css` 108 l./127 hex, `sound-challenges.css` 22 l./20 hex).
  - **Auth y público**: `login.css` (394 l./46 hex), 7 archivos `landing*.css` (895 l. en conjunto / 167 hex) y `public-mundo.css` (24 l./12 hex).
- **Conjunto de iconos e ilustraciones**:
  - **Iconos**: exclusivamente **`lucide-react` (`0.487.0`)**, importado en **155 archivos** de `frontend/src`. No se detectó ninguna otra librería de iconos (`@heroicons`, `react-icons`, `@tabler`, etc.).
  - **Ilustraciones y marca**: componentes SVG/imagen en `frontend/src/shared/presentation/components/illustrations/` (`AshaKidsLogo.tsx`, `Ashi.tsx`, `Confetti.tsx`, `Isotipo.tsx`, `PublicIllustration.tsx`) y recursos rasterizados en `frontend/public/illustrations/`.

---

## 3. Cobertura de tokens

Las métricas provienen del análisis sobre los **368** archivos fuente de `frontend/src` (excluyendo `dist/` y `node_modules/`).

### 3.1 Colores hexadecimales fijos (`#...`)

- **Total de ocurrencias**: **4,917** en **203 archivos** (**4,863** excluyendo los archivos de definición de tokens `theme.css` y `B.tsx`).
- **Valores hex distintos** (normalizados a mayúsculas): **1,101**.

#### Por módulo

| Módulo / capa | Ocurrencias hex | % aproximado |
| --- | ---: | ---: |
| `modules/padre` (incl. Mundo ASHA) | 1,889 | 38.4 % |
| `shared` (incl. `theme.css`, `B.tsx`, `workspace.css`, `booking-dialog.css`) | 1,009 | 20.5 % |
| `modules/admin` | 928 | 18.9 % |
| `modules/terapeuta` | 492 | 10.0 % |
| `modules/public` | 323 | 6.6 % |
| `modules/auth` | 152 | 3.1 % |
| `core` | 90 | 1.8 % |
| `modules/soporte` | 26 | 0.5 % |
| `modules/mundo_asha` | 8 | 0.2 % |
| **Total** | **4,917** | **100 %** |

#### Top 25 archivos por cantidad de colores hex fijos

| # | Archivo | Hex fijos |
| ---: | --- | ---: |
| 1 | `modules/padre/presentation/Sessions/SoundGames/sound-ui.css` | 280 |
| 2 | `modules/padre/presentation/Sessions/WordGames/word-world.css` | 247 |
| 3 | `modules/padre/presentation/Sessions/FluencyGames/fluency-world.css` | 132 |
| 4 | `modules/padre/presentation/Sessions/SoundGames/sound-world.css` | 127 |
| 5 | `shared/presentation/components/common/workspace.css` | 119 |
| 6 | `shared/presentation/components/common/booking-dialog.css` | 115 |
| 7 | `modules/padre/presentation/dashboard/family-center.css` | 93 |
| 8 | `modules/admin/presentation/AshaCore.tsx` | 82 |
| 9 | `modules/terapeuta/presentation/TerapeutaConfig.tsx` | 81 |
| 10 | `shared/presentation/components/common/IncidentsTable.tsx` | 77 |
| 11 | `modules/padre/presentation/Sessions/world-map.css` | 76 |
| 12 | `modules/terapeuta/presentation/TerapeutaAgenda.tsx` | 70 |
| 13 | `modules/padre/presentation/MundoAshaCuentos/MundoAshaCuentos.tsx` | 69 |
| 14 | `modules/admin/presentation/AdminAuditoria.tsx` | 64 |
| 15 | `modules/admin/presentation/AdminIncidentDetailModal.tsx` | 62 |
| 16 | `modules/padre/presentation/MundoAshaCanciones.tsx` | 61 |
| 17 | `shared/presentation/components/common/OperationalDashboard.tsx` | 61 |
| 18 | `modules/public/presentation/landing/landing-continuity.css` | 58 |
| 19 | `modules/admin/presentation/AdminCuentasCrearModal.tsx` | 57 |
| 20 | `modules/padre/presentation/dashboard/FamilyOnboarding.tsx` | 56 |
| 21 | `modules/terapeuta/presentation/TerapeutaReportes.tsx` | 55 |
| 22 | `modules/admin/presentation/AdminContenido.tsx` | 54 |
| 23 | `modules/padre/presentation/MundoAsha/VozAventuraGameVozAventura.tsx` | 53 |
| 24 | `shared/presentation/components/common/FamilyTrackingPanel.tsx` | 53 |
| 25 | `modules/terapeuta/presentation/TerapeutaPacientes/TerapeutaPacientes.tsx` | 52 |

*(Nota: `modules/terapeuta/presentation/therapist.css` aporta 28 hex adicionales).*

#### Top 30 colores hex más usados y correspondencia con `theme.css`

| # | Hex | Conteo | Variable en `theme.css` | Diagnóstico de coincidencia |
| ---: | --- | ---: | --- | --- |
| 1 | `#1C1135` | 661 | `--foreground`, `--card-foreground`, `--popover-foreground`, `--sidebar-foreground` | Coincide (texto principal); se usa fijo en lugar de `text-foreground` |
| 2 | `#E8E5F4` | 464 | `--border`, `--sidebar-border` | Coincide (borde); se usa fijo en lugar de `border-border` |
| 3 | `#615274` | 358 | — | **No existe en `theme.css`** (texto secundario dominante; `theme.css` define `--muted-foreground: #7C6F9A`) |
| 4 | `#6B46FE` | 345 | — | **No existe en `theme.css`** ni en `B.tsx` (en el código es el acento primario real; `theme.css` define `--primary: #7C3AED`) |
| 5 | `#FFF` | 161 | `--card`, `--popover`, `--sidebar` (`#ffffff`) | Equivalente a `#ffffff` en CSS |
| 6 | `#9E95B7` | 154 | — | **No existe en `theme.css`** (solo en `B.tsx` como `textMuted`) |
| 7 | `#7C6F9A` | 146 | `--muted-foreground` | Coincide |
| 8 | `#F8F7FC` | 103 | — | **No existe en `theme.css`** (`theme.css` usa `--background: #FAFAF9` y `--muted: #F5F3FF`) |
| 9 | `#EDE9FE` | 93 | `--secondary`, `--sidebar-accent` | Coincide |
| 10 | `#8C82A8` | 80 | — | **No existe en `theme.css`** (variante intermedia de texto atenuado) |
| 11 | `#F5F3FF` | 80 | `--muted`, `--input-background` | Coincide |
| 12 | `#7C3AED` | 76 | `--primary`, `--ring`, `--chart-1`, `--sidebar-primary`, `--sidebar-ring` | Coincide con `theme.css` y `B.violet`, pero tiene **4.5× menos uso** que `#6B46FE` |
| 13 | `#4B4264` | 72 | — | **No existe en `theme.css`** (texto cuerpo/párrafo secundario oscuro) |
| 14 | `#6B5E8A` | 70 | — | **No existe en `theme.css`** (solo en `B.tsx` como `textMid`) |
| 15 | `#0D9488` | 42 | `--chart-2` | Coincide con `--chart-2` / `B.teal` |
| 16 | `#5B21B6` | 41 | `--secondary-foreground`, `--sidebar-accent-foreground` | Coincide |
| 17 | `#059669` | 36 | — | **No existe en `theme.css`** (verde esmeralda; `B.success` es `#16A34A`) |
| 18 | `#5833EA` | 34 | — | **No existe en `theme.css`** (hover del `#6B46FE`) |
| 19 | `#FAFAF9` | 29 | `--background` | Coincide (pero `#F8F7FC` es 3.5× más frecuente) |
| 20 | `#16A34A` | 22 | — | **No existe en `theme.css`** (solo en `B.tsx` como `success`) |
| 21 | `#DDD6FE` | 22 | — | **No existe en `theme.css`** (solo en `B.tsx` como `violetMid`) |
| 22 | `#6D28D9` | 22 | — | **No existe en `theme.css`** |
| 23 | `#F0EEF8` | 19 | — | **No existe en `theme.css`** |
| 24 | `#D1FAE5` | 19 | — | **No existe en `theme.css`** |
| 25 | `#F97316` | 17 | `--accent`, `--chart-3` | Coincide con `--accent` de `theme.css` (naranja, no usado como acento de portal) |
| 26 | `#FFFFFF` | 16 | `--card`, `--primary-foreground`, `--sidebar` | Coincide (sumado a `#FFF` = 177) |
| 27 | `#C4B5FD` | 16 | `--switch-background` | Coincide |
| 28 | `#DC2626` | 16 | — | **No existe en `theme.css`** (`theme.css` usa `--destructive: #EF4444`; `B.danger` es `#DC2626`) |
| 29 | `#D97706` | 14 | — | **No existe en `theme.css`** (solo en `B.tsx` como `warning`) |
| 30 | `#FEE2E2` | 13 | — | **No existe en `theme.css`** (solo en `B.tsx` como `dangerLight`) |

> **Hallazgo clave**: `theme.css` define `--primary: #7C3AED`, `--background: #FAFAF9`, `--muted-foreground: #7C6F9A`, `--accent: #F97316` y `--destructive: #EF4444`, pero la interfaz real adopta `#6B46FE` / `#5833EA`, `#F8F7FC`, `#615274` / `#9E95B7` / `#8C82A8` / `#4B4264` y `#DC2626`. Por eso casi nadie consume las clases semánticas de Tailwind (`bg-primary`, `text-foreground`, `border-border`) y se repiten colores fijos.

### 3.2 Clases Tailwind arbitrarias con hex (`text-[#...]`, `bg-[#...]`, etc.)

- **Total**: **2,743** ocurrencias en archivos `.ts`/`.tsx` (**2,731** en `bg/text/border/ring/from/to/via/...` en **169** clases distintas + **12** en `placeholder-[#...]` / `shadow-[#...]`).
- **Más frecuentes**: `text-[#1C1135]` (594), `border-[#E8E5F4]` (414), `text-[#615274]` (329), `text-[#6B46FE]` (166), `text-[#7C6F9A]` (141), `text-[#9E95B7]` (132), `bg-[#F8F7FC]` (87), `text-[#8C82A8]` (75), `bg-[#6B46FE]` (75), `text-[#4B4264]` (66), `text-[#6B5E8A]` (55), `bg-[#EDE9FE]` (38), `hover:bg-[#5833EA]` (31), `hover:bg-[#F5F3FF]` (27), `hover:text-[#6B46FE]` (25), `bg-[#F5F3FF]` (22), `hover:text-[#1C1135]` (18), `border-[#6B46FE]` (14), `focus:ring-[#6B46FE]` (14), `text-[#0D9488]` (12).

### 3.3 Colores directos de la paleta Tailwind (`violet-700`, `orange-500`, etc.)

- **Total**: **1,184** ocurrencias en `.ts`/`.tsx` (**200** clases distintas).
- **Por familia**: `violet` (462), `red` (207), `amber` (152), `emerald` (143), `slate` (52), `gray` (35), `green` (33), `rose` (27), `orange` (21), `blue` (19), `teal` (13), `indigo` (9), `purple` (6), `pink` (2), `sky` (2), `yellow` (1).
- **Top 15 clases**: `bg-violet-50` (86), `text-violet-700` (67), `bg-red-50` (47), `bg-amber-50` (36), `border-violet-200` (35), `border-violet-100` (35), `border-red-200` (34), `text-red-700` (33), `bg-violet-100` (29), `text-amber-800` (24), `text-red-800` (24), `border-amber-200` (23), `text-emerald-700` (23), `bg-emerald-50` (22), `text-violet-600` (21).

### 3.4 Tamaños de fuente arbitrarios (`text-[...]`) y CSS

- **En JSX/TSX (`text-[...]`)**: **132** ocurrencias en **3** valores únicos, todos micro-tamaños bajo 12 px:
  - `text-[11px]`: **85**
  - `text-[10px]`: **43**
  - `text-[9px]`: **4**
  - `text-[13px]` (u otros en `px`/`rem`): **0** ocurrencias en clases Tailwind; sin embargo, en **archivos `.css`**, `font-size: 13px` aparece **44** veces (después de `14px`: 67, y junto a `15px`: 41, `12px`: 37, `16px`: 35, `18px`: 18, `17px`: 18, `20px`: 16, `11px`: 16).

### 3.5 Radios y sombras en `.ts`/`.tsx`

- **Radii (`rounded-*`)**: **1,168** ocurrencias en **17** variantes. Predominan `rounded-2xl` (426), `rounded-xl` (315), `rounded-full` (231), `rounded-3xl` (136) y `rounded-lg` (22); hay **20** ocurrencias arbitrarias (`rounded-[20px]`: 9, `rounded-[24px]`: 6, `rounded-[2rem]`: 2, `rounded-[28px]`: 2, `rounded-[26px]`: 1). En `theme.css` `--radius` es `1rem` (`16px`).
- **Sombras (`shadow-*`)**: **337** ocurrencias en **18** variantes. Predominan `shadow-sm` (168), `shadow-xs` (40), `shadow-md` (40), `shadow-2xl` (31), `shadow-2xs` (15), `shadow-xl` (10), `shadow-lg` (8), `shadow-[#6B46FE]` (7), `shadow-inner` (6), más **11** sombras `shadow-[...]` con valores `rgba(...)` inline (como `shadow-[0_6px_20px_rgba(48,33,87,0.04)]` y `shadow-[0_14px_36px_rgba(48,33,87,0.07)]`).

---

## 4. Inventario de componentes base y compartidos

Análisis completo de los **4** componentes en [frontend/src/core/layouts/](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/core/layouts) y los **48** componentes `.tsx` (más 3 archivos de soporte `.ts`) en [frontend/src/shared/presentation/components/common/](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/shared/presentation/components/common).  
En «Roles que lo usan», `padre(mundo_asha)` indica archivos de Mundo ASHA ubicados bajo `modules/padre/presentation/Sessions/` o `MundoAsha*/`.

### 4.1 Componentes prioritarios y biblioteca UI base (`layouts/` y primitivos)

| Componente | Qué es | Variantes y estados | Nombres accesibles / a11y | Roles que lo usan (imports directos) |
| --- | --- | --- | --- | --- |
| `Sidebar.tsx` | Barra lateral de navegación (`admin`, `terapeuta` y rama legacy `padre`) | `mobile`, `collapsed` (hover/focus expande en CSS), `hideUserFooter`, confirmación inline de logout (`showLogoutConfirm`), badge `solicitudes pendientes` | `aria-current="page"`, `aria-label` y `title` cuando `collapsed`; iconos con `aria-hidden="true"`; botón salir con `aria-label` | `core` (`DashLayout.tsx` — renderizado para `admin` y `terapeuta`) |
| `DashLayout.tsx` | Layout raíz autenticado | Ramas por `role` (`admin`, `terapeuta`, `padre`), drawer móvil (`mob`), headers específicos de `admin` y `terapeuta` | `aria-label` en header terapeuta y botón cerrar; Escape cierra drawer, **pero** `mobileMenuButton` ref nunca se pasa a `MobileTopBar` (el foco no vuelve al disparador) | `core` (`PageFrame.tsx` — envuelve `admin`, `terapeuta`, `padre` y `mundo-asha`) |
| `NotificationCenter.tsx` | Botón píldora + popover de notificaciones en tiempo real | `compact`; estados pendiente (`Cargando…`), error (`Sin conexión` + `RemoteFeedback`), vacío, paginación, filtro sin leer, acciones por rol | `aria-expanded`, `aria-controls`, `aria-label` dinámico con conteo; cierra con `Escape` y clic fuera; `role="status"` en aviso de apertura | `core` (`DashLayout.tsx` en `terapeuta`), `padre` (`FamilyTopNav.tsx`) |
| `Btn.tsx` | Botón base compartido | Variantes: `primary`, `secondary`, `ghost`, `outline`, `cta`, `danger`; tamaños `sm`, `md`, `lg`. Estados: hover, active, `focus-visible:ring-2`, `disabled`. **Sin estado `loading`** | Prop opcional `aria-label` y `title` (no obligatorios para solo-icono) | `admin` (6), `auth` (3), `padre` (10), `padre(mundo_asha)` (5), `public` (7), `terapeuta` (6), `shared` (19). **No** en `soporte` (57 usos) |
| `Crd.tsx` | Tarjeta contenedora (`div`) | Hover elevado solo si tiene `onClick`. Sin variantes ni estado carga/error | Sin semántica interactiva ni `role`/`tabIndex` cuando recibe `onClick` | `admin` (7), `padre(mundo_asha)` (5), `public` (4), `terapeuta` (2), `shared` (1) (19 usos) |
| `Bdg.tsx` | Etiqueta/insignia estática (`span`) | Colores: `violet`, `teal`, `orange`, `pink`, `red`, `gray`, `green`. Sin estados interactivos ni icono obligatorio | Texto plano; depende del contenido del hijo | `admin` (3), `padre` (1), `padre(mundo_asha)` (1), `public` (1), `terapeuta` (1) (7 usos) |
| `Inp.tsx` | Campo de entrada (`input`) | `type` (incluye toggle `password`), `icon`, `hint`, `error`. **Sin `disabled` ni `readOnly` en props** | `htmlFor`/`id` (`useId`), `aria-invalid`, `aria-describedby`. **Brecha**: botón mostrar/ocultar contraseña sin `aria-label` | `padre` (4 archivos en `settings/`) |
| `Av.tsx` | Avatar circular con iniciales | Tamaños: `sm`, `md`, `lg`, `xl`; color de fondo por prop `color` | Sin `aria-hidden` ni `aria-label` | `admin` (6), `padre` (1), `public` (3), `terapeuta` (1), `shared` (1) (12 usos) |
| `FamilySidebar.tsx` | Barra lateral secundaria de Familia + selector de hijo | Dropdown de hijos (`open`), ítem activo (`isActive`) | `aria-label` en `<aside>`, `<nav>` y botones; `aria-current="page"`; cierra dropdown al clic fuera (**sin Escape**) | `core` (`DashLayout.tsx` en `padre` contextual) |
| `PageFrame.tsx` | Orquestador de layout según ruta/rol | Delega en `ComingSoon`, contenido libre, `SoporteLayout` o `DashLayout` | N/A (wrapper estructural) | `core` (`AppRouter.tsx`) |

### 4.2 Resto de componentes en `shared/presentation/components/common/`

| Componente | Qué es | Variantes y estados | Nombres accesibles / a11y | Roles que lo usan |
| --- | --- | --- | --- | --- |
| `ActiveSessionOverview.tsx` | Resumen superior (4 tarjetas) de sesión activa | Estado próximo, `EN_CURSO` (cuenta regresiva o tiempo excedido) y `FINALIZADA` | `aria-label="Información de la sesión"`, `aria-live="polite"` | `shared` (`SessionActions`) → `terapeuta`, `admin`, `padre` |
| `AudioDecibelMeter.tsx` | Medidor de nivel de micrófono en dB | Inactivo, silencio, óptimo, saturación; barras animadas | `role="meter"`, `aria-label`, `aria-valuenow/min/max` | `shared` (`TherapistVoiceAIWidget`, `FamilyPhoneticCaptureWidget`) → `terapeuta`, `admin`, `padre` |
| `AvailabilityEditor.tsx` | Editor semanal de turnos y bloqueos | `dirty`, `save.isPending`, `save.isSuccess`, `save.error`; selección por día o franja | `fieldset`, `legend` (`sr-only`), `aria-label` por franja, `role="status"`, `RemoteFeedback` | `terapeuta` (`TerapeutaConfig`) |
| `BookingDialog.tsx` | Modal asistente de reserva/reprogramación (portal a `body`) | 2 pasos (`review`), `appointment`, `fixedTherapist`, modo debug inmediato, estado confirmado, `save.isPending` | `role="dialog"`, `aria-modal="true"`, `aria-labelledby/describedby`, trap de Tab y `Escape`, retorno de foco | `padre` (3), `shared` (`FamilyAppointmentDetail`, `IntroductionStatus`) |
| `ClinicalReportEditor.tsx` | Editor clínico de reporte (4 campos, plantilla, firma) | `twoColumns`, `BORRADOR`/`FIRMADO`, autoguardado (`dirty`), validación, `confirmingSign` | `htmlFor`/`id`, `aria-invalid`, `aria-describedby`, `role="alert"`, `role="alertdialog"`, `role="status"` | `terapeuta` (`ReportWorkspace`), `shared` (`SessionActions`) |
| `ComingSoon.tsx` | Pantalla de módulo en preparación | Título y descripción opcionales | `<section>`, `aria-hidden` en icono | `core` (`PageFrame`), `terapeuta` (`TerapeutaFinanzas` · export `TerapeutaIngresos` sin ruta) |
| `FamilyAppointmentDetail.tsx` | Detalle de cita familiar con acciones | Carga, error, reprogramación (`BookingDialog`), cancelación | `RemoteFeedback` | `padre` (`PadreAgendaMiAgenda`) |
| `FamilyConsentManager.tsx` | Gestión de consentimiento IA por niño | `loading`, `saving`, concedido/revocado, `notice` | Botones con texto explícito; aviso inline sin `role="status"` | `padre` (2), `shared` (`BookingDialog`) |
| `FamilyConsentPrompt.tsx` | Modal previo a primera cita para consentimiento IA | `saving`, `error`, `dismissed` | `role="dialog"`, `aria-modal="true"`, `aria-labelledby/describedby`, `role="alert"` | `shared` (`SessionActions` en `PADRE`) |
| `FamilyPhoneticCaptureWidget.tsx` | Captura breve de audio desde dispositivo familiar | Esperando solicitud, grabando, enviando, enviado, error | `role="status"`, `role="alert"`, `aria-live` | `shared` (`SessionActions` en `PADRE`) |
| `FamilySessionNotice.tsx` | Banner de sesión en curso / muestra solicitada | Sesión en curso vs muestra solicitada | `role="status"`, `aria-live="polite"` | `shared` (`FamilyAppointmentDetail`) → `padre` |
| `FamilyTrackingPanel.tsx` | Panel integral de avance familiar (`home` / `journey`) | `mode`, `embedded`, 4 pestañas (`Resumen`, `Planes`, `Sesiones`, `Reportes`), acordeón de sesiones | `aria-label`, `aria-expanded`, `aria-controls`, `aria-pressed`, `role="alert"` | `padre` (3) |
| `FirstIntroductorySessionModal.tsx` | Modal de bienvenida para agendar primera cita | `isOpen`, fallback de ilustración | `role="dialog"`, `aria-modal="true"`, `aria-labelledby/describedby`, cierra con `Escape` | `core` (`DashLayout` cuando `isFamily`) |
| `IncidentDateRangeFilter.tsx` | Popover de filtro por rango de fechas | `isOpen`, `hasFilter`, presets (hoy, 7d, 30d, mes) y rango manual | `aria-expanded`, `aria-label`; botón cerrar del popover sin `aria-label` | `admin` (`AdminOperacion`), `shared` (`IncidentsTable`) |
| `IncidentForm.tsx` | Formulario de reporte de incidencias por rol | `role`, `sending`, `sent`, `error`, cálculo automático de destino | `htmlFor`/`id`, `aria-describedby`, `role="status"`, `role="alert"` | `admin` (`AdminOperacion`), `padre` (`PadreIncidencias`), `soporte` (`SoporteIncidencias`), `terapeuta` (`TerapeutaIncidencias`) |
| `IncidentsTable.tsx` | Tabla filtrable de incidencias + modal detalle | `loading`, vacío, filtros estado/texto/fecha/orden, `selected` modal, `updatingId` | Botón cerrar modal (`X`) sin `aria-label`; modal sin `role="dialog"` ni `aria-modal` | `admin` (`AdminOperacion`), `padre` (`PadreIncidencias`), `terapeuta` (`TerapeutaIncidencias`) |
| `IncidentTherapistSelector.tsx` | Selector de terapeuta para incidencias | `PREVIO` vs `OTRO`, sin opciones | `htmlFor`/`id`, `aria-label` | **Sin imports** en `frontend/src` (huérfano) |
| `IncidentThread.tsx` | Hilo de respuestas y notas internas de ticket | `loading`, vacío, `busy`, `error`, checkbox nota interna | `aria-label`, `role="status"`, `role="alert"` | `admin` (`AdminIncidentDetailModal`), `soporte` (`SoporteDetalle`), `shared` (`IncidentsTable`) |
| `IntroductionStatus.tsx` | Tarjeta de estado de consulta introductoria | Carga, error, pendiente/atendida/terapia habilitada, abre `BookingDialog` | `aria-label`, `RemoteFeedback` | `shared` (`FamilyTrackingPanel`) → `padre` |
| `MessageAttachment.tsx` | Previsualización/descarga de adjunto de chat | `pending`, `url` (imagen/audio/video), `error` | `alt`, `aria-label` en audio/video, `role="alert"` | `shared` (`MessageThread`) → `padre`, `terapeuta` |
| `MessagesCenter.tsx` | Centro de mensajería maestro-detalle | `mode` (`PADRE`/`TERAPEUTA`), carga, error, vacío, lista vs chat móvil | `aria-label` en `<aside>`/`<section>`, `aria-pressed`, `sr-only` en buscador | `padre` (`PadreMensajes`), `terapeuta` (`TerapeutaMensajes`) |
| `MessageThread.tsx` | Hilo de mensajes + compositor + modal adjunto | Carga, paginación, solo lectura, enviando, `confirmed`, `fileError`, `showAttachmentModal` | `aria-label`, `role="dialog"`, `aria-modal`, `role="alert"`, `role="status"` | `shared` (`MessagesCenter`) → `padre`, `terapeuta` |
| `MLServiceUnavailableBanner.tsx` | Aviso de servicio ML fonológico no disponible | `visible`, retry y dismiss opcionales | `role="status"`, `aria-label` en cerrar | `shared` (`TherapistVoiceAIWidget`) |
| `MobileTopBar.tsx` | Barra superior móvil con botón menú e isotipo | `menuOpen` | `aria-label="Abrir menú de navegación"`, `aria-expanded={menuOpen}` | `core` (`DashLayout`), `public` (`PublicNav`) |
| `NotificationPreferences.tsx` | Formulario de preferencias de notificación | `dirty`, `save.isPending`, `save.isSuccess`, textos por rol | `fieldset`/`legend` (`sr-only`), `role="switch"`, `role="status"` | `padre` (`PadreConfig`), `terapeuta` (`TerapeutaConfig`) |
| `OperationalDashboard.tsx` | Dashboard operativo de inicio | `mode` (`admin` / `terapeuta`), carga, error, vacío, refetch | `aria-label="Resumen de registros"`, `role="alert"` | `admin` (`AdminPanel`), `terapeuta` (`TerapeutaHome`) |
| `PhoneticReviewCard.tsx` | Tarjeta para revisar muestra fonológica tentativa | `busy`, `error`, confirmar o descartar | `label` envolvente, `role="alert"` | `shared` (`TherapistVoiceAIWidget`) |
| `PhoneticSupportIndicatorsPanel.tsx` | Panel con indicadores calculados desde texto + intentos | Muestra etiqueta «sin validación clínica» e inputs de intentos/nota | `<dl>` semántico, `label` envolvente | `shared` (`PhoneticReviewCard`) |
| `PlanClinicalFocus.tsx` | Campos clínicos del paso 0 del plan + predictor | `diagnoses` carga/error, fonemas, bloqueado si hay predicción | `fieldset`/`legend`, `role="alert"` | `shared` (`PlanDataStep`, `SessionPlan`) |
| `PlanDataStep.tsx` | Paso 0 del formulario de plan de continuidad | Mundos bloqueados si hay fonemas priorizados | `aria-labelledby`, `fieldset`/`legend` | `shared` (`SessionPlan`) |
| `PlanStepper.tsx` | Indicador de 4 pasos del plan | Paso activo, completado (clicable), futuro (disabled) | `aria-label="Pasos del plan"`, `aria-current="step"` | `shared` (`SessionPlan`) |
| `RemoteFeedback.tsx` | Banner unificado de carga y error de red | `pending`, `error`, `retry` | `role="status"` (carga) y `role="alert"` (error) | `admin` (6), `padre` (13), `padre(mundo_asha)` (1), `public` (1), `terapeuta` (9), `shared` (15) (45 usos) |
| `ReportDownload.tsx` | Botón de descarga de reporte PDF | `compact`, `pending`, `started`, `error` | `role="status"` (`sr-only` si compact), `title` | `terapeuta` (`ReportWorkspace`), `shared` (`SessionActions`) |
| `ReportHelpLevel.tsx` | Selector de nivel de ayuda (1–5 estrellas) | `disabled`, `value` estándar o histórico | `fieldset`/`legend`, `aria-label` por estrella, `aria-live="polite"`, `sr-only` | `shared` (`ClinicalReportEditor`) |
| `SavedPlanSummary.tsx` | Resumen de lectura de plan publicado | `showPredictionDetails` (oculto a `PADRE`) | `aria-label` en sección de pronóstico, `<dl>` | `shared` (`SessionPlan`) |
| `SessionActions.tsx` | Flujo completo de sesión clínica + reporte + plan | `compact`, `activeSessionPanel`, `showMeeting`, estados de sesión, `closing` inline, `showInPlaceEditor` | `role="group"`, `role="status"`, `tabIndex={-1}` en editor tras cierre | `admin` (2), `padre` (1, en `PadreReportesundefined.tsx`), `terapeuta` (4), `shared` (2) (9 usos) |
| `SessionLaunchControls.tsx` | Botón «Iniciar reunión/sesión» y modo prueba | `panelMode`, `disabled`, ventana horaria (5 min), `opened` | `role="status"` en bloqueo horario y aviso | `shared` (`SessionActions`) |
| `SessionPlan.tsx` | Plan terapéutico (inline, `<details>` o modal 4 pasos) | `readOnly`, `compact`, `modal`, `open`, `editing`, `step`, `stepError` | `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, Escape cierra modal, `role="alert"` | `terapeuta` (`ReportWorkspace`), `shared` (`SessionActions`) |
| `SessionReview.tsx` | Valoración familiar 1–5 estrellas de sesión atendida | Carga, error, `reviewsPending`, ya valorada, formulario | `fieldset`/`legend`, `aria-label` por estrella, `htmlFor`, `role="status"` | `shared` (`SessionActions` en `PADRE`) |
| `TherapistVoiceAIWidget.tsx` | Captura de audio local o solicitud familiar para IA | `consent` (`null`/`false`/`true`), `recording`, `analyzing`, `mlOffline`, `familyCaptureId`, `pending` | `htmlFor`, `role="note"`, `role="status"`, `role="alert"` | `shared` (`ClinicalReportEditor`) |
| `TreatmentPredictiveCard.tsx` | Tarjeta de pronóstico ML en plan introductorio | `disponible: false` (`role="note"`), carga, predicción cargada, `applied`, `discarding`, `error` | `aria-label`, `role="status"`, `role="note"`, `role="alert"` | `shared` (`PlanClinicalFocus`) |
| `VirtualMeeting.tsx` | Bloque Google Meet (profesional y familia) | `professional`, `editing`, validación URL `meet.google.com`, espera/en vivo/finalizada | `aria-label` en enlace, `role="status"`, `role="alert"` | `padre` (1), `terapeuta` (2), `shared` (5) (8 usos) |

*(Archivos auxiliares `.ts` en `common/`: `planForm.ts` [usado en `shared`], `planLabels.ts` [usado en `shared`], `reportFormGuidance.ts` [usado en `shared`]. Archivos `.css` en `common/`: `booking-dialog.css` y `workspace.css`.)*

### 4.3 Duplicados e inconsistencias detectados en Terapeuta (y compartidos de Terapeuta)

Se detectaron **35 elementos `<button>` nativos** dentro de `modules/terapeuta/presentation/` (además de duplicados en componentes comunes que Terapeuta consume directamente), en lugar de reutilizar `Btn` o un átomo compartido de `Tab`/`Modal`:

1. **Botones primarios hechos a mano (`bg-[#6B46FE]` / `bg-violet-600`) en vez de `<Btn variant="primary">`**:
   - [TerapeutaEspacioProfesionalPage.tsx:188-194](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/modules/terapeuta/presentation/TerapeutaEspacioProfesionalPage.tsx#L188-L194) (`bg-violet-600 px-3.5 py-1.5 rounded-xl`) y [líneas 204-210](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/modules/terapeuta/presentation/TerapeutaEspacioProfesionalPage.tsx#L204-L210) (`bg-[#6B46FE] hover:bg-[#5833EA] rounded-2xl`).
   - [TerapeutaPacientes.tsx:196-205](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/modules/terapeuta/presentation/TerapeutaPacientes/TerapeutaPacientes.tsx#L196-L205) («Abrir expediente», `bg-[#6B46FE] hover:bg-[#5833EA] rounded-2xl`) — mientras en la línea 56 usa `<Btn className="bg-[#6B46FE] hover:bg-[#5833EA] text-white">` sobrescribiendo el `bg-violet-700` de `Btn`!
   - [TerapeutaReportes.tsx:55-62](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/modules/terapeuta/presentation/TerapeutaReportes.tsx#L55-L62) («Nuevo reporte», `bg-[#6B46FE] hover:bg-[#5833EA] rounded-xl`).
   - En componentes compartidos de Terapeuta: [OperationalDashboard.tsx:87-94](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/shared/presentation/components/common/OperationalDashboard.tsx#L87-L94) («Actualizar panel», `bg-[#6B46FE]`), [ClinicalReportEditor.tsx:323-330](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/shared/presentation/components/common/ClinicalReportEditor.tsx#L323-L330) («Guardar reporte», `bg-[#6B46FE]`), [SessionActions.tsx:250-256](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/shared/presentation/components/common/SessionActions.tsx#L250-L256) («Ir al editor completo de reportes», `bg-[#6B46FE]`), [IncidentForm.tsx:304-310](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/shared/presentation/components/common/IncidentForm.tsx#L304-L310) («Enviar solicitud», `bg-[#6B46FE]`), [TherapistVoiceAIWidget.tsx:407-414](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/shared/presentation/components/common/TherapistVoiceAIWidget.tsx#L407-L414) (`bg-violet-600`), [PhoneticReviewCard.tsx:116-118](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/shared/presentation/components/common/PhoneticReviewCard.tsx#L116-L118) (`bg-violet-600`), [TreatmentPredictiveCard.tsx:124-127,144-146](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/shared/presentation/components/common/TreatmentPredictiveCard.tsx#L124-L146) (`bg-violet-600`).
2. **Botones secundarios / outline / destructivos hechos a mano**:
   - [TerapeutaAgenda.tsx:190-196](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/modules/terapeuta/presentation/TerapeutaAgenda.tsx#L190-L196) («Horarios»), [líneas 386-391](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/modules/terapeuta/presentation/TerapeutaAgenda.tsx#L386-L391) («Cancelar sesión»), [líneas 428-439](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/modules/terapeuta/presentation/TerapeutaAgenda.tsx#L428-L439) («Mantener» y «Confirmar cancelación»).
   - [TerapeutaReportes.tsx:160-167](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/modules/terapeuta/presentation/TerapeutaReportes.tsx#L160-L167) («Vista previa»).
   - [TerapeutaEspacioProfesionalPage.tsx:211-217](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/modules/terapeuta/presentation/TerapeutaEspacioProfesionalPage.tsx#L211-L217) («Ver historial de reportes»).
   - [TerapeutaConfig.tsx:324-344](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/modules/terapeuta/presentation/TerapeutaConfig.tsx#L324-L344) («Cambiar foto» y «Quitar foto»).
   - [ReportWorkspace.tsx:68-77](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/modules/terapeuta/presentation/reports/ReportWorkspace.tsx#L68-L77) («Plan de continuidad»).
   - [ClinicalReportEditor.tsx:285-315](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/shared/presentation/components/common/ClinicalReportEditor.tsx#L285-L315) («Firmar y publicar reporte», «Sí, firmar y publicar», «Cancelar»).
3. **Pestañas / segmentos de vista con estilos propios distintos entre pantallas**:
   - [TerapeutaAgenda.tsx:156-164](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/modules/terapeuta/presentation/TerapeutaAgenda.tsx#L156-L164) (`rounded-xl`, contenedor `#F8F7FC`),
   - [TerapeutaPacientes.tsx:86-97](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/modules/terapeuta/presentation/TerapeutaPacientes/TerapeutaPacientes.tsx#L86-L97) (`rounded-full`, `px-6 py-2.5`),
   - [TerapeutaConfig.tsx:144-156](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/modules/terapeuta/presentation/TerapeutaConfig.tsx#L144-L156) (`rounded-2xl`, `px-5 py-2.5`),
   - [TerapeutaIncidencias.tsx:95-127](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/modules/terapeuta/presentation/TerapeutaIncidencias.tsx#L95-L127) (`rounded-xl`, `px-4 py-2`).
4. **Diálogos sin componente compartido**: cada modal (`TerapeutaAgenda` detalle y cancelación, `PatientTreatmentStatus`, `TerapeutaReportes` nuevo y vista previa, `SessionPlan` modal, `IncidentsTable` detalle, `MessageThread` adjuntos) implementa manualmente overlay, `z-index` (`z-50`, `z-[60]`, `z-[70]`, `z-[80]`), cabecera, botón de cierre e incluso manejo desigual de `Escape`/trap de foco (solo `TerapeutaAgenda` hace trap de `Tab`; `IncidentsTable` ni siquiera declara `role="dialog"`).

---

## 5. Cómo se distingue hoy el rol en el layout y propuesta de `data-role`

### 5.1 Situación actual

- **No existe `data-role`** en ningún layout ni en `document.documentElement`.
- [PageFrame.tsx](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/core/layouts/PageFrame.tsx#L20-L22) separa `SOPORTE_TECNICO` hacia [SoporteLayout.tsx](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/modules/soporte/presentation/SoporteLayout.tsx) y envía `admin`, `terapeuta` y `padre` a [DashLayout.tsx](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/core/layouts/DashLayout.tsx).
- `DashLayout.tsx` importa los tres CSS de rol a la vez (`admin.css`, `family.css`, `therapist.css`, líneas 14–16) y aplica clases según `role`:
  - En el `<div>` raíz (línea 69): `asha-admin`, `asha-family family-center-layout`, o `asha-professional` (para `terapeuta`).
  - En el contenedor de contenido (línea 215): `admin-content`, `family-content`, o `professional-content`.
- `Sidebar.tsx` (línea 217) añade `family-sidebar`, `admin-sidebar` o `therapist-sidebar`.
- `ScheduledSessionLaunchGate.tsx` (rutas `/terapeuta/sesion/espera/...` y `/admin/sesion/espera/...`) se renderiza **fuera** de `PageFrame`, por lo que no hereda ninguna clase de `DashLayout`.

### 5.2 Propuesta para `data-role="terapeuta|admin|padre|soporte"`

1. **Colocar `data-role` en los nodos raíz de layout**:
   - En [DashLayout.tsx:68](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/core/layouts/DashLayout.tsx#L68): añadir `data-role={role ?? undefined}` en el `<div className="flex h-screen ...">` (ya recibe `role: "padre" | "terapeuta" | "admin" | "soporte_tecnico" | null`).
   - En [SoporteLayout.tsx:8](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/modules/soporte/presentation/SoporteLayout.tsx#L8): añadir `data-role="soporte"` en su `<div>` raíz.
   - En [ScheduledSessionLaunchGate.tsx:103,124](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/modules/terapeuta/presentation/ScheduledSessionLaunchGate.tsx#L103): añadir `data-role={role === 'ADMIN' ? 'admin' : 'terapeuta'}` en `<main>` para que las pantallas de espera también consuman los tokens del rol.
2. **Aislamiento progresivo sin afectar roles no migrados (Regla 6)**:
   - Mantener `:root` y las clases actuales (`.asha-admin`, `.asha-family`, etc.) intactas durante la Fase 3–7.
   - Definir los nuevos tokens semánticos (`--accent-*`, `--surface-*`, `--text-*`, `--border-*`, `--focus-ring`, etc.) y las variantes de rol bajo selectores `[data-role="terapeuta"]` primero, y solo después activar `[data-role="admin"]`, `[data-role="padre"]` y `[data-role="soporte"]` en sus respectivas fases (8–10).
   - Para los componentes compartidos (`Btn`, `Crd`, `Bdg`, `Sidebar`, `NotificationCenter`, `OperationalDashboard`, `MessagesCenter`, etc.), las clases nuevas que consuman `var(--accent-*)` deben activarse bajo `[data-role="terapeuta"]` (o cuando los tokens estén definidos con fallback idéntico al aspecto actual en `:root`), de modo que **Administración, Familia y Soporte conserven su visual actual pixel a pixel** hasta que llegue su fase.
   - **Precaución con portales (`createPortal`)**: si en fases futuras se portalan modales a `document.body` (como ya hace `BookingDialog.tsx`), esos nodos quedan fuera de `DashLayout`; cualquier modal portalizado deberá recibir `data-role` en su contenedor raíz o montarse dentro de un portal container dentro de `DashLayout`.

---

## 6. Acciones prioritarias recomendadas (Fases 3–5)

Ordenadas por dependencia e impacto para preparar Terapeuta sin romper los demás roles:

1. **Definir la arquitectura de tokens en 3 capas y alinear `theme.css` con el sistema real (Fase 3)**  
   Resolver la divergencia entre `--primary: #7C3AED` y el uso real (`#6B46FE`), unificar neutros/superficies (`#F8F7FC`, `#1C1135`, `#615274`, `#E8E5F4`), definir tokens semánticos (`--accent`, `--surface`, `--text`, `--border`, `--status-*`, `--focus`) y añadir `[data-role="terapeuta"]` con la escala validada de verde hoja (`#21654D` / `#E5F2E9`).  
   *Archivos*: [theme.css](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/shared/presentation/theme/theme.css), [fonts.css](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/shared/presentation/theme/fonts.css), [B.tsx](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/shared/presentation/theme/brand/B.tsx).

2. **Instrumentar `data-role` en los layouts raíz y acotar `therapist.css` (Fase 3 / 5.1)**  
   Añadir `data-role` en `DashLayout`, `SoporteLayout` y `ScheduledSessionLaunchGate`. Revisar selectores globales de `fonts.css` (`*:focus-visible` fijo en `#7C3AED`) y de `therapist.css` (gradiente violeta en `aria-current="page"`, sombras y overrides sobre inputs/tablas) para que pasen a consumir tokens semánticos bajo `[data-role="terapeuta"]` sin afectar a `.asha-admin` ni `.asha-family`.  
   *Archivos*: [DashLayout.tsx](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/core/layouts/DashLayout.tsx), [SoporteLayout.tsx](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/modules/soporte/presentation/SoporteLayout.tsx), [ScheduledSessionLaunchGate.tsx](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/modules/terapeuta/presentation/ScheduledSessionLaunchGate.tsx), [therapist.css](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/modules/terapeuta/presentation/therapist.css).

3. **Completar `Btn.tsx`, `Bdg.tsx`, `Inp.tsx` y `Crd.tsx` con estados, variantes y a11y (Fase 4.1)**  
   Añadir estado de carga (`loading`) a `Btn`, icono obligatorio o soporte semántico de icono + texto en `Bdg` (para que estado/prioridad nunca dependan solo del color), `aria-label` en el botón de contraseña de `Inp` más estados `disabled`/`readOnly`, y soporte de tokens de acento/superficie compatibles con los roles no migrados.  
   *Archivos*: [Btn.tsx](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/shared/presentation/components/common/Btn.tsx), [Bdg.tsx](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/shared/presentation/components/common/Bdg.tsx), [Inp.tsx](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/shared/presentation/components/common/Inp.tsx), [Crd.tsx](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/shared/presentation/components/common/Crd.tsx).

4. **Crear un átomo/molécula único de `Dialog` (cabecera, pie, Escape, trap de foco y retorno de foco) y componente de `Tabs` (Fase 4.2)**  
   Reemplazar las 8 implementaciones ad hoc de modales (algunas sin `role="dialog"` como `IncidentsTable`, otras sin trap de foco como `TerapeutaReportes` y `PatientTreatmentStatus`) y las 4 variantes locales de pestañas en Terapeuta (`Agenda`, `Pacientes`, `Config`, `Incidencias`).  
   *Archivos*: nuevos componentes en `frontend/src/shared/presentation/components/common/` + consumidores en `TerapeutaAgenda.tsx`, `TerapeutaReportes.tsx`, `PatientTreatmentStatus.tsx`, `SessionPlan.tsx`, `IncidentsTable.tsx`, `MessageThread.tsx`, `TerapeutaPacientes.tsx`, `TerapeutaConfig.tsx`, `TerapeutaIncidencias.tsx`.

5. **Corregir la accesibilidad y la reutilización de `DashLayout` + `Sidebar` + `NotificationCenter` (Fase 5.1)**  
   Pasar el `ref` del botón de menú a `MobileTopBar` para restaurar el foco al cerrar el cajón móvil en `DashLayout`; migrar los colores fijos de `Sidebar.tsx` y `NotificationCenter.tsx` a tokens de acento bajo `[data-role="terapeuta"]` manteniendo intacto el aspecto de `admin` y `padre`; unificar `MobileTopBar` y `DashLayout` header.  
   *Archivos*: [DashLayout.tsx](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/core/layouts/DashLayout.tsx), [MobileTopBar.tsx](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/shared/presentation/components/common/MobileTopBar.tsx), [Sidebar.tsx](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/core/layouts/Sidebar.tsx), [NotificationCenter.tsx](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/shared/presentation/components/common/NotificationCenter.tsx).

6. **Eliminar botones y micro-tipografías duplicadas en los 3 pilotos: Agenda, Pacientes y Reportes (Fase 5.2–5.4)**  
   Sustituir los botones `<button>` hechos a mano por `Btn`, reemplazar `text-[9px]`/`text-[10px]`/`text-[11px]` por la escala tipográfica accesible de Fase 3 (≥ 12 px / cifras tabulares en horas e indicadores, inputs ≥ 16 px en móvil), y extraer la cabecera contextual de paciente/sesión para `TerapeutaPacientes` y `TerapeutaReportes` / `ReportWorkspace`.  
   *Archivos*: [TerapeutaAgenda.tsx](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/modules/terapeuta/presentation/TerapeutaAgenda.tsx), [TerapeutaPacientes.tsx](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/modules/terapeuta/presentation/TerapeutaPacientes/TerapeutaPacientes.tsx), [TerapeutaReportes.tsx](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/modules/terapeuta/presentation/TerapeutaReportes.tsx), [ReportWorkspace.tsx](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/modules/terapeuta/presentation/reports/ReportWorkspace.tsx), [ClinicalReportEditor.tsx](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/shared/presentation/components/common/ClinicalReportEditor.tsx), [SessionActions.tsx](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/shared/presentation/components/common/SessionActions.tsx).

7. **Limpiar código muerto y archivos anómalos detectados en la auditoría (Fase 5 / 7.9)**  
   Revisar y retirar (previa confirmación en su fase) `IncidentTherapistSelector.tsx` (0 imports en `frontend/src`), `TerapeutaIngresos` en `TerapeutaFinanzas.tsx` (sin ruta; clarificar nombre del archivo frente a `/terapeuta/valoraciones`) y verificar el archivo `PadreReportesundefined.tsx` en `modules/padre/presentation/reports/` antes de la Fase 9.  
   *Archivos*: [IncidentTherapistSelector.tsx](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/shared/presentation/components/common/IncidentTherapistSelector.tsx), [TerapeutaFinanzas.tsx](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/modules/terapeuta/presentation/TerapeutaFinanzas.tsx), [PadreReportesundefined.tsx](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/modules/padre/presentation/reports/PadreReportesundefined.tsx).
