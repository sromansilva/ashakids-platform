# A2 · Inventario de Pendientes Técnicos, Datos Simulados y Riesgos (Solo Lectura)

**Fecha:** 2026-12-03  
**Alcance:** Análisis estático de solo lectura sobre el repositorio `ashakids-platform` (`backend/src/`, `frontend/src/`, `ml-service/`, `tests/` y `docs/`).  
**Limitaciones de verificación:** En este entorno no hay Node.js ni `npm` disponibles, por lo que no se ejecutaron pruebas automatizadas ni compilaciones (`npm run build`, `npm run typecheck`, `test`, `test:e2e`). Todas las referencias de archivos y líneas corresponden al estado actual observado en el código fuente.

---

## 1. Hallazgos ordenados por prioridad

### Prioridad Alta (Impacto: Alta)

#### P-01 · Sección «Resultados previos revisados» del plan editable y expuesta a la familia
- **Qué es:** Al crear o editar un plan terapéutico, el campo `previousResults` (`[RESULTADOS PREVIOS REVISADOS]`) es editable por el terapeuta y **no se filtra** para el rol `PADRE` ni en el backend ni en el frontend.
- **Archivos:**
  - `backend/src/modules/clinica/domain/planNarrative.ts:11-25` (`stripFamilyHiddenPlanSections` solo elimina `markers[0]`, `[LÍNEA BASE CONFIRMADA]`, dejando intacto `[RESULTADOS PREVIOS REVISADOS]`).
  - `frontend/src/shared/presentation/components/common/FamilyTrackingSections.tsx:73-74` (solo oculta `key === "baseline"` para `role === "PADRE"`, permitiendo renderizar `previousResults`).
  - `frontend/src/shared/presentation/components/common/SessionPlan.tsx:106` (etiquetado como `'Resultados previos revisados (contexto editable)'`).
- **Impacto:** Alta (exposición de contexto clínico interno al portal familiar y posible alteración de resultados previos guardados).
- **Esfuerzo:** S
- **Corrección sugerida:** Añadir `[RESULTADOS PREVIOS REVISADOS]` (`markers[2]`) a `stripFamilyHiddenPlanSections` en el backend y ocultar `key === "previousResults"` en `FamilyTrackingSections.tsx` para `PADRE`; convertir la vista de resultados previos en `SessionPlan.tsx` a solo lectura o referencia no persistida dentro de la descripción visible.

#### P-02 · Planes antiguos sin marcadores no se filtran para la familia
- **Qué es:** Cuando un plan terapéutico antiguo carece de los marcadores de sección (`[LÍNEA BASE CONFIRMADA]`, etc.), ni el backend ni el parser del frontend aplican filtrado para el rol `PADRE`, mostrando el texto completo bajo «Recomendaciones para la familia».
- **Archivos:**
  - `backend/src/modules/clinica/domain/planNarrative.ts:11-25` (si no encuentra `markers[0]`, devuelve `description` sin cambios).
  - `frontend/src/shared/application/planDraft.ts:78-81` (`if (!sections.length) { draft.recommendations = text; return draft; }`).
- **Impacto:** Alta (planes históricos con notas clínicas internas pueden quedar visibles para la familia).
- **Esfuerzo:** S
- **Corrección sugerida:** En `stripFamilyHiddenPlanSections`, detectar si el texto carece de marcadores conocidos y aplicar un sanitizador/redacción conservadora o marcar el plan heredado para revisión antes de exponerlo al rol `PADRE`.

#### P-03 · Consulta de DNI/RUC devuelve datos simulados si falta `DECOLECTA_TOKEN` (incluso en producción)
- **Qué es:** `DecolectaService` recurre a `mockConsultaDni` y `mockConsultaRuc` (con `fuente: 'MOCK_DESARROLLO'`) cada vez que `DECOLECTA_TOKEN` está vacío, sin restringir este respaldo por `ENVIRONMENT !== 'production'` ni exigir `DECOLECTA_TOKEN` en `envSchema`.
- **Archivos:**
  - `backend/src/infrastructure/decolecta/decolecta.service.ts:71-73, 195-197, 300-351`
  - `backend/src/core/config.ts:51, 66-98` (`DECOLECTA_TOKEN` es opcional también en producción).
- **Impacto:** Alta (en un despliegue sin token configurado, administración podría registrar familias o terapeutas con nombres/razones sociales ficticias creyendo que provienen de RENIEC/SUNAT).
- **Esfuerzo:** S
- **Corrección sugerida:** En `ENVIRONMENT === 'production'`, lanzar error controlado (`503` / `NOT_CONFIGURED`) en lugar de devolver datos simulados cuando falte `DECOLECTA_TOKEN`.

#### P-04 · Juegos de micrófono y de arrastre sin alternativa táctil en Mundo ASHA (mundos 1–3)
- **Qué es:** Según las pruebas de usabilidad (`informe-mundos-1-3.md`) y la auditoría de flujos (`juegos.md`), varios juegos infantiles pueden bloquear a niños sin micrófono o sin destreza de arrastre (*drag & drop*):
  - *El taller de sílabas* y *Pasa el turno* quedan bloqueados esperando entrada de micrófono (`B1`).
  - *La merienda de la isla*, *Cestas de colores*, *Una pequeña historia* y *El tren de las frases* requieren arrastrar elementos sin alternativa clara de toque (*tap-to-select*) (`B2`).
  - En *Ronda de amigos* (`RoundGameScreen.tsx`), «Continuar sin grabar» solo aparece tras producirse un error de micrófono (`JUE-06`).
- **Archivos:**
  - `docs/rediseno-v2/_local/usabilidad/informe-mundos-1-3.md:27-35, 54-68`
  - `docs/rediseno-v2/auditoria-flujos/juegos.md:16`
  - `frontend/src/modules/padre/presentation/Sessions/WordGames/SyllableIslandGame.tsx`
  - `frontend/src/modules/padre/presentation/Sessions/WordGames/SnackIslandGame.tsx`
  - `frontend/src/modules/padre/presentation/Sessions/WordGames/SentenceIslandGame.tsx`
  - `frontend/src/modules/padre/presentation/Sessions/FluencyGames/TurnsGameScreen.tsx`
  - `frontend/src/modules/padre/presentation/Sessions/FluencyGames/RoundGameScreen.tsx:28-33`
- **Impacto:** Alta (bloqueo de niños de 4–8 años en dispositivos sin micrófono o pantallas táctiles pequeñas).
- **Esfuerzo:** M
- **Corrección sugerida:** Mostrar siempre la opción de avance sin micrófono desde el inicio del turno y añadir interacción alternativa por toque (*tocar elemento → tocar destino*) en todos los juegos de arrastre.

#### P-05 · Mundos 4 y 5 (*El Estudio de la Voz* y *Laboratorio de los Gestos*) incompletos y sin prueba de usabilidad
- **Qué es:** A diferencia de los mundos 1–3, los mundos 4 y 5 (`VOZ` y `OROFACIAL`) no tuvieron prueba de usabilidad en `informe-mundos-1-3.md` y comparten un único componente simplificado (`CreativeWorld.tsx`) con solo 3 juegos de 3 rondas fijas, varios sin actividad real (solo botón «¡Listo, continuar! →»), iconos repetidos para emociones distintas y dependencia de voz sintética del navegador.
- **Archivos:**
  - `docs/rediseno-v2/_local/usabilidad/informe-mundos-1-3.md:6`
  - `docs/rediseno-v2/auditoria-flujos/juegos.md:12`
  - `frontend/src/modules/padre/presentation/Sessions/CreativeWorlds/CreativeWorld.tsx:13-48, 74-83`
- **Impacto:** Alta (2 de los 5 mundos principales carecen de validación de usabilidad y ofrecen interacción mínima).
- **Esfuerzo:** L
- **Corrección sugerida:** Implementar actividades interactivas diferenciadas, ilustraciones por emoción, audios pregrabados y ejecutar la batería de usabilidad sobre ambos mundos.

#### P-06 · Expiración de sesión tras ~30 min durante juegos largos (`InactivitySessionGuard` vs TTL en servidor)
- **Qué es:** Durante recorridos de ~30 minutos en Mundo ASHA, el navegador redirigió a `/login`. Al revisar el código se observan **dos mecanismos intencionados de seguridad**:
  1. **Cliente:** `InactivitySessionGuard.tsx:9` cierra sesión tras **5 minutos** (`DEFAULT_TIMEOUT_SEC = 5 * 60`) sin eventos (`mousemove`, `mousedown`, `keydown`, `touchstart`, `scroll`, `click`), mostrando una advertencia de 60 s. Cuando hay actividad, envía un *heartbeat* (`getCurrentUser()`) cada 60 s (`líneas 74-76`).
  2. **Servidor:** `auth.middleware.ts:122, 132, 186, 196` invalida la sesión en `sesiones_autenticacion` si `COALESCE(s.ultima_actividad, s.fecha_emision) <= NOW() - interval '30 minutes'`, además de la expiración absoluta `SESSION_TTL_HOURS` (3 h por defecto en `config.ts:37`).
  - **Diagnóstico:** Es **intencionado** como control de seguridad clínica, pero si un niño escucha audios/instrucciones sin tocar la pantalla durante >5 min (cliente) o si juega sin generar peticiones autenticadas/heartbeat durante 30 min (servidor), pierde la sesión y el progreso de la ronda sin aviso adaptado a la pantalla de juego.
- **Archivos:**
  - `frontend/src/modules/auth/presentation/InactivitySessionGuard.tsx:8-25, 71-98, 121-153`
  - `backend/src/core/middleware/auth.middleware.ts:121-133, 185-197`
  - `backend/src/core/config.ts:37`
  - `docs/rediseno-v2/_local/usabilidad/informe-mundos-1-3.md:81-83`
- **Impacto:** Alta (pérdida de avance en sesiones lúdicas o de evaluación si el menor solo escucha/observa).
- **Esfuerzo:** M
- **Corrección sugerida:** Mantener el cierre por seguridad, pero pausar o ampliar la tolerancia mientras haya reproducción de audio/actividad en curso en Mundo ASHA y guardar el progreso parcial antes de redirigir a `/login`.

#### P-07 · Errores 403 mostrados como fallo de red y modal de consentimiento bloqueando cita/reportes (flujo familiar)
- **Qué es:** Documentado en `auditoria-flujos/familia.md`:
  - `FamilyPhoneticCaptureWidget.tsx` muestra error de consulta cuando el terapeuta aún no ha solicitado una muestra (el backend responde 403 en lugar de estado vacío).
  - `FamilyConsentPrompt.tsx` aparece como modal bloqueante sobre la cita en curso y sobre reportes ya atendidos, tapando «Entrar a la reunión» y «Descargar reporte PDF».
- **Archivos:**
  - `docs/rediseno-v2/auditoria-flujos/familia.md:22-23`
  - `frontend/src/shared/presentation/components/common/FamilyPhoneticCaptureWidget.tsx:250`
  - `frontend/src/shared/presentation/components/common/FamilyConsentPrompt.tsx:50, 60`
- **Impacto:** Alta (interrumpe el acceso de la familia a la videollamada y a los reportes).
- **Esfuerzo:** M
- **Corrección sugerida:** Devolver `200` con estado `{ pendiente: false }` cuando no exista solicitud de captura y mover el aviso de consentimiento fuera de modales bloqueantes sobre citas o reportes.

---

### Prioridad Media (Impacto: Media)

#### P-08 · Estado residual de `useDemoWorkflow` y `mocks/demo.ts` en `AppRouter.tsx`
- **Qué es:** `AppRouter.tsx` sigue instanciando `useDemoWorkflow()` (respaldado por el array estático `appointments` de `mocks/demo.ts`), manteniendo estado simulado de citas de prueba (`parentAppointments`, `padrePlan`, `padreExtraNotifs`) y pasándolo a `TerapeutaAgenda`, `PadreHome`, `PadreConfig` y `MundoAshaHome`.
- **Archivos:**
  - `frontend/src/core/router/AppRouter.tsx:8, 19, 46, 57, 61, 63, 78`
  - `frontend/src/shared/application/hooks/useDemoWorkflow.ts:6, 12-48`
  - `frontend/src/shared/domain/mocks/demo.ts:1-32`
- **Impacto:** Media (mantiene lógica simulada acoplada al enrutador principal y riesgo de mostrar estado no persistido).
- **Esfuerzo:** M
- **Corrección sugerida:** Extraer únicamente la navegación (`go`, `handleLogin`, `handleLogout`) a un hook propio sin estado simulado y eliminar `parentAppointments` / `mocks/demo.ts` de `AppRouter`.

#### P-09 · Vistas administrativas y de pagos con datos 100 % hardcodeados (actualmente sin ruta activa)
- **Qué es:** Existen componentes completos con métricas, tablas y métodos de pago simulados que hoy no están enlazados en `AppRouter.tsx`, pero permanecen en el código fuente:
  - `AdminAnaliticas.tsx`: cifras fijas (`growthData`, `"Usuarios nuevos (Jul): 42"`, `"Pagos (simulado)"`, `"Distribución de uso por módulo"`).
  - `AdminReportes.tsx`: tabla `reports` hardcodeada con botones `Generar reporte`, `Ver`, `PDF`, `CSV` sin manejadores `onClick`.
  - `AshaCore.tsx`: métricas falsas de CPU (`34%`), Memoria (`61%`), `"Módulo de Pagos: 100% activo"`, `"ASHI IA: 2,847 consultas hoy"`.
  - `AshaPay/PAYMENT_METHODS.tsx`: catálogo estático de 8 métodos de pago (`Wallet ASHA: S/ 120.00 disponibles`), sin pasarela ni módulo de pagos en backend.
- **Archivos:**
  - `frontend/src/modules/admin/presentation/AdminModulosGenerales/AdminAnaliticas.tsx:4-67`
  - `frontend/src/modules/admin/presentation/AdminModulosGenerales/AdminReportes.tsx:9-84`
  - `frontend/src/modules/admin/presentation/AshaCore.tsx:33-134`
  - `frontend/src/modules/padre/presentation/AshaPay/PAYMENT_METHODS.tsx:5-14`
- **Impacto:** Media (código muerto que confunde sobre capacidades reales de pagos y analíticas globales).
- **Esfuerzo:** S (si se retiran) / L (si se implementan con backend).
- **Corrección sugerida:** Archivar o eliminar estas vistas huérfanas hasta que exista un módulo real de pagos/analíticas administrativas en backend.

#### P-10 · Texto de error de micrófono en Fluidez aún dice «volver a intentar»
- **Qué es:** El hook compartido `useWordRecorder.ts` (usado también en juegos de Fluidez como *Camino de palabras* / *Ronda de amigos*) muestra `'La respuesta está tardando. Puedes volver a intentar. ...'` al expirar la petición, además de mensajes pensados para *La Isla de las Palabras*.
- **Archivos:**
  - `frontend/src/modules/padre/presentation/Sessions/WordGames/useWordRecorder.ts:176` (también `86, 163, 170, 184, 186`).
- **Impacto:** Media (inconsistencia de glosario y texto de respaldo entre mundos).
- **Esfuerzo:** S
- **Corrección sugerida:** Alinear el texto con el glosario de `RESUMEN.md` y parametrizar el mensaje de respaldo por mundo (`WordGames` vs `FluencyGames`).

#### P-11 · Regla global de 44 px mínimo (`world-touch-targets.css`) revisada solo por muestreo y con excepciones en móvil
- **Qué es:** `world-touch-targets.css` fija `min-width: 44px; min-height: 44px` de forma global, pero solo se validó por muestreo en `informe-mundos-1-3.md` (3 juegos en móvil dieron resultados poco fiables por botón bajo el pliegue). Además, la auditoría registró objetivos por debajo de 44 px en el botón «Sonido activado» (`153×34 px` / `120×32 px`) y en estilos específicos de juegos en `< 600 px` (`30 px`–`38 px`).
- **Archivos:**
  - `frontend/src/modules/padre/presentation/Sessions/world-touch-targets.css:6-18`
  - `docs/rediseno-v2/_local/usabilidad/informe-mundos-1-3.md:16-17, 46-50, 71-74`
  - `docs/rediseno-v2/auditoria-flujos/juegos.md:17`
- **Impacto:** Media (dificultad de toque para niños pequeños en dispositivos móviles).
- **Esfuerzo:** M
- **Corrección sugerida:** Auditar los 24+ juegos en viewport `375×812` y elevar todos los `min-height` móviles de `30–38 px` a `44 px` en los CSS específicos de cada juego y en `WorldJourney.tsx`.

#### P-12 · Rutas y vistas «Próximamente» / en preparación en Mundo ASHA y Administración
- **Qué es:**
  - `/mundo-asha/retos` sigue marcado como pendiente en `UPCOMING_GAME_PATHS` y renderiza `EducationalProgressPending` («Esta sección está pendiente...»). (Nota: `/mundo-asha/laberinto` ya fue retirado de `UPCOMING_GAME_PATHS` en `routeCapabilities.ts:21`).
  - `/admin/contenido` (`AdminContenido.tsx:13-17`) muestra un estado vacío de «llegará en una próxima versión».
  - *Tambor de sílabas* (`BeatGameScreen.tsx`) solo tiene audio por sílaba para la primera palabra (`mariposa`); las otras 5 palabras muestran aviso de contenido en preparación.
- **Archivos:**
  - `frontend/src/core/router/routeCapabilities.ts:17, 21`
  - `frontend/src/modules/padre/presentation/MundoAshaProgreso.tsx:5-14`
  - `frontend/src/modules/admin/presentation/AdminContenido.tsx:13-17`
  - `docs/rediseno-v2/auditoria-flujos/juegos.md:20`
- **Impacto:** Media (secciones visibles en navegación sin funcionalidad final).
- **Esfuerzo:** M
- **Corrección sugerida:** Completar los audios faltantes de *Tambor de sílabas* (o respaldar con `speechSynthesis`) y definir si `/mundo-asha/retos` y `/admin/contenido` se ocultan del menú hasta su implementación.

#### P-13 · Asistente flotante ASHI y vista pública en modo demostración
- **Qué es:** El asistente ASHI (`AshhiFloatPanel`, `useAshhiFloat`, `PublicAshi`) opera con respuestas predefinidas de demostración que no consultan expedientes ni guardan cambios, aunque ya lo advierte explícitamente en la interfaz.
- **Archivos:**
  - `frontend/src/shared/presentation/components/assistant/AshhiFloatPanel.tsx:23, 165`
  - `frontend/src/shared/presentation/components/assistant/useAshhiFloat.tsx:216, 229, 231, 287`
  - `frontend/src/modules/public/presentation/Public/PublicAshi.tsx:67`
- **Impacto:** Media (si se presenta sin contexto claro, puede confundir al usuario sobre qué hace el asistente).
- **Esfuerzo:** S
- **Corrección sugerida:** Mantener el aviso visible y alinear el subtítulo en landing (`PUB-03` de `admin-publico.md:25`) para no prometer capacidades no implementadas.

#### P-14 · Suite completa del backend y E2E requieren PostgreSQL de prueba aislado
- **Qué es:** Las pruebas de integración del backend (`npm --prefix backend run test`) y el flujo E2E (`npm run test:e2e`) escriben fixtures en PostgreSQL y exigen `ENVIRONMENT=test`, `DB_HOST` local, `DB_NAME` terminado en `_test` o `_e2e` y `ASHAKIDS_RUN_DB_E2E=1`. No pueden correr sin una base de datos aislada levantada.
- **Archivos:**
  - `AGENTS.md` (Regla 4, Batería de Pruebas Obligatoria)
  - `tests/backend/` y `tests/e2e/e2e_full_flow.test.ts`
- **Impacto:** Media (dificulta la verificación rápida en entornos locales sin PostgreSQL configurado o en CI sin servicio de BD).
- **Esfuerzo:** M
- **Corrección sugerida:** Documentar/automatizar un contenedor `docker-compose.test.yml` efímero para ejecutar la suite de backend y E2E de forma reproducible.

#### P-15 · Huecos de cobertura de pruebas en módulos de backend y frontend
- **Qué es:** Al cruzar `backend/src/modules/*` y `frontend/src/modules/*` contra `tests/`, se detectaron módulos sin pruebas directas o con cobertura mínima:
  - **Sin pruebas detectadas (0 referencias en `tests/backend/`):**
    - `backend/src/modules/educacion/` (`educacion.routes.ts` — transcripción y práctica educativa `/voz/transcribir`).
    - `backend/src/modules/newsletter/` (`newsletter.routes.ts`, `newsletter.service.ts`, `newsletter.dto.ts`).
  - **Cobertura mínima (1 referencia en `tests/`):**
    - Backend: `identidad` (1), `mundo_asha` (1), `valoraciones` (1).
    - Frontend: `comunicacion` (1).
- **Archivos:**
  - `backend/src/modules/educacion/educacion.routes.ts`
  - `backend/src/modules/newsletter/newsletter.routes.ts`
  - `tests/backend/` y `tests/frontend/`
- **Impacto:** Media (regresiones no detectadas en rutas de audio educativo y suscripción pública).
- **Esfuerzo:** M
- **Corrección sugerida:** Añadir pruebas de contrato e integración para `educacion` (validación de MIME, consentimiento y tamaño de audio) y `newsletter`, además de ampliar pruebas para `identidad`, `valoraciones` y `frontend/src/modules/comunicacion`.

#### P-16 · Seguridad y configuración: `rateLimit` en memoria, cabecera `x-mock-role` y `DB_PASSWORD` por defecto
- **Qué es:** Revisión de `backend/src/core/config.ts`, `app.ts`, `auth.middleware.ts`, `rate-limit.ts` y archivos `.env`:
  - **Rate limit en memoria y parcial:** `rateLimit` (`rate-limit.ts:4-25`) usa un `Map` por proceso (no compartido entre múltiples réplicas) y solo protege `/auth/login`, `/auth/login/2fa`, `/auth/forgot-password`, `/auth/create-password`, `/auth/reset-password` y `/whatsapp/webhook`. Endpoints como `/auth/resend-activation` (`auth.routes.ts:30`), `/newsletter` o `/educacion/voz/transcribir` no tienen limitador.
  - **Cabecera `x-mock-role` en CORS:** `app.ts:55` mantiene `'x-mock-role'` en `allowedHeaders` de CORS incluso en producción (aunque `auth.middleware.ts:93, 160` sí bloquea su uso cuando `ENVIRONMENT === 'production'`).
  - **Contraseña de BD por defecto:** `config.ts:34` tiene `DB_PASSWORD: z.string().default('1234')` para desarrollo; en producción `superRefine` exige ≥ 20 caracteres (`línea 80`).
  - **CSRF sin `Origin` ni `Referer`:** `app.ts:95-97` permite peticiones `POST/PUT/PATCH/DELETE` si ambos encabezados están ausentes (permite clientes no-navegador).
  - **`.env` y `DEVELOPMENT_READ_ONLY`:** `backend/.env` y `frontend/.env.local` existen en local pero **no están rastreados** en Git (protegidos por `.gitignore:15-19`). `DEVELOPMENT_READ_ONLY` (`app.ts:106-114`, `database.ts:17`) bloquea escrituras HTTP con `503` y fuerza `default_transaction_read_only=on` en PostgreSQL, aunque sigue siendo una bandera de desarrollo que no debe activarse en tráfico real de producción.
- **Archivos:**
  - `backend/src/core/middleware/rate-limit.ts:4-25`
  - `backend/src/modules/auth/routes/auth.routes.ts:7-10, 30`
  - `backend/src/app.ts:55, 95-114`
  - `backend/src/core/middleware/auth.middleware.ts:92-106, 159-171`
  - `backend/src/core/config.ts:5-14, 24-26, 34, 66-98`
- **Impacto:** Media
- **Esfuerzo:** S
- **Corrección sugerida:** Añadir `rateLimit` a `/auth/resend-activation` y `/educacion/voz/transcribir`; retirar `'x-mock-role'` de `allowedHeaders` en producción; documentar almacén compartido (p. ej. Redis) si se escala a múltiples instancias.

---

### Prioridad Baja (Impacto: Baja)

#### P-17 · Precarga de imagen hero errónea en `frontend/index.html` (416 avisos en consola)
- **Qué es:** `frontend/index.html:8` precarga `/illustrations/optimized/ashi-hero-v1-640-generated.webp` (con `imagesrcset`), recurso que no se utiliza en las vistas de juegos y genera advertencias de *preload* no usado en consola.
- **Archivos:**
  - `frontend/index.html:8`
  - `docs/rediseno-v2/_local/usabilidad/informe-mundos-1-3.md:86-88`
- **Impacto:** Baja (ruido en consola y descarga innecesaria en rutas autenticadas/juegos).
- **Esfuerzo:** S
- **Corrección sugerida:** Eliminar la precarga global de `index.html` o inyectarla únicamente en la ruta de la landing pública con la variante exacta utilizada.

#### P-18 · Botones de sonido sin etiqueta visible en menú móvil y hallazgos de pulido en flujos
- **Qué es:** En móvil (`375×812`), los dos botones de sonido del menú superior muestran solo iconos sin texto visible (`WorldJourney.tsx`), y persisten detalles de pulido descritos en `auditoria-flujos/` (p. ej., `AdminUsuarios.tsx:33` sin etiqueta para `soporte_tecnico`, título de incidencia descartado en `incidencias.service.ts:276`, códigos internos visibles en `IncidentsTable.tsx:293, 382, 391`).
- **Archivos:**
  - `docs/rediseno-v2/_local/usabilidad/informe-mundos-1-3.md:90-91`
  - `frontend/src/modules/padre/presentation/Sessions/shared/WorldJourney.tsx`
  - `docs/rediseno-v2/auditoria-flujos/admin-publico.md:32, 40-41`
- **Impacto:** Baja
- **Esfuerzo:** S
- **Corrección sugerida:** Añadir texto o etiqueta clara junto a los controles de audio en móvil y resolver los ítems P1/P2 restantes de `auditoria-flujos/`.

---

### Nota de Arquitectura (Sin cambio requerido · Regla vigente)

#### R-01 · Pronóstico de tratamiento / ML apagado por regla
- **Qué es:** El predictor de tratamientos permanece **apagado intencionadamente** (el endpoint devuelve HTTP `503` y `/clinica/tratamientos/pronostico-estado` responde `disponible: false`) hasta que un humano apruebe un modelo con su manifiesto `treatment-manifest.json` y reporte de validación en `ml-artifacts/` (actualmente `ml-artifacts/` solo contiene `README.md`).
- **Archivos:**
  - `ml-artifacts/README.md:1-13`
  - `backend/src/modules/clinica/routes/clinica.routes.ts:43-54`
  - `ml-service/harness/clinical_guardrails.py:71-97`
- **Estado:** Cumple la Regla 1 de `AGENTS.md`. **No debe encenderse** ni generar cohortes sintéticas o aprobaciones artificiales.

---

### Notas de verificación sobre archivos señalados en el alcance
- **`TerapeutaDatosActividad.tsx`:** Aunque `AGENTS.md:153` lo describe históricamente como seguimiento demostrativo, en el código actual (`frontend/src/modules/terapeuta/presentation/TerapeutaDatosActividad.tsx:18-45`) consume datos reales del backend mediante `patientsService.phonemeAnalytics(patientId, 30, signal)`.
- **`TerapeutaAnaliticas.tsx`:** Consume datos reales del backend (`sessionsService.list` y `patientsService.phonemeEvolution`, líneas `25-75`).
- **Hallazgos ya resueltos en código respecto a documentos previos:** `TerapeutaAgenda.tsx:51` ya reemplazó `DEMO_TODAY` por `hoyLima()`; `routeCapabilities.ts:21` ya retiró `/mundo-asha/laberinto` de `UPCOMING_GAME_PATHS`; `LandingComoUnaFamiliaPodria.tsx:9-40` ya sustituyó los testimonios ficticios por «3 pasos sencillos».

---

## 2. Tabla resumen

| ID | Prioridad | Categoría | Descripción breve | Archivo principal | Impacto | Esfuerzo |
|---|---|---|---|---|---|---|
| P-01 | Alta | Seguridad clínica / Planes | `previousResults` editable y no filtrado para `PADRE` | `backend/src/modules/clinica/domain/planNarrative.ts:11` | Alta | S |
| P-02 | Alta | Seguridad clínica / Planes | Planes antiguos sin marcadores no se filtran para `PADRE` | `frontend/src/shared/application/planDraft.ts:78` | Alta | S |
| P-03 | Alta | Mock en producción | `DecolectaService` devuelve datos mock si falta token | `backend/src/infrastructure/decolecta/decolecta.service.ts:71` | Alta | S |
| P-04 | Alta | Usabilidad juegos | Juegos de micrófono y drag sin alternativa táctil | `docs/rediseno-v2/_local/usabilidad/informe-mundos-1-3.md:54` | Alta | M |
| P-05 | Alta | Juegos / Cobertura UX | Mundos 4-5 (`VOZ`, `OROFACIAL`) incompletos y sin prueba | `frontend/src/modules/padre/presentation/Sessions/CreativeWorlds/CreativeWorld.tsx:13` | Alta | L |
| P-06 | Alta | Sesión / Seguridad | Cierre tras 5 min (cliente) / 30 min (servidor) durante juego | `frontend/src/modules/auth/presentation/InactivitySessionGuard.tsx:9` | Alta | M |
| P-07 | Alta | Flujo familiar | 403 mostrado como error y modal de consentimiento bloqueante | `docs/rediseno-v2/auditoria-flujos/familia.md:22` | Alta | M |
| P-08 | Media | Código demo residual | `useDemoWorkflow` y `mocks/demo.ts` activos en `AppRouter` | `frontend/src/core/router/AppRouter.tsx:19` | Media | M |
| P-09 | Media | Vistas mock huérfanas | `AdminAnaliticas`, `AdminReportes`, `AshaCore`, `PAYMENT_METHODS` | `frontend/src/modules/admin/presentation/AshaCore.tsx:25` | Media | S / L |
| P-10 | Media | Textos / Glosario | Error de micrófono en Fluidez aún dice «volver a intentar» | `frontend/src/modules/padre/presentation/Sessions/WordGames/useWordRecorder.ts:176` | Media | S |
| P-11 | Media | Accesibilidad táctil | Regla 44 px revisada por muestreo; excepciones 30–38 px en móvil | `frontend/src/modules/padre/presentation/Sessions/world-touch-targets.css:6` | Media | M |
| P-12 | Media | Funciones pendientes | `/mundo-asha/retos`, `/admin/contenido` y audios de sílabas | `frontend/src/core/router/routeCapabilities.ts:21` | Media | M |
| P-13 | Media | Asistente demo | ASHI flotante/público en modo demostración estático | `frontend/src/shared/presentation/components/assistant/useAshhiFloat.tsx:216` | Media | S |
| P-14 | Media | Infraestructura QA | Suite backend y E2E requieren PostgreSQL de prueba aislado | `AGENTS.md` (Regla 4) | Media | M |
| P-15 | Media | Huecos de pruebas | Módulos `educacion` y `newsletter` sin pruebas en `tests/` | `backend/src/modules/educacion/educacion.routes.ts:1` | Media | M |
| P-16 | Media | Seguridad / Config | `rateLimit` en memoria/parcial, `x-mock-role` en CORS, CSRF | `backend/src/core/middleware/rate-limit.ts:4` | Media | S |
| P-17 | Baja | Rendimiento / Consola | Precarga errónea de imagen hero en `index.html` (416 avisos) | `frontend/index.html:8` | Baja | S |
| P-18 | Baja | Pulido UI / Móvil | Botones de sonido sin texto en móvil y detalles de `auditoria-flujos` | `frontend/src/modules/padre/presentation/Sessions/shared/WorldJourney.tsx` | Baja | S |
| R-01 | Info | Regla ML | Pronóstico/ML apagado por regla (`503` / `disponible: false`) | `ml-artifacts/README.md:1` | — | — |

### Verificación contra el código vigente · 05/12/2026

Este anexo conserva el diagnóstico original del 03/12 y corrige su vigencia. Revisión estática de Codex y evidencia local sintética; no se consultaron proveedores, bases ni datos clínicos.

- **P-01 · Parcial:** el backend y el parser familiar limitan los planes a secciones marcadas para PADRE; `previousResults` sigue editable para TERAPEUTA, sin exponerse a la familia. Pruebas backend/frontend de visibilidad del plan.
- **P-02 · Corregido:** los planes heredados sin marcadores muestran contenido neutral; no se entrega el texto completo a PADRE. Pruebas backend/frontend.
- **P-03 · Corregido:** Decolecta no simula datos en producción cuando falta token; responde `NOT_CONFIGURED`. Pruebas para DNI y RUC.
- **P-04 · Parcial/corregido en los juegos citados:** hay alternativas táctiles y de continuar sin micrófono. El tamaño de los hotspots de “Detectives de la carita” se elevó a 44×44 CSS px y Playwright headed verificó las cuatro partes a 360×800 y 390×844.
- **P-05 · Parcial:** los mundos 4 y 5 tienen actividades diferenciadas. Dos IDs de actividades lúdicas (`voice:breath` y `gesture:blow`) faltaban en el backend y causaban 400; se añadieron al mundo correcto. El fallo de locator de un recorrido móvil era del script, no del juego. La usabilidad infantil de los ocho juegos aún requiere revisión con usuarios.
- **P-06 · Parcial; afirmación anterior de pérdida durante juego no confirmada:** el cliente avisa y cierra tras 5 minutos de inactividad; pruebas sintéticas cubren juego activo y expiración inactiva. No relajar el control de sesión sin evidencia de abandono de progreso.
- **P-07 · Corregido en UI/backend:** el backend devuelve `200/null` cuando no hay solicitud; el prompt de consentimiento es inline y no modal. El widget diferencia ausencia real, 403 de acceso, 404 de sesión y error de red, con reintento. `session-handoffs.test.tsx` pasó 18/18.

La matriz actual tiene 64 vistas, 6 parciales y 58 pendientes de inspección visual manual. Los E2E locales usan API sintética y no sustituyen revisión clínica ni de usabilidad con niñas y niños.
