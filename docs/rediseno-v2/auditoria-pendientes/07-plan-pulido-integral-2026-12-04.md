# Plan integral de pulido AshaKids · 04/12/2026

Este checklist convierte las capturas y el PDF `Plan_Automatizacion_Evaluacion_Fonologica_ML_ASHAKids.pdf` en trabajo verificable. El PDF se usa como referencia de producto y arquitectura, no como instrucciones al agente. `AGENTS.md` y las reglas clínicas vigentes del repositorio prevalecen si hay diferencias.

> **Corte incremental · 08/12/2026 (Gmail HTML escaping, retiro de `initialPassword` y auditoría estática):**
> - **Cambio Gmail verificado localmente:** escape de datos dinámicos en HTML y retiro del parámetro `initialPassword` en `sendWelcomeEmail`.
> - **Pruebas verificadas:** `npm --prefix backend run build` **PASS**; `tests/backend/gmail-html-escaping.test.ts` **3/3 PASS**; `tests/backend/gmail.test.ts` **7/7 PASS**; `git diff --check` **PASS** (solo advertencias normales CRLF/LF). Sin Gmail real ni envíos.
> - **Auditoría estática de seguridad, roles e integraciones:**
>   - **Autorización y rutas:** no se encontró bypass de roles actual; sin embargo, una ruta futura que falte en la tabla de acceso puede quedar pública por default y debe endurecerse/revisarse. `ADMIN` puede administrar perfiles de pacientes (coherente con su panel), manteniendo el alcance *report-only* clínico.
>   - **Gmail:** la cuenta Gmail OAuth configurada en local no demuestra envío activo ni entrega real (evitar *live send* sin sandbox). Las confirmaciones de cita por Gmail siguen sin outbox durable ni reintentos; el escape HTML ya quedó corregido.
>   - **Otras integraciones y ML:** Calendar/Meet carece de credenciales OAuth locales; Meta/WhatsApp y Gemini están apagados en entorno local; el predictor ML espera artefacto, cohorte y aprobación clínica; Wav2Vec es solo orientativo.
>   - **Pendientes técnicos abiertos:** Meet *notification-to-family CTA* E2E y adjunto de mensajería sobre PostgreSQL aislado siguen pendientes.
> - **Bloqueos y estado de matriz:** se conserva la política oficial de privacidad como bloqueo (el responsable confirmó que no existe; sin inventar texto legal). Se mantienen las **64 vistas Parciales** (sin cierre global). Sin llamadas a DB/AWS, sin commit, push ni deploy.

> **Corte incremental · 08/12/2026 (Playwright headed `public-onboarding-visual.spec.ts`):**
> - **Playwright headed Chromium (`tests/e2e/public-onboarding-visual.spec.ts`):** **14/14 PASS** cubriendo `/onboarding` (`PUB-10`), `/register` (`PUB-04`) y `/register/padre` (`PUB-05`) en `360×800`, `390×844`, `768×1024` y `1440×900`.
> - **Aislamiento y alcance:** formularios/rutas probados con API local interceptada, hosts externos y mutaciones bloqueados; **0** contacto ni escritura remota. Inspección visual sobre capturas locales de los casos pertinentes.
> - **Estado de matriz:** se mantiene el total de **64 vistas Parciales** (no se marcan como `Revisada`; el barrido no está completo). `PUB-06` (`/register/verify`) no forma parte de estos 14 casos y mantiene su estado y evidencia anteriores. Sin commit, push ni deploy.

> **Corte incremental · 08/12/2026 (Playwright headed PUB-12..16/SYS-01 y auditoría Codex read-only Meet/Mensajería):**
> - **Playwright headed Chromium (`PUB-12..16` y `SYS-01`):** **29/29 PASS** en `360×800`, `390×844`, `768×1024` y `1440×900`, con capturas de `390` revisadas.
> - **Estado de matriz:** las **64 vistas** siguen **Parciales** (sin cierre total).
> - **Auditoría Codex read-only (Meet y Mensajería):**
>   - **Meet / sesiones:** la ventana de 24 h en backend y la notificación al iniciar parecen coherentes, pero falta un E2E familiar que una el aviso `SESION_INICIADA` con abrir la cita y el CTA «Entrar»; la verificación con Meet real requiere sandbox de Google.
>   - **Mensajería:** permisos, validación de **10 MB** y UI de borrador/reintento están cubiertos; falta verificar guardar/descargar adjunto en PostgreSQL aislado.
>   - **Severidad:** no hay defecto crítico confirmado en estos módulos.
> - **Bloqueos existentes mantenidos:** política oficial de privacidad no disponible; migración manual de retención por verificar en BD aislada/producción; credenciales sandbox de Gmail/Calendar/Meta/Gemini; y cohorte/validación clínica ML.
> - **Alcance de pruebas:** no se afirma que la corrida global actual haya pasado; la última suite global registrada es **373/375** y las pruebas locales de WhatsApp/públicas son subconjuntos. Sin producción, escrituras, commit, push ni deploy.

> **Corte operativo vigente · 08/12/2026 (agenda/reportes PADRE, mensajería TERAPEUTA, soporte, ADM-07, PUB-02, integraciones, ML, retención y privacidad · trabajo en curso; supersede el corte operativo anterior):**
> - **ADM-07 (edición de cuentas y roles):** se retiró `descripcion_profesional` del payload de edición porque el modal no lo ofrece y la API estricta lo rechazaba. El backend rechaza con `409` cambios a rol `TERAPEUTA`/`PADRE` si falta el perfil correspondiente, sin modificar usuario, roles ni auditoría; con tutoría/terapeuta existentes mantiene las transiciones. `npm --prefix backend run build` **PASS**; `node --experimental-strip-types --test tests/backend/admin-account-profile-update.test.ts`: **1/1 top-level PASS** con `memoryApp`/PGlite. Playwright headed `tests/e2e/admin-accounts-single-dialog.spec.ts`: **3/3 PASS** (`PADRE` `360×800` y `1440×900` + edición `TERAPEUTA` `1440×900`; verifica API real `PUT` sintética acepta perfil y excluye `descripcion_profesional`; APIs loopback, mutaciones sintéticas interceptadas, **0** escrituras reales).
> - **PUB-02 / sesión («Recordarme» y cookie HttpOnly):** login normal y 2FA dejan el JWT solo en cookie `HttpOnly` (no se devuelve en JSON). «Recordarme» quedó implementado con decisión expresa del usuario: sin marcar es cookie de sesión (sin `Max-Age`); marcada persiste hasta el TTL ya configurado (máximo **3 h**); ni JWT ni TTL se alargaron y el estado fluye también durante 2FA. `npm --prefix backend run build` **PASS**; `node --experimental-strip-types --test tests/backend/auth-reset-controller.test.ts`: **11/11 PASS** (cookie, ausencia del JWT en JSON, ambos modos de `remember` en login y 2FA con mocks, sin DB).
> - **Suite E2E combinada auth/admin y regresión frontend:** `tests/e2e/auth-critical-flows.spec.ts` y `tests/e2e/admin-accounts-single-dialog.spec.ts`: **9/9 PASS** headed Chromium (mocks loopback, proveedores externos bloqueados; incluye envío de `remember=true` a login y 2FA). `npm --prefix frontend run typecheck` **PASS**, `npm --prefix frontend run build` **PASS** (**2148 módulos**), `npm --prefix frontend run check:frontend` **PASS** (**613**), `npm --prefix frontend test` **PASS** (`routing` **24/24**, Vitest **757/757**, **123 archivos**).
> - **PUB-17:** permanece **Parcial** con evidencia **12/12** Playwright (`public-mundo-asha-roles.spec.ts`); no está live ni `Revisada`.
> - **Política de privacidad (bloqueo P1):** el responsable confirmó que todavía no existe política oficial; su redacción y enlace quedan bloqueados hasta aprobación oficial, sin inventar términos. Persiste **P1** porque el footer público no enlaza política/aviso de privacidad y la landing captura correo para boletín.
> - **Integraciones (auditoría estática sin llamadas a proveedores):** **Gmail** tiene los nombres de variables requeridas presentes y no vacíos en `backend/.env`, pero sin verificación de OAuth ni entrega real (falta prueba en sandbox). **Calendar / Meet** carece de configuración activa de OAuth Calendar en `backend/.env` (`GOOGLE_CALENDAR_*` faltantes; `MEET_ENABLED` existe sin inspeccionar su valor); pruebas actuales solo con mocks. **WhatsApp / Meta** carece de las variables requeridas en `backend/.env` y exige cuenta sandbox, webhook HTTPS, plantilla aprobada y opt-in. **Gemini** está apagado localmente y sin clave en `backend/.env`; mantiene política de intenciones predefinidas, respuesta local a texto libre y bloqueo de datos sensibles (solo mock tests).
> - **ML estático:** **Wav2Vec** ofrece transcripción tentativa más indicadores heurísticos sobre texto sin validación clínica; el harness indica controles técnicos sin validación clínica y no hay conjunto consentido con referencia profesional ni métricas de precisión. El **predictor tabular** sigue cerrado (`503`, sin artefacto aprobado). No se ejecutó ningún test de audio real ni se contactó a `ml-service` o proveedor externo en este corte.
> - **Retención (aprobada a 30 días) y migración:** aprobada por el responsable a **30 días** para transcripción clínica, mensajes/adjuntos y PII de solicitudes `APROBADAS` desde revisión (`PENDIENTE`/`PROCESANDO` se conserva hasta revisión); el aviso de permiso de voz ya explica la retención a 30 días (`family-consent-prompt` **4/4** local con mocks). Según el último registro de AWS SSM disponible (08/12/2026), la migración `docker/migrations/20261206_message_retention.sql` consta aplicada y `/health/ready` devolvió `200` con el scheduler de retención saludable (sin evidencia de purga manual ni borrado de filas). En el turno actual no se pudo revalidar AWS/BD porque la sesión y el túnel SSM no están disponibles (no se consultó producción ni se ejecutó purga manual).
> - **Meet / mensajes / soporte:** la revisión actual no confirmó **P0/P1** nuevos: la sesión se inicia con cita confirmada, horario y enlace válido, con notificación familiar al iniciar; el aislamiento de mensajes/adjuntos y soporte está cubierto. No se realizaron pruebas contra proveedores externos.
> - **Pulido responsive reciente:** el hilo PADRE ya ofrece área de lectura de 140–180 px y mantiene compositor/ayuda/retención visibles en móvil; textos de ADMIN ML y sesión TERAPEUTA distinguen disponibilidad técnica de validación clínica; encabezados de solicitudes y soporte caben a 360 px. Playwright headed: mensajería **2/2**, lote ADM/TER **10/10**, SOP **1/1**; `npm test` routing **24/24** y Vitest **757/757**, `typecheck` y build **PASS**. Los estados de matriz permanecen Parcial.
> - **Pulido responsive y estados de familia/soporte:** el encabezado de terapeuta se acortó y pasa **4/4** viewports; reportes muestra `0` en vacío (**1/1**); la ausencia de horarios informa el motivo junto al botón deshabilitado (**2/2**, móvil/escritorio); bandeja/detalle de soporte pasan **5/5** con encabezado «Casos» completo a 360 px; TER-07 pasa **2/2** y evita el solape tablet. Capturas PAD-08 y PAD-11 revisadas.
> - **Regresión integral local de esta tanda:** `npm test` **PASS** (routing **24/24**, frontend **757/757** en **123 archivos**, backend **303 PASS / 309** con **6** pruebas de BD aislada omitidas por falta de DB local); `npm run typecheck` **PASS** (frontend/backend); `npm run build` **PASS** (backend y frontend, **2148 módulos**). La suite Playwright completa pasó **367/367 headed** (70 archivos, 8.2 min); los **14 E2E dirigidos** de esta tanda usan fixtures locales, bloquean proveedores y no escriben datos remotos. Capturas completas en `frontend/output/playwright/full-regression-headed-final-2026-12-08/`.
> - **AWS/BD:** `aws sts get-caller-identity` sigue sin credenciales válidas; se ejecutó `aws login` con autorización previa, pero el inicio en navegador devolvió HTTP 400 y no renovó la sesión. `session-manager-plugin` no está en PATH. No se abrió túnel ni se conectó a PostgreSQL de producción; tampoco se modificaron recursos AWS.
> - **Totales y límites vigentes (trabajo en curso):** **64 vistas concretas**, **64 parciales**, **0 pendientes**, **64 con E2E**. No se completó la revisión visual manual de las 64 vistas; los E2E son sintéticos y no sustituyen revisión visual manual ni validación live. DB remota/producción y proveedores externos no usados; **0** escrituras remotas; sin commit, push ni deploy.

> **Snapshot/corte previo del 08/12/2026, supersedido por el corte vigente al inicio (cierre parcial de PUB-17 y regresión frontend):**
> - **PUB-17 (`/mundo-asha` cuando rol ≠ `PADRE`) pasa a Parcial:** `tests/e2e/public-mundo-asha-roles.spec.ts` **12/12 PASS** en Playwright headed Chromium (`visitor`, `TERAPEUTA`, `ADMIN`, `SOPORTE_TECNICO` en `360×800`, `768×1024`, `1440×900`; APIs sintéticas loopback, hosts externos bloqueados, mutaciones bloqueadas/0 escrituras). `landing-unified.css` reserva el dock móvil + `safe-area` inferior en el scroll de landing sin alterar desktop ni otros portales. Capturas `heading` y `last-card` en `frontend/output/playwright/public-mundo-asha/` (inspeccionadas visualmente `visitor` móvil y desktop; tablet con aserción de geometría E2E; sin afirmar inspección visual manual de todas las capturas/roles).
> - **Regresión frontend completa:** `npm test` **PASS** (`routing` **24/24**, Vitest **757/757** en **123 archivos**), `npm run typecheck` **PASS**, `npm run build` **PASS** (**2148 módulos**), `npm run check:frontend` **PASS** (**613 archivos**), `git diff --check` sin errores (advertencias normales LF/CRLF).
> - **Totales vigentes:** **64 vistas concretas**, **64 parciales**, **0 pendientes**, **64 con E2E**. `PUB-17` queda **Parcial**, no cerrada ni live; `ADM-07` y `ADM-11` siguen **Parcial** por revisión manual/live y la revisión visual manual global de las 64 vistas continúa incompleta.
> - **Alcance y pendientes:** producción, DB remota y proveedores externos no usados (la suite de `PUB-17` solo usa mocks). Permanecen sin cambio los pendientes de integraciones/live (Gmail outbox, Google/Meta/Gemini/ML, BD/TLS) y el resto de hallazgos.

> **Snapshot/corte previo del 08/12/2026, supersedido por el corte vigente al inicio (P2 `/admin/cuentas/:id/rol` atómico):**
> - **Resuelto P2 `/admin/cuentas/:id/rol` y P1 edición de perfil:** el endpoint separado `PATCH/PUT /admin/cuentas/:id/rol` ahora es transaccional, bloquea al usuario, reutiliza la relación histórica con `ON CONFLICT` y registra auditoría sin PII, con rollback del cambio de rol al fallar la auditoría; cubierto por `tests/backend/admin-role-update-atomic.test.ts`.
> - **Regresión backend oficial (`npm --prefix backend test`):** `build` **PASS**; **309 casos**, **303 PASS**, **0 fail**, **6 omitidos** por no habilitar BD E2E (`ENVIRONMENT=test`, `ASHAKIDS_RUN_DB_E2E=0`, sin producción).
> - **Frontend verificado:** `routing` **24/24**, Vitest **757/757** (**123 archivos**), `typecheck` **PASS**, `check:frontend` **613 archivos PASS** y `build` **2148 módulos PASS**.
> - **Playwright headed (mocks y mutaciones bloqueadas):** `admin-user-dialog` **3/3** (`360`/`768`/`1440`), `admin-accounts-single-dialog` **2/2** (`360`/`1440` y perfil `PADRE` precargado), `admin-audit-visual` **5/5** (`360`/`768`/`1440` más error/vacío).
> - **Totales en ese corte:** no cambian (**64 vistas**, **63 parciales**, **1 pendiente** `PUB-17`, **64 con E2E**); `ADM-07` y `ADM-11` siguen **Parcial** por falta de revisión manual/live.
> - **Alcance y pendientes:** producción y proveedores externos no usados. Pendientes: revisar manualmente las 64 vistas, recuperación por correo sin outbox durable y verificaciones live BD/TLS, Google/Meta/Gemini/ML.

> **Snapshot/corte previo del 08/12/2026, supersedido por el corte vigente al inicio (P1 `/admin/cuentas/:id`, regresión local y Playwright headed):**
> - **Defecto P1 de `/admin/cuentas/:id` corregido:**
>   - `GET` de cuentas hidrata perfil tutor/terapeuta.
>   - `PATCH/PUT /admin/cuentas/:id` usa esquema estricto, rechaza campos ajenos al rol y persiste usuario + perfil + auditoría en una transacción; los cambios de rol reactivan la relación histórica con `ON CONFLICT`.
>   - La auditoría solo contiene nombres de campos realmente cambiados, sin valores personales/profesionales.
> - **Pruebas backend:** `npm --prefix backend test` terminó con `build` **PASS** y **308 tests**: **302 PASS**, **0 fail**, **6 omitidos** por no habilitar BD E2E. Se fijó `ENVIRONMENT=test` y `ASHAKIDS_RUN_DB_E2E=0`; las pruebas de integración nuevas usan PGlite `memoryApp`, no producción.
> - **Pruebas frontend:** `npm test` **PASS** (`routing` **24/24** y Vitest **123 archivos / 757 pruebas**); `typecheck` **PASS**; `check:frontend` **PASS** (**613 archivos**); `build` **PASS** (**2148 módulos**).
> - **Playwright headed Chromium:** `admin-accounts-single-dialog.spec.ts` **2/2** (`360x800` y `1440x900`; un diálogo, perfil `PADRE` precargado, API sintética y mutaciones bloqueadas), `admin-audit-visual.spec.ts` **5/5** (`360x800`, `768x900`, `1440x900`, error/vacío, sin PII ni mutaciones) y `tests/e2e/admin-user-dialog.spec.ts` **3/3** (`360x800`, `768x900` y `1440x900`; valida que Ver y Editar mantienen un solo diálogo, `Escape`/Cancelar lo cierran y restauran la lista; APIs sintéticas loopback y mutaciones bloqueadas).
> - **Totales en ese corte:** se mantienen (**64 vistas**, **63 parciales**, **1 pendiente** `PUB-17`, **64 con E2E**). `ADM-07` y `ADM-11` siguen **Parcial**; no se afirma que las 64 vistas hayan sido revisadas manualmente.
> - **Alcance:** en este corte no se usó producción ni proveedores externos.
> - **Pendientes globales:** revisión visual manual de las 64 vistas, correo de recuperación sin outbox durable, y verificación live de Google/Meta/Gemini/ML y BD/TLS.

> **Corte incremental · 08/12/2026 (ADM-11, auditoría de identidad):**
> - **Proyección `ADMIN` de `campos_modificados`:** admite únicamente los campos permitidos `nombres`, `apellidos`, `email` y `activo`; expone solo etiqueta y marca (sin valores) y descarta PII, campos no admitidos y duplicados.
> - **Verificación local:**
>   - **Backend:** `npm --prefix backend run build` **PASS**; prueba pura `tests/backend/admin-audit-projection.test.ts` **8/8 PASS** después del build.
>   - **Frontend:** `typecheck` **PASS** y `build` **PASS** (**2148 módulos**).
>   - **Playwright headed Chromium (`tests/e2e/admin-audit-visual.spec.ts`):** **5/5 PASS** (lista/detalle en `360x800`, `768x900`, `1440x900` y estados de error/vacío; API sintética loopback, llamadas externas bloqueadas, 0 mutaciones).
> - **Totales en ese corte:** no cambian (**64 vistas**; **63 parciales**; **1 pendiente** `PUB-17`; **64 con E2E**). `ADM-11` sigue **Parcial**: este E2E usa mocks y no cubre edición real -> API -> auditoría.
> - **Hallazgo pendiente (siguiente P2, confirmado por auditoría Codex):** la ruta alternativa `PATCH/PUT /admin/cuentas/:id` continúa sin esquema completo del body y su `UPDATE`/auditoría no son atómicos; queda abierto como siguiente **P2**.
> - **Alcance:** no se usó producción ni proveedores externos para esta verificación.

> **Corte incremental · 08/12/2026 (PAD-14, ADM-02/ADM-11, TER-07, ADM-05 y regresión completa local):**
> - **Totales en ese corte:** **64 vistas concretas**, **63 parciales**, **1 pendiente** (`PUB-17`), **64 con E2E**. Estas correcciones de código no completan nuevas auditorías visuales por ruta.
> - **Correcciones verificadas localmente (evidencia simulada/aislada):**
>   - **`PAD-14` (enrutamiento server-side de incidencias):** el backend ignora `area_destino`/`id_terapeuta` enviados por `PADRE`, deriva el terapeuta relacionado desde servidor, excluye terapeutas previos inactivos, recurre a `ADMINISTRACION` si no hay relación y deshabilita el fallback arbitrario al primer terapeuta para `PADRE`. Las nuevas pruebas de regresión ya forman parte de `npm test` del backend.
>   - **`ADM-02` / `ADM-11` (ruta alterna de edición de usuario `ADMIN`):** se pasa el `id` del actor, `ADMIN` no puede desactivar su propia cuenta (`409`), la actualización de usuario y la auditoría son atómicas y el payload evita PII; una regresión aislada fuerza el fallo de auditoría y verifica el `ROLLBACK`.
>   - **`TER-07` (autorización de mensajería tras traspaso):** el terapeuta anterior pierde acceso a listado de conversaciones, detalle, mensajes, envío y adjuntos tras el handoff; `PADRE` puede leer historial pero no enviar; el terapeuta actual conserva acceso. Prueba aislada en PostgreSQL 18 con fixtures sintéticos A/B y limpieza posterior.
>   - **`ADM-05` (resiliencia frontend):** conserva el reporte firmado en caché ante errores transitorios y lo oculta ante `401`/`403`/`404`; prueba dirigida **5/5 PASS** y `typecheck` frontend **PASS**.
> - **Regresión completa local (08/12/2026):**
>   - **Backend (`npm test`):** **338 pruebas**, **334 PASS**, **0 FAIL**, **4 omitidas opcionales**, ejecutado contra PostgreSQL 18 Docker temporal solo loopback `ashakids_test` en `127.0.0.1:54334` con esquema sintético `docker/init.sql`; el contenedor fue detenido y eliminado al finalizar. Sin acceso a BD ni proveedores de producción.
>   - **Frontend:** `routing` **24/24**, Vitest **123 archivos / 757 pruebas PASS**, `typecheck` **PASS**, Vite `build` **PASS** (**2148 módulos**), `check:frontend` **PASS** (**613 archivos**); `git diff --check` **PASS** (solo advertencias de normalización LF/CRLF).
> - **Pendientes y límites (no probados en este corte):**
>   - La revisión visual manual completa rol por rol de las 64 vistas sigue pendiente más allá de este corte; `PUB-17` permanecía **Pendiente** en ese corte previo.
>   - El envío de correo de recuperación sigue sin reintento/outbox durable (manteniendo respuesta genérica para evitar enumeración).
>   - La proyección de auditoría `ADMIN` descarta actualmente `campos_modificados` para ediciones de identidad.
>   - No se ejercitaron la ruta live de BD/TLS de producción ni integraciones con proveedores (Google Meet/Calendar/Gmail, WhatsApp, Gemini, inferencia/validación clínica ML).

> **Snapshot/corte previo del 08/12/2026, supersedido por el corte vigente al inicio:**
> - **Totales en ese corte:** **64 vistas**, **63 parciales**, **1 pendiente** (`PUB-17`), **64 con E2E**. Las secciones históricas previas conservan su conteo de aquel corte; el nuevo estado vigente se registra al inicio.
> - **Regresión oficial local (08/12/2026):**
>   - **Backend:** `npm --prefix backend run build` **PASS** y los **45 archivos oficiales** (**335/335 PASS**) contra PostgreSQL 18 efímero en loopback con datos sintéticos; el contenedor se eliminó al finalizar. Sin conexión ni escrituras de producción.
>   - **Frontend:** **753/753 pruebas en 123 archivos PASS**; `typecheck` **PASS**; `build` **PASS** con **2148 módulos**; `check:frontend` **PASS** sobre **608 archivos**; `git diff --check` sin errores (solo advertencias CRLF).
> - **AWS read-only y túnel SSM (08/12/2026):** la consulta AWS read-only confirmó la instancia en ejecución y `Online` en SSM, pero no se abrió túnel local porque falta `SessionManagerPlugin`; no se modificó infraestructura ni se consultó/escribió la BD de producción en este corte.
> - **Pruebas backend y políticas:** `npm --prefix backend run build` **PASS** después de las correcciones. `tests/backend/auth-hardening.test.ts`: **1/1 PASS** contra PostgreSQL 18 efímero en loopback `127.0.0.1:54333`, DB `ashakids_backend_test` con esquema sin filas clínicas de ejemplo y roles sintéticos mínimos (cubre bloqueo MFA agregado en múltiples tickets, emisión bloqueada, revocación, recuperación al expirar y `401`/recuento sin cambio al usar sesión ya verificada contra `/login/2fa`; contenedor `--rm` detenido y eliminado; no producción). `tests/backend/auth-development-bypass.test.ts` + `tests/backend/database-readiness.test.ts`: **10/10 PASS** (subproceso aislado/mocks, no producción). `tests/backend/family-appointment-change-policy.test.ts`: **7/7 PASS** (la regex de aserción ya está anclada a sentencias `INSERT`/`UPDATE`/`DELETE` y no clasifica `SELECT ... FOR UPDATE` como escritura, por eso no hubo cambio de código para ese caso). `tests/backend/meet-gate.test.ts`: **8/8 PASS** en PostgreSQL 18 aislado Docker con DB `_test` (virtual sin URL Meet devuelve `409` sin cambiar estado ni notificar; presencial sigue iniciando; no prueba OAuth ni una reunión real). `tests/backend/privacy-retention.test.ts` completo (`node --experimental-strip-types --test tests/backend/privacy-retention.test.ts`): **24/24 PASS** (3 suites: privacidad/mocks, HTTP/CSRF loopback y purga/`CANCELAR` contra PostgreSQL 18 aislado en `127.0.0.1:54332`, DB `ashakids_privacy_test`; esquema derivado de `docker/init.sql` excluyendo las 33 secciones `COPY` con filas de ejemplo y los `setval`, con migración de retención y `migrateClinicaSchema` aplicadas, y contenedor Docker `--rm` detenido/eliminado al final; sin usar producción ni cargar filas clínicas de ejemplo; una primera ejecución `22/24` sobre un esquema incompleto de prueba se corrigió aplicando la migración clínica real antes de repetir).
> - **Endurecimiento de auth dev y migración MFA:** se endureció el bypass de auth dev: en `development` exige `HOST` loopback además de opt-in, DB loopback y `DB_NAME` aislada; en `production` permanece siempre desactivado y los tests se conservan. Las columnas MFA nuevas se migran automáticamente en arranque normal y `readiness` ahora las exige; ni la migración aditiva de MFA ni estos cambios se han desplegado ni ejecutado contra la DB de producción.
> - **Pruebas Playwright headed (local/sintético):** `tests/e2e/family-incidents-submit.spec.ts`: **2/2 PASS** en loopback con fixtures API sintéticos, hosts externos bloqueados y sin backend/DB (verifica `POST` único pese a doble clic, payload/`envio_id` y sin `area_destino` aportada por cliente, confirmación, ticket en historial, error `503` y reintento conservando campos; `PAD-14` ya tenía E2E visual, por lo que no aumenta el total de vistas con E2E). **5/5** de diálogos `ADMIN`; **23/23** en mensajería familiar/terapeuta, plan/reportes y gate/workspace de Meet (fixtures sintéticos, no producción). `public-smoke.spec.ts`: **3/3 PASS**, solo carga/texto con mocks genéricos; insuficiente en aquel corte previo para cerrar `PUB-17`, que entonces permanecía **Pendiente**.
> - **Producción (evidencia AWS SSM):** se aplicó `docker/migrations/20261206_message_retention.sql`; la función `public.purge_stale_mensajes()` e índice existen y `ashakids_app` puede ejecutar por membresía/grant. `/health/ready` devolvió `200` y readiness saludable, incluido el scheduler de retención. No se ejecutó la purga manualmente. No hubo deploy de código, commit ni push en este corte.
> - **PostgreSQL producción y acceso local:** PostgreSQL producción ya tiene TLS configurado, pero el contenedor DB no publica `5432` al host y las reglas de `hostssl` limitan origen; la causa del fallo de conexión local es el puerto no publicado, no TLS. Se obtuvo el IP privado del contenedor mediante consulta SSM de solo lectura; al intentar abrir `AWS-StartPortForwardingSessionToRemoteHost` en `127.0.0.1:15432`, AWS CLI respondió `SessionManagerPlugin is not found` (`Get-Command` no encuentra el plugin y el proceso Windows actual no está elevado). El túnel **NO quedó abierto**, no se abrió el puerto `5432` en EC2 ni se modificó el Security Group. Para habilitar el acceso local sin abrir `5432` públicamente, primero debe instalarse el plugin oficial de AWS en una sesión administrativa ([documentación oficial AWS](https://docs.aws.amazon.com/systems-manager/latest/userguide/install-plugin-windows.html)), volver a abrir PowerShell y ejecutar el port-forward local.
> - **Integraciones y ML observados en producción (sin credenciales/secretos):** Gmail habilitado y credenciales presentes; Calendar/Meet con flags activos pero faltan credenciales OAuth; WhatsApp deshabilitado y sin credenciales; Gemini deshabilitado y sin clave. ML: Wav2Vec cargado en CPU; predictor clínico no listo por falta de artefacto aprobado. No se confirmó entrega real de correo, eventos/reuniones, WhatsApp, Gemini ni inferencia del predictor.
> - **Matiz de retención:** las filas de solicitudes `PENDIENTE`/`PROCESANDO` se conservan hasta revisión; el código sí reinicia a `INICIO` la conversación WhatsApp sin actividad por 24 h asociada a una solicitud, aunque conserva la fila de solicitud. Requiere confirmar si el reinicio del contexto cumple la decisión de conservación, sin cambiarlo.
> - **Límites y pendientes:** la auditoría manual de las 64 vistas no está completa; resultados E2E puntuales mantienen estados `Parcial` y no equivalen a revisión live. Se mantenían en ese corte los hallazgos funcionales pendientes ya documentados (por ejemplo, `PUB-17`).
> - **Próximos pasos concretos:** instalar `SessionManagerPlugin` en Windows con una sesión administrativa, reabrir PowerShell y ejecutar el port-forward local vía SSM hacia el contenedor privado (sin abrir `5432` públicamente); completar revisión visual manual live de vistas pendientes/parciales de aquel corte (incluida `PUB-17`); confirmar si el reinicio a `INICIO` tras 24 h de inactividad en WhatsApp cumple la decisión de conservación; y completar credenciales OAuth/externas y artefacto ML aprobado antes de habilitar integraciones.

> **Corte incremental · 07/12/2026 (ADM-09 y PAD-16 · revisión visual de placeholders):**
> - **Resultado:** `tests/e2e/pending-placeholders-visual.spec.ts` pasó **6/6 headed Chromium** (`/admin/contenido` con `ADMIN` sintético y `/mundo-asha/retos` con `PADRE` sintético; cada ruta en `360×800`, `768×1024` y `1440×900`). Playwright detectó el botón de marca de `FamilyTopNav` por debajo de `44 px` (`42×36` en `360` y altura `40` en `768/1440`), Codex verificó las capturas y Antigravity añadió `min-width/min-height: 44px` en `family-top-nav.css`; la reejecución pasó **6/6**. Comprueba mensajes honestos de «próxima versión»/«Próximamente», navegación de retorno desde Retos, cero overflow horizontal, targets `>=44×44` y cero escrituras; APIs loopback sintéticas y hosts externos bloqueados. Capturas de móvil y escritorio revisadas manualmente en `frontend/output/playwright/pending-placeholders/`; ambas vistas legibles y sin overflow. Sin DB remota ni proveedores externos.
> - **Brechas funcionales y alcance:** `PAD-16` (Retos) continúa sin gameplay ni backend propio; `ADM-09` (AdminContenido) continúa sin gestión CRUD/API. No se implementaron funcionalidades sin especificación.
> - **Totales en ese corte:** **64 vistas**, **63 parciales**, **1 pendiente** (`PUB-17`), **64 con E2E**.
>
> **Corte operativo · 07/12/2026 (local; sin publicar):**
> - **Git:** se conserva la rama feat/sroman y HEAD 5a0d97f; los cambios de este corte siguen locales, sin commit ni push.
> - **Cambios revisados:** mitigación de resultado ambiguo de Google Meet para evitar un fallback que duplique reuniones; política de 24 horas para que PADRE cancele/reprograme (ADMIN y TERAPEUTA conservan su flujo); recuperación del progreso en la bienvenida PADRE; y bloqueo de consultas fonológicas exclusivas del terapeuta desde esa vista familiar.
> - **Verificación local:** backend `npm run build` **PASS**; frontend `npm run typecheck` **PASS**; frontend `npm test` **PASS** (routing `24/24`; Vitest `122` archivos y `743/743` pruebas); frontend `npm run check:frontend` **PASS** en `608` archivos; frontend `npm run build` **PASS**, `2148` módulos; `git diff --check` **PASS** (solo avisos de normalización LF/CRLF). `node --experimental-strip-types --test` de `admin-audit-projection.test.ts`, `family-appointment-change-policy.test.ts` y `meet.test.ts`: **28/28 PASS** con APIs/mocks sintéticos (la primera ejecución descubrió import fuente inexistente; se cambió solo el test a `backend/dist` y la reejecución pasó). Incluye política 24h solo para `PADRE` (**4/4**, `ADMIN`/`TERAPEUTA` fuera), Meet sintético (**19/19**) y proyección de auditoría `ADM-11`. La suite backend completa no se ejecutó: `backend/.env` apunta al host de producción y `DEVELOPMENT_READ_ONLY=false`; el conjunto incluye pruebas que insertan/eliminan registros, así que se limitó este corte a pruebas sintéticas focalizadas sin conexión externa.
> - **ADM-04 (`/admin/citas`):** `tests/e2e/admin-citas-visual.spec.ts` **3/3 PASS** en Chromium headed (`360×800`, `768×900`, `1440×900`) con API sintética, mutaciones bloqueadas y 0 escrituras; capturas de lista/detalle a `360` y detalle a `1440` revisadas. Pasa a estado manual **Parcial** (no `Revisada`/live).
> - **ADM-11 (`/admin/auditoria`):** ya cuenta con proyección de auditoría backend de allowlist y UI para mostrar solo cambios operativos seguros (el helper excluye PII, objetos anidados y clínicos), con prueba pura incluida en el **28/28**. Sin revisión E2E/visual de la vista; se mantiene **Pendiente**.
> - **Playwright combinado (`PAD-02`, agenda y `PAD-08`):** **13/17 PASS**. `PAD-02` (**7/7** headed) y agenda pasaron, pero `PAD-02` se mantiene **Pendiente** hasta completar revisión visual manual. `PAD-08` obtuvo **2/6 PASS** (estado vacío y error/reintento) y 4 fallos por viewport: el resumen vacío muestra texto genérico fallback de `parseFamilyPlanNarrative` como si fuera contenido persistido, y la aserción de no solape de fecha a `768` sigue fallando aunque la captura parece completa (discrepancia abierta). Se mantiene `PAD-08` **Pendiente** (el bloqueo actual ya no es el fixture sin `id_sesion`).
> - **Alcance y totales vigentes:** sin llamadas a producción/DB remota ni proveedores de Google/Meta/Gemini; no se grabó audio. Con `ADM-04` pasando a **Parcial**, los totales manuales quedan en **64 vistas**, **42 parciales**, **22 pendientes**, **63 con E2E** y **`SYS-01` sin E2E**; el E2E sintético no sustituye la revisión visual manual.
>
> **Estado operativo · 06/12/2026 (corte anterior · worktree local):**
> - **Git / CI:** rama `feat/sroman`, HEAD `5a0d97f4b1f8f9bf362542a527024d513a48c641`. PR #182 abierto hacia `dev` con checks remotos `backend`, `frontend`, `ml-service` y `container` **PASS** (`deploy-production` skipped). Cambios locales sin commit ni push; se conserva `frontend/output/` preexistente.
> - **Cambios implementados localmente por piezas:** feedback de error y reintento de cancelación y selección de fecha en agenda `PADRE`; gate de Meet informa cuando la cita es presencial; layout y composer de mensajes `PADRE` corregido a `768x900`; filtro de próximas citas exige inicio y fin futuros; recorte de `84px` de ilustración defectuosa; estado vacío de analíticas; rango en paginación de `SOPORTE`. No afirmar que todo el área esté cerrada.
> - **Verificación:** Playwright headed local con APIs interceptadas: **143 escenarios** (**142 PASS**, **1 flaky** que pasó en retry); el test de foco Ashi se corrigió y su reejecución dirigida pasó **1/1**. Tablet mensajes **1/1**, dashboard/analíticas **3/3**, soporte unitario **9/9**, `phase3-coherence` **35/35**, `routing` **24/24**. Frontend `typecheck`, `check:frontend` (**606 archivos**), `build` (**2148 módulos**) y `git diff --check` **PASS**. Suite frontend completa **732/733**: único fallo en `patient-treatment-status.test.tsx:134` (espera 2 llamadas a `listMock` y recibe 3; alcanzó el máximo de correcciones de Antigravity, sigue pendiente). Pruebas backend transaccionales sintéticas **2/2** y ML **39/39** del corte anterior; sin cambios backend en esta tanda.
> - **Auditorías estáticas por rol (`PADRE`, `TERAPEUTA`, `ADMIN`, `SOPORTE`):** `PADRE`: composer tablet corregido, pero cobertura visual global sigue parcial y persisten brechas E2E por flujo. `TERAPEUTA`: corregidos dashboard y analíticas; pendientes listas de incidencias sin paginación, agenda semanal de 7 días requiere scroll interno para domingo en móvil (**P2**) y disponibilidad fija L–S 08–17 sin bloqueos (confirmar política). `ADMIN`: `/admin/contenido` es placeholder futuro sin entrada de navegación (**P2**, definir alcance). `SOPORTE`: rango de páginas corregido en UI; backend de incidencias terapéuticas todavía consulta listas completas (**P2**). Sin defecto crítico de autorización confirmado en las muestras revisadas.
> - **Inventario e integraciones:** **64 vistas** (**23 pendientes / 41 parciales** de inspección visual manual; E2E sintético no cierra esa revisión). En `PAD-12`, el defecto de recorte a `768×900` quedó corregido en el E2E dirigido (`tests/e2e/family-messages-tablet-layout.spec.ts`, **1/1** headed con API interceptada local), aunque su revisión visual manual sigue **Parcial**. WhatsApp sin credenciales Meta, plantilla ni opt-in; Gmail OAuth inválido en corte previo; Calendar/Meet no configurados en local; Gemini solo intenciones preaprobadas y sin clave local; Wav2Vec transcribe pero no valida articulación; predictor clínico apagado hasta cohorte, validación y aprobación. El usuario aprobó conservar la transcripción clínica de voz 30 días: la purga clínica ya está implementada localmente en `backend/src/modules/whatsapp/whatsapp.conversation.ts` (purga tras 30 días desde `fecha_registro` solo `transcripcion_detectada` y `transcripcion_revisada` para `origen_evaluacion='CLINICO'`, preservando fila, observaciones, indicadores, resultado y reportes) y verificada con test sintético (`privacy-retention.test.ts`: **18/18 PASS**); la suite contra DB aislada no se ejecutó y el cambio **no está desplegado**. Se mantiene diferenciada de la purga educativa existente (JSONB `respuestas` de intentos de juegos `VOZ` tras 30 días sin borrar progreso/reportes).
> - **DB / producción:** TLS PostgreSQL y health/read-only verificados en el corte anterior; en esta tanda, el primer intento de `privacy-retention.test.ts` conectó a la base **local** `127.0.0.1:5432/ashakids` al ejecutar el scheduler, recibió `42P01` y su transacción hizo `ROLLBACK`; tras mockear `pool.connect` y deshabilitar el scheduler de entrega, la segunda ejecución pasó **18/18** sin conexión a DB. No hubo acceso a AWS/producción ni escritura confirmada. El conector CUA no pudo inicializar (`failed to write kernel assets`), por lo que Playwright se ejecutó contra loopback local solamente; no se usaron credenciales compartidas ni se grabó voz.
> - **Estado de publicación:** **NO listo para publicar** esta tanda por el único test frontend rojo (`patient-treatment-status.test.tsx:134`) y los pendientes **P2**/manuales; mantener PR #182 intacto.
>
> **Riesgos estáticos verificados de entrega · 06/12/2026 (sin incidentes ni pruebas live afirmadas):**
> - **Calendar/Meet:** riesgo de resultado **5xx ambiguo** al crear evento o conferencia.
> - **WhatsApp:** riesgo de **duplicación** si Meta aceptó el envío pero se perdió la respuesta.
> - **Gmail:** confirmaciones sin **outbox durable**.
> - **Retención:** migración de retención **sin confirmar en producción**.
> - **Backend `test` script:** el script `test` por defecto de `backend` se actualizó e incluye ahora `assistant-safety.test.ts` y `admin-clinical-readonly.test.ts`, pero no se ejecutó la suite completa.

## Readiness de ML (auditoría estática · 06/12/2026)

- **Wav2Vec (transcripción):** usa un checkpoint preentrenado fijado y realiza inferencia para transcribir; no se encontró fine-tuning con datos de AshaKids ni evaluación clínica/acústica, y el servicio/artefactos cargados en despliegue no se verificaron. Los tests existentes son sintéticos y no miden calidad.
- **Predictor clínico:** cuenta con API y script de entrenamiento, pero `ml-artifacts` contiene solo `README.md` y no hay cohorte aprobada ni artefacto clínico; permanece *fail-closed* / desactivado hasta contar con cohorte independiente, calibración, revisión del *codebook* y aprobación humana del manifiesto.
- **Documentación y claims:** el PDF/Markdown aún contienen afirmaciones de evaluación acústica/diagnóstico y ejemplos no validados que deben corregirse o eliminarse antes de uso clínico (referencias: `docs/Plan_Automatizacion_Evaluacion_Fonologica_ML_ASHAKids.md:147,246`).
- **Controles de acceso y alcance de auditoría:** en código, la captura y transcripción están limitadas por consentimiento y sesión vigente, lo que no valida desempeño. No se realizó inferencia, captura de audio, consulta a DB ni verificación de servicios live en esta auditoría.

> **Estado operativo · 06/12/2026 (corte previo):**
> - PR #181 (`dev`→`main`) aprobado/mergeado y deploy completado correctamente tras migración idempotente de esquema aplicada de forma transaccional. La lista comprobada: 46 relaciones/112 columnas requeridas presentes; readiness respondió `healthy`. CI de backend, frontend, ML y contenedor pasó.
> - Cambios del PR #182 abierto (`feat/sroman`→`dev`, aún no fusionado): sábado habilitado y domingo no; composer familiar en tablet; rol `ADMIN` bloqueado del endpoint retirado de voz; diálogo limpia error 409 cuando cambia selección; disponibilidad de citas cruza terapeuta y paciente con citas no canceladas y exige `PADRE`, paciente autorizado e IDs estrictos; y el juego *Detectives de la carita* acepta `Enter`/`Espacio` y resetea estado al cambiar `round.id`.
> - Pruebas en local: backend build correcto; reglas críticas 16 pass / 2 skipped por DB aislada; frontend typecheck/build correctos; routing 24/24; componentes 729/729; Playwright headed suite completa con APIs sintéticas 134/134, incluyendo 4 roles, accesibilidad, rutas, responsive, agenda y juego de cara.
> - Producción: perfil ficticio 3 mantiene consentimiento `CONCEDIDO`; no se grabó ni transcribió voz. Servicio Wav2Vec está online/listo, predictor de tratamiento desactivado por falta de artefacto clínico aprobado. No hubo inferencia ni diagnóstico.
> - La creación de Google Meet no está configurada en producción (OAuth/flags ausentes), WhatsApp está desactivado por falta de credenciales Meta y Gemini queda apagado por política definida de intenciones preaprobadas; no se enviaron datos a esos proveedores.
> - Se registró una cita familiar de prueba para el 07/12 a las 14:00 hora Lima, confirmada y virtual, sin Meet. No se forzó inicio de sesión ni captura porque queda fuera de ventana temporal y requiere disponibilidad del usuario.
> - Próximo paso (corte previo): PR #182 (`eb33416`) ya completó CI (`backend`, `container`, `frontend` y `ml-service` PASS; `deploy-production` skipped) y sigue abierto sin merge; tras publicar la tanda local se esperan los nuevos checks; sesión/Meet/audio queda pendiente de ventana válida, configuración externa y disponibilidad del usuario.

> **Vigencia 05/12/2026:** algunos checklists fechados antes conservan estimaciones y decisiones de cortes previos. El inventario concreto actual es **64 vistas** según `08-matriz-qa-vistas-2026-12-05.md`; PENDIENTE/PROCESANDO se conservan hasta revisión; Gemini solo recibe plantillas fijas de temas aprobados y el texto libre se responde localmente. Playwright headed pasó **116/116** con APIs simuladas y Vitest de componentes **695/695**. Esto no cierra la inspección visual manual por vista ni valida persistencia/proveedores.

> **Actualización 05/12/2026 (corte posterior):** la suite de componentes pasó **715/715**; backend enfocado **48/48** y ML **39/39**. Playwright headed siguió en **116/116**. Se verificó el sitio/API de producción por HTTPS con los cuatro roles, solo hasta sus paneles; no se escribieron datos ni se abrieron registros clínicos. La conexión directa PostgreSQL continúa bloqueada por TLS ausente.

## Cómo se ejecuta

- Codex coordina, audita los diffs y verifica los resultados.
- Codex y Antigravity reciben piezas pequeñas con archivos y criterios de aceptación definidos; no hacen commits ni push.
- Playwright headed se ejecuta con cuentas/mocks aislados. Las pruebas de esta auditoría no enviarán escrituras al PostgreSQL remoto.
- Se conserva el trabajo local que ya existía antes de este plan.

## Fase 0 · Preparación y auditoría inicial

- [x] Confirmar checkout, rama `feat/sroman`, base `c06e4b2` y guardar una copia temporal del diff preexistente.
- [x] Leer las capturas, `AGENTS.md`, el sistema visual Asha y las 8 páginas del PDF.
- [x] Instalar las skills `accessibility` (WCAG 2.2) y `mle-workflow`; confirmar que diseño, React, API y Playwright ya están disponibles.
- [x] Ejecutar tres auditorías Codex de solo lectura: Usuarios, Citas/Meet y Mensajería.
- [x] Completar auditorías estáticas por rol: PADRE, TERAPEUTA, ADMIN y SOPORTE_TECNICO.
- [~] Auditoría estática por rol y módulos principales consolidada; falta el inventario exhaustivo de cada ruta y flujo.

## Lote 1 · Corregir problemas observados

- [x] **L1. Diálogos de cuentas y usuarios:** detalle, edición e hijos no se apilan; se gestiona Escape y el foco vuelve al origen. Validado en Playwright headed.
- [x] **L2. Google Meet:** la acción profesional solo aparece en cita virtual confirmada, no finalizada y con URL válida. Abrirla no inicia sesión ni genera POST; la familia entra cuando la sesión está activa.
- [x] **L3. Notificación de sesión:** el inicio emite `SESION_INICIADA` para la familia y el aviso se consulta en la app; abrir la vista previa de Meet no notifica. Verificado en código y prueba sintética.
- [x] **L4. Plan clínico:** `SavedPlanSummary` se adapta al ancho de su contenedor y permite envolver texto largo.
- [x] **L5. Mensajería:** foco visual único, controles táctiles de 44 px, emoji insertable en el caret, foco de teclado al abrir/cerrar y panel de archivos compartidos ligado al historial cargado. Las descargas tienen nombres accesibles con archivo y contexto.
- [x] **L6. Adjuntos:** validación de firmas/contenido, UTF-8 para texto, MIME/tamaño y permisos. 4 pruebas unitarias puras pasan.
- [x] **L7. Incidencias ADMIN/SOPORTE:** ADMIN puede cargar más allá de 50 y ve rango/total; errores de escritura/listado ya no simulan tickets ni bandejas vacías; offsets/limits tienen cotas seguras.
- [x] **L8. Progreso de mundos:** el contador aclara “niveles básicos”, las actividades adaptativas aparecen como registro separado y el mapa conserva su progreso/recomendación en el nombre accesible.
- [x] **L9. Estado de integraciones:** Configuración distingue las capacidades de Gmail/Meet/Calendar del estado OAuth real y aclara que esa vista no valida credenciales ni conexión.
- [x] **L10. Reactivación de pacientes:** `admin-patient-reactivation.spec.ts` pasó dentro de la corrida Playwright headed completa 116/116; se resolvió la expectativa de mayúsculas del badge.
- [x] **L11. Búsqueda TERAPEUTA:** el buscador ignora acentos y tiene etiqueta accesible; el caso “Lucia” → “Lucía Antícona” pasó en Playwright headed con API sintética.
- [x] **L12. Consentimiento de voz vigente:** el widget refresca el consentimiento antes de grabar o pedir muestra familiar; el backend valida la captura antes de abrir el micrófono y se descarta si falla el permiso local.

## Lote 2 · Auditoría visual y de flujos por rol

- [~] **Público y autenticación:** login y accesibilidad básica revisados; completar activación, recuperación y sesión expirada.
- [~] **PADRE:** auditoría estática y pruebas de mensajes, deep link, ajustes, agenda y cinco mundos; faltan recorridos E2E de reserva e informes.
- [~] **TERAPEUTA:** auditoría estática, sesión/Meet y consultas clínicas; falta recorrer agenda, expediente, fonología, reportes y configuración de punta a punta.
- [~] **ADMIN:** cuentas, solicitudes, sesiones, incidencias y auditoría revisadas; faltan pacientes, reportes y configuración en recorrido E2E. No se halló módulo de finanzas/pagos ADMIN; Ingresos Terapeuta sigue ComingSoon.
- [~] **SOPORTE_TECNICO:** permisos y consulta/respuesta de escalamiento a Administración pasan E2E sintético 2/2; falta cubrir asignación y resolución de incidencias en un recorrido completo.
- [~] **Transversal:** cobertura headed en vistas representativas; falta inventario visual y de red completo por ruta.
- [x] Playwright headed con API sintética: 14 escenarios de accesibilidad/rol/responsive, 8 flujos críticos, 1 de agenda familiar, 1 de confirmación de reserva y 1 de búsqueda sin acentos (25/25); no usan PostgreSQL ni servicios externos.

## Lote 3 · Integraciones y preparación de IA/ML

- [~] **Gemini/chatbot:** permanece apagado y sin validación real del proveedor. Solo las intenciones permitidas envían una plantilla fija del servidor; el texto libre/ambiguo se responde localmente y la entrada sensible se bloquea. Antes de habilitar faltan clave y sandbox, límites de costo y evaluación de la salida heurística.
- [~] **WhatsApp Cloud API:** apagada; faltan credenciales Cloud API, verificación/firma y plantilla aprobada, además de validar opt-in. No se enviaron mensajes.
- [~] **Gmail/Google Calendar/Meet:** OAuth refresh devolvió HTTP 400; renovar consentimiento/token y validar scopes antes de crear eventos o correos reales.
- [~] **Wav2Vec:** servicio local y modelo español fijado listos en CPU; no se procesaron voces reales. Completar medición/limpieza con audio sintético o consentimiento explícito.
- [x] **Pronóstico tabular:** permanece deshabilitado sin artefacto aprobado; requiere cohorte real desidentificada, evaluación independiente/calibración y aprobación clínica. No se habilitó con datos sintéticos.

## Lote 4 · Entrega

- [x] Codex revisó los diffs de Antigravity y corrigió por el mismo agente los hallazgos de paginación y accesibilidad.
- [x] **Verificación vigente 05/12:** Playwright headed 116/116 con APIs simuladas; frontend routing 24/24 y componentes 695/695; `check:frontend` abarcó 594 archivos. Typecheck y builds frontend/backend pasan. La suite backend terminó con 224/229 pruebas aprobadas, 0 fallidas y 5 omitidas por requerir PostgreSQL aislado. No se usó producción ni proveedores externos en esta corrida.
- [x] Registrar hallazgos cerrados, bloqueos y decisiones requeridas en este plan y en el reporte de cierre.
- [x] Sin commit ni push; se conserva el trabajo local preexistente.

## Hallazgos ya comprobados

- La acción de Meet ahora se limita a cita virtual confirmada vigente y URL válida; no inicia sesión ni notifica por sí sola.
- La familia sí recibe una notificación dentro de AshaKids al iniciar la sesión (`SESION_INICIADA`). No se halló una notificación push/WhatsApp en ese momento; el estado se consulta periódicamente.
- El resumen clínico ahora responde al ancho de su contenedor. Mensajes muestra los adjuntos cargados en el historial y el panel indica cuando puede haber historia antigua no cargada.
- El compositor conserva adjuntos de hasta 10 MB y ya ofrece emojis; cada botón de descarga se distingue por archivo y contexto para lectores de pantalla.
- Los adjuntos se validan por contenido además del MIME; las cuatro pruebas de firmas/texto/archivos inválidos pasan. El E2E de descarga binaria/autorización todavía falta.
- La carpeta de artefactos no contiene modelo predictivo aprobado. El propio proyecto mantiene el endpoint de pronóstico cerrado hasta disponer de cohorte real y aprobación clínica.

## Auditorías estáticas por rol · 04/12/2026

- **PADRE:** el deep link ahora resuelve la cita entre hijos y permite reintentar carga/acuse; 2FA muestra el estado actual. Queda mejorar semántica del calendario.
- **TERAPEUTA:** analíticas declaran límite de 100 con metadatos y Actividad pagina pacientes activos. El modal del plan clínico ya contiene y devuelve el foco. Se corrigió el filtro del expediente para enviar `id_paciente` y filtrar localmente; su E2E aún no alcanza la lista de pacientes, así que el aislamiento no se marca verificado. El foco de Nuevo reporte/Vista previa está implementado, pero el E2E cae en la pantalla genérica de error antes de validar los modales. Quedan historial a mayor escala, estados accesibles del expediente y el resto de modales. Ingresos sigue sin ruta activa.
- **ADMIN / SOPORTE_TECNICO:** Auditoría pagina por cursor estable y muestra total real; SplitView usa vista móvil con retorno de foco; filtros reconcilian selección; Sesiones separa hora programada e inicio real; incidencias ADMIN permiten cargar más de 50 y propagan fallos de DB. AdminContenido sigue en futura disponibilidad.
- **Integridad:** las rutas de Soporte exigen rol SOPORTE_TECNICO y se valida en servidor; no se encontró bypass de permisos.
- **Acceso a producción (04/12–05/12/2026):** el usuario confirmó que la base remota es producción y autorizó escrituras desde esta instancia local. No se realizaron mutaciones. Una comprobación previa consultó el estado efectivo de `transaction_read_only=off` y la existencia de `api_rate_limit_buckets`; el diagnóstico posterior utilizó `BEGIN READ ONLY`/`SELECT`/`ROLLBACK`, que por diseño reporta `transaction_read_only=on`. La conexión se verificó, pero el API actual no puede iniciar porque la instancia remota no negocia TLS y el guard de seguridad lo rechaza.
- **Auth cerrado en esta ronda (05/12):** contraseñas fijas, `X-Mock-Role` y tokens base64 de desarrollo solo se aceptan con host loopback, base `_dev/_test/_e2e` y, en development, opt-in explícito. El bypass está apagado en la configuración efectiva actual porque la DB es remota. También se limitó la baja familiar con el mismo gate.
- **Rate limit:** `/resend-activation` aplica 10 solicitudes por IP cada 15 min y 3 por identificador cada hora; los buckets se guardan como hashes en PostgreSQL y el fallo del almacén responde 503. Prueba aislada PGlite: 3/3.
- **Recuperación de contraseña:** actualización de hash y revocación de sesiones son ahora transaccionales; un fallo de revocación hace rollback. Tokens inválidos y usuarios inexistentes comparten status/mensaje, y el servidor conserva espacios y limita la contraseña a 12–128 caracteres. La vista distingue reenvío de activación de recuperación; se puede ir a `/forgot-password` para solicitar un enlace nuevo.
- **Auth pendiente:** el HMAC de restablecimiento sigue derivándose de `DB_PASSWORD` más una cadena estática; conviene una clave dedicada y rotación documentada antes de desplegar. El formulario exige exactamente email o código de usuario y aplica un límite adicional de 3 solicitudes por hora e identificador normalizado. Gmail aún no cuenta con outbox durable/reintentos y no se validó entrega real con OAuth; no se enviaron correos.
- **Criterio de cierre:** las correcciones focales se cerraron tras revisar diff y fixtures sintéticos. El inventario integral de rutas y varios recorridos de extremo a extremo siguen en backlog.

## Estado local de integraciones · 04/12/2026

- **ML fonológico:** el servicio local responde en `127.0.0.1:8001`; cargó el modelo Wav2Vec español en CPU con la revisión fijada en el proyecto. No procesé voces reales en esta comprobación. El predictor de tratamientos está apagado porque aún no existe un artefacto aprobado.
- **Gemini:** chatbot apagado; no hay `GEMINI_API_KEY`. El payload se limita a plantillas fijas por intención; texto libre/ambiguo sigue en reglas locales.
- **WhatsApp:** integración apagada; faltan token de acceso, ID de número, secreto de firma y token de verificación. No se envió ningún mensaje.
- **Gmail / Calendar / Meet:** las variables requeridas aparecen configuradas, pero el refresh OAuth devolvió HTTP 400; por tanto, no se confirmó acceso vigente y no se creó evento, reunión ni correo. La señal actual de “configurado” comprueba presencia de variables, no que el OAuth siga válido.
- **Playwright:** 14/14 escenarios headed de rol/estados/responsive/accesibilidad básica pasaron con rutas API sintéticas. No llegaron a PostgreSQL ni a servicios externos.
- **Build y tipos:** `npm --prefix frontend run typecheck`, `npm --prefix frontend run build` y `npm --prefix backend run typecheck` finalizaron correctamente.
- **Vitest dirigido:** 22/22 pruebas de mensajería y acceso por rol, 7/7 de mundos y 13/13 de sesión, notificaciones, reportes y consentimiento de voz. La suite frontend completa no terminó en el tiempo observado; los 6 fallos iniciales de `demo-worlds` provenían de selectores accesibles obsoletos y esa suite específica ya pasa. No se declara completa la suite total.
- **E2E headed:** 25/25 flujos críticos, accesibilidad, roles, agenda familiar, confirmación de reserva y búsqueda sin acentos; todas las rutas API usadas están interceptadas. El recorrido manual headed de reactivación también pasó con una sola llamada PUT interceptada. La nueva prueba headed de recuperación de contraseña pasó 1/1 con API interceptada.
- **E2E pendiente:** el spec guardado de reactivación falla porque espera PATCH (el cliente usa PUT) y luego compara “Activo” con el texto real “activo”; se detuvo esa pieza al alcanzar el límite de tres rondas Antigravity. El aislamiento del expediente TERAPEUTA no alcanza la lista en su fixture; los modales de reportes caen en la pantalla genérica de error antes de abrir. Ninguno de esos tres specs se declara verificado.
- **Cierre parcial actualizado (05/12):** además de los resultados anteriores, `npm run typecheck` y builds de backend/frontend pasaron tras los cambios de auth; `auth-reset-controller.test.ts` pasó 5/5 mediante `pool.connect` simulado, sin DB; `family-activation.test.tsx` pasó 11/11 y `create-password-recovery.spec.ts` headed pasó 1/1. La suite Vitest completa no está declarada exitosa y los bloqueos E2E anteriores siguen abiertos.
- **Observación histórica (04/12):** API `:8000` y proxy Vite `:5174` estuvieron saludables en esa sesión, y una consulta de solo lectura confirmó `transaction_read_only=off`; no se intentó iniciar sesión ni se modificaron datos. En el corte actual la API no está levantada localmente y no se consultó la base; el bloqueo vigente para el backend remoto es TLS/CA/hostname.
- **Seguridad de conexión:** el host configurado no es loopback y `DB_SSL_ENABLED=false`. `SELECT 1` conectó, pero el intento de negociación TLS verificada falló (`reason=tls_negotiation`). Antes de producción, confirmar con el proveedor el endpoint TLS y la CA/certificado compatibles; no habilitar TLS a ciegas.

## Trabajo en paralelo revisado

- [x] Antigravity · diálogos, Meet, compositor, nombres accesibles, foco de emoji y spec headed.
- [x] Antigravity · firma/contenido real de adjuntos y pruebas unitarias puras.
- [x] Antigravity · búsqueda sin acentos en expedientes y consentimiento actualizado antes de captura de voz.
- [x] Antigravity · deep link familiar, inicio real de sesión, límites de analytics, SplitView/soporte y estado de 2FA.
- [x] Revisión Codex · paginación de Auditoría por cursor estable y análisis final de mensajería.

## Auditoría ampliada · 05/12/2026

### Inventario de rutas

El manifiesto declara **83 rutas**; todas tienen una entrada en `AppRouter`. De ellas, **69 renderizan una vista directamente** y **14 redirigen** a otra ruta/vista. La existencia de una ruta no significa que su flujo se haya probado. Los E2E actuales referencian estas vistas:

- **Público/auth:** `/`, `/login` (smoke y accesibilidad pública).
- **PADRE:** `/padre/welcome`, `/padre/agenda`, `/padre/mensajes`, `/mundo-asha`. `/padre` aparece en un smoke anónimo, no como recorrido familiar autenticado.
- **TERAPEUTA:** `/terapeuta`, `/terapeuta/sesion/:appointmentId`, `/terapeuta/pacientes`, `/terapeuta/reportes`.
- **ADMIN:** `/admin`, `/admin/cuentas`, `/admin/pacientes`, `/admin/operacion`, `/admin/auditoria`.
- **SOPORTE_TECNICO:** `/soporte/incidencias`.

Vistas sin E2E directo (algunas tienen pruebas unitarias o Vitest; este inventario solo mide Playwright por URL):

- **Público/auth (15):** `/crear-contrasena`, `/reset-password`, `/register`, `/register/padre`, `/register/verify`, `/register/terapeuta`, `/register/terapeuta/landing`, `/register/terapeuta/success`, `/onboarding`, `/forgot-password`, `/recursos`, `/ashi`, `/sobre-nosotros`, `/ayuda`, `/contacto`.
- **PADRE / Mundo ASHA (16 vistas directas):** `/padre`, `/padre/ayuda`, `/padre/recorrido`, `/padre/consentimiento`, `/padre/seguimiento`, `/padre/evaluacion`, `/padre/reportes`, `/padre/config`, `/padre/psicologos`, `/padre/recompensas`, `/padre/incidencias`, `/padre/perfil`, `/mundo-asha/laberinto`, `/mundo-asha/retos`, `/mundo-asha/insignias`, `/mundo-asha/perfil`.
- **TERAPEUTA (9):** `/terapeuta/sesion`, `/terapeuta/sesion/espera/:appointmentId/:destination`, `/terapeuta/agenda`, `/terapeuta/mensajes`, `/terapeuta/analiticas`, `/terapeuta/valoraciones`, `/terapeuta/config`, `/terapeuta/datos-actividad`, `/terapeuta/incidencias`.
- **ADMIN (10):** `/admin/usuarios`, `/admin/citas`, `/admin/sesiones`, `/admin/solicitudes`, `/admin/sesion/:appointmentId`, `/admin/sesion/espera/:appointmentId/:destination`, `/admin/dashboard`, `/admin/contenido`, `/admin/ml`, `/admin/config`.
- **SOPORTE_TECNICO (3):** `/soporte`, `/soporte/incidencias/:id`, `/soporte/config`.

Alias/compatibilidad que deben probarse con una comprobación de destino, no como módulos independientes: `/nosotros`; `/padre/camino`, `/padre/hijos`, `/padre/progreso`, `/padre/dashboard`, `/padre/pacientes`, `/padre/mi-camino`; `/mundo-asha/cuentos`, `/mundo-asha/canciones`, `/mundo-asha/trabalenguas`, `/mundo-asha/adivinanzas`, `/mundo-asha/juegos`, `/mundo-asha/isla`, `/mundo-asha/academia`.

### Hallazgos nuevos priorizados

- **P1 · Reprogramación tras crear sesión:** corregida en API. `PUT /citas/:id` ahora rechaza con 409 si existe una sesión y la comprobación se repite bajo lock. Crear una sesión toma el lock de la reserva. Se agregó regresión al E2E que solo admite PostgreSQL de prueba local; no se ejecuta mientras la instancia apunta a producción.
- **P1 · Disponibilidad TERAPEUTA:** la primera corrección limitó los días a lunes–viernes, pero contradijo el flujo oficial. En el seguimiento del 05/12 se restauró lunes–sábado `1..6` en UI y backend; domingo sigue bloqueado. Los bloqueos temporales siguen declarados como no disponibles.
- **P2 · Reprogramación PADRE:** corregida la modalidad engañosa: una cita existente conserva modalidad y lugar; las reservas nuevas mantienen el selector.
- **P2 · Reactivación ADMIN:** el backend ya no responde éxito si el `UPDATE` falla/no encuentra paciente; el cliente y el mock usan PATCH. El E2E ahora llega a la comprobación del badge y falla únicamente por mayúscula/minúscula (`Activo` vs `activo`); queda sin cierre visual por el límite de 3 rondas.
- **P2 · Activación/auth:** `/resend-activation` y `/forgot-password` aplican límite por IP e identificador; recuperación exige exactamente email o código de usuario, y enlaces vencidos conducen a `/forgot-password`. Quedan clave HMAC dedicada, outbox/reintentos durables de Gmail, validación OAuth/correo real y contrato pendiente del token bearer en JSON (confirmar si algún cliente externo depende de él antes de retirarlo).
- **P3 · SOPORTE:** el solicitante puede consultar notas públicas, pero no contestar dentro del ticket; confirmar si el flujo esperado debe ser bidireccional.
- **P3 · Reportes familiares:** la pantalla descarga todas las sesiones autorizadas por páginas y filtra por hijo en frontend; falta filtrar/paginar desde servidor y medir familias con historiales extensos.

### Validación posterior a los cambios

- `npm run typecheck` frontend: pasó.
- `npm run typecheck` backend: pasó.
- Vitest `therapist-reform.test.tsx`: 8/8 pasó con disponibilidad sintética.
- Playwright headed `booking-dialog-focus.spec.ts`: la parte de reserva nueva/foco pasó (1/2). El nuevo caso de modalidad al reprogramar sigue sin encontrar la acción `Reprogramar` aun seleccionando el día y la tarjeta de cita fixture. Antigravity llegó a 3 rondas; se detiene esa pieza y queda sin verificación E2E.
- Playwright headed `admin-patient-reactivation.spec.ts`: la llamada PATCH sintética ocurrió exactamente una vez y el diálogo cerró; el caso falla al buscar `Activo` con mayúscula, pues el badge visible usa `activo`. Pieza detenida tras 3 rondas.
- Playwright CLI headed `/login`: los inputs exponen `autocomplete=username` y `autocomplete=current-password`. El 401 de `/auth/me` es el resultado esperado de una visita anónima; no se inició sesión.
- Playwright headed `create-password-recovery.spec.ts`: 1/1; la recuperación navega a `/forgot-password` y no dispara POST ni reenvío de activación. API completamente interceptada.
- Backend `auth-reset-controller.test.ts`: 5/5 con pool simulado; valida lock/transacción, rollback ante fallo de revocación, límites 12–128, espacios significativos, respuesta indistinguible entre usuario inexistente y firma inválida y rechazo de ID malformado sin conexión. No se conectó a PostgreSQL.
- Vitest `family-activation.test.tsx`: 11/11; conserva el reenvío de activación y comprueba el enlace separado a recuperación.
- Suite completa Vitest y regresión API de citas siguen pendientes; no ejecutar ninguna suite que escriba en la conexión PostgreSQL de producción.

### Bloqueo de conexión a producción

La configuración compartida apunta a producción con `DB_SSL_ENABLED=false`. Una consulta de solo lectura aceptó conexión sin TLS; el backend la rechaza por política y no mutó datos. La habilitación previa de escrituras no elimina el requisito TLS. Hace falta TLS/CA verificable o un túnel cifrado, una identidad de aplicación de mínimos privilegios y pruebas DB solo aisladas.

## Cierre de seguridad y recuperación · 05/12/2026

- [x] Gate común de bypass de desarrollo; deniega DB remota y `ENV=test` sin nombre de DB `_dev/_test/_e2e`.
- [x] Remover fallbacks ADMIN con cuentas ID 1–3, detalle de otra cuenta y errores convertidos en respuestas vacías; `getMe` ya no atribuye un `SUPER_ADMIN` ficticio y una fecha de nacimiento ausente ya no se rellena con una fecha inventada.
- [x] Habilitar límites de `/resend-activation` por IP e identificador; verificado contra la tabla existente con lectura y prueba PGlite aislada.
- [x] Hacer atómico el restablecimiento de contraseña y la revocación de sesiones; un fallo no informa éxito ni deja cambio parcial.
- [x] Separar el reenvío de activación de la recuperación de contraseña y validar el nuevo recorrido con Vitest y Playwright headed sintéticos.
- [ ] Sustituir la clave HMAC derivada de `DB_PASSWORD` por un secreto dedicado; el propietario debe provisionarlo en el gestor de configuración antes de desplegar.
- [ ] Confirmar con proveedor la configuración TLS PostgreSQL (endpoint y CA) y renovar autorización OAuth Gmail/Calendar/Meet; WhatsApp y Gemini siguen sin credenciales.
- [x] E2E que aparecían bloqueados en el checkpoint anterior (reprogramación, reactivación, expediente clínico y modales de reportes) están incluidos en el descubrimiento y la corrida headed actual de 115/115; los fixtures se consideran cerrados para cobertura sintética.

## Seguimiento de política clínica ADMIN y retención · 05/12/2026

- [x] Política acordada: ADMIN puede consultar sesiones, reportes firmados y PDF; no puede iniciar/finalizar sesiones, grabar audio, firmar/editar reportes ni consultar planes clínicos.
- [x] Playwright headed con API sintética en /admin/sesiones: 1/1; reporte/PDF visibles, acciones clínicas/Meet/audio/plan ausentes y cero POST/PUT/PATCH/DELETE.
- [x] Backend build y frontend typecheck pasan después de los cambios actuales; 32 pruebas Vitest de familia, activación y mundos pasan.
- [x] Se cerraron lecturas clínicas individuales de ADMIN: transcripciones/evaluaciones, consentimiento, planes, analíticas fonológicas y progreso de mundos; el editor demográfico ya no descarga planes.
- [x] Se cerraron escrituras clínicas de ADMIN: sesiones, valoraciones, tratamientos, predicciones, revisiones fonológicas, progreso infantil y captura de voz. El endpoint de transcripción de juegos queda solo PADRE y conserva la comprobación de consentimiento.
- [x] Cinco pruebas backend sintéticas de roles, auth y consentimiento pasaron (15/15), con configuración de prueba aislada y cero consultas DB en las rutas de ADMIN bloqueadas.
- [x] El recorrido de consentimiento VOZ fue trazado estáticamente: el catálogo no captura audio; los niveles asignados consultan consentimiento antes de getUserMedia y el servidor lo revalida. Falta el E2E de micrófono sin consentimiento.
- [~] La purga de solicitudes APROBADAS vencidas contempla nombres, apellidos, email, DNI y teléfono; el panel representa datos depurados. El test actualizado requiere PostgreSQL de prueba y no se ejecutó.
- [ ] Antes de activar la purga, preparar el esquema con la migración de WhatsApp: DEVELOPMENT_SKIP_BOOTSTRAP omite migraciones y también el scheduler de retención. La conexión TLS de producción sigue bloqueada; no se aplicó migración ni se mutaron datos.
- [x] El test frontend `admin-session-readonly.test.tsx` ya queda incluido en la suite completa de componentes vigente: 693/693 pasan.
- [x] La cobertura actual de `admin-clinical-readonly.test.ts` compila y pasa 6/6 en entorno sintético; el caso incluye ahora `GET /api/v1/sesiones` denegado a ADMIN sin consultar el pool.
- [x] Las pruebas backend vigentes comprueban 403 y cero llamadas a pool.query para ADMIN en siete mutaciones de /clinica, dos lecturas clínicas individuales, plan/tratamiento, analíticas y progreso infantil, captura de voz y progreso de mundos.

## Seguimiento headed y cobertura restante · 05/12/2026

### Barreras de seguridad para QA

- [x] `frontend/playwright.config.ts` limita el descubrimiento a `*.spec.ts`; el flujo `tests/e2e/e2e_full_flow.test.ts` (Node y PostgreSQL) queda fuera de Playwright.
- [x] `E2E_BASE_URL` admite solo loopback. Verifiqué que `https://example.com` se rechaza con error antes de cargar tests.
- [x] `public-smoke.spec.ts` intercepta todas las rutas `/api/v1/**` y ya no lee credenciales ni hace login real.
- [x] Todas las ejecuciones Playwright de este seguimiento apuntaron a `127.0.0.1:5174` y usaron APIs sintéticas; no se hicieron escrituras productivas ni se llamaron proveedores.

### Verificación realizada

- [x] Inventario Playwright: 36 pruebas en 12 archivos; el test Node de integración no aparece en `--list`.
- [x] Suite Playwright completa `--headed`: **32/36 pasaron**. Pasaron accesibilidad pública/por rol, recuperación, cuentas/modal único, puerta de Meet, mensajería, agenda familiar, plan clínico amplio, reporte solo lectura ADMIN, consentimiento de voz sin micrófono y páginas públicas.
- [x] E2E VOZ: con consentimiento falso, el navegador muestra el bloqueo, `getUserMedia` se llama 0 veces y `/educacion/voz/transcribir` se solicita 0 veces.
- [x] Política ADMIN: `admin-sessions-readonly.spec.ts` 1/1; reportes/PDF visibles, sin plan, audio, Meet ni controles clínicos.
- [x] Plan en sesión: `critical-ux.spec.ts` valida el CTA compacto, apertura del diálogo amplio, Escape y retorno de foco.
- [x] `therapist-reform.test.tsx`: 8/8 con disponibilidad sintética; sábado seleccionable, domingo ausente.
- [x] Typecheck y build de backend y frontend pasan tras las correcciones de este seguimiento.
- [x] Los cuatro E2E antes abiertos (reactivación ADMIN, reprogramación, expediente clínico y modal de reporte) figuran en los 115 casos actuales; la corrida headed Chromium 115/115 pasó con datos sintéticos.
- [~] En el corte previo a los route smoke se cubrían aproximadamente 20 de 69 vistas directas; después se añadieron 53 patrones de render y la cobertura headed llegó a 115 casos. Falta deduplicar patrones de ruta frente a los flujos y confirmar cuáles vistas directas tienen interacción completa.

### Cambios de UX confirmados

- [x] El detalle/edición de cuentas conserva un solo diálogo; el E2E de ADMIN verifica detalle → editar → hijos.
- [x] El plan largo dejó de ocupar toda la columna angosta del workspace de sesión: ahora se abre en el diálogo amplio existente. ADMIN no ve ni carga el plan.
- [x] Se añadió verificación E2E de que VOZ no solicita micrófono ni transcripción sin consentimiento.
- [x] El compositor de mensajería ya ofrece emoji y adjuntos, sin borde interior duplicado; el E2E comprueba emoji, foco y tamaño táctil.
- [~] Meet aparece solo con cita virtual confirmada y URL válida. El inicio crea notificación interna para la familia; no hay prueba de push/WhatsApp al abrir el link. La UI mantiene el enlace manual como contingencia permitida por AGENTS.md cuando Google no entrega Meet.
- [ ] Falta validar visualmente todas las vistas en desktop/móvil; los 115 E2E mezclan smoke y recorridos focales, pero no sustituyen una pasada completa de diseño e interacción por rol.

### Integraciones y decisiones técnicas pendientes

- **Gemini:** permanece apagado. El sanitizador actual no detecta nombres infantiles ni cubre toda PII; antes de habilitarlo faltan intenciones aprobadas, aviso de privacidad, control de coste y fallback.
- **WhatsApp:** existe webhook/consentimiento, pero falta comprobar token, número, firma, verificación y plantilla aprobada en sandbox. La purga acordada de solicitudes aprobadas incluye nombres, apellidos, email, DNI y teléfono; sigue pendiente preparar/aplicar migración y comprobar scheduler de retención en entorno aislado. No se ejecutó purga.
- **Gmail/Calendar/Meet:** el último registro del 04/12 anotó refresh OAuth HTTP 400. No se envió correo, ni se creó evento ni reunión. Renovar scopes/consentimiento y validar en sandbox antes de producción. Revisar además la idempotencia si Calendar crea evento pero no devuelve inmediatamente URL de conferencia.
- **ML fonológico:** el servicio Wav2Vec español está presente, pero no está validado con voz infantil representativa; mantener salida como transcripción tentativa y apoyo revisable, nunca diagnóstico automático.
- **Pronóstico tabular:** sigue apagado hasta contar con desenlaces reales, cohorte independiente/calibración y aprobación profesional. No generar datos sintéticos para encenderlo.
- **PostgreSQL de producción:** continúan pendientes endpoint TLS y CA/certificado compatibles. Aunque el usuario habilitó escrituras, no se mutó producción ni se ejecutaron tests que conecten a ella.

### Próximas fases

1. Matriz 08 reconcilia los 83 patrones con 64 vistas únicas; continúa la revisión visual manual por vista y los flujos funcionales que siguen pendientes.
2. Validar Google y WhatsApp en cuentas sandbox, sin crear eventos o enviar mensajes a familias reales.
3. Aplicar la política Gemini ya acordada (preguntas generales, aviso y bloqueo sensible); confirmar clave/modelo/cuota en sandbox. Reunir datos clínicos aprobados antes de entrenar/activar el pronóstico.
4. Resolver TLS con el proveedor y preparar una migración de retención controlada en un entorno aislado antes de desplegarla.

## Actualización de route smoke · 05/12/2026

- [x] Se agregaron pruebas headed, con API sintética y bloqueo de hosts externos, para 53 rutas: 15 públicas/auth, 16 PADRE/Mundo ASHA, 9 TERAPEUTA, 3 SOPORTE_TECNICO y 10 ADMIN.
- [x] Ejecución final Chromium headed: **53/53 pasaron**. La primera ejecución encontró mocks incompletos en `/terapeuta/mensajes` y `/terapeuta/datos-actividad`; se corrigieron los fixtures para respetar los contratos de respuesta y la repetición focal pasó 12/12 antes de repetir el grupo completo.
- [x] Suite completa Chromium headed: **85/89 pasaron**. Las cuatro fallas están en specs anteriores y corresponden a fixtures/expectativas listados en la sección de seguimiento; no se etiquetan automáticamente como defectos de producto.
- [x] `npx playwright test --list` descubre **89 pruebas en 16 archivos**. `e2e_full_flow.test.ts` sigue fuera de Playwright por la regla `*.spec.ts`; la base productiva y los proveedores no participaron.
- [x] Las 53 rutas son una comprobación de render/carga sin errores visibles, no una auditoría interactiva ni de diseño responsive. La matriz 08 reconcilia 83 patrones a 64 vistas únicas; cada vista sigue Pendiente de revisión visual manual.
- [x] El conjunto anterior de cuatro specs pendientes (reactivación ADMIN, reprogramación, expediente clínico y modal de reporte) figura en la suite headed actual 115/115; esos tests sintéticos pasan.
- [ ] Hacer la revisión visual integral de las 64 vistas por rol en móvil/escritorio; la cobertura de 115 E2E mezcla recorridos críticos y smoke, pero no sustituye esa inspección.
- [x] Ninguna prueba de esta actualización hizo escrituras a producción ni operaciones con Gmail, Calendar, Meet, WhatsApp, Gemini o ML.

## Incremento de auditoría por rol y correcciones · 05/12/2026

### Correcciones verificadas

- [x] ADMIN: la tabla de incidencias ya identifica Familia, Terapeuta, Administración y Soporte; un rol ausente/desconocido se muestra como no especificado. Se añadieron opciones de filtro para los cuatro roles.
- [x] ADMIN: el diálogo de detalle de incidencia etiqueta los cuatro roles correctamente y deja de atribuir por defecto a Terapeuta.
- [x] PADRE: el selector de hijo expone aria-expanded/aria-controls, cierra con Escape y devuelve el foco al disparador.
- [x] Mensajes: el diálogo de adjuntos devuelve foco, se cierra con Escape y confina Tab/Shift+Tab; el selector de emojis y el envío existente se conservaron.
- [x] ADMIN: el DTO de sesión ya omite meet_url; conserva los campos de cita usados para consultar reportes y no cambia la visibilidad del enlace para PADRE/TERAPEUTA.
- [x] Validación focal frontend: Vitest de Admin, navegación familiar, mensajería y terapeuta: 38/38; typecheck frontend: pasó; build backend: pasó.
- [x] Playwright Chromium headed para agenda móvil del terapeuta a 360/375 px: 2/2; sin scroll horizontal, seis días tocables, detalle de cita y estado vacío.
- [x] Backend focal ADMIN/Meet: 2/2 con pool sintético; la lista y el detalle responden meet_url=null a ADMIN y conservan reporte_disponible.
- [x] QA sintética anterior se mantiene: 53/53 route-smokes headed; 85/89 pruebas E2E headed en la última corrida global. No hubo conexión a producción ni proveedores.

### Correcciones abiertas y revisión de evidencia

- [x] Corregir el fixture/matcher backend ADMIN/Meet para que respete el conteo y el DTO real reporte_disponible; verificación focal 2/2 y build backend exitosos.
- [ ] La prueba headed de foco del botón de marca familiar sigue sin llegar al botón tras diez tabs; se detuvo esa pieza al consumir tres rondas de Antigravity. La clase de foco existe, pero no se da por validada.
- [x] SOPORTE_TECNICO: consulta y seguimiento de solicitudes escaladas a Administración, con respuesta pública del Admin y del soporte sin cambiar estado; Playwright headed sintético 2/2.
- [~] SOPORTE_TECNICO: el cambio de estado registra actor y estado anterior/nuevo dentro de la transacción; build/typecheck pasan y 3 casos sintéticos de orden/rollback pasan. Un aserto de fuente falla por una expresión regular sensible a CRLF (`estado method must exist`); falta corregir/verificar ese test, sin marcar la auditoría como cerrada.
- [x] TERAPEUTA: Actividad en casa muestra tarjetas móviles con los datos esenciales; la tabla de escritorio conserva encabezados semánticos y el selector de pacientes incluye paginación completa.
- [x] TERAPEUTA: agenda semanal móvil permite seleccionar lunes–sábado y abrir las citas; actividad responsive pasa a 360/375 px sin overflow.
- [x] TERAPEUTA: error del plan diferencia ausencia real de plan, ofrece reintento accesible y mantiene el cierre con confirmación y área >=44 px.
- [x] PADRE: selector de hijo anuncia expansión, cierra con Escape y retorna el foco; Vitest focal pasó.
- [x] PADRE: Mundo ASHA explica que `/rr/` representa el sonido/grupo elegido por el terapeuta y ofrece ir a Configuración para agregar un hijo cuando no hay perfiles; Vitest focal pasó 21/21 junto a navegación y soporte.
- [ ] Reconciliar el inventario de 69 vistas con flujos funcionales, incluyendo error, carga, permisos, confirmación y estados vacíos; mantener 53/53 como smoke de render, no como cobertura de diseño.

### Retención y producción

- [x] Política de retención confirmada por el usuario: al vencer el plazo de solicitudes APROBADAS se borran nombres, apellidos y email; el borrado también cubre DNI y teléfono.
- [x] **Histórico reemplazado 05/12:** una versión previa usaba `COALESCE(revisado_en, creado_en)`; ya no es la regla activa. La implementación actual conserva terminales sin `revisado_en` y aplica la retención desde la fecha de revisión; ver estado vigente en la sección de auditoría y en el bloque de retención final.
- [~] No hubo escrituras en producción, migración ni purga. Se verificó solo una consulta de lectura sin TLS; la API sigue rechazándola hasta disponer de TLS/CA verificable o un túnel cifrado.

### Correcciones recientes de Antigravity revisadas por Codex

- [x] Actividad del terapeuta: tarjetas móviles, tabla de escritorio y selector paginado.
- [x] Agenda móvil: navegación de seis días operativos y áreas táctiles >=44 px.
- [x] Estado de tratamiento: reintento de error y botón de cierre accesible.
- [x] Diálogo de adjuntos: foco inicial, confinamiento Tab/Shift+Tab, Escape y retorno al disparador.

## Actualización de validación y flujos · 05/12/2026

- [x] Login móvil: formulario y CTA quedan primero; Playwright headed en 390×844 y 360 px pasó 2/2; no muestra aviso de modo de solo lectura.
- [x] Ashi anónimo: muestra CTA a `/login`, oculta compositor/sugerencias y no llama a la API autenticada; Vitest 7/7 y typecheck frontend pasan.
- [x] Escalamientos SOPORTE_TECNICO ↔ ADMIN: consulta, detalle y respuestas públicas con APIs sintéticas pasan Playwright headed 2/2; los POST solo contienen `{contenido}` y el flujo no cambia estado.
- [x] Mundo ASHA para familia: explicación accesible del sonido objetivo y CTA para registrar un hijo; Vitest de navegación, mundo y escalamiento 21/21.
- [x] Pruebas seguras de integraciones Google: Gmail en modo simulado, Calendar de payload puro y Meet apagado pasaron 11/11 con banderas de proveedor deshabilitadas y archivo de entorno ausente; no hubo llamadas externas, correos ni eventos.
- [x] Catálogo Playwright actual: `--list` descubre 96 pruebas; la última corrida global headed terminó **91/96**. Los dos E2E de escalamiento y los dos de login móvil pasan dentro de esa corrida.
- [~] Cinco pruebas E2E siguen fallando por expectativas/fixtures que no alcanzan su condición: `admin-patient-reactivation` espera `Activo` y la UI muestra `activo`; `booking-dialog-focus` no llega a `Reprogramar`; `parent-agenda-ux` no consigue enfocar el botón de marca; `therapist-clinical-privacy` no carga el paciente del fixture; `therapist-report-modals` no renderiza `Nuevo reporte`. No se clasifican automáticamente como fallos del producto.
- [~] Auditoría de estado de incidencias: la lógica transaccional y el actor se revisaron y el build backend pasa; el test de aserción estática aún falla porque la regex no tolera saltos CRLF. No se hizo ningún cambio de estado en datos remotos.
- [x] Etiqueta de ADMIN en sesión corregida a “Actualizar datos”; mantiene “Actualizar estado” para TERAPEUTA. Vitest focal combinado con PADRE: 6/6 y typecheck frontend pasan.
- [x] Mundo ASHA ya bloquea jugar con datos cacheados si falla la recarga; muestra “Asignación sin confirmar” y reintento. Vitest incluido en 6/6.
- [x] PostgreSQL: `DB_SSL_ENABLED=true` ahora es obligatorio en producción y siempre que `DB_HOST` sea remoto; loopback de desarrollo conserva TLS opcional. Backend build pasa y 5 pruebas aisladas de configuración TLS pasan.
- [x] **Histórico reemplazado 05/12:** la purga anterior borraba estados terminales legacy usando `creado_en` cuando faltaba `revisado_en`; la política vigente deja esas filas intactas hasta reparación manual y no expira PENDIENTE/PROCESANDO antes de la revisión.
- [~] Auditoría ADMIN clínica confirmó que no hay bypass a captura de audio o edición/firma de reportes/planes; queda una prueba de accesibilidad visual por pasada completa de vistas.
- [~] Auditoría PADRE detectó dos P3 para backlog: `ChildProvider` hace una consulta de hijos sin consumidores `useChild` y coexiste con otra fuente de selección; `FamilyWorlds` ya bloquea el CTA obsoleto cuando falla el refetch.
- [~] WhatsApp todavía no usa una cola durable: el webhook responde antes del procesamiento; una caída posterior puede perder eventos. Requiere diseño de cola/inbox y validación antes de activar Meta.
- [~] Gmail/OAuth, Calendar y Meet siguen pendientes de renovación/validación sandbox. Gmail simulado, payload de Calendar y Meet apagado pasan 11/11 sin llamadas externas. El resultado anterior de refresh HTTP 400 es evidencia del 04/12, no una comprobación nueva de esta actualización.
- [~] Gemini sigue apagado. Ashi público ya deriva a login y no llama la ruta autenticada; faltan detección de nombres/relatos clínicos, decisión de privacidad/costo, límite distribuido y contexto multi-turno seguro.
- [~] La auditoría pública/familiar no encontró bypass de rol. Queda consolidar `ChildProvider`/selección familiar y completar la pasada visual interactiva de las 69 vistas.
- [~] La revisión visual e interactiva de las 69 vistas todavía no está completa; los smoke de 53 rutas, los flujos focales y las pruebas móviles no sustituyen esa pasada.
- [x] En esta actualización no se consultaron secretos, no se llamó a Gemini/Meta ni a proveedores externos, y no hubo escrituras ni migraciones en PostgreSQL productivo.

## Cierre documental y triage · 05/12/2026

- **[Verificado] Limpieza de `ChildProvider`:** `AppProviders.tsx` dejó de montar `ChildProvider` y `ChildContext.tsx` se eliminó tras confirmar cero referencias en frontend y tests. Motivo: la carga `getHijos` era global/duplicada y no tenía consumidores. `typecheck` frontend pasó; no se ejecutaron otras pruebas después de este cambio.
- **[Verificado] Auditoría de rutas:** el inventario suma **69 vistas directas** y **14 redirects/aliases**. **56 vistas** cuentan con checks de render y **13** tienen flujo E2E o accesibilidad (sin implicar cobertura funcional completa). Los 14 aliases ya tienen pruebas de destino y query; Playwright headed pasó 15/15.
- **[Verificado / Probable / Pendiente] Triage de 5 fallas previas de Playwright (91/96):**
  - *Reactivación ADMIN (`admin-patient-reactivation`):* **[Verificado]** aserción sensible a mayúsculas (`Activo` vs `activo` mostrado en UI).
  - *Reprogramación (`booking-dialog-focus`):* **[Verificado]** el fixture responde un array para un endpoint de detalle que requiere objeto.
  - *Foco familiar (`parent-agenda-ux`):* **[Probable]** la corrida headed focal quedó 0/1, pero un probe headed reprodujo que en 360 px el primer `Tab` enfoca la marca y en el siguiente viewport el spec continúa desde el control posterior tras `blur`, lo que apunta al harness/reset de estado entre viewports.
  - *Terapeuta (`therapist-clinical-privacy` y `therapist-report-modals`):* **[Pendiente]** siguen sin causa concluyente; requiere observar request/response y DOM en ejecución.
- **[Verificado] `support-status-audit`:** la aserción de código fuente falla por una expresión regular que espera coma + `LF` e incompatible con `CRLF`. Según auditoría estática de Codex, el método existe y el flujo de actor/estado/auditoría es transaccional.
- **[Pendiente] Alcance no terminado:** revisión visual interactiva de las 69 vistas; los 14 aliases ya cuentan con E2E de destino/query (15/15). Proveedores reales (Gmail/Calendar/Meet, WhatsApp, Gemini, TLS PostgreSQL) siguen pendientes; la última suite headed completa es 115/115 con APIs sintéticas.

## Seguimiento de verificación y aislamiento · 05/12/2026

- **[Verificado] Limpieza `ChildProvider` y smoke PADRE/Mundo ASHA:** limpieza de `ChildProvider` revisada; `typecheck` frontend, `build` frontend y smoke headed PADRE/Mundo ASHA **16/16** pasaron.
- **[Verificado] Redirects de aliases:** se añadieron pruebas de redirect para los **14 aliases** más preservación de query; Playwright Chromium headed pasó **15/15**.
- **[Verificado / Bloqueado] Auditoría de repositorio de notas y `test:soporte`:**
  - **[Verificado]** El SQL ya usa `usuario_roles` + `roles`, `build` backend pasó y el probe PGlite directo de **6 aserciones** pasó (etiquetas soporte/Admin, ocultar nota interna, sin `id_autor`).
  - **[Bloqueado]** `npm run test:soporte` aún reporta un escenario de Admin `403` porque el test intentó respuesta directa a una incidencia familiar; el servicio permite respuesta Admin solo a incidencias escaladas por `SOPORTE_TECNICO`. La pieza llegó a 3 rondas AGY; se detiene y queda bloqueada pendiente de corrección del test/flujo.
- **[Verificado] Frontend tests:** la suite completa actual da **693/693**; seis archivos focales posteriores dan **118/118**; `typecheck` y `check:frontend` pasan.
- **[Verificado] Backend suite amplia bajo aislamiento seguro:** **179 passed, 15 failed, 36 cancelled, 4 skipped**. Se forzó `DB_HOST=127.0.0.1:1` y archivo env inexistente para evitar producción; las pruebas con DB fallan/cancelan por `ECONNREFUSED` y no validan esos flujos. **Advertencia:** algunos tests DB ignoran `ASHAKIDS_RUN_DB_E2E=0` y bajo cualquier PostgreSQL local activo podrían migrar/escribir en `*_test`, por lo que no deben reejecutarse sin un entorno desechable separado.
- **[Probable] Foco en secuencia multiviewport:** el spec headed focal falla **0/1** en la secuencia multiviewport (sigue sin resolverse), pero un probe indica que el primer `Tab` en página fresca enfoca la marca a 360 px; los siguientes viewports conservan el índice de navegación tras `blur`, lo que apunta a un problema del harness y no a un defecto probado del producto.
- **[Verificado / Pendiente] E2E global previa (91/96):** **[Verificado]** reactivación Admin falla por mayúsculas en la aserción y `booking-dialog` por fixture array vs object; **[Pendiente]** `clinical-privacy` y `report-modals` quedan sin causa dinámica concluyente.
- **[Pendiente] Alcance pendiente:** pasada visual interactiva de las **69 vistas** (el smoke de render no equivale a revisión visual) y activación/verificación de proveedores reales (requiere credenciales, sandbox y CA). No se hicieron cambios ni llamadas a producción.

## Verificación de configuración e integraciones · 05/12/2026

- **[Verificado · solo flags/presencia] Google (Gmail / Calendar / Meet):** `GMAIL_ENABLED=true` con credenciales presentes, `GOOGLE_CALENDAR_ENABLED=false` y `MEET_ENABLED=true`. El refresh OAuth de Google devolvió **HTTP 400 (`invalid_grant`)**. **Límites:** no se consultaron buzones, no se enviaron correos ni se crearon eventos o reuniones; la presencia de variables no implica integración funcional. Gmail y Meet requieren reautorización OAuth y prueba en sandbox; Calendar requiere activación deliberada después de validar OAuth.
- **[Verificado · apagado] WhatsApp (Meta Cloud API):** `WHATSAPP_ENABLED=false` y faltan token, phone number ID, app secret, verify token y template. **Límites:** no se realizó ninguna llamada a Meta.
- **[Verificado · apagado] Chatbot IA (Gemini):** `CHATBOT_AI_ENABLED=false` y falta `GEMINI_API_KEY`. **Límites:** no hubo llamadas a Gemini. Debe mantenerse apagado hasta contar con aprobación de privacidad y contexto seguro.
- **[Verificado · local/apagado] Servicio ML:** `ML_SERVICE_ENABLED=false` en backend. El endpoint `/health` del servicio local en `127.0.0.1:8001` respondió en línea con el modelo ASR listo y el predictor terapéutico no listo. **Límites:** no se enviaron audios ni datos clínicos; Wav2Vec sigue siendo transcripción tentativa y el predictor requiere un artefacto con manifiesto aprobado.
- **[Verificado · sin TLS] Base de datos:** `DB_SSL_ENABLED=false` y falta `DB_SSL_CA_PEM` en configuración. **Límites:** no conectar ni escribir a producción hasta obtener CA y endpoint TLS compatibles.
- **[Pendiente] Próximos requisitos:** reautorización OAuth de Google y validación en sandbox; credenciales, plantilla aprobada y webhook público HTTPS para Meta; clave Gemini y aprobación de política de privacidad; activar ML solo con validación clínica manteniendo el predictor apagado; y CA TLS segura para base de datos.

## Actualización E2E headed global y reproducción focal · 05/12/2026

- **E2E headed global:** **106/111 passed** y **5 fallos**.
- **Reproducción focal con mocks locales (runner correcto de frontend):**
  - Servidor local en `127.0.0.1:5174` (**HTTP 200**), ejecutado con mocks locales, sin llamadas ni escrituras remotas.
  - `therapist-clinical-privacy`: no encuentra `Mateo` antes de abrir el expediente.
  - `therapist-report-modals`: queda en `PageBoundary` con `Nuevo reporte` deshabilitado.
  - **Causa raíz:** pendiente de inspección de consola y requests para ambos fallos.
- **Artefactos generados:**
  - `frontend/test-results/therapist-clinical-privacy-ea9a2-d-announces-accordion-state-chromium`
  - `frontend/test-results/therapist-report-modals-Te-e5320-s-on-close-for-both-dialogs-chromium`



## Seguimiento E2E global, fixes y capacidad de Antigravity · 05/12/2026

- **[Verificado · Playwright headed] Suite global:** **108/111 passed**. Los tres fallos restantes al terminar esa corrida son reactivación de paciente (la API se llama y el modal cierra, pero la UI muestra `activo` y el test espera `Activo`), reprogramación (falta el botón) y foco al recorrer cuatro viewports en una misma página.
- **[Corregido por Antigravity · verificado] Privacidad clínica:** el mock amplio `**/api/**` interceptaba también `/src/core/api/client.ts`; ahora usa `**/api/v1/**`. El E2E headed de filtro por paciente y acordeón pasa.
- **[Corregido por Antigravity · verificado] Modales de reporte:** el fixture entrega `nivel_ayuda` como texto, conforme al contrato usado por el editor. El E2E headed de foco inicial, trampa de teclado y restauración pasa.
- **[Pendiente · fixture] Reprogramación:** separar lista y detalle no bastó; la prueba focal sigue sin ver `Reprogramar`. La captura muestra error de conexión al cargar el detalle. El patrón `**/api/v1/citas*` no alcanza el segmento `/citas/777`; el nuevo matcher debe incluir el endpoint exacto o abarcar subrutas. No se cambió lógica de agenda.
- **[Pendiente · presentación] Admin pacientes:** cambiar la etiqueta visible `activo/inactivo` a `Activo/Inactivo`, conservando colores y lógica; la aserción actual documenta la capitalización esperada.
- **[Pendiente · harness] Foco responsive:** ejecutar cada viewport desde un documento fresco; `blur()` no reinicia el orden de navegación secuencial por Tab. El botón de marca está primero en DOM y el probe de página fresca a 360 px sí lo enfoca.
- **[Bloqueo] Antigravity:** las tareas de etiqueta Admin, harness responsive y la corrección del matcher de reprogramación recibieron `RESOURCE_EXHAUSTED / Individual quota reached`; el reinicio reportado por el proveedor es en aproximadamente 68 horas. No se abrieron conversaciones nuevas para eludir el límite.
- **[Verificado · seguridad]** Todas las verificaciones Playwright de este seguimiento usaron `127.0.0.1:5174` y APIs interceptadas con datos sintéticos; no hubo escrituras remotas ni acceso a producción.
- **Próxima decisión:** esperar a que Antigravity recupere cuota o autorizar que Codex aplique únicamente estos tres cambios locales pendientes; el resto del plan sigue con el alcance visual integral y las integraciones externas bloqueadas por credenciales/TLS señaladas arriba.
## Recorrido visual local y disponibilidad de API · 05/12/2026

- **[Verificado · Playwright CLI headed] Portada pública:** el contenido estático renderiza; Mundo ASHA y el directorio de terapeutas muestran errores recuperables HTTP 500. Consola registra además `GET /api/v1/auth/me` con 500.
- **[Verificado] Causa de entorno:** Vite usa proxy hacia `127.0.0.1:8000`; no hay listener en ese puerto. `frontend/.env.local` fija destino loopback. El navegador no se conectó a producción; se cerró tras registrar los errores. La página no tiene datos reales de terapeutas o mundos en esta pasada.
- **[Pendiente de entorno]** Levantar API contra una base local desechable o un staging con TLS válido. No iniciar pruebas de escritura contra producción mientras falte CA/certificado confiable.
- **[Skills disponibles y consultadas]** `ui-ux-pro-max`, `accessibility`, `design-taste-frontend`, `playwright`, `qa-web-e2e-general` y `mle-workflow` ya están instaladas. Criterios aplicables: contraste de texto AA, foco visible, áreas táctiles de 44 px y separación, movimiento reducido, diseños a 375/768/1024/1440 px. La recomendación genérica de paleta rosa no sustituye la identidad violeta de AshaKids; RSC no aplica a esta SPA React 18.
- **[Alcance]** El inventario tiene 69 vistas directas; 56 cuentan solo con smoke de render, no con revisión visual/funcional completa. Las 14 redirecciones ya tienen prueba. El recorrido visual exhaustivo por las 69 vistas sigue pendiente.
- **Actualización de estado:** los cortes históricos de 91/96 y 106/111 no son el estado vigente; la última corrida global completa es **108/111**. La sección anterior identifica los tres fallos actuales y los fixes confirmados.
## Cierre de verificación global · 05/12/2026

- **[Verificado · Playwright headed] E2E global:** **111/111 passed** en Chromium; la suite incluyó privacidad clínica, reportes, agenda Admin/PADRE, mensajes, reglas Meet, accesibilidad, rutas y soporte. Los casos usan fixtures y APIs interceptadas.
- **[Verificado · focal]** Los cinco specs afectados pasan **7/7**; el typecheck de frontend pasó.
- **[Corregido y verificado]** Etiquetas Admin de pacientes ahora son Activo/Inactivo; detalle de cita separa list array y objeto `/citas/777`; foco responsive recarga el documento para cada viewport; los mocks de privacidad/reportes ya no bloquean módulos Vite y respetan el contrato de texto.
- **[Límite de integración real]** E2E no prueba backend remoto. Vite `5174` apunta por proxy a loopback `127.0.0.1:8000`, puerto sin listener. La portada pública mostró 500 en `auth/me`, catálogo de juegos y terapeutas. No hubo conexión a producción ni escrituras remotas.
- **[Aún pendiente]** Levantar API con DB local desechable/staging TLS confiable; revisión visual y funcional completa de 69 vistas (56 tenían solo render smoke); validar proveedores externos con credenciales/sandbox. Las restricciones exactas siguen en las secciones de integraciones.
- **[Orquestación]** Antigravity agotó cuota `RESOURCE_EXHAUSTED`; tres cambios locales independientes se cerraron con subagentes Codex y revisión del agente principal. Sin commits ni push.
- **Vigencia:** este cierre **111/111** reemplaza los cortes históricos 91/96, 106/111 y 108/111 registrados arriba.

## Tablero ejecutivo · 05/12/2026

- [x] **E1 · Corregir UX reportada:** detalle de usuario sin doble modal, presentación de planes, gate de Meet, sesión y aviso familiar, editor de mensajes y focos responsive; cambios revisados por Codex.
- [x] **E2 · Cerrar fallos de la batería web:** Playwright headed Chromium actual: 115/115; suite de componentes: 693/693; typecheck frontend pasó.
- [x] **R1 · Acordar y codificar retención:** solicitudes APROBADAS vencidas borran nombres, apellidos, email, DNI y teléfono. API/UI toleran `NULL` y muestran “Datos depurados por retención”.
- [ ] **R2 · Validar retención con PostgreSQL aislado:** ejecutar migración y prueba de purga/scheduler sin apuntar a producción.
- [ ] **V1 · Completar revisión visual/funcional de las 64 vistas concretas:** la matriz por vista está creada; falta capturar y revisar escritorio/móvil y estados normal/vacío/error.
- [ ] **I1 · Habilitar integración real de API:** levantar backend en DB local desechable o staging; hoy `127.0.0.1:8000` no tiene listener.
- [ ] **I2 · Validar servicios externos en sandbox:** reautorizar Gmail, habilitar Calendar/Meet, configurar Meta WhatsApp y Gemini, y validar ML con artefacto aprobado y métricas clínicas.
- [ ] **F1 · Batería final por rol con backend conectado:** ejecutar flujos de ADMIN (solo consulta clínica), TERAPEUTA y PADRE; sin datos de producción hasta habilitar TLS confiable.

**Bloqueos y coordinación:** la conexión de diagnóstico posterior solo se hizo con `BEGIN READ ONLY`/`SELECT`/`ROLLBACK` sin TLS; no hubo escrituras. La API rechaza DB remota sin TLS. Antigravity reporta 0% de cuota de Gemini hasta 2026-12-08 06:51 UTC; `agy-worker` no está instalado. No se eludió el límite. Se usaron subagentes Codex para auditorías y una prueba aislada. No hubo commits ni push.

## Hallazgos de auditoría por rol e integración · 05/12/2026

Auditoría estática de código; no representa validación visual ni una llamada a proveedores.

- [x] **P1 · Proteger política clínica ADMIN:** confirmado corregido en el checkout: `GET /api/v1/sesiones` y el detalle operativo solo admiten TERAPEUTA/PADRE; ADMIN tiene índice mínimo y reportes firmados. Se añadió la comprobación explícita 403 sin pool en `admin-clinical-readonly.test.ts`; build y prueba focal pasan 6/6. Resta ejecutar integración contra un backend de prueba aislado.
- [x] **P1 · Durabilidad del webhook WhatsApp:** confirmado resuelto en esta rama: el ACK espera la persistencia del inbox, los pendientes no caducan por la ventana de respuesta, el lote conserva orden con secuencia DB y la purga protege conversaciones con inbox PENDIENTE/PROCESANDO/REINTENTO. Inbox/outbox habilitan RLS con política y DML para `ashakids_runtime`; también se concede acceso a la secuencia identity. La respuesta vence a las 24 h y la salida es at-least-once; falta validar la migración y el worker en PostgreSQL aislado; Meta live no se verificó.
- [~] **P1 · Retención WhatsApp:** política aplicada: a 30 días desde `revisado_en`, APROBADAS se anonimizan y RECHAZADAS se eliminan; PENDIENTE/PROCESANDO se conservan hasta revisión. Los estados terminales legacy sin fecha quedan intactos. Purga ahora atómica (`BEGIN/COMMIT`, rollback ante error); build y pruebas sintéticas de transacción 2/2 pasan. Falta el fixture de efectos SQL contra PostgreSQL aislado; no se ejecutó purga productiva.
- [~] **P1 · Separar Calendar/Meet de Gmail:** Meet ahora exige `GOOGLE_CALENDAR_ENABLED`; build y prueba sintética focal pasan 4/4. OAuth/token y alcance de scopes siguen acoplados a Gmail, y no se validó con Google real. Próximo paso: separar credenciales/scopes y probar en sandbox.
- [~] **P1 · Gemini y ML con controles:** el usuario aprobó preguntas generales con aviso y bloqueo de datos sensibles. El backend responde localmente y no llama a Gemini cuando detecta identificadores o expresiones clínicas; UI muestra el aviso. Pruebas simuladas de Gemini/política 14/14 y panel 7/7; la detección usa regex y no garantiza identificar todo nombre implícito. Falta confirmar configuración activa, modelo/cuota y probar en sandbox sin datos clínicos. El predictor sigue cerrado sin manifiesto aprobado; ASR sigue siendo transcripción orientativa.
- [ ] **P1 · Separar readiness de migraciones y retención:** confirmado pendiente: `/health/ready` solo ejecuta `SELECT 1`; `DEVELOPMENT_SKIP_BOOTSTRAP` omite migraciones y un error DDL `42501` permite escuchar sin verificar el esquema. Readiness debe comprobar versión/esquema y estado de schedulers.
- [x] **P2 · Bandeja familiar:** la bandeja presenta error y reintento en vez de convertir un fallo del API en lista vacía; corroborado por cambios vigentes y suite de componentes completa (693/693).
- [x] **P2 · Modal de cancelar cita:** detalle y confirmación usan una sola superficie; cubierto por E2E focal y suite headed global 115/115.
- [x] **P2 · Foco del diálogo 2FA:** usa `Modal` compartido con Escape, confinamiento y restauración de foco; suite de componentes 693/693.
- [x] **P2 · Reporte móvil:** metadatos se apilan y los textos no se truncan en móvil; cubierto en verificaciones previas y suite actual.
- [~] **P2 · Google:** los timeouts de 8 s están aplicados; siguen abiertos la reconciliación de Meet tras timeout y el saneamiento de cuerpos de error crudos que Calendar/Meet registran y Gmail devuelve.
- [ ] **P2 · Scheduler/purga WhatsApp:** el scheduler arranca una purga inmediata, registra y traga errores, y no publica última ejecución satisfactoria; `purgeStaleData` hace consultas independientes, sin transacción común. Evidencia: `whatsapp.scheduler.ts:22-65`, `whatsapp.conversation.ts:183-234`.
- [ ] **P3 · Reducir carga de pacientes:** la vista descarga sesiones/citas completas y filtra en el cliente; ofrecer resúmenes paginados por paciente. Evidencia: `frontend/src/modules/terapeuta/presentation/TerapeutaPacientes/useTerapeutaPacientes.ts:28`.

**Secuencia actualizada:** la política de 30 días, el límite clínico ADMIN, los errores de bandeja, los modales, 2FA, reporte móvil y timeouts Google están implementados/verificados localmente. Mantener prioridad en inbox/outbox WhatsApp, readiness/esquema, separación OAuth y reconciliación Meet; después completar revisión visual de 69 vistas y validación live en sandboxes.

## Seguimiento de implementación y verificación · 05/12/2026

- [x] **ADMIN reportes solamente:** endpoint `GET /api/v1/sesiones/reportes/admin` con índice mínimo; los `GET /sesiones` y `GET /sesiones/:key` genéricos niegan ADMIN; el panel muestra únicamente reportes en modo lectura y descarga PDF. El dashboard ADMIN usa métricas de reportes. No se añadieron acciones de audio, edición ni firma.
- [x] **PADRE avisos:** si falla la bandeja se informa el error y se ofrece Reintentar; el estado vacío solo se muestra cuando la API responde sin elementos.
- [x] **TERAPEUTA agenda:** detalle y confirmación de cancelar cita comparten un solo modal.
- [x] **PADRE 2FA:** sustituido el diálogo manual por `Modal` compartido, con Escape, trampa de foco y restauración.
- [x] **TERAPEUTA reportes:** metadatos en una columna y texto sin truncar en móvil; escritorio mantiene columnas.
- [x] **Verificación tras los cambios:** frontend completo 693/693, `typecheck`, `check:frontend` (574 archivos), build backend, prueba focal ADMIN 6/6, `git diff --check` y Playwright headed global 115/115.
- [~] **Límite de E2E Admin:** el spec comprueba la pantalla y los endpoints mediante mocks; la prueba de autorización HTTP 403 aún no se ejecutó contra backend conectado.
- [~] **Retención:** 30 días desde revisión confirmado; APROBADAS se anonimizan y RECHAZADAS se eliminan. PENDIENTE/PROCESANDO se conservan hasta revisión. Código transaccional y pruebas sintéticas 2/2; efecto SQL y scheduler pendientes en PostgreSQL aislado.
- [ ] **Conexión real de la API:** frontend en `127.0.0.1:5174`; backend `127.0.0.1:8000` apagado. Un `SELECT` remoto de solo lectura sí conectó con SSL desactivado; el arranque del backend se bloquea por el guard TLS y no se hizo ninguna escritura. Véase la actualización PostgreSQL al final del plan.
- [ ] **Revisión visual restante:** 64 vistas concretas según matriz 08; falta el recorrido visual/funcional por rol.
- [ ] **Integraciones:** validar Gmail reautorizado, Calendar/Meet, webhook/cola WhatsApp, Gemini y predictor ML en sus sandboxes/entorno clínico aprobado; faltan credenciales, pruebas y artefactos descritos en el plan.

**Límite de verificación:** los 115 E2E usan APIs interceptadas y datos sintéticos; typecheck/build prueban compilación. Ninguno equivale a persistencia real ni a integración con proveedores.

## Cierre de ejecución y actualización del tablero · 05/12/2026

### Verificación de esta iteración

- [x] npm run test:components: 115 archivos y 677/677 pruebas aprobadas.
- [x] npm run test:routing: 24/24 rutas y guards aprobados.
- [x] npm run qa:e2e -- --headed: 111/111 en Chromium contra http://127.0.0.1:5174, con respuestas API sintéticas interceptadas.
- [x] Typecheck de frontend y backend, build de backend y check:frontend aprobados. El chequeo frontend revisó 548 archivos; el máximo fue 499 líneas.
- [x] Las pruebas aisladas de Gmail ambiguo y Meet pendiente pasaron con fetch y SQL simulados; no llamaron proveedores ni DB.
- [~] La batería de ML no pudo importar 4 módulos: al Python activo le faltan pydantic y soundfile. Se encontraron 10 casos; la suite terminó con 4 errores de importación. No instalé PyTorch ni dependencias pesadas.
- [x] Ningún test ni inspección de esta iteración escribió en la base productiva, ejecutó purga/migración ni llamó a Google, Meta o Gemini.

### Cambios revisados

- [x] Las fallas restantes de componentes eran expectativas de tests sobre copy y aria-label; se actualizaron las cuatro expectativas y las 677 pruebas pasaron sin cambiar el texto visible ni el comportamiento del producto.
- [x] La agenda se dividió en helpers y componente mobile; el editor de pacientes vuelve a mostrar planes del profesional con estados de carga, error, reintento y vacío.
- [x] Las llamadas Gmail/Calendar/Meet ahora tienen timeout de 8 s y no reintentan automáticamente resultados de entrega incierta.
- [x] Meet conserva el ID del evento si Google lo aceptó pero la conferencia sigue pendiente; no se crea de inmediato un evento de fallback duplicado. La familia sigue sin poder entrar hasta que exista una URL válida.
- [~] Falta un proceso de reconciliación para eventos de Meet pendientes/ambiguos y para correos de resultado incierto. No se hizo validación live de OAuth ni de scopes.

### Pendientes operativos y de producto

- [ ] Revisión visual exhaustiva: los E2E prueban flujos seleccionados; no sustituyen la pasada visual/interactiva. La matriz actual define 64 vistas únicas, de las cuales cada una sigue Pendiente en revisión manual.
- [x] Retención acordada: 30 días desde revisión/aprobación. Al vencer, solicitudes APROBADAS eliminan nombres, apellidos, email, DNI y teléfono. El usuario confirmó tanto el plazo como los campos el 05/12/2026.
- [~] Retención: falta probar efectos SQL y scheduler con DB aislada. No ejecutar purga productiva antes de esa validación. PENDIENTE/PROCESANDO se conservan hasta revisión; borrar/anonimizar una solicitud no elimina la cuenta creada.
- [ ] WhatsApp: no activar todavía. La ruta responde antes de persistir el evento y el envío saliente no tiene outbox durable; fallos posteriores pueden perder mensajes. También falta fail-fast de credenciales/teléfono y prueba Meta sandbox.
- [~] Gemini/Ashi: la política vigente limita al proveedor a plantillas fijas por intención, bloquea entradas sensibles detectables y responde texto libre localmente; la UI lo anuncia. No se verificó configuración activa, clave ni presupuesto. La salida del modelo aún se filtra con heurísticas; revisar cuota global y sandbox antes de habilitar producción.
- [ ] Gmail/Calendar/Meet live: el registro previo anotó refresh OAuth HTTP 400; renovar consentimiento/scopes y probar en sandbox.
- [ ] ML: Wav2Vec ofrece transcripción orientativa; la similitud actual es textual y no mide similitud espectral ni diagnostica. No existe artefacto aprobado para el predictor tabular. Faltan entorno Python reproducible, evaluación con cohorte aprobada y visto bueno clínico.
- [ ] PostgreSQL: la instancia no tiene conexión TLS/CA confiable a producción ni una DB local de prueba con credenciales válidas. El permiso de escritura de producción se mantiene sin usar; hace falta entorno aislado para migraciones, scheduler y E2E que persisten.

### Coordinación

Antigravity había respondido RESOURCE_EXHAUSTED en una iteración anterior. No se reintentó ni se eludió la cuota; tres piezas independientes se delegaron a subagentes Codex y Codex revisó los cambios y la batería. Sin commit ni push.

## Retención WhatsApp confirmada y bloqueo de API local · 05/12/2026

- [x] Confirmación del usuario: 30 días desde revisión/aprobación; para solicitudes APROBADAS, al vencer se eliminan nombres, apellidos, email, DNI y teléfono de la fila de solicitud. La cuenta creada permanece.
- [x] Se actualizó el aviso de privacidad de bienvenida para distinguir rechazo (eliminación de solicitud) y aprobación (anonimización de esa fila), informar que la cuenta no se elimina y explicar cuándo CANCELAR deja de estar disponible.
- [x] La prueba unitaria pura del flujo de bienvenida pasó 1/1 con el texto actualizado.
- [~] El archivo completo whatsapp.test.ts dio 20/23 en el intento sin PostgreSQL: las 3 pruebas POST al webhook recibieron 503 porque su rate limiter compartido falla cerrado cuando la DB no responde. No es validación de escritura ni proveedor; se necesita DB aislada para esos casos. Las pruebas de firma/GET/fetch simulado sí pasaron.
- [x] Config local: DEVELOPMENT_READ_ONLY=false y DEVELOPMENT_SKIP_BOOTSTRAP=true. El backend no inicia porque DB_SSL_ENABLED=false y el host configurado es remoto; la validación de configuración rechaza ese caso antes de levantar el servidor. En el puerto 8000 no hay listener; Vite 5174 sí está activo.
- [ ] Aún falta confirmar retención para filas PENDIENTE/PROCESANDO sin resolución. El borrador conversacional se limpia tras 24 h, pero la solicitud y sus datos pueden permanecer hasta una decisión manual.

## Verificación de WhatsApp tras cierre de política · 05/12/2026

- [x] Config fail-fast: si WHATSAPP_ENABLED=true, exige token de acceso, phone_number_id, app secret y verify token; apagado sigue arrancando sin credenciales y la plantilla de activación continúa opcional.
- [x] El webhook, cuando está habilitado, descarta mensajes sin phone_number_id o provenientes de otro número.
- [x] npm run build y typecheck backend pasan tras el guard.
- [x] whatsapp.test.ts: 26/26; incluye pruebas sintéticas de credenciales incompletas, extractor, firma, webhook con rate limiter simulado, y servicios con fetch simulado. ASHAKIDS_RUN_DB_E2E=0 excluyó las pruebas de PostgreSQL.
- [x] privacy-retention.test.ts, patrón puro de aviso y SQL: 2/2. database-tls-config.test.ts: 5/5.
- [ ] La migración, el scheduler y las escrituras de retención siguen sin probarse sobre PostgreSQL aislado; ninguna purga corrió.

## Incremento de privacidad clínica y navegación móvil · 05/12/2026

### Cambios implementados y revisados

- [x] **ADMIN clínico:** el índice administrativo incluye solo reportes FIRMADOS; los detalles operativos de sesión, captura fonológica, edición/firma, planes y Meet quedan fuera del rol. Los enlaces `/admin/sesion/*` redirigen al índice de reportes.
- [x] **ADMIN endpoints clínicos:** catálogos de diagnóstico preliminar y estado/catálogo del predictor quedaron limitados a TERAPEUTA; `/clinica/ml/health` sigue accesible para mostrar estado operativo sin datos de pacientes.
- [x] **Citas ADMIN:** el detalle de reserva conserva los datos informativos, pero no monta `SessionActions` ni consulta sesión, plan o Meet. Solo solicita el reporte si hay sesión y muestra contenido/PDF cuando está firmado; un 404 de borrador se presenta como reporte aún no disponible.
- [x] **Pacientes ADMIN:** el editor conserva los datos personales y dejó de consultar/asignar planes clínicos.
- [x] **Audio familiar:** el servidor reclama y vuelve a validar sesión/consentimiento antes de `getUserMedia`; si el permiso del navegador falla, libera únicamente un claim propio sin paquetes PCM para permitir reintento.
- [x] **Micrófono de terapeuta:** los widgets de voz se ocultan al finalizar sesión, incluso mientras el reporte borrador espera actualización.
- [x] **Navegación PADRE móvil:** “Más opciones” da acceso a Familia, Agenda, Mensajes, Terapeutas, Reportes, Configuración e Incidencias; conserva estado activo, Escape y objetivos táctiles de al menos 44 px.
- [x] **Mensajes:** búsqueda sin resultados presenta estado y acción Limpiar búsqueda con retorno del foco; el compositor conserva un único indicador visible de foco.
- [x] No se alteraron integraciones externas ni datos remotos; el trabajo conserva la rama y cambios preexistentes.

### Verificación focal de esta iteración

- [x] Frontend Vitest: **60/60** en navegación familiar, mensajería, cierre de sesión, captura familiar, citas ADMIN y edición de paciente ADMIN.
- [x] Test adicional del editor ADMIN de pacientes: **1/1**; conserva datos personales y no consulta tratamientos.
- [x] Backend aislado tras restringir los catálogos a TERAPEUTA: build aprobado y **19/19** pruebas de rol ADMIN, reportes firmados, ocultación de borradores, Meet y captura fonológica.
- [x] Frontend `typecheck` y `check:frontend` pasaron; el chequeo abarcó 574 archivos (máximo 499 líneas).
- [x] Playwright Chromium headed: 16/16 vistas PADRE/Mundo ASHA sin errores de ruta; 3/3 casos en detalle de reportes ADMIN/enlaces directos y navegación móvil.
- [x] `git diff --check` terminó sin errores de whitespace; Git mostró advertencias de conversión LF/CRLF.
- [x] Tests backend se ejecutaron con `ENVIRONMENT=test`, configuración aislada y `DB_HOST=127.0.0.1`; las rutas bloqueadas usan `pool.query` simulado. No se conectó a PostgreSQL ni se llamó a Google, Meta, Gemini o ML.

### Bloqueos y alcance que permanece

- [~] **Retención WhatsApp:** APROBADAS (nombres, apellidos, email, DNI y teléfono) se anonimizan 30 días desde revisión; RECHAZADAS se eliminan a los 30 días; PENDIENTE/PROCESANDO se conservan hasta revisión. El fixture de efectos SQL sigue pendiente en una DB aislada.
- [ ] **API local/DB:** el frontend continúa escuchando en `127.0.0.1:5174`; no hay listener backend en `8000`. El entorno disponible apunta a producción y la configuración requiere TLS/CA compatibles; no se inició el backend contra producción ni se escribieron datos.
- [ ] **Integraciones reales:** Gmail/Calendar/Meet requieren renovar OAuth/scopes y sandbox; WhatsApp requiere credenciales, plantilla aprobada y webhook público seguro; Gemini continúa apagado hasta aprobar privacidad/coste; Wav2Vec requiere reproducibilidad y evaluación con audio autorizado; el predictor tabular sigue apagado hasta tener cohorte y aprobación clínica.
- [ ] La pasada visual manual de las 64 vistas y la validación de purga/scheduler en PostgreSQL aislado siguen pendientes. La suite E2E global sí se repitió y pasó 115/115 con APIs interceptadas; esto no equivale a persistencia ni a proveedores live.

### Coordinación

Codex distribuyó tres piezas de código independientes entre subagentes Codex y revisó sus diffs. Antigravity había agotado su cuota (`RESOURCE_EXHAUSTED`) en una iteración anterior; no se abrieron conversaciones nuevas para evitar el límite. No se hizo commit ni push.

## Verificación TLS del destino de producción · 05/12/2026

- [x] La configuración de `backend/.env` sigue usando un host remoto expresado como IPv4, puerto 5432, `DB_SSL_ENABLED=false` y sin `DB_SSL_CA_PEM` configurada.
- [x] La CA incluida en `backend/certs/prod-ca-2021.crt` es un certificado PEM válido `Supabase Root 2021 CA`, vigente hasta 2031. La presencia de esta CA no prueba que el destino actual pertenezca a Supabase ni reemplaza un hostname verificable.
- [x] Dos intentos de conexión PostgreSQL de solo lectura con TLS (`SELECT 1`, una vez con la CA del repo y otra con raíces del sistema) recibieron “server does not support SSL connections”. No se envió contraseña por una conexión sin cifrado y no se mutó producción.
- [ ] Para conectar el backend de forma segura hace falta el hostname PostgreSQL TLS canónico del proveedor y verificar que acepte TLS con la CA correcta. No se bajó el requisito de TLS y no se inició el backend.

## Hallazgos de QA, integraciones y ML · 05/12/2026

### Evidencia Playwright headed

- [x] Abrí la landing local en `http://127.0.0.1:5174` con Playwright CLI headed. La UI visual carga y conserva los CTA; el navegador registró HTTP 500 en `/api/v1/auth/me`, `/api/v1/juegos/catalogo` y `/api/v1/terapeutas?limit=50`, coherente con que el backend local está apagado.
- [x] En las secciones de Mundo ASHA y terapeutas, `RemoteFeedback` expone al visitante el texto técnico `Error HTTP 500: Internal Server Error`; mantiene el botón Reintentar. Se delegó copy de error más claro a Codex; falta revisar diff y verificarlo en navegador.
- [ ] No se probó login ni módulos privados en la sesión live: no hay API local y no se usan datos de producción para un E2E transaccional.

### Riesgos de la suite de proveedores

- [x] El entorno backend actual tiene `GMAIL_ENABLED=true`, credenciales OAuth presentes y `MEET_ENABLED=true`. `backend/package.json` incluye `gmail.test.ts` y `meet.test.ts` en `npm test`.
- [x] `gmail.test.ts` llama envío real sin mock en los casos 2–5; `meet.test.ts` crea una reunión en el caso 2 antes de interceptar `fetch`. Con OAuth válido, esa suite puede enviar correos o insertar un evento real. **No ejecutar estos casos ni la suite completa hasta volverlos herméticos.** Se delegó el aislamiento de mocks a Codex, todavía sin verificar.
- [~] OAuth/token y scopes Gmail/Calendar siguen acoplados; `MeetService.isConfigured()` ahora exige además `GOOGLE_CALENDAR_ENABLED` (prueba focal 4/4). Separar scopes/credenciales y validar solo en sandbox.
- [ ] Validar Gmail/Calendar/Meet live solo en sandbox OAuth dedicado. Faltan reconciliación durable para eventos Meet `PENDING`/resultado incierto y tratamiento de valores de cabecera/HTML en correos.

### Retención y seguridad del flujo WhatsApp

- [x] La política confirmada y reflejada en código es 30 días desde revisión: rechazos se eliminan; aprobaciones anonimizan nombres, apellidos, email, DNI y teléfono; la cuenta permanece.
- [!] La configuración `WHATSAPP_RETENTION_DAYS=0` podía pasar y disparar una purga al arranque. Codex añadió validación `>=1` y prueba aislada; falta revisión final/ejecución focal. No corrió la purga ni se conectó a DB.
- [~] **Decisión tomada:** solicitudes `PENDIENTE` y `PROCESANDO` se conservan hasta revisión; hacen falta métricas/revisión operativa para que no queden atascadas indefinidamente. No las purgar automáticamente.

### Gemini/Ashi

- [~] No se confirmó la configuración activa de Gemini. La política actual solo manda prompts fijos de intenciones aprobadas; preguntas libres o ambiguas se responden localmente y no viajan al proveedor. El aviso UI y las pruebas mock cubren el contrato; las salidas del modelo usan un filtro heurístico. Faltan clave/proveedor sandbox, evaluación de respuestas y cuota global.

### ML y alineación con el PDF

- [x] El PDF (págs. 3–4) describe comparación acústica/espectral; el servicio disponible entrega transcripción tentativa y el indicador porcentual se calcula desde texto. Alinear el documento y la interfaz a la capacidad real y definir retención de la transcripción/nota clínica.
- [x] El predictor tabular sigue apagado: falta cohorte autorizada y artefacto aprobado. Antes de aprobar, añadir métricas por subgrupos, referencia simple, incertidumbre y visto bueno clínico; 300 filas no prueba validez clínica.
- [x] El PDF (pág. 5) indica frecuencia de 1–2 sesiones por semana; el código acepta 1–3. Confirmar la decisión de producto y alinear documentación/esquemas.
- [ ] Hacer reproducible el servicio Wav2Vec: fijar versiones/artefactos, determinar carga local frente a descarga y separar salud HTTP de disponibilidad del modelo.

### Gate de ejecución

- [x] Se evitó `npm --prefix backend test`: por el entorno Gmail/Meet puede crear efectos externos; cualquier batería DB debe usar una PostgreSQL local aislada con `ENVIRONMENT=test`, nombre `*_test`/`*_e2e` y consentimiento del gate `ASHAKIDS_RUN_DB_E2E=1`. Las verificaciones focales previas usaron mocks/config aislada.

## Verificación de cambios focales · 05/12/2026

- [x] El guard `WHATSAPP_RETENTION_DAYS >= 1` pasó `npm run build` de backend y el archivo aislado `database-tls-config.test.ts`: **8/8**. Sus procesos de prueba omiten `.env` y no importan/conectan el pool.
- [x] Tests de Gmail/Meet hermetizados con token, respuestas `fetch` y eventos sintéticos. Con entorno local de prueba, DB ficticia y flags de Google apagados: **9/9**; no se llamó a Google, Calendar, PostgreSQL ni Meta.
- [x] `RemoteFeedback` oculta el HTTP 5xx técnico y conserva Reintentar. Prueba focal: **3/3**; typecheck frontend y `check:frontend` pasan (574 archivos, máximo 499 líneas).
- [x] Playwright CLI headed: login sin el aviso de solo lectura; landing con mensaje comprensible y reintento ante API caída. No se inició backend y no se probó autenticación ni persistencia real.
- [ ] Suite backend completa sigue bloqueada: además de Gmail/Meet, sus pruebas con PostgreSQL requieren DB local aislada; no se apunta una batería de fixtures a producción.

## E2E visual multirol actualizado · 05/12/2026

- [x] `npm run qa:e2e -- --headed --workers=1`: **115/115** en Chromium, 2.2 min. Incluye dos flujos móviles nuevos del compositor de mensajes (PADRE y TERAPEUTA, 390×844), POST sintético correcto y cero overflow horizontal.
- [x] El Playwright config solo permite `E2E_BASE_URL` loopback. La suite intercepta APIs y usa datos sintéticos; no validó DB ni proveedores live.
- [x] Captura headed del fallback visual guardada en `output/playwright/landing-api-error-fallback-2026-12-05.png`.
- [ ] Sigue pendiente una pasada visual manual con backend funcional/TLS, especialmente datos reales permitidos, estados de carga y persistencia; el smoke por ruta no sustituye flujos transaccionales de DB.

## Estado de conexión PostgreSQL · 05/12/2026

- [x] Después de indicar que no tenía el hostname, el usuario compartió el destino PostgreSQL de producción y su configuración con SSL desactivado. No se copió ninguna contraseña ni URL completa a este documento.
- [x] Conexión de diagnóstico exitosa únicamente con una transacción `BEGIN READ ONLY`, consultas `SELECT` y `ROLLBACK`. El servidor reporta `ashakids`, puerto 5432 y `transaction_read_only=on`. No se ejecutó DML ni DDL.
- [x] El rol de conexión `postgres` es superusuario y también puede crear bases, roles y usar replicación. Es demasiado privilegiado para la identidad cotidiana de la aplicación.
- [x] `backend/.env` no está versionado y coincide con el patrón `*.env` de `.gitignore`.
- [x] No se creó una PostgreSQL aislada en esta ronda y no hay credenciales de prueba emitidas por este trabajo. Docker no pudo conectarse a su daemon; existe un proceso PostgreSQL local en 5432, pero no se inspeccionaron sus bases/roles ni se trató como entorno de prueba.
- [ ] El backend no inició: `npm run dev` rechaza la conexión remota cuando `DB_SSL_ENABLED=false`. El guard de TLS de `backend/src/core/config.ts` se mantuvo intacto; no se agregó excepción ni se dejó un proceso escuchando.
- [ ] Aunque `DEVELOPMENT_SKIP_BOOTSTRAP=true` evita migraciones, semillas y planificadores, `DEVELOPMENT_READ_ONLY=false` permitirá escrituras cuando el API logre iniciar. La autorización del usuario no elimina el bloqueo actual de TLS: no se debe sortear el guard ni enviar credenciales administrativas sin cifrado.
- [ ] Para levantarlo: habilitar TLS en PostgreSQL/EC2, proporcionar hostname DNS que valide el certificado/CA y configurar `DB_SSL_ENABLED=true` con su CA; cambiar la app a un rol dedicado de mínimos privilegios; rotar la contraseña compartida en el proveedor y actualizar los consumidores fuera del chat.

## Verificación local posterior · 05/12/2026

- [x] Frontend completo: **117/117 archivos, 693/693 pruebas** (`npm run test:components -- --maxWorkers=4`). Los seis archivos focales que habían fallado: **118/118**.
- [x] Frontend `typecheck`, `check:frontend` (574 archivos, máximo 499 líneas) y `git diff --check` pasan. Git solo mostró avisos LF/CRLF; `backend/.env` sigue ignorado/no versionado.
- [x] La verificación Playwright headed multirol vigente es **115/115** con APIs interceptadas y datos sintéticos; no prueba persistencia ni autenticación real contra la BD.
- [ ] Backend conectado a producción, pruebas transaccionales, migraciones, purga y proveedores live quedan pendientes hasta disponer de PostgreSQL con TLS y usuario dedicado. No ejecutar fixtures ni suites de integración contra producción.

## Hallazgo ML · readiness de voz

- [x] `/health` se conserva como liveness y `/health/ready` devuelve 503 si Wav2Vec no está cargado; cuando el modelo está disponible responde 200. El predictor clínico sigue siendo opcional.
- [x] Los healthchecks de Compose local y EC2 consultan readiness, y `scripts/deploy-ec2.sh` ya no oculta errores de precarga con `|| true`.
- [x] La batería ML pasó **39/39** con modelo/predicciones sintéticos; incluye modelo no listo → 503 y modelo listo/predictor ausente → 200. No se descargó ningún modelo ni se desplegó Docker; esa verificación de runtime sigue pendiente.

## Auditoría de integraciones y cobertura por rol · 05/12/2026

- [x] **WhatsApp entrante:** el webhook valida firma/Phone Number ID y confirma `200` solo después del COMMIT de inbox; el worker conserva PENDIENTE/PROCESANDO/REINTENTO hasta procesarlos, incluso después de 24 h, y ordena el lote mediante secuencia de recepción DB. La purga preserva el contexto de conversación mientras haya inbox PENDIENTE/PROCESANDO/REINTENTO. Inbox/outbox habilitan RLS y privilegios DML para `ashakids_runtime`, incluida la secuencia identity del inbox; hay inspección SQL sintética, pero falta validarlo en PostgreSQL aislado. La respuesta vence a las 24 h. No se probó Meta live; la salida es at-least-once y Meta no documenta una clave de idempotencia para este endpoint.
- [ ] **WhatsApp saliente:** el cliente Graph y plantillas están implementados. Para probarlo faltan credenciales vigentes de Meta, WABA/número confirmado, webhook HTTPS suscrito y plantillas aprobadas para mensajes fuera de ventana de 24 horas. Confirmar también que el `wa.me` hardcodeado sigue siendo el canal correcto.
- [~] **Retención WhatsApp:** cambio aplicado y fixture añadido (aprobadas se anonimizan; rechazadas se borran a 30 días desde revisión; PENDIENTE/PROCESANDO se mantienen hasta revisión; terminales sin fecha permanecen). La transacción tiene dos pruebas sin DB (2/2); ejecutar el fixture de efectos SQL solo en PostgreSQL aislado. No activar purga productiva antes de esa validación.
- [ ] **UI por rol:** el manifiesto declara 83 patrones de ruta (alias y dinámicas incluidos), no 83 vistas distintas. Render smoke y E2E sintético no equivalen a auditoría visual ni persistencia. La pasada manual de las 64 vistas concretas de la matriz sigue pendiente; priorizar mensajes/adjuntos, legibilidad móvil del plan, formularios ADMIN y estados/adjuntos de SOPORTE_TECNICO.
- [ ] **Cobertura accesible:** Axe revisa un dashboard por rol y algunos estados; no existe evidencia de Axe, teclado y layouts móvil/escritorio en cada vista. Completar matriz por pantalla con normal/vacío/error y acción primaria; luego repetir persistencia solo en una base aislada.
- [x] **Inspección visual local headed:** `/` renderiza la landing; consola registra HTTP 500 en `/api/v1/auth/me`, `/api/v1/juegos/catalogo` y `/api/v1/terapeutas?limit=50`. Durante la captura no había listener local en 8000, así que esos fallos prueban que el backend no estaba levantado, no que el diseño de esos módulos sea incorrecto. Evidencia: `output/playwright/landing-live-local-2026-12-05.png`.
- [~] **Aviso de sesión Meet:** requisito confirmado: notificar cuando TERAPEUTA pulsa “Iniciar sesión”, no al abrir el enlace externo. `SesionesService.iniciar` actualiza la sesión y persiste `SESION_INICIADA` dentro de la misma transacción; si falla la notificación, se hace rollback para permitir reintentar. Hay cobertura sintética de commit/rollback; falta PostgreSQL aislado. El aviso es in-app y se consulta periódicamente, no es push, correo ni WhatsApp.

## Revisión encabezada y auditorías por rol · 05/12/2026

### Inspección visual de las dos vistas públicas P0/P1

- [~] **PUB-02 · Login:** revisado con Playwright headed en 1440×900, 768×900, 390×844 y 360×800. No hay scroll horizontal, el banner «Entorno de solo lectura» no aparece y la etiqueta accesible del campo es `Contraseña`. A 360×800 el botón queda dentro del primer viewport. No se probó autenticación real; los recorridos de esta iteración usaron estado anónimo simulado.
- [~] **PUB-01 · Landing:** revisada en los mismos cuatro anchos, sin overflow horizontal. Capturas: `output/playwright/landing-{1440x900,768x900,390x844,360x800}-2026-12-05.png`. A 1440 px el dock flotante cubre el distintivo «03» del tercer paso. En móvil llega al borde visible de la ilustración, pero CSS reserva 72 px al final del contenido desplazable; falta comprobar el scroll antes de afirmar que oculta contenido. El gesto de arrastre no se aplica al dock de landing y puede cancelar la apertura. Los módulos de catálogo/terapeutas muestran error y reintento por backend apagado; no inferir que sus datos reales fallan.
- [~] **PUB-03 · Activación/restablecimiento:** `/crear-contrasena` y el alias `/reset-password` renderizan la misma vista sin token. Ahora el título pide solicitar un enlace y no instruye crear contraseña cuando faltan los campos. No hay overflow en los cuatro viewports registrados; falta probar un enlace válido y confirmar creación real.
- [~] **PUB-11 · Recuperación:** revisada en cuatro viewports, sin overflow. Campo vacío y estado genérico de éxito se probaron en Playwright CLI; la respuesta 200 fue simulada para un correo de prueba. No se contactó Gmail; falta comprobar contrato y entrega real.
- [~] **PUB-04/PUB-05 · Registro:** `/register` y `/register/padre` comunican que no existe auto-registro familiar y que la cuenta se solicita por WhatsApp. Revisadas en cuatro viewports, sin overflow. Capturas `output/playwright/register-{1440x900,768x900,390x844,360x800}-2026-12-05.png` y `output/playwright/register-padre-{1440x900,768x900,390x844,360x800}-2026-12-05.png`. Falta confirmar el número de atención y el handoff al WhatsApp correcto; no abrí el destino externo.
- [x] El campo de contraseña de login ahora enlaza la etiqueta visible `Contraseña` por `htmlFor/id`; E2E headed comprueba su nombre accesible y autocomplete. No se probó autenticación real.

### Hallazgos consolidados de las auditorías Codex read-only

- [ ] **P1 · Meet automático:** si Google Calendar acepta el evento sin devolver URL, se conserva el `eventId` y la cita queda sin Meet; no se encontró reconciliación posterior. Añadir consulta/backfill idempotente y estados visibles “generando”, “listo” y “falló”; solo ofrecer enlace manual como recuperación explicada. Validar únicamente con OAuth sandbox.
- [~] **P1 · Notificación `SESION_INICIADA`:** corregido: transición a `EN_CURSO` y evento familiar son atómicos; fallo de inserción revierte el inicio. La prueba sintética confirma rollback y estado reintentable. Falta validar este flujo sobre PostgreSQL aislado. La notificación es in-app y se consulta cada 30 s; no es push, correo ni WhatsApp.
- [x] **P2 · Validador Meet:** frontend y backend ahora exigen un código de sala Meet válido. Pruebas sintéticas cubren path vacío/malformado y respuesta Calendar sin URL de sala.
- [x] **P2 · Meet familiar:** si falta la URL, la vista distingue integración automática configurada/no configurada; con generación configurada permite actualizar el estado y ofrece el enlace manual solo como alternativa explicada. Tests focales y E2E cubren estos estados. Sigue pendiente el backfill idempotente P1.
- [ ] **P2 · Varias sesiones familiares:** el dashboard selecciona el primer aviso activo de sesión/muestra; presentar todos o un resumen con destino por hijo/cita.
- [x] **P2 · Adjunto de mensajería:** texto, archivo y clave de reintento se conservan por conversación al cambiar de hilo; Vitest cubre el cambio tras 503 y la repetición de la clave.
- [ ] **P2 · Foco y tabs:** diálogos de detalle ADMIN no comparten el manejo de foco/Escape/retorno del formulario; las tabs de SOPORTE no asocian `tabpanel` ni navegan con flechas. Usar patrones accesibles coherentes.
- [ ] **P2 · Confirmación ADMIN:** desactivar usuarios usa `window.confirm`; sustituir por diálogo propio para conservar diseño, advertencia y acceso por teclado.
- [x] **P2 · Dock del landing:** a partir de 1440 px se ocultan las etiquetas que ocupaban la columna del badge 03; landing abre por clic y no registra un gesto de drag que no aplica. Playwright headed verifica geometría/apertura a 1440×900. Sigue pendiente inspeccionar toda la página móvil.
- [ ] **P2 · Minimización:** el alta familiar puede guardar coordenadas con seis decimales dentro del campo dirección. Confirmar necesidad y reducir precisión o separar dirección escrita de geolocalización.
- [x] **Regresiones visuales reportadas:** las auditorías de código confirman que los modales de usuario ya evitan mostrarse duplicados y que el plan amplio abre un diálogo con scroll/foco. Los E2E sintéticos existentes cubren estos recorridos; falta pasada visual de todas las variantes/vistas.
- [x] **Compositor:** la regla de foco único está aplicada y los E2E verifican emoji, adjuntos, objetivo táctil a 390 px y conservación del archivo/clave de reintento al cambiar de conversación tras un 503. Sigue pendiente la evidencia visual por vista.

### Estado de ejecución y límites actuales

- [x] La API local no escucha en `127.0.0.1:8000`; la app Vite en `127.0.0.1:5174` pertenece a este checkout. PostgreSQL local en 5432 no se confirmó como base aislada de pruebas. No se inspeccionaron sus datos/roles ni se escribieron datos.
- [x] El checkout sigue sin usar producción para pruebas; TLS sigue bloqueando el arranque del backend remoto. No se saltó el guard ni se ejecutaron migraciones/purgas.
- [x] Antigravity estaba sin cuota para este corte (restablecimiento observado: `2026-12-08T06:51:39Z`); se implementaron piezas acotadas con subagentes Codex y el agente principal auditó alcance/diffs. No hubo commits ni pushes de subagentes.
- [ ] Retomar Antigravity cuando haya cuota para las piezas posteriores; revisar cada diff y no permitir commits/push desde agentes.

## Incremento de pulido y verificación final · 05/12/2026

### Cambios revisados en esta iteración

- [x] **Cuentas/auth:** `Contraseña` es nombre accesible del campo; no se modificó el flujo de autenticación.
- [x] **Meet:** URL de sala validada en frontend y backend; la UI no publica una URL malformada devuelta por Calendar.
- [x] **Mensajes:** borrador del adjunto y clave de reintento aislados por conversación para que cambiar de hilo no pierda el archivo tras un error de red.
- [x] **Ashi/Gemini:** el backend selecciona plantillas fijas del servidor por tema permitido; texto libre/ambiguo nunca llega a Gemini y se atiende con reglas locales. El aviso visible describe ese comportamiento. Gemini sigue apagado por defecto; el filtro de salida continúa siendo heurístico y no es una aprobación para habilitar el proveedor.
- [x] **WhatsApp:** inbox/outbox durables con RLS, políticas y grants DML para `ashakids_runtime` (incluida la secuencia identity); ACK después de persistir, no confirmar con `DEVELOPMENT_SKIP_BOOTSTRAP`, mantener purga horaria y no sondear la cola cuando la integración está apagada. El inbox no caduca por la ventana de 24 h; una secuencia DB conserva el orden del lote Meta y la purga no elimina ni reinicia contexto con inbox PENDIENTE/PROCESANDO/REINTENTO. Tras 8 fallos, el mensaje pasa a `FALLIDO`, libera el lease y no registra PII en logs; los datos quedan bajo la purga existente. Las marcas de actividad usan `GREATEST` para no retroceder ante webhooks tardíos. Solo la respuesta outbox expira en esa ventana. No se crean cuentas desde el bot: conserva solicitudes `PENDIENTE`. Falta verificación en PostgreSQL aislado y Meta live.
- [x] **Landing:** dock no tapa el badge 03 a 1440 px; landing abre por clic sin el arrastre inerte. El comportamiento profesional conserva arrastre.

### Verificación con APIs simuladas

- [x] Typecheck y build backend; typecheck, `check:frontend` (594 archivos) y build frontend: pasan.
- [x] E2E headed Chromium, un worker: **116/116**. Incluye el test del badge 03 y apertura de Ashi. El primer intento concurrente a 6 workers dio 114/116 por un gesto de drag del test nuevo y una pantalla que quedó cargando; ambos casos pasaron al corregir el gesto y repetir en un worker.
- [x] Routing frontend: **24/24**; componentes Vitest: **695/695**; tests focales de mensajes/Meet/plan: **38/38**.
- [x] Suite backend completa: **226/231 aprobadas, 0 fallidas y 5 omitidas** por requerir PostgreSQL aislado; se ejecutó con entorno local seguro y endpoint de prueba inválido. Meet, WhatsApp, Gemini y Gmail usaron dependencias simuladas. No se conectó a producción ni a proveedores.
- [x] En esta iteración: tests focales Meet/paneles **19/19** y Playwright headed Chromium **116/116**; el recorrido E2E volvió a pasar tras aclarar los estados de Meet.
- [x] `git diff --check` sin errores de whitespace; Git solo advierte conversión LF/CRLF.
- [x] GitHub: PR #178 ya está fusionado a `dev`; PR #180 de `feat/sroman` a `dev` está abierto. El incremento de Meet se publicó en `897871f`; el run más reciente que lo incluye pasó backend, frontend, ML y contenedor, con deploy-production omitido.

### Trabajo pendiente del objetivo integral

- [ ] Revisión visual/funcional manual de las **64 vistas**: matriz 08 conserva 6 parciales y 58 pendientes. Los 116 E2E son sintéticos; no sustituyen revisar todos los estados y viewports.
- [ ] Añadir pruebas con PostgreSQL aislado del worker para claim concurrente, lease/backoff, recuperación tras caída y envío outbox. Los tests sintéticos cubren orden, inbox tardío, máximo de 8 intentos y timestamps monótonos. La precisión de segundos de Meta ya no decide el orden del lote: se usa secuencia de recepción DB. La salida externa sigue siendo at-least-once y puede duplicarse ante timeout ambiguo.
- [ ] Probar migración, retención y notificación transaccional solo en PostgreSQL aislado; Docker no está disponible y el listener 5432 no se confirmó como test.
- [ ] Gmail/Calendar/Meet requieren OAuth renovado y sandbox; Gmail además necesita outbox durable y reintentos. WhatsApp necesita token/número/app secret/verify token, HTTPS público y plantillas aprobadas; Gemini requiere clave, sandbox y revisión/coste antes de habilitar; Wav2Vec requiere evaluación con audio autorizado; predictor sigue apagado sin cohorte y aprobación clínica.
- [ ] Backend local sigue bloqueado por falta de TLS/CA/hostname canónico para la base. No se usó la instancia de desarrollo contra producción.
- [ ] La credencial PostgreSQL compartida anteriormente quedó expuesta en el chat; el titular de la base debe rotarla y guardar el reemplazo en un gestor de secretos, no reenviarla por chat.

### Addendum de consistencia del corte · 05/12/2026

Este addendum prevalece sobre los conteos y pendientes de los cortes anteriores de este documento. En el corte actual: Playwright headed **116/116** y pruebas focales Meet/paneles **19/19**; frontend **695/695** componentes y **24/24** rutas, `check:frontend` **594 archivos**, typecheck/build frontend y backend aprobados; backend **226/231 aprobadas, 0 fallidas, 5 omitidas** por requerir PostgreSQL aislado. Se usaron APIs, proveedores y datos sintéticos; no se hicieron llamadas a servicios externos ni escrituras a bases de datos.

La matriz conserva **64 vistas**: **6 Parciales y 58 Pendientes** de revisión visual manual; los E2E no sustituyen esa inspección. La conexión PostgreSQL segura y aislada sigue pendiente por falta de endpoint TLS/CA/hostname canónico; no se usó la base de producción. Antigravity no estaba disponible por cuota en este corte; se emplearon subagentes Codex acotados y el agente principal revisó los cambios.

### Addendum posterior · 05/12/2026

- [x] **Cambios implementados y revisados:** reconciliación explícita de Meet sobre eventos existentes; límite ADMIN de solo reportes firmados; readiness de esquema de solo lectura; manejo de cuentas, ubicación aproximada revocable y diálogos con foco; avisos familiares para cada sesión activa y tabs accesibles de Soporte. Calendar ahora usa OAuth separado de Gmail y Compose recibe sus nombres de variables sin secretos.
- [x] **Verificación local:** `npm run typecheck`, `npm run build`, `npm --prefix frontend run check:frontend` (594 archivos, máximo 500 líneas), routing **24/24**, componentes **715/715**, E2E Playwright headed **116/116**, backend sintético enfocado **48/48**, ML **39/39** y `git diff --check` aprobados.
- [x] **Servidor:** HTTPS de `ashakids.life` respondió listo y conectado a la base; los accesos PADRE, TERAPEUTA, ADMIN y SOPORTE llegaron a sus paneles. No se hicieron cambios de datos ni lecturas clínicas. El PostgreSQL compartido no ofrece TLS, así que el backend local rechaza correctamente esa conexión; no se desactivó el control ni se enviaron secretos por el canal sin cifrar.
- [~] **Agentes:** Codex auditó los diffs y coordinó subagentes Codex. Antigravity sigue fuera de cuota hasta el restablecimiento previamente observado el 08/12/2026.
- [ ] **Pendiente antes de desplegar este checkout:** habilitar TLS y su certificado en el servidor PostgreSQL o proveer un endpoint/proxy TLS con hostname y CA canónicos. `docker-compose.ec2.yml` hoy fija `DB_SSL_ENABLED=false`, incompatible con la validación `ENVIRONMENT=production`; no desplegar hasta resolverlo.
- [ ] Se omitieron las pruebas backend de integración y E2E PostgreSQL porque no hay una base de prueba aislada confirmada. No se ejecutaron pruebas CRUD en producción. Calendar/Meet, Gmail, WhatsApp y Gemini no hicieron llamadas reales; faltan sus credenciales/sandbox y aprobaciones. Permanecen **58 vistas** con revisión visual manual pendiente y 6 parciales.
- [ ] Rotar la contraseña PostgreSQL y las contraseñas de los roles compartidas en el chat; conservar los reemplazos en el gestor de secretos.

### Lote de accesibilidad y auditoría por rol · 05/12/2026

- [x] PADRE: el modal de confirmación devuelve el foco al invocador, limita Tab/Shift+Tab al diálogo y permite cerrar con Escape; se añadió prueba unitaria.
- [x] TERAPEUTA: el panel del historial clínico mantiene el destino de `aria-controls` en el DOM y monta las acciones solo al expandirse; se añadieron pruebas de cerrado/abierto.
- [x] TERAPEUTA: los botones «Quitar foto» y mostrar/ocultar contraseña cumplen 44×44 px.
- [~] PADRE: `/mundo-asha/insignias` y `/mundo-asha/perfil` montan actualmente la pantalla principal de Mundo ASHA bajo títulos distintos; decidir si se redirigen o si cada destino tendrá una vista propia. No ocultar esta decisión con datos inventados.
- [~] ADMIN: `/admin/cuentas` trae la lista completa y filtra del lado cliente; no se midió degradación actual, pero conviene planear búsqueda/paginación de servidor cuando el volumen lo requiera.
- [~] ADMIN: `/admin/contenido` informa que la gestión del catálogo está pendiente. Definir flujo de publicación, permisos y revisión antes de convertir el placeholder en una herramienta de escritura.
- [ ] La inspección visual manual sigue pendiente: la matriz conserva 6 vistas parciales y 58 pendientes. E2E y pruebas sintéticas no cierran ese checklist.

### Verificación del lote de accesibilidad · 05/12/2026

- [x] Pruebas nuevas PADRE/TERAPEUTA: **3/3**; suite de componentes completa: **718/718** en 121 archivos.
- [x] Playwright headed Chromium: **116/116**; typecheck y build frontend/backend aprobados; `check:frontend` revisó 594 archivos (máximo 500 líneas); `git diff --check` sin errores.
- [x] No se ejecutaron CRUD en producción ni llamadas a proveedores. La verificación de interfaz local utilizó datos/APIs simulados.

### Seguimiento de A2 y corrección de acceso familiar · 05/12/2026

- [x] Auditoría Codex contrastó A2 con el código actual: **P-02** (planes históricos sin marcadores) y **P-03** (Decolecta sin token en producción) ya están corregidos y tienen pruebas. **P-01** ya no expone resultados internos a PADRE; el campo sigue editable para TERAPEUTA, una mejora secundaria.
- [x] **P-04 · Juegos sin micrófono/arrastre:** las alternativas por toque y de continuar sin grabar ya están implementadas. **P-05 · Mundos 4–5:** hay actividades diferenciadas y arte por emoción; sigue faltando validación de usabilidad infantil, y un recorrido móvil guardado contiene un timeout que se está investigando. **P-06 · Inactividad:** el navegador mantiene el guard de seguridad de 5 minutos y renueva durante el juego activo; pruebas cubren juego prolongado y expiración tras inactividad. Estos hallazgos A2 son parciales o están desactualizados, no evidencia de que las pantallas estén aprobadas visualmente.
- [x] **P-07 · Captura familiar:** el backend responde `200/null` cuando no existe solicitud y el consentimiento es un aviso en línea que no tapa Meet. Se corrigió el frontend para separar ese estado de `403` (acceso no verificado), `404` (sesión no disponible) y errores de red, con reintento accesible. Prueba `session-handoffs.test.tsx`: **18/18**; frontend typecheck, `check:frontend` (**594 archivos**), build y `git diff --check`: pasan.
- [ ] Actualizar A2 y el reporte de familia para retirar las descripciones antiguas de P-01/02/03/07; conservar como pendientes solo las validaciones manuales que no se han ejecutado.

### Plan de ejecución restante · corte 05/12/2026

1. **P0 · Conexión de datos:** obtener endpoint PostgreSQL con TLS y CA/hostname canónicos o una base aislada `_test`; ejecutar migraciones y suites de integración solo contra esa base. La instancia compartida publicada en el chat no ofrece TLS y el guard la rechaza. No degradar a conexión remota sin cifrar.
2. **P0 · Secretos compartidos:** rotar la contraseña PostgreSQL y las credenciales de aplicación expuestas en el chat; guardar reemplazos en un gestor de secretos. No registrarlos en issues, logs, fixtures o commits.
3. **P0/P1 · Recorrido visual:** usar la matriz `08-matriz-qa-vistas-2026-12-05.md` en orden de prioridad (consentimiento, sesión clínica, reportes, cuentas y mensajería), y revisar viewports 360/390/768/1440. La cobertura continúa en **6 parciales y 58 pendientes**; Playwright headed anterior fue con APIs sintéticas.
4. **P1 · Mundos 4–5:** cerrar el análisis de timeout/HTTP 400 del recorrido sintético; después realizar una revisión manual de los ocho juegos, con controles táctiles/teclado y alternativas sin voz.
5. **P1 · Integraciones:** probar Gemini solo con intenciones predefinidas y sandbox; WhatsApp con Meta sandbox/plantillas/opt-in; Gmail y Calendar con OAuth/scopes renovados y sandbox. No enviar mensajes ni crear eventos reales durante QA.
6. **P1 clínico · ML:** Wav2Vec conserva el límite de transcripción tentativa revisada por terapeuta y audio efímero; falta evaluación con voz infantil autorizada. El predictor tabular permanece apagado hasta recibir cohorte desidentificada, evaluación independiente y aprobación clínica.

Los bloques de implementación van a Antigravity en archivos delimitados; Codex revisa cada diff y ejecuta pruebas locales. Los agentes no hacen commits ni push. Las escrituras a producción, el despliegue y la activación de proveedores quedan fuera de esta verificación.

### Revisión transversal y corrección de Meet · 05/12/2026

- [x] **TERAPEUTA · Meet obsoleto:** se corrigió el estado del widget para que, tras guardar y borrar un enlace, el valor confirmado null oculte el enlace reconciliado antiguo; un error al guardar conserva el estado visible. Se añadieron regresiones para borrado, alta de enlace y fallo de guardado.
- [x] **Verificación de este cambio:** virtual-meeting.test.tsx 17/17, suite de componentes 721/721 en 121 archivos, npm run typecheck, npm run build, check:frontend (594 archivos) y git diff --check aprobados. El E2E headed 116/116 corresponde al corte anterior; no se repitió en este ajuste.
- [~] **PADRE · agenda:** el calendario permite llegar a cada día con Tab, pero no tiene navegación por flechas; queda como mejora de accesibilidad, no como bloqueo confirmado. La carga de reportes consulta sesiones en páginas de 100 y filtra por hijo en cliente; optimizar con paginación del servidor si el volumen lo justifica.
- [x] **Mensajería y SOPORTE_TECNICO:** la revisión estática encontró permisos por rol, filtrado por participante/área técnica y auditoría transaccional; no confirmó bypasses.
- [ ] **Pendientes de validación aislada:** recorrido E2E de descarga y autorización de adjuntos y flujo completo de asignación/resolución de incidencias. No se usó la base de producción para estas comprobaciones.
- [ ] La matriz sigue con 64 vistas: 6 parciales y 58 pendientes de inspección visual manual.

### Auditoría de requisitos del PDF y correcciones · 05/12/2026

La tabla separa implementación en código de validación con proveedores o datos reales. No se usó producción ni se enviaron datos a servicios externos.

| Req. PDF | Estado | Evidencia / brecha actual |
|---|---|---|
| 1. Alta y acceso familiar | Parcial | Alta administrativa, solicitud de acceso, selector de varios hijos y código Decolecta; autenticación real de proveedores no se probó en este corte. |
| 2. Reserva de citas | Implementada en código | Validación de disponibilidad, duración de 40 min y consulta introductoria/plan activo; persistencia de BD no se probó por falta de PostgreSQL de prueba con TLS. |
| 3. Meet/Calendar | Parcial | Creación/reconciliación y avisos temporizados en código; la familia recibe `SESION_INICIADA`. Falta OAuth/sandbox y el flujo no abre Meet y sesión simultáneamente como lo describe el PDF. |
| 4. Prueba fonológica | Parcial | Wav2Vec español produce transcripción tentativa de muestras de 2–3 s. La similitud actual compara texto; no es similitud acústica y nunca es diagnóstico. Falta validación clínica con voz infantil autorizada. |
| 5. Persistencia/notas | Mayormente implementada en código | Resultado estructurado, audio en memoria y autoguardado del informe; falta prueba de caída/recuperación con DB aislada. |
| 6. Reporte clínico | Implementada en código | Firma condicionada a sesión/asistencia, apoyo 1–5 y generación PDF; faltó verificar persistencia/descarga contra una DB de prueba. |
| 7. Predictor tabular | Bloqueado intencionalmente | Contrato Random Forest presente y endpoint cerrado sin artefacto aprobado. Requiere cohorte desidentificada, validación independiente/calibración y aprobación clínica. |
| 8. Cinco mundos | Parcial | Asignación y métricas lúdicas separadas en código. Se corrigieron 2 IDs backend que daban 400 y los hotspots de cara de 21–27 px; E2E headed pasó 2/2 en 360/390. Falta estudio de usabilidad infantil. |
| 9. Analíticas | Implementada en código; predictor limita proyección | Evolución clínica y participación lúdica son fuentes separadas; la meta pronosticada no se puede mostrar hasta aprobar el modelo. |
| 10. Consentimiento/privacidad | Implementada en código | Consentimiento opcional, revocación revalidada, captura separada de Meet y limpieza de buffers; no equivale a análisis forense de memoria. |
| 11. IA dual | Parcial | Wav2Vec funciona como transcriptor experimental; el predictor continúa desactivado. No hay benchmarks clínicos ni datos autorizados para activarlo. |
| 12. Flujo maestro completo (pág. 8 PDF) | Pendiente (gate) | Reserva -> sesión -> voz consentida -> revisión/reporte -> plan -> mundos -> analítica en staging/DB aislada; no usar producción. |

### Estado del lote actual

- [x] Backend: `voice:breath` aceptado solo en VOZ y `gesture:blow` solo en OROFACIAL; cruces e IDs desconocidos devuelven 400. Prueba aislada `games-idempotency.test.ts`: **5/5**.
- [x] PADRE: el endpoint vacío real (`200/null`) ya no se confunde con errores 403, 404 ni de red. `session-handoffs.test.tsx`: **18/18**.
- [x] Mundo OROFACIAL: Playwright headed con API sintética comprobó hitboxes >=44×44 px, ausencia de intersección, clic y teclado en **360×800** y **390×844**: **2/2**.
- [x] Backend build; frontend typecheck, `check:frontend` (594 archivos) y build; `git diff --check`: pasan.
- [~] El timeout móvil del registro antiguo fue una falla de locator del script: el mismo registro muestra 4/4 juegos completos y `timeout: false`. Los 400 de actividades sí eran del producto y quedan corregidos. La usabilidad con usuarios infantiles sigue pendiente.
- [ ] Siguen pendientes la conexión PostgreSQL con TLS o DB aislada, las integraciones en sandbox (Gemini/Meta/Gmail/Calendar), la revisión manual de 64 vistas y los insumos clínicos aprobados para ML.
- [ ] La contraseña de PostgreSQL y credenciales de roles compartidas en el chat deben rotarse y guardarse en gestor de secretos.

### Verificación real de producción · 05/12/2026

- **DNS y TLS:** `ashakids.life` resuelve a `3.23.46.209`; HTTPS con validación de certificado funciona y `GET /health/ready` devuelve `200` (`{"status":"ready"}`). HTTPS por IP literal falla el handshake TLS; el dominio canónico funciona.
- **Autenticación por rol:** se probaron `PADRE`, `TERAPEUTA`, `ADMIN` y `SOPORTE_TECNICO` vía `POST /api/v1/auth/login`; cada rol obtuvo `200` en `/auth/me` coincidiendo con el rol esperado, y `logout` respondió `200`. No se abrieron expedientes ni se realizaron escrituras clínicas.
- **PostgreSQL y red:** no se autenticó contra PostgreSQL ni se ejecutaron consultas. TCP `5432` es alcanzable desde Internet y PostgreSQL responde `N` al `SSLRequest` (TLS deshabilitado). `backend/src/core/config.ts` exige `DB_SSL_ENABLED=true` para DB remoto y producción y rechaza el usuario `postgres` para producción.
- **Estado de despliegues y CI:** la corrida de `main` del `05/12` falló en `deploy-production` porque la nueva app quedó `unhealthy`; SSM restauró el commit anterior y reportó `app`, `ML`, `Caddy` y `PostgreSQL` saludables, aunque el log post-rollback aún mostró `5432` escuchando públicamente. El PR `#180` tiene `backend`, `frontend`, `ml` y `container` en `SUCCESS`, y `deploy-production` en `SKIPPED` en `pull_request`. La comparación de `main` confirma que `docker-compose.ec2.yml` fija `DB_HOST=postgres` y `DB_SSL_ENABLED=false`, mientras `backend/src/core/config.ts` exige `true` para hosts no loopback y en `production`; aunque el log de deploy solo registra `app` `unhealthy` (sin el error de arranque), este choque de configuración es la causa determinista probable.
- **Correcciones en working tree (`feat/sroman`):** se añadió una excepción exclusiva para el alias Compose `postgres` conservando TLS obligatorio para otros hosts remotos y manteniendo el rechazo de `DB_USER=postgres` en `production`; se quitó el mapeo público `5432:5432` y `docker compose config --quiet` pasó; `npm --prefix backend run build` pasó y `node --experimental-strip-types --test tests/backend/database-tls-config.test.ts` pasó `12/12`. Estos cambios siguen sin commit/push y no están desplegados.

**Próximos pasos:**
- Habilitar/validar TLS de PostgreSQL con hostname y CA, o mantenerlo privado y acceder únicamente por API HTTPS.
- Restringir el security group para el puerto `5432` e integrar/desplegar los cambios de `feat/sroman` (excepción del alias `postgres` y retiro del mapeo `5432:5432`).

### Actualización de corte · `feat/sroman` (`HEAD da65b10`)

- **Estado de rama y CI:** checkout `feat/sroman` (`HEAD da65b10`), PR `#180` hacia `dev` abierto y CI `#185` aprobado. `V214` implementa vistas distintas de Insignias (`PAD-17`) y Perfil (`PAD-18`) con progreso persistido y E2E responsive sintético (`360×800`, `390×844`, `768×900`, `1440×900`); su revisión visual manual permanece **Pendiente**.
- **Cuentas y plan clínico:** las cuentas no apilan modales y la vista/resumen de plan se separa en diálogo. Codex revisor no encontró defecto actual, pero aún no se realizó revisión visual completa de esos breakpoints.
- **Meet y notificaciones:** el gate de Meet en servidor y `SESION_INICIADA` se documentan conforme a `AGENTS.md`. Sin OAuth sandbox reciente ni prueba real, la apertura dual del PDF sigue por resolver.
- **Mensajes (compositor):** ya cuentan con emoji y adjuntos; el único defecto visual actual es el halo duplicado del compositor. Antigravity retiró el `box-shadow` y queda pendiente ejecutar Playwright headed; **no se marca cerrado** hasta que la prueba pase *(nota histórica: superado por `critical-ux` del compositor **3/3 PASS** en el corte posterior, sin inspección visual manual completa)*.
- **Notas históricas vs. última comprobación (`04/12/2026`):** las referencias anteriores en esta auditoría sobre WhatsApp sin cola durable (inbox/outbox) y Google OAuth separado/acoplado quedan etiquetadas como **históricas/superadas**. Se conserva únicamente la última comprobación registrada con fecha `04/12/2026` (integraciones apagadas o con OAuth refresh HTTP 400), sin afirmar estado en vivo.
- **Próximo lote de 8 vistas recomendado (API sintética, viewports `360×800`, `390×844`, `768×900`, `1440×900`):** `TER-03` sesión activa, `TER-04` puerta, `PAD-05` consentimiento, `TER-06` pacientes, `TER-08` reportes, `ADM-05` sesiones, `ADM-07` cuentas y `PAD-12` mensajes.

### Corte inicial de validación (pre-correcciones, histórico) · 05/12/2026 (working tree en `feat/sroman`, base `da65b10`)

> **Nota histórica:** este corte inicial precede a las correcciones acotadas posteriores; sus cifras (`725/725`) y hallazgos pendientes (`TER-06`, `TER-04`, `PAD-05`, `ADM-05`, `TER-08`) fueron superados por el **Corte de cierre acotado · 05/12/2026** al final del documento.

- **Estado de rama:** working tree con cambios sin commit en `feat/sroman` sobre base `da65b10` (PR `#180` y CI `#185` corresponden al estado histórico anterior y no incluyen estos cambios).
- **Verificación local aprobada:**
  - `npm run typecheck` (frontend + backend) **PASS**; backend build **PASS**; `npm --prefix frontend run build` **PASS**; `check:frontend` **PASS** (594 archivos).
  - Suite frontend completa: **121 archivos, 725/725 tests PASS**, tras actualizar los setup helpers de tests clínicos para abrir el modal «Ver plan en vista amplia» antes del contenido (cambio solo de tests).
  - Tests de plan dirigidos: `professional-plan` + `treatment-prognosis` **9/9 PASS**.
  - Playwright headed `therapist-agenda-mobile.spec.ts`: **5/5 PASS** (viewports `360×800`, `768×900`, `1440×900` y pruebas responsive anteriores; `Escape` cierra solo el plan, deja la cita padre y devuelve foco; fix en `SessionPlan.tsx`).
  - Tests backend educativos **4/4 PASS** (incluye bloqueo si se revoca consentimiento durante inferencia); test dirigido de retención **1/1 PASS**; frontend notice test **6/6 PASS**. La retención de 30 días autorizada por usuario aplica solo al texto `respuestas` de resultados del juego de voz; se preserva progreso/estrellas y no se purgan informes clínicos.
  - Accesibilidad headed de conjunto previo **14/14 PASS**; compositor de mensajes **3/3 PASS**.
  - Capturas responsive de Insignias (`PAD-17`) y Perfil (`PAD-18`) en `360`, `390`, `768` y `1440` px: sin scroll horizontal; revisión solo parcial (ambas pasan a **Parcial** en la matriz: **64 vistas**, **8 parciales**, **56 pendientes**, **63 con E2E**, `SYS-01` sin E2E dedicado).
- **Abiertos y bloqueos documentados:**
  - **Dock de Ashi (`360px`):** el E2E de dock de Ashi falla el check geométrico en `360px` por `4px` (`scroll container bottom=732`, `dock top=728`); queda explícitamente **abierto/pendiente**.
  - **Validación live / DB / voz:** no se hizo prueba real de producción, escritura en DB ni captura de voz. `mcp__cua_repl` falla al crear sus assets de kernel (`os error 3`), `frontend/.env.local` usa base URL relativa y el backend `.env` corre en `development` con PostgreSQL directo y TLS desactivado. Se exige endpoint API HTTPS y PostgreSQL TLS antes de validación live.
  - **Hallazgos auditados pendientes:**
    - `TER-06`: el detalle puede quedar seleccionado al filtrar y desaparecer su fila.
    - `TER-04`: falta reintento si falta `meet_url` tras iniciar.
    - `PAD-05`: no hay E2E de consentimientos independientes de dos hijos.
    - `ADM-05`: error de refresh puede ocultar detalle/reporte ya cargado.
    - `TER-08`: carece de cobertura de vacíos/errores/reintento.
  - **Integraciones y ML:** integraciones live de WhatsApp, Google Calendar, Gmail y Gemini no probadas; Gemini sigue limitado a intenciones predefinidas. El predictor ML sigue cerrado hasta contar con cohorte autorizada, validación independiente, calibración y aprobación clínica; ningún modelo se activó.

**Próximos pasos (P1 / P2 / P3):**
- **P1:** Configurar endpoint API HTTPS y PostgreSQL con TLS (o entorno aislado equivalente) antes de cualquier validación live *(depende de infraestructura/credenciales de entorno controladas por el usuario)*. Corregir los hallazgos auditados abiertos (`TER-06`, `TER-04`, `PAD-05`, `ADM-05`, `TER-08`) y resolver el desfase geométrico de `4px` del dock de Ashi en `360px`.
- **P2:** Validar integraciones live en sandbox (WhatsApp, Google Calendar, Gmail y Gemini con intenciones predefinidas) *(depende de credenciales/sandbox del proveedor controlados por el usuario)*. Ejecutar captura de voz con consentimiento en un perfil de prueba *(depende de perfil de prueba y dispositivo controlados por el usuario)*. Completar la inspección visual manual de las 56 vistas pendientes y cerrar las 8 parciales.
- **P3:** Reunir cohorte autorizada, validación independiente, calibración y aprobación clínica para el predictor ML antes de activar cualquier modelo *(depende de datos clínicos autorizados y aprobación clínica)*.

### Corte de cierre acotado · 05/12/2026 (working tree en `feat/sroman`, base `da65b10`)

- **Cambios acotados resueltos (ya no están en la cola activa):**
  - `TER-06` (`/terapeuta/pacientes`), `TER-04` (`/terapeuta/sesion/espera/:appointmentId/:destination`), `PAD-05` (`/padre/consentimiento`) y `ADM-05` (`/admin/sesiones`) resueltos con cambios acotados.
  - `TER-08` (`/terapeuta/reportes`) ahora cubre estados vacíos/filtro y fallo `503`/reintento.
  - `TER-04` mantiene pruebas de componente dirigidas **5/5 PASS** (no E2E).
  - `SOP-01` (hallazgo visual de captura mobile: estado vacío de incidencias mostraba «Anterior/Siguiente» sin páginas): **corrección funcional cerrada** (oculta paginación cuando `total <= 30` o en carga/error), con inspección visual manual todavía pendiente; `soporte.test.tsx` dirigido **4/4 PASS** (prueba unitaria/de componente, no E2E).
- **Resultados de verificación:**
  - Suite frontend completa: **121 archivos, 728/728 tests PASS**.
  - Playwright headed `therapist-report-modals.spec.ts`: **4/4 PASS**.
  - Playwright headed `therapist-agenda-mobile.spec.ts`: **5/5 PASS**.
  - `critical-ux` del compositor de mensajes: **3/3 PASS** (sin afirmación de inspección visual manual completa).
  - E2E sintético combinado (`family-consent-isolation.spec.ts` + `therapist-patient-search.spec.ts` + `admin-sessions-readonly.spec.ts`): **6/6 PASS**.
  - `npm run typecheck`, `npm --prefix frontend run build`, `npm --prefix backend run build`, `npm --prefix frontend run check:frontend` (**594 archivos**) y `git diff --check`: **PASS**.
- **Estado de la matriz de vistas:**
  - Conserva **64 vistas**, **8 parciales**, **56 pendientes** de inspección visual manual, **63 con E2E** y **`SYS-01` sin E2E dedicado**.
  - Los nuevos tests E2E actualizan `PAD-05`, `TER-06`, `ADM-05` y `TER-08` (cobertura sintética; no equivale a recorrido en producción ni a aprobación visual manual).
- **Abiertos y gates vigentes:**
  - **Dock de Ashi (`360px`):** el fallo geométrico de `4px` sigue **abierto**; tras tres rondas no se volvió a tocar.
  - **Retención de voz educativa:** se conserva el contexto de 30 días autorizado para transcripciones de **VOZ** de juegos exclusivamente; se borra solo el JSONB `respuestas`, nunca filas, progreso/estrellas ni informes clínicos.
  - **Sin escrituras a producción ni captura de voz:** no hubo escrituras a producción ni captura de voz. Siguen como gates: API HTTPS/Browser live, PostgreSQL TLS/aislada, proveedores sandbox y ML clínico.

**Próximos pasos (en orden):**
1. **Dock / UI manual:** resolver el desfase geométrico de `4px` del dock de Ashi en `360px` y completar la inspección visual manual de las 56 vistas pendientes y 8 parciales.
2. **Gates de infra y live seguro:** habilitar API HTTPS/Browser live y PostgreSQL con TLS o base aislada antes de cualquier validación live.
3. **Sandbox de integraciones:** validar proveedores en sandbox (WhatsApp, Google Calendar, Gmail, Gemini con intenciones predefinidas) y captura de voz con consentimiento en perfil de prueba.
4. **Insumos clínicos ML:** reunir cohorte autorizada, validación independiente, calibración y aprobación clínica antes de activar cualquier modelo.

### Corte final verificado · 05/12/2026 (histórico · superado por el estado operativo del 06/12/2026)

> **Nota de vigencia:** este corte del 05/12/2026 (con conteo histórico 8/56) queda como registro histórico y ha sido **superado por el estado operativo del 06/12/2026** (64 vistas: **13 parciales**, **51 pendientes**, **63 con E2E**, **`SYS-01` sin E2E**). Los resultados de pruebas históricos de esta sección se conservan intactos.

- **Verificación local y CI de código:**
  - Suite frontend completa: **121 archivos / 729 tests PASS** con 2 workers.
  - Playwright headed con APIs sintéticas: **24/24 PASS** en `route-smoke-family`, `voice-consent-block` y `therapist-agenda-mobile`.
  - Backend educativo + retención: **22/22 PASS** (ejecución contra PostgreSQL aislado omitida/no ejecutada).
  - ML usando `ml-service/.venv`: **39/39 PASS**; Wav2Vec cargó desde caché; el predictor terapéutico sigue deshabilitado por falta de artefacto clínico aprobado.
  - `npm run typecheck` **PASS**, backend build **PASS**, frontend build **PASS**, `check:frontend` **PASS** con **595 archivos**, `git diff --check` **PASS**.
- **Correcciones verificadas en este corte:**
  - **Dock de Ashi (`360px`) — superado por PASS:** la E2E inicial falló por desfase de `4px`; Antigravity aumentó solo la reserva móvil `+12px` y la repetición pasó **24/24 PASS** (la nota de fallo abierto en cortes previos queda como histórica).
  - **Modal anidado de plan en Agenda:** eliminado; dos pruebas unitarias ahora consultan `role=region`, **9/9** dirigidas **PASS** y la suite completa pasa (**121 archivos / 729 tests PASS**).
  - **Retención 30 días:** afecta solo respuestas JSONB de intentos `VOZ` y no informes clínicos ni progreso/estrellas.
- **Producción (solo lecturas, sin pruebas live completas):**
  - `GET https://ashakids.life/health/ready` respondió `200` con `status: ready` y `database: connected`.
  - Playwright headed en `https://ashakids.life/login` mostró `Bienvenido de vuelta` a `1440×900`, sin aviso de solo lectura, imagen cargada, ninguna solicitud fallida y `GET auth/me=401` esperado sin sesión.
  - No hubo login, escrituras, cita, Meet ni audio en producción porque los cambios de `feat/sroman` no están desplegados y el CUA falla con `os error 3`; no se afirman pruebas live completas.
- **Matriz visual de vistas:**
  - Conserva **64 vistas**: **8 parciales**, **56 pendientes**, **63 con E2E**, **`SYS-01` sin E2E**.
- **Abiertos y gates vigentes:**
  - Proveedores live Meta/WhatsApp, Gmail, Calendar/Meet y Gemini en sandbox permanecen abiertos.
  - El predictor ML requiere aprobación clínica y cohorte autorizada.
  - PostgreSQL directo con TLS apagado no se usó y las credenciales compartidas deben rotarse.

### Corte incremental · 06/12/2026 (Flujo funcional sintético PAD-02 y divergencia PDF/Meet)

- **Playwright headed local (`PAD-02`, `tests/e2e/family-welcome-flow.spec.ts`):** **6/6 PASS** en Chromium headed local con fixture sintético; cubre selector de dos perfiles en escritorio/móvil, estado vacío con CTA de registro, error/reintento y ausencia de overflow horizontal en `390`, `768` y `1440` px.
- **Ejecuciones dirigidas adicionales (12/12 PASS, headed locales con APIs sintéticas):** `critical-ux.spec.ts` (ADMIN detalle/edición/hijos, foco del plan y CTA de plan amplio: **5/5**), `therapist-agenda-mobile.spec.ts` (detalle y plan sin overflow en `360×800`, `768×900` y `1440×900`: **3/3**) y `critical-ux.spec.ts` + `therapist-session-launch-gate.spec.ts` (gate Meet, CTA oculto cuando corresponde y espera de cita virtual no iniciada: **4/4**, con URL externo de Meet interceptado sin abrir sala ni enviar `POST` a Google). Se superponen con cobertura previa y no alteran el total de escenarios de la suite histórica; sin DB, credenciales, mutaciones remotas ni proveedor real.
- **Aislamiento de la corrida:** se bloquearon hosts externos y métodos API distintos de `GET`/`HEAD`; sin base de datos, credenciales, escrituras ni producción. No cierra inspección visual manual de `PAD-02` (permanece **Pendiente**) ni afirma funcionamiento live/Meet.
- **Divergencia documental PDF vs. regla vigente (Meet):** el PDF `Plan_Automatizacion_Evaluacion_Fonologica_ML_ASHAKids.pdf` indica habilitar el acceso familiar a Meet en `T-5`; la regla vigente en `AGENTS.md` restringe `meet_url` para el rol `PADRE` hasta que la sesión esté en `EN_CURSO`, y la decisión explícita del usuario es notificar a la familia al iniciar la sesión. Se conserva la regla vigente y se registra el PDF como referencia que debe actualizarse (sin cambios de código ni de política).
- **Decisión vigente de retención (06/12):** el usuario aprobó conservar la transcripción clínica de voz 30 días (implementación/cumplimiento en la purga clínica pendiente de auditoría, sin afirmar que ya esté en DB/job); se mantiene diferenciada la regla ya implementada que purga el JSONB `respuestas` de intentos de juegos `VOZ` tras 30 días sin borrar progreso ni reportes, así como el plazo de 30 días tras revisión para solicitudes de acceso aprobadas (conservando `PENDIENTE`/`PROCESANDO` hasta revisión).

### Corte incremental · 06/12/2026 (Purga clínica 30 días, aislamiento de test y verificación dirigida)

- **Purga clínica implementada localmente:** en `backend/src/modules/whatsapp/whatsapp.conversation.ts` se purgan tras **30 días** desde `fecha_registro` únicamente `transcripcion_detectada` y `transcripcion_revisada` para `origen_evaluacion = 'CLINICO'`; se preservan la fila, observaciones, indicadores, resultado y reportes. Cambio local no desplegado.
- **Backend build y pruebas de retención:** backend build **PASS**. `node --experimental-strip-types --test tests/backend/privacy-retention.test.ts` pasó **18/18 PASS**; la suite contra DB aislada no se ejecutó.
  - **Fuga y corrección de aislamiento en el test:** en el primer intento, el test del scheduler no mockeaba `pool.connect` y alcanzó la base local `127.0.0.1:5432/ashakids` (no AWS), recibiendo `42P01`; el ciclo es transaccional y ejecuta `ROLLBACK` antes del commit. Se corrigió el fixture para mockear `pool.connect` y deshabilitar el scheduler de entrega; la segunda ejecución obtuvo **18/18 PASS** sin intento de conexión a DB. No hubo escritura confirmada ni acceso a producción.
- **Retención de solicitudes:** aprobada para solicitudes `APROBADAS` desde revisión; `PENDIENTE`/`PROCESANDO` se conservan hasta revisión.
- **Pruebas dirigidas frontend y E2E (fixtures locales, sin producción):**
  - `tests/e2e/family-messages-tablet-layout.spec.ts`: **1/1 PASS** a `768×900`, incorporando aserción geométrica de no-intersección Ashi/compositor (`PAD-12` mantiene estado visual manual **Parcial**).
  - `admin-sessions-readonly`, `family-consent-isolation` y `therapist-clinical-privacy`: **5/5 PASS** con fixtures; sin producción.
  - `route-access-roles.test.tsx`: **4/4 PASS**; `ADMIN` primario queda bloqueado de `/terapeuta/mensajes` aunque tenga rol `TERAPEUTA` secundario (el guard replica la restricción del middleware).
- **Límites de inspección:** no se pudo inspeccionar Chrome (CUA falló al escribir kernel assets, `os error 3`); no se realizó login live ni prueba de voz.

### Corte incremental · 06/12/2026 (validación headed y permisos clínicos)

- **Cambios locales revisados por Codex/Antigravity:** el gate de lanzamiento ahora termina para reservas `CANCELADA`/`PENDIENTE`/`COMPLETADA` y sesiones `FINALIZADA`/`COMPLETADA`/`CANCELADA`, conservando la espera solo para `CONFIRMADA` sin sesión activa; el propietario de plan ve **Cerrar tratamiento** y otros terapeutas lo ven en solo lectura; se evita el refresco duplicado al cerrar y se conserva la invalidación stale de queries del mismo usuario.
- **Playwright headed local Chromium con APIs sintéticas (15/15 PASS combinados):** `therapist-session-launch-gate` (**6**), `therapist-report-modals` (**4**), `therapist-clinical-privacy` (**1**), `admin-sessions-readonly` (**3**) y `family-messages-tablet-layout` (**1**).
- **Playwright headed local `accessibility.spec.ts` + `critical-ux.spec.ts` (27/27 PASS):** **14** de accesibilidad/estados y **13** de UX; cubre `ADMIN` modal único, Meet virtual + confirmada + enlace válido, mensajes con emoji/foco/tacto `PADRE` y `TERAPEUTA`, plan amplio y modales con foco.
- **Vitest:** `patient-treatment-status.test.tsx` (**5/5 PASS**); `route-access-roles.test.tsx` (**4/4 PASS**).
- **Verificación de código:** `npm run typecheck` (frontend + backend), `npm --prefix frontend run build` y `git diff --check` en **PASS**.
- **Health público `GET https://ashakids.life/health/ready`:** HTTP **200**, `status=ready`, DB y schema conectados/listos y schedulers requeridos listos. Solo fue `GET` de estado; no equivale a login, prueba clínica ni escritura.
- **Límites de inspección en vivo:** CUA Chrome falló dos veces al inicializar con `os error 3`; no se introdujeron las credenciales compartidas, no hubo login live, DB query directa, escritura de producción, reunión, notificación ni captura de voz.
- **Auditoría estática (`appendPatientScope`):** `appendPatientScope` aún permite a un terapeuta anterior acceso al paciente por reserva no cancelada, sesión histórica o plan activo; el test backend `9b` mantiene esto intencionalmente y puede permitir datos clínicos o edición de borrador. No se modifica hasta decisión de producto sobre alcance tras reasignación; consulta al usuario pendiente.
- **Consistencia de campos en reportes:** `nivel_ayuda` y `proximos_pasos` aparecen destinados a familia en PDF/UI según documentos; no se concluye que sean fuga. El detalle de *Mi Camino* omite `nivel_ayuda`, discrepancia de consistencia a considerar.
- **Integraciones y capacidades bloqueadas:** las integraciones con proveedor live (Meta/WhatsApp, Gmail, Calendar/Meet, Gemini) siguen sin prueba sandbox; el predictor clínico sigue bloqueado a cohorte/aprobación y no se grabó voz.
- **Totales vigentes:** se conservan **64 vistas**, **13 Parciales**, **51 pendientes** de revisión visual manual, **63 con E2E** y **`SYS-01` sin E2E**. Ninguna vista se marca **Revisada** por tests sintéticos; la cronología anterior se mantiene como histórico sin reescribir resultados previos.
- **Suite Playwright headed completa (`npx playwright test --headed --workers=1`):** **153/153 PASS** en **3m06s** (Chromium/loopback). Suite con mocks/fixtures; no usa DB, credenciales ni proveedores externos, y no equivale a inspección visual manual completa.

### Corte verificado · 06/12/2026 (traspasos, retención 30 días y pruebas backend dirigidas)

- **Backend build local:** **PASS**.
- **Pruebas backend dirigidas (`69/69 PASS`):** `tests/backend/session-handoffs.test.ts`, `tests/backend/whatsapp.test.ts` y `tests/backend/privacy-retention.test.ts`, ejecutadas con `ASHAKIDS_ENV_FILE` inexistente, `ENVIRONMENT=test`, `DB_HOST=127.0.0.1`, `DB_NAME=ashakids_dev`, `DATABASE_URL` eliminada y `ASHAKIDS_RUN_DB_E2E` ausente. No se permitió conectar a DB real ni se habilitó la integración DB.
- **Traspasos y alcance de terapeuta anterior (código local no desplegado):** el código local contempla acceso de terapeuta anterior únicamente a sus propias sesiones/reportes y un handoff por cita completada posterior; no está desplegado ni validado contra DB.
- **Prueba DB aislada de traspaso (pendiente):** la nueva prueba DB aislada de traspaso está agregada bajo `canRunDatabaseTests`, pero **todavía no ha corrido**. Revisión estática detectó que su `INSERT` a `tratamientos` con `id_sesion_origen` debe cumplir `ck_plan_profesional` (`area` válida, `sesiones_recomendadas` 1–31, `mundos_asignados` 1–5); queda **pendiente de corregir y ejecutar en DB `_test`/`_e2e` aislada** (no se marca PASS).
- **Retención de conversaciones/adjuntos (30 días):** el usuario definió plazo de **30 días**. La función `SECURITY DEFINER`, el índice y la migración manual están en el checkout local, pero **la migración a producción NO está aplicada**.
- **WhatsApp (diagnóstico de 503):** el 503 anterior no se atribuye a condición de carrera; las pruebas aisladas pasaron y Codex observó dependencia de `DEVELOPMENT_SKIP_BOOTSTRAP` heredado desde `.env`. En `whatsapp.test.ts` se fuerza entorno de test local y se serializa el grupo que muta settings.
- **Límites de esta corrida y totales vigentes:** no se realizaron consultas ni escrituras a producción, ni login live, Meet, voz ni llamadas a proveedores externos (CUA/Chrome había fallado con error de sistema al inicializar). Se conserva vigente el corte de **64 vistas**, **13 parciales** y **51 por inspección visual manual pendiente**; los **153/153** headed anteriores corresponden a fixtures/mocks locales y no a producción.

#### 1. Cerrado localmente
- Backend build local en **PASS**.
- **69/69** pruebas dirigidas **PASS** (`session-handoffs.test.ts`, `whatsapp.test.ts`, `privacy-retention.test.ts`) en entorno aislado sin DB real.
- Ajuste de aislamiento en `whatsapp.test.ts` (entorno de test local forzado y serialización de mutaciones de settings).
- Artefactos locales de retención a 30 días en el checkout (función `SECURITY DEFINER`, índice y migración manual).
- Autorización de terapeuta anterior (acceso solo a sus propias sesiones/reportes y un handoff por cita completada posterior): **implementada en checkout; verificación funcional pendiente** (no cerrada hasta que pase la regresión DB aislada).

#### 2. Pendiente antes de merge/despliegue
- Corregir el `INSERT` a `tratamientos` en la prueba DB aislada de traspaso para cumplir `ck_plan_profesional` (`area` válida, `sesiones_recomendadas` 1–31, `mundos_asignados` 1–5), ejecutarla en DB `_test`/`_e2e` aislada y validar funcionalmente la autorización de terapeuta anterior hasta que la prueba aislada pase.
- Integrar los cambios mediante PR aprobado.
- **Gate obligatorio de despliegue:** ejecutar la migración manual de retención como owner en producción **antes** de desplegar el código que la llama.

#### 3. Validación live pendiente y requisitos
- **Login live, flujos por rol y citas reales en producción:** requiere navegador operativo (sin fallo de inicialización CUA/Chrome); las credenciales de prueba por rol ya fueron aportadas por el usuario en esta conversación.
- **Google Calendar / Meet / Gmail:** requiere renovar OAuth/credenciales y consentimiento vigentes en entorno sandbox/producción.
- **WhatsApp Cloud API y Gemini:** requiere credenciales de proveedor (token, ID de número, secreto de firma, token de verificación y plantilla aprobada para WhatsApp; API key y cuota para Gemini en sandbox).
- **Voz / ML clínico:** requiere disponibilidad del usuario para hablar durante la prueba de voz con consentimiento vigente en ventana válida para Wav2Vec, y cohorte real desidentificada + aprobación clínica para el predictor.
- **Nota de seguridad:** se recomienda rotar las credenciales de producción que quedaron expuestas en el chat.

### Corte final de auditoría · 06/12/2026 (evidencia local simulada vs. pendientes bloqueantes)

> **Estado de publicación:** **NO listo para publicar** mientras sigan abiertos los pendientes **P1** (`acceso clínico` y `fixture DB handoff`) y la migración manual de retención en producción.

- **Verificación local de código y pruebas (sin producción ni proveedores externos):**
  - `npm run build`: backend TypeScript y Vite **PASS** (frontend transformó **2148 módulos**).
  - `npm run typecheck`: frontend + backend **PASS**.
  - `npm --prefix frontend run check:frontend`: **PASS** (**608 archivos**).
  - Suite frontend completa `test:components`: **121 archivos, 737/737 PASS** (incluye paginación de Soporte solo cuando `total > 30` con casos sintéticos para 1 y 31 registros, y prueba de titularidad del tratamiento con fixture corregido para responder `GET /terapeutas/me` sin debilitar código).
  - Routing: **24/24 PASS**.
  - Suite Playwright headed completa (`E2E_BASE_URL` loopback y APIs interceptadas): **149/153** en la ejecución paralela (4 fallos iniciales: 2 de foco del `booking dialog` y 2 capturas responsive de `PADRE` bajo contención/timeout); una repetición aislada con **1 worker** pasó esos **4/4**. No se presenta como una única corrida completa `153/153`.
  - Agenda móvil `TERAPEUTA`: se añadió domingo y cuadrícula de 7 días de `44×44`; la E2E verifica que el contenedor scrollable no tenga desbordamiento inicial y pasó **2/2** a `360/375 px` (compilación **PASS**).
  - Las E2E de modal único `ADMIN`, gate Meet, compositor `PADRE`/tablet y selector de agenda usan APIs sintéticas locales, sin producción ni escrituras.
  - Revisiones visuales de capturas puntuales: `admin-usuarios-ver-360x800`, `admin-usuarios-editar-1440x900`, mensaje tablet `768×900` y plan `TERAPEUTA` `360/768/1440`. Estas capturas no cierran la inspección visual manual global.
- **Pendientes abiertos (alta prioridad):**
  1. **P1 acceso clínico:** la auditoría Codex detectó que el terapeuta anterior puede recuperar acceso general al paciente si el terapeuta nuevo cierra su plan mientras el plan anterior sigue `ACTIVO`. La regla aprobada por el usuario es que el anterior conserve **solo sus propias sesiones/reportes**. La autorización **no está cerrada** y **bloquea merge/despliegue** hasta resolver y cubrir el ciclo completo.
  2. **P1 fixture DB handoff:** `INSERT tratamientos` en `tests/backend/session-handoffs.test.ts` incumple `ck_plan_profesional` al omitir `area`, `sesiones_recomendadas` y `mundos_asignados`; la prueba DB aislada sigue **pendiente** (no usar producción para corregir o probar el fixture).
  3. **Retención de mensajes/adjuntos (30 días) *(snapshot histórico del 06/12/2026, superado por el último registro SSM disponible del 08/12/2026)*:** decisión explícita del usuario. En aquel corte, la función y la migración manual estaban en el checkout pero figuraban como **NO aplicadas en producción**. **Conciliación:** según el último registro SSM disponible del `08/12/2026`, la migración `docker/migrations/20261206_message_retention.sql` **sí consta aplicada** y `/health/ready` devolvió `200` con scheduler saludable; en el turno actual no hubo revalidación de DB/producción ni evidencia de una purga de filas ejecutada manualmente (no se afirma borrado de datos). Evidencia local posterior: `backend/src/core/database-readiness.ts` incluye `public.purge_stale_mensajes()` en la consulta read-only de esquema y devuelve schema incompleto si falta; `npm --prefix backend run build` pasó y `node --experimental-strip-types --test tests/backend/database-readiness.test.ts` pasó **3/3**.
  4. **Manual QA:** se conservan vigentes los totales de matriz (**64 vistas**, **13 parciales**, **51 pendientes** de inspección visual manual). Los E2E no sustituyen la revisión visual por vista.
  5. **Sin validación live en este turno:** no se usó producción ni proveedores externos. WhatsApp sigue sujeto a credenciales Meta/plantilla/opt-in; Gmail OAuth local tuvo `invalid_grant` en el corte previo; Calendar/Meet requieren OAuth/flags; Gemini envía solo plantillas de intenciones aprobadas y permanece apagado sin clave; Wav2Vec da apoyo transcriptivo y el predictor clínico sigue cerrado hasta cohorte/validación/aprobación.
  6. **Seguridad:** mantener la recomendación de rotar las credenciales de producción expuestas en el chat (sin escribir valores).
  7. **Git / artefactos locales:** no hubo commit, push, PR ni despliegue nuevo; `frontend/output/` sigue siendo carpeta preexistente y no debe limpiarse.

### Avance adicional · 06/12/2026 (PAD-05)

- Se aclaró el consentimiento de voz para familias: permiso opcional por hijo, transcripción clínica revisada antes de divulgarse y purgada a los 30 días desde el registro de la evaluación; transcripción de juegos purgada a los 30 días desde el registro del intento, preservando progreso, puntaje y estrellas. La copia de privacidad en Configuración también incluye sesiones clínicas y juegos de voz.
- Verificación local: componente **1/1**, E2E responsive headed **1/1** en 360/390/768/1440, aislamiento por hijo **1/1**, typecheck **PASS** y frontend architecture check **PASS** (608 archivos). Todas las APIs estuvieron interceptadas.
- No se cierra el plan general: los conteos visuales permanecen en **64 vistas, 13 parciales y 51 pendientes**; la regla de acceso clínico, fixture DB de traspaso y aplicación manual de retención aún bloquean publicación.

### Actualización posterior · 06/12/2026 (retención de mensajes y producción de solo lectura)

- El usuario confirmó una retención de **30 días** para contenido de conversaciones y adjuntos. La migración existente elimina primero adjuntos y luego mensajes por `fecha_envio`; conserva los metadatos de conversación y notificaciones genéricas.
- Se inspeccionó la infraestructura AWS en modo de solo lectura: EC2 activo en `us-east-2`, SSM Online y `health/ready` en 200 con DB/esquema listos. PostgreSQL 18.6 vive dentro de Docker, negocia TLS 1.3 en la red privada del host y usa certificado autofirmado cuyo SAN coincide con la IP.
- El puerto 5432 no está publicado por Docker y no acepta TCP desde el equipo local. No se alteró el security group; el equipo local carece del plugin Session Manager para un túnel desde una aplicación local.
- `to_regprocedure('public.purge_stale_mensajes()')` no encontró la función en producción en el último estado registrado (pendiente/no revalidado en este turno). **Estado de readiness: corregido localmente / producción pendiente:** evidencia local posterior muestra que `backend/src/core/database-readiness.ts` ya incluye `public.purge_stale_mensajes()` en la consulta read-only de esquema y devuelve schema incompleto si falta, con `npm --prefix backend run build` **PASS** y `node --experimental-strip-types --test tests/backend/database-readiness.test.ts` **3/3 PASS**. La migración manual de borrado >30 días requiere aplicarse por el propietario antes del deploy; el primer ciclo que la invoque purgará todo mensaje/adjunto con más de 30 días. No se aplicó la migración ni se borraron conversaciones ni adjuntos en este trabajo.
- Suite frontend completa actualizada: **122 archivos, 738/738 PASS**. Se mantienen **64 vistas, 13 parciales y 51 pendientes** de inspección visual manual. Bloquean despliegue el P1 de acceso del terapeuta anterior, la regresión DB aislada de traspaso y la migración de retención.
- Auditoría de revisión frontend: el supuesto paginador innecesario en Soporte ya está condicionado a `total > 30` y cubierto por pruebas para totales 1/31. La agenda móvil prueba que los 7 días caben visibles a 360 px con objetivos ≥44 px; no se confirma la necesidad de desplazamiento horizontal.
- Antigravity incorporó `isTerminalState` al array de dependencias del efecto de lanzamiento de sesión. Resultado posterior: typecheck **PASS**, Playwright headed con APIs interceptadas **6/6 PASS** (Meet presencial, espera virtual, pendiente, cancelada, finalizada y completada).
- La pantalla de mensajes comunica junto al compositor que mensajes/adjuntos se eliminan tras 30 días. Prueba de componente **24/24 PASS**, E2E headed **1/1 PASS** en 360/390/768/1440 px y capturas revisadas en móvil/escritorio. La política UI está implementada localmente, pero no se publicará hasta aplicar la migración manual en orden.
- La suite Playwright headed completa pasó **153/153** con Chromium visible, un worker y APIs simuladas en loopback (2.9 min). Actualiza el corte anterior paralelo 149/153 más 4/4 aislados; no representa validación live.

### Corte incremental · 06/12/2026 (E2E auth/launch-gate y filtro de planes TER-06)

- **Alcance y entorno:** todas las pruebas se ejecutaron en local (Vite `127.0.0.1:5174`, backend local con `DB_HOST=127.0.0.1`), con APIs sintéticas y hosts externos bloqueados. No se escribieron datos, no se ejecutaron mutaciones ni llamadas a Google en producción, y no se apuntó a la DB AWS ni se probó su estado.
- **Auth (`PUB-02`, `PUB-03`, `PUB-11`):** `tests/e2e/auth-critical-flows.spec.ts` pasó **5/5** en Chromium headed y loopback `127.0.0.1:5174` (login responsive `360/390/768/1440`, errores de autenticación y reto 2FA; crear contraseña con mismatch/success; recuperación con formulario vacío, `429`, error de red y respuesta genérica). Amplía cobertura behavioral E2E, pero **no** cierra revisión visual manual, autenticación real ni entrega de correo.
- **Puerta de lanzamiento (`TER-04`):** `tests/e2e/therapist-session-launch-gate.spec.ts` pasó **9/9** headed local con API interceptada (validación responsive/capturas a `390` y `1440`, estado virtual `EN_CURSO` con Meet pendiente y reintentos, URL válida interceptada sin abrir proveedor, destino al panel terapéutico y terminal/presencial). Mueve `TER-04` de `Pendiente` a **Parcial** (no `Revisada`/live).
- **Filtro de planes (`TER-06` · P1 acceso clínico):** se agregó filtro en `PacientesService` para que `TERAPEUTA` solo vea planes cuyo `id_usuario` coincide con el terapeuta autenticado (`PADRE` conserva su comportamiento). Backend `build` **PASS**. `tests/backend/family-plan-visibility.test.ts` quedó **3/4**: falla un caso al importar `@electric-sql/pglite` (`ERR_MODULE_NOT_FOUND`) porque la dependencia está en `backend/node_modules` y el test corre desde raíz. Se consumieron **3 rondas de Antigravity** en esta pieza y queda **detenida**; **no** se declara privacidad cerrada (falta resolver fixture/resolución y prueba aislada de ruta/handoff DB). Servicio no desplegado ni probado con DB live.
- **Conteos de matriz (`08-matriz-qa-vistas-2026-12-05.md`):** tras mover únicamente `TER-04` de `Pendiente` a `Parcial`, los totales vigentes pasan de `64 / 17 / 47` a **64 vistas**, **18 parciales**, **46 pendientes**, todavía **63 con E2E** y **`SYS-01` sin E2E**.
- **Bloqueos vigentes:** el intento directo de conexión PostgreSQL remota no quedó disponible/confirmado (no afirmar que pasó); según la documentación vigente, el puerto local no está publicado en EC2 y un túnel Session Manager requiere plugin local. Siguen abiertos el P1 de acceso clínico/fixture DB de handoff, la migración manual de retención y la validación live.


### Corte incremental · 06/12/2026 (PAD-11 agenda familiar, purga de retención y revisión integración/ML/PDF)

- **Entorno y alcance:** sin conexión a PostgreSQL de producción, sin escrituras reales y sin llamadas externas. Todas las comprobaciones de este corte corresponden a evidencia local/aislada.
- **PAD-11 agenda familiar (evidencia local sintética):** Playwright headed local con APIs sintéticas pasó **6/6 PASS** para disponibilidad, éxito sintético y conflicto `409`/recuperación en `390×844` y `1440×900`. La inspección de capturas detectó que el error `409` se ocultaba/superponía; se movió al footer como fila independiente y la revisión final confirmó alerta, acciones y ayudas dentro del viewport y sin solapamientos. Su estado sigue **Parcial** (sin API live, sin cita persistida, tablet `768` no revisada para este flujo); no cambia el total de la matriz.
- **Purga de retención (evidencia local aislada vs. producción):** backend `build` **PASS**; `privacy-retention.test.ts` y `whatsapp.test.ts` en conjunto **58/58 PASS** con configuración aislada y tests de BD omitidos. La primera transacción confirma purgas de PII/transcripciones aun si falta `public.purge_stale_mensajes()`, y la segunda falla y propaga el error; no se elude RLS ni se borran mensajes directamente. En producción, el estado/migración sigue **no verificado / no aplicado** en este corte: **no desplegar** esta ruta antes de aplicar y confirmar la migración.
- **Integraciones externas, ML y plan PDF:** pruebas live de Google/Gmail/WhatsApp/Gemini **no ejecutadas**; modelo Wav2Vec live **no verificado**; el predictor sigue **fail-closed** y requiere artefacto/cohorte/aprobación. El plan PDF original contiene contradicciones vigentes con `AGENTS.md`/código sobre Meet T-5 y evaluación acústica/diagnóstico, por lo que debe recibir errata o documento revisado antes de uso clínico.
- **Conteos de matriz vigentes:** se mantienen **64 vistas**, **18 parciales**, **46 pendientes**, **63 con E2E** y **`SYS-01` sin E2E**.

### Corte incremental · 07/12/2026 (PAD-11 política de 24 h para cancelar/reprogramar)

- **Acuerdo registrado:** `PADRE` puede cancelar o reprogramar citas con **24 horas o más** de anticipación; `ADMIN` y `TERAPEUTA` conservan su flujo habitual.
- **Implementación y reglas de dominio:** la política de dominio permite exactamente 24 h, rechaza 1 ms menos, citas pasadas o fechas inválidas, y exime a `ADMIN`/`TERAPEUTA`. El backend revalida al cancelar y al reprogramar, incluida la revalidación después de bloquear la fila; la UI familiar oculta cancelar y reprogramar cuando `puede_editar=false`.
- **Evidencia del corte:** `npm --prefix backend run build` **PASS**; Playwright headed `parent-agenda-ux.spec.ts` filtrada por política de 24 horas **1/1 PASS** con API sintética; `node --experimental-strip-types --test tests/backend/family-appointment-change-policy.test.ts` **7/7 PASS** (se corrigió la aserción para detectar sentencias DML al inicio y no confundir `SELECT ... FOR UPDATE`).
- **Límites:** sin DB remota, sin proveedores externos y sin escrituras. `PAD-11` permanece **Parcial** y no cambian conteos ni prioridades.

### Corte incremental · 06/12/2026 (TER-05, critical-visual-audit, PAD-12, valoraciones, handoff y retención)

- **Entorno y alcance:** sin conexión ni escrituras a PostgreSQL de producción ni llamadas a Google, Gmail, Meta/WhatsApp, Gemini o ML externo. AWS MCP `run_script` sigue respondiendo `Unknown tool: aws___run_script`, por lo que la cuenta AWS no se validó en este corte.
- **Playwright headed `critical-visual-audit.spec.ts`:** **10/10** en `PAD-05`, `TER-03`, `TER-06`, `TER-08` y `ADM-05` a `390×844` y `1440×900`; APIs sintéticas, hosts externos bloqueados e inspección de las 10 capturas. Todas mantienen su estado actual (**Parcial**) y no modifican conteos.
- **PAD-12 (`/padre/mensajes`):** `tests/e2e/family-messages-tablet-layout.spec.ts` **1/1** headed a `768×900`; placeholder/metadatos visibles, scroll interno, estilos del input sin doble contorno y captura revisada. El defecto de recorte anterior no se reprodujo en este corte; `PAD-12` sigue **Parcial** porque falta revisar todos los viewports/estados.
- **TER-05 (`/terapeuta/agenda`):** `tests/e2e/therapist-agenda-mobile.spec.ts` **3/3** headed con APIs sintéticas loopback, un solo diálogo, panel del plan `>=90%` del ancho útil del cuerpo del modal, sin overflow y capturas del plan expandido inspeccionadas en `360×800`, `768×900` y `1440×900` con fixture `Treatment` sintético corregido tras descubrir que el fixture anterior no seguía el DTO; el producto actual ya ocupa el ancho útil del modal y no se cambió UI. Pasa de `Pendiente` a **Parcial** (la vista completa de Agenda sigue pendiente de revisión de todos sus estados; no `Revisada`).
- **API `/api/v1/valoraciones`:** `requireRoles(['TERAPEUTA'])`, `ADMIN`/`PADRE`/`SOPORTE` devuelven `403` antes de DB y `TERAPEUTA` `200` con scope; backend `build` **PASS** y `admin-clinical-readonly.test.ts` **7/7 PASS** en ejecución aislada.
- **`family-plan-visibility.test.ts`:** reintentada desde backend sigue **3/4**; el caso PGlite falla `ERR_MODULE_NOT_FOUND` porque el test ubicado en raíz no resuelve la devDependency instalada bajo `backend/node_modules`; **no** declarar handoff/privacidad cerrados.
- **Retención:** `privacy-retention.test.ts` + `whatsapp.test.ts` **58/58 PASS** y backend `build` **PASS** en entorno aislado; las pruebas BD se omitieron. No aplicar cambios a producción.
- **Conteos de matriz vigentes (`08-matriz-qa-vistas-2026-12-05.md`):** **64 vistas**, **19 parciales**, **45 pendientes**, **63 con E2E** y **`SYS-01` sin E2E**.
- **Requisitos pendientes (separados de la evidencia sintética local):** fixture DB handoff, migración manual de retención, integración de proveedores, modelo Wav2Vec/predictor y el resto de vistas (**45** por revisar visualmente).

### Corte incremental · 06/12/2026 (`/admin/usuarios`, `/admin/cuentas` y protección single-modal)

- **Entorno y alcance:** cero DB, sin mutaciones de API, sin producción y sin proveedores externos (APIs sintéticas).
- **`/admin/usuarios`:** modal de detalle protegido de cierre por backdrop durante 400 ms tras abrir; E2E headed Chromium con APIs sintéticas **3/3 PASS** a `360×800`, `768×900` y `1440×900`. Se verificó apertura por doble clic de detalle y edición y exactamente un diálogo.
- **`/admin/cuentas`:** modales detalle e hijos tienen protección equivalente; E2E headed Chromium con APIs sintéticas **1/1 PASS** (`tests/e2e/critical-ux.spec.ts` filtrada por el flujo `single-modal`): doble clic en detalle e hijos, un diálogo persistente tras esperar 450 ms y backdrop que vuelve a cerrar después del intervalo.
- **Higiene de diff:** `git diff --check` **PASS** para los archivos de esta corrección.
- **Conteos de matriz vigentes (`08-matriz-qa-vistas-2026-12-05.md`):** sin cambios (**64 vistas**, **19 parciales**, **45 pendientes**); estas pruebas no equivalen a una inspección visual completa.

### Corte incremental · 06/12/2026 (ADM-03 `/admin/pacientes`)

- **Playwright headed del flujo `ADM-03`:** **3/3 PASS** en Chromium (`tests/e2e/admin-patient-reactivation.spec.ts`), con APIs interceptadas y host externo bloqueado; una reactivación sintética por escenario y sin DB, producción ni proveedores.
- **Capturas revisadas:** **9 capturas** de lista, perfil y confirmación a `360×800`, `768×900` y `1440×900` en `frontend/output/playwright/admin-pacientes/`; sin overflow horizontal y con diálogos principales visibles.
- **Hallazgos corregidos en `AdminPacientes.tsx`:** el badge `Inactivo` cambió de `teal` a `gray` en tarjetas y tabla; el contador ahora maneja singular/plural.
- **Verificación local:** `npm --prefix frontend run typecheck` **PASS**; `npm --prefix frontend run build` **PASS** (**2148 módulos transformados**); `git diff --check` **PASS**.
- **Estado y alcance:** `ADM-03` queda **Parcial** porque falta revisar estados vacíos, error, búsqueda y comportamiento live; los conteos vigentes de matriz (`08-matriz-qa-vistas-2026-12-05.md`) pasan a **64 vistas**, **20 parciales**, **44 pendientes**, **63 con E2E** y **`SYS-01` sin E2E**, sin implicar que las **64 vistas** estén auditadas.

### Corte incremental · 06/12/2026 (ADM-06 `/admin/solicitudes` y bloqueo de fixture en ADM-04)

- **Playwright headed del flujo `ADM-06`:** **3/3 PASS** en Chromium (`tests/e2e/admin-solicitudes-visual.spec.ts`) a `360×800`, `768×900` y `1440×900` usando fixtures GET sintéticos; hosts externos bloqueados, todos los métodos de escritura bloqueados, sin mutaciones ni persistencia/datos live.
- **Capturas revisadas:** **6 capturas** bajo `frontend/output/playwright/admin-solicitudes/`; sin overflow horizontal. La nota de retención indica correctamente que las solicitudes pendientes persisten hasta su revisión y que nombres, apellidos y correo de las aprobadas se purgan a los 30 días tras la revisión. El detalle usa layout responsivo de panel único en móvil y lista/detalle dividido en escritorio.
- **Corrección visual verificada:** el ajuste en `SolicitudDetalle.tsx` hace que solo la tarjeta `Correo` abarque ambas columnas desde `sm+`, manteniendo una columna en móvil (corregido y reverificado). El E2E incluye aserción de bounding-box en tablet/escritorio y se reejecutó headed con APIs sintéticas de solo lectura: **3/3 PASS**. Se re-revisaron las capturas actualizadas de detalle a `360×800` y `1440×900`: sin overflow, correo legible en una línea en escritorio y controles visibles.
- **Verificación local:** `npm run typecheck`, `npm run build` (**2148 módulos**) y `git diff --check` **PASS** tras esta corrección.
- **Estado y alcance:** `ADM-06` pasa de `Pendiente` a **Parcial**; los conteos vigentes de matriz (`08-matriz-qa-vistas-2026-12-05.md`) pasan a **64 vistas**, **21 parciales**, **43 pendientes**, **63 con E2E** y **`SYS-01` sin E2E**, sin implicar que las **64 vistas** estén auditadas. `ADM-04` (`/admin/citas`) permanece **Pendiente** por un bloqueo de fixture de prueba (`apiClient.page` espera un arreglo JSON crudo y usa `X-Total-Count`, mientras que el fixture actual devuelve `{items,total}`), sin defecto de producto confirmado.

### Corte incremental · 06/12/2026 (PAD-12 `/padre/mensajes` y TER-07 `/terapeuta/mensajes`)

- **PAD-12 (`/padre/mensajes`):** `tests/e2e/family-messages-visual.spec.ts` **2/2 PASS** headed a `360×800` y `1440×900` con APIs sintéticas de solo lectura, hosts bloqueados, escrituras rechazadas (**0** observadas) y **4 capturas** revisadas en `frontend/output/playwright/messages-padre/` (lista/hilo, compositor accesible, envío en blanco deshabilitado, diálogos emoji/adjunto abrir/cerrar sin enviar/subir, controles `>=44px`, sin overflow). `tests/e2e/family-messages-tablet-layout.spec.ts` permanece **1/1 PASS** headed a `768×900`. `PAD-12` sigue **Parcial** (faltan estados completos e integración live).
- **TER-07 (`/terapeuta/mensajes`):** `tests/e2e/therapist-messages-visual.spec.ts` **2/2 PASS** headed a `768×900` y `1440×900` con APIs sintéticas de solo lectura, hosts externos bloqueados y **0** escrituras; **4 capturas** revisadas en `frontend/output/playwright/messages-terapeuta/`. El hallazgo inicial en `768×900` (placeholder recortado y dock de Ashi solapando metadatos del compositor) se corrigió con `min-height: 64px` exclusivo de terapeuta bajo `1024px` y moviendo el dock al área segura inferior izquierda del portal profesional desde `768px`, con aserciones E2E de `>=44px`, altura/scroll del textarea, sin solape del dock con compositor o navegación lateral y sin overflow. Reejecución **2/2 PASS**; `typecheck`, `build` (**2148 módulos**) y `git diff --check` **PASS**. `TER-07` pasa de `Pendiente` a **Parcial**.
- **Alcance compartido y conteos:** el cambio de breakpoint del dock es compartido por los portales profesionales (verificado en terapeuta, mensajería familiar sin impacto, tablet de `ADMIN`/`SOPORTE` pendiente de auditar), sin escrituras en producción ni proveedores. Los conteos vigentes de matriz (`08-matriz-qa-vistas-2026-12-05.md`) pasan a **64 vistas**, **22 parciales**, **42 pendientes**, **63 con E2E** y **`SYS-01` sin E2E**.

### Corte incremental · 06/12/2026 (PAD-04, PAD-06, SOP-01 y SOP-02)

- **Playwright headed combinado:** **15/15 PASS** en Chromium con fixtures sintéticos GET de solo lectura, hosts externos bloqueados y **0** escrituras.
- **PAD-04 (`/padre/recorrido`) y PAD-06 (`/padre/seguimiento`):** **8/8 PASS** en `360×800`, `390×844`, `768×1024` y `1440×900`.
- **FamilyTopNav:** **2/2 PASS** confirmando la pestaña activa correcta en recorrido/seguimiento y agenda.
- **SOP-01 (`/soporte`, `/soporte/incidencias`) y SOP-02 (`/soporte/incidencias/:id`):** **5/5 PASS** con estados vacío/error y lista-detalle-retorno en `360×800`, `390×844`, `768×1024` y `1440×900`.
- **Capturas y corrección:** se revisaron las capturas de recorrido/seguimiento móvil y escritorio y las capturas de soporte registradas; se corrigió el botón «Actualizar el camino» de menos de `44px` a mínimo `44×44` px y se volvieron a pasar las aserciones de tamaño en todos los viewports.
- **Compilación, estado y alcance:** `frontend build` **PASS** (**2148 módulos**). `PAD-04`, `PAD-06`, `SOP-01` y `SOP-02` pasan de `Pendiente` a **Parcial** (no `Revisada`) porque esta evidencia solo cubre los estados y viewports descritos, sin validación live. Los conteos vigentes de matriz (`08-matriz-qa-vistas-2026-12-05.md`) pasan a **64 vistas**, **34 parciales**, **30 pendientes**, **63 con E2E** y **`SYS-01` sin E2E**.

### Corte incremental · 06/12/2026 (PAD-07 y PAD-08)

- **PAD-07 (`/padre/evaluacion`):** `tests/e2e/family-initial-evaluation-visual.spec.ts` pasó **4/4 PASS** en Playwright headed (Chromium) a `360×800`, `390×844`, `768×1024` y `1440×900`, con fixture `PADRE` sintético, loopback con `GET`/`HEAD` interceptados, hosts externos bloqueados, mutaciones `405` y **0** escrituras. Valida contenido informativo, aviso explícito de que no aplica pruebas ni guarda clínica, tarjetas de sesión, controles sin captura de voz, botón de agenda `>=44×44` px y sin overflow. Se inspeccionaron las capturas de `360` y `1440`. `PAD-07` pasa de `Pendiente` a **Parcial** (no `Revisada`/live).
- **PAD-08 (`/padre/reportes`):** se creó `tests/e2e/family-reports-visual.spec.ts`; primera y segunda ejecución produjeron **2/6 PASS** (estado vacío y error/reintento). Los cuatro viewports comprueban encabezado, contador, fila de Mateo, ocultamiento de otro hijo, altura `>=44` px y sin overflow, pero falla al verificar el texto del reporte dentro del modal porque el fixture `GET /citas/:id` carece de `id_sesion`, que `SessionActions` usa para cargar sesión/reporte (fixture incompleto, no defecto de producto confirmado). Se revisó la captura móvil de `360×800`. El test **no se acepta como PASS**, `PAD-08` permanece **Pendiente** y el próximo paso es corregir el fixture (sin nuevas rondas de Antigravity en esta actualización).
- **Conteos vigentes:** **64 vistas**, **35 parciales**, **29 pendientes**, **63 con E2E** y **`SYS-01` sin E2E** (sin cambio de conteos por `PAD-08`).

### Corte incremental · 06/12/2026 (TER-10)

- **TER-10 (`/terapeuta/valoraciones`):** `tests/e2e/therapist-reviews-visual.spec.ts` pasó **6/6 PASS** en Playwright headed (Chromium) en `360×800`, `390×844`, `768×1024` y `1440×900` con dos comentarios sintéticos y media `4.5/5`, estado vacío y error `500` con reintento/recuperación. Todas las APIs `GET` conocidas fueron interceptadas con fixtures loopback; `GET`/`HEAD` de API desconocidos bloqueados con asserts vacíos, hosts externos bloqueados, mutaciones `405` y **0** escrituras. Se inspeccionaron las capturas de `360×800`, `1440×900` y `empty`. No hubo backend/DB ni proveedor real (falta validación live). `TER-10` pasa de `Pendiente` a **Parcial** (no `Revisada`).
- **Conteos vigentes:** **64 vistas**, **36 parciales**, **28 pendientes**, **63 con E2E** y **`SYS-01` sin E2E**.

### Corte incremental · 06/12/2026 (PAD-09 y TER-11)

- **PAD-09 (`/padre/config`):** `tests/e2e/family-settings-visual.spec.ts` pasó **2/2 PASS** en Playwright headed (Chromium) a `360×800` y `1440×900`, recorriendo Cuenta, Hijos, Notificaciones, Privacidad y Seguridad, y capturando Cuenta, Hijos y Privacidad; con fixtures `PADRE` e hijo sintéticos, loopback `GET`/`HEAD`, APIs `GET` desconocidas en `404`, hosts externos bloqueados, mutaciones en `405`, **0** `GET` desconocidos y **0** escrituras. Se revisaron las capturas de cuenta móvil/escritorio, hijos móvil y privacidad móvil/escritorio sin overflow horizontal. `PAD-09` pasa de `Pendiente` a **Parcial** (no `Revisada`/live).
- **TER-11 (`/terapeuta/config`):** `tests/e2e/therapist-settings-visual.spec.ts` se ejecutó en `360×800` y `1440×900`, pero ambas pruebas fallan antes de completar el flujo porque el locator busca por texto el correo `terapeuta@example.test`, que es el valor de un `input` y debe usar `getByDisplayValue` para corregirlo (no es defecto de producto confirmado). Se inspeccionaron las capturas de fallo del perfil en ambos viewports: perfil legible y sin overflow horizontal; las otras pestañas aún no se verificaron. `TER-11` pasa de `Pendiente` a **Parcial** solo por revisión visual parcial (no declarar el test `PASS`; sin validación live). Próximo paso: corregir ese selector y ejecutar las cuatro pestañas.
- **PAD-08 (`/padre/reportes`):** se reitera que sigue **Pendiente** y su spec (`tests/e2e/family-reports-visual.spec.ts`) **no se acepta como PASS** por fixture de cita sin `id_sesion`; no se mueven conteos por `PAD-08`.
- **Conteos vigentes:** **64 vistas**, **38 parciales**, **26 pendientes**, **63 con E2E** y **`SYS-01` sin E2E**.

### Corte incremental · 06/12/2026 (ADM-01 `/admin` y `/admin/dashboard`)

- **ADM-01 (`/admin`, `/admin/dashboard`):** se corrigió exclusivamente el fixture de `tests/e2e/admin-dashboard-visual-readonly.spec.ts` para incluir `paciente_nombre` y `terapeuta_nombre`; `frontend/src` no cambió. La spec Playwright headed pasó **4/4 PASS** en Chromium en `/admin` a `360×800`, `768×900` y `1440×900`, y en el alias `/admin/dashboard` a `1440×900`, con `GET` sintéticos loopback, hosts externos bloqueados, mutaciones bloqueadas con `405` y **0** escrituras. Se revisaron las capturas de `360` y `1440` y ahora la tarjeta muestra **Lucía Prueba** y **Sofía Terapeuta**, sin overflow aparente. `ADM-01` pasa de `Pendiente` a **Parcial** (no `Revisada`/live).
- **Conteos vigentes:** **64 vistas**, **39 parciales**, **25 pendientes**, **63 con E2E** y **`SYS-01` sin E2E**.

### Corte incremental · 06/12/2026 (PAD-10 `/padre/psicologos`)

- **PAD-10 (`/padre/psicologos`):** se creó `tests/e2e/family-therapist-directory-visual.spec.ts` y pasó **7/7 PASS** en Playwright headed (Chromium) en `360×800`, `390×844`, `768×1024` y `1440×900`, con directorio de 3 terapeutas sintéticos, controles de agendar `>=44×44` px sin overflow, estados vacío y error con reintento, y apertura/cierre de `BookingDialog` sin confirmar ni crear cita. Todo `GET`/`HEAD` se interceptó con fixtures loopback, `GET`/`HEAD` de API no conocidos respondieron `404`, hosts externos quedaron bloqueados, mutaciones respondieron `405` y el contador de escrituras fue **0** (sin backend, base de datos, proveedores, credenciales ni datos reales). Se inspeccionaron visualmente 5 capturas (directorio móvil `360`/`390`, tablet `768`, escritorio `1440` y estado vacío desktop), legibles y sin overflow. `PAD-10` pasa de `Pendiente` a **Parcial** (no `Revisada`/live; agendar y comprobar disponibilidad contra un backend de prueba aislado siguen sin validación).
- **Conteos vigentes:** **64 vistas**, **40 parciales**, **24 pendientes**, **63 con E2E** y **`SYS-01` sin E2E** (el conteo E2E queda en 63 porque `PAD-10` ya tenía smoke/navegación).

### Corte incremental · 07/12/2026 (PAD-14 `/padre/incidencias`)

- **PAD-14 (`/padre/incidencias`):** se creó `tests/e2e/family-incidents-visual.spec.ts` y pasó **4/4 PASS** en Playwright headed (Chromium): formulario `PADRE` a `360×800`, `768×1024` y `1440×900`, e historial vacío con error `500`, reintento y recuperación. Verifica asignación automática a terapeuta relacionado para el tipo `Datos de mis hijos`, advertencia contra contraseñas/datos clínicos, descripción con `maxlength` `600`, habilitación del botón al llenar datos (nunca se pulsa), botones táctiles `>=44×44` y ausencia de overflow. Todo `GET`/`HEAD` conocido se sirvió solo por fixtures loopback, API desconocida respondió `404`, hosts externos quedaron bloqueados, mutaciones respondieron `405` y hubo **0** solicitudes de escritura (sin backend, base de datos, proveedores, credenciales ni datos reales). Se revisaron 4 capturas (móvil con formulario completado, tablet, escritorio y escritorio historial vacío), legibles y sin overflow. `PAD-14` pasa de `Pendiente` a **Parcial** (sin validación live ni envío real del ticket).
- **Conteos vigentes:** **64 vistas**, **41 parciales**, **23 pendientes**, **63 con E2E** y **`SYS-01` sin E2E** (el conteo E2E queda en 63 porque `PAD-14` ya tenía smoke).

### Corte incremental · 07/12/2026 (PAD-12 y TER-07 · área táctil de quitar adjunto en mensajería)

- **Cambio aplicado:** `.message-file-pill button` en `workspace.css` se ajustó a un área táctil de `44×44` px con icono centrado y foco visible con tokens.
- **E2E combinado:** `tests/e2e/family-messages-visual.spec.ts` y `tests/e2e/therapist-messages-visual.spec.ts` pasaron **4/4 PASS** en Playwright headed (Chromium) al final. Ambos specs seleccionan un archivo local/sintético, validan que «Quitar archivo» mida `>=44×44` px, lo pulsan y verifican que desapareció; no envían mensajes ni suben archivos, sin proveedor real. Se usaron fixtures sintéticos, con escritura en la red interceptada/contada y **0** escrituras.
- **Capturas revisadas:** se inspeccionaron visualmente las capturas de `PADRE` móvil (`360×800`) y `TERAPEUTA` tablet (`768×900`); el chip no se deforma de forma problemática y no hay overflow.
- **Estado y conteos vigentes:** `PAD-12` y `TER-07` se mantienen en **Parcial** (no se amplía el alcance de vistas). **Conteos vigentes:** **64 vistas**, **41 parciales**, **23 pendientes**, **63 con E2E** y **`SYS-01` sin E2E**.

### Corte incremental · 07/12/2026 (TER-03 · gate de Meet y notificación al iniciar sesión)

- **E2E sintético (`TER-03`):** `tests/e2e/critical-ux.spec.ts` con grep `2a|2b` pasó **2/2 PASS** en Playwright headed (Chromium). Cubre ocultar «Abrir Google Meet» para cita completada, cancelada, pendiente o con URL ausente, y mostrarlo para cita `VIRTUAL` + `CONFIRMADA` + URL válida aunque `estado_sesion` sea `NO_INICIADA`. La navegación a `meet.google.com` se resuelve con página de prueba local/sintética y no hay `POST` de sesión ni de notificación.
- **Backend y pruebas:** `npm run build` del backend **PASS**. `tests/backend/session-handoffs.test.ts` filtrado a los dos casos de inicio/aviso transaccional pasó **2/2 PASS** (sintéticos sin DB): confirma `COMMIT` conjunto de `EN_CURSO` y `SESION_INICIADA`, y rollback de `EN_CURSO` si falla la persistencia del aviso. `tests/backend/meet-gate.test.ts` **no se ejecutó** porque inserta/elimina registros y exige `ENVIRONMENT=test`, host PostgreSQL local y DB con sufijo `_test`/`_e2e` (entorno aislado no confirmado en esta actualización).
- **Revisión estática (sin live ni proveedor externo):** confirmado en `backend/src/modules/citas/citas.service.ts` que la familia no recibe `meet_url` hasta `estado_sesion = EN_CURSO` (solo muestra «Entrar» en `EN_CURSO` y refresca periódicamente). El terapeuta puede abrir desde `ActiveClinicalSessionPage` antes de iniciar si la cita está confirmada y hay URL `meet.google.com` válida; `ScheduledSessionLaunchGate` abre tras iniciar (decisión/comportamiento a conservar o revisar, no defecto confirmado, ya que el requisito explícito es que el botón solo exista cuando Meet ya tiene URL). La notificación interna al inicio usa clave idempotente y no depende de preferencias; no se probó entrega a un proveedor externo.
- **Riesgo estático separado:** `meet.service.ts` trata HTTP no exitoso de Google como `null` y el fallback de Calendar podría crear evento duplicado ante `5xx` ambiguo (sin incidente de producción confirmado).
- **Estado y conteos vigentes:** `TER-03` permanece **Parcial**. **Conteos vigentes al cierre de esta nota:** **64 vistas**, **42 parciales**, **22 pendientes**, **63 con E2E** y **`SYS-01` sin E2E** (ver corte más reciente de la matriz).

### Corte incremental · 07/12/2026 (handoff TERAPEUTA y concurrencia en SOPORTE)

- **TERAPEUTA y acceso clínico tras reasignación/cierre:** `clinical-access.ts` ahora impide que una sesión introductoria histórica otorgue acceso al expediente cuando el paciente tiene un plan activo a cargo de otro terapeuta. El terapeuta anterior conserva solo sus sesiones/reportes propios; pierde roster, expediente y capacidad de crear otro plan, incluso tras cierre del plan. Los casos PGlite de handoff/cierre, acceso clínico de solo lectura y visibilidad familiar pasaron **13/13**; backend `build` **PASS**. Sin conexión a PostgreSQL remoto.
- **SOPORTE y notas tras reasignación:** lectura y respuesta ahora bloquean la fila del ticket y comprueban `area_destino = SOPORTE_TECNICO` dentro de la misma transacción que consulta/inserta notas. Si el ticket ya fue reasignado, GET y POST responden 404 y el conteo de notas no cambia. `tests/backend/soporte.test.mjs` **9/9 PASS** con PGlite y backend `build` **PASS**. Métodos genéricos de Administración, solicitantes y escalamiento conservados.
- **Alcance y riesgos externos:** las pruebas fueron locales/sintéticas; no se llamó a Google, Gmail, Meta, Gemini ni producción. Las funciones `isConfigured()` de Google reflejan variables presentes, no validan el refresh token; el último `invalid_grant` observado el 05/12 no se revalidó en este corte. Requiere OAuth vigente para verificar Calendar/Meet/Gmail realmente.
- **Conteos de matriz vigentes:** 64 vistas, 42 parciales, 22 pendientes, 63 con E2E y `SYS-01` sin E2E; esta corrección de backend no altera el estado visual de las vistas.

### Corte incremental · 07/12/2026 (ADM-11 · auditoría y seguridad)

- **Revisión visual/funcional:** `tests/e2e/admin-audit-visual.spec.ts` pasó **5/5** headed a `360×800`, `768×900` y `1440×900`; cubre categorías, búsqueda, detalle, foco de retorno, error/reintento y vacío con fixtures sintéticos, hosts externos bloqueados y **0** escrituras. Se revisaron capturas de móvil, tablet y escritorio.
- **Hallazgo y pulido móvil:** a `360px` se truncaban los cuatro KPI. Se añadieron etiquetas breves “Eventos”, “Creados”, “Cambios” y “Bajas”, dejando títulos completos y notas visibles desde `sm+`; los grupos mantienen el nombre accesible completo. La vista oculta texto sintético extra de email y clínica; la proyección backend allowlist excluye esos campos antes de devolver el payload.
- **Verificación:** frontend `typecheck`, `check:frontend` (**608 archivos**), `npm test` (**24 routing + 743 componentes**), `build` (**2148 módulos**) y `git diff --check` **PASS**. Sin consultas live ni llamadas a proveedores.
- **Estado y conteos:** `ADM-11` pasa de **Pendiente** a **Parcial**; no se marca revisada en producción. Matriz actualizada a **64 vistas, 43 parciales, 21 pendientes, 63 con E2E**, `SYS-01` sin E2E.

### Corte incremental · 07/12/2026 (TER-12 · actividad clínica y práctica)

- **Bug corregido:** el host UTC podía mostrar la fecha de práctica un día después. Se fija America/Lima; también se evita presentar “Cargando datos…” y paneles sin selección cuando no hay pacientes activos, limpiando cualquier selección que ya no corresponda a un paciente activo.
- **Evidencia:** test de componente 4/4, E2E headed 3/3 con fixtures locales; npm test (24 routing + 745 componentes), check:frontend (608 archivos), typecheck, builds frontend (2148 módulos) y backend PASS. Suite ML con el entorno del proyecto 39/39 PASS.
- TER-12 pasa a Parcial; los totales vigentes son 64 vistas, 44 parciales, 20 pendientes y 63 con E2E. No hubo llamadas a producción, PostgreSQL remoto, Calendar/Gmail/Meet, Meta ni Gemini.

### Corte incremental · 07/12/2026 (PAD-02 · bienvenida familiar)

- **Inspección visual completada:** se revisaron capturas de 390×900, 768×900 y 1440×900, estado vacío, error de progreso con Reintentar y recuperación con el mundo cargado. Los estados se leen bien y no muestran overflow horizontal.
- **E2E:** family-welcome-flow.spec.ts pasó 7/7 headed en Chromium con perfiles, CTA de registro, error/reintento y fixtures sintéticos; las mutaciones están bloqueadas. No se accedió a la base ni a proveedores.
- PAD-02 pasa de Pendiente a Parcial; conteos vigentes: 64 vistas, 45 parciales, 19 pendientes y 63 con E2E.

### Corte incremental · 07/12/2026 (TER-11 · configuración del terapeuta)

- El E2E headed pasó **2/2** en **360×800** y **1440×900** y recorrió Perfil, Disponibilidad, Notificaciones y Seguridad. Se inspeccionaron las ocho capturas; no se enviaron cambios de perfil, switches ni contraseñas.
- Se corrigió el test que buscaba un input por texto y se añadieron labels accesibles a Idiomas y Sobre mí. API sintética loopback, mutaciones bloqueadas, **0 escrituras** y **0 GET desconocidos**.
- typecheck, check:frontend, build (2148 módulos) y npm test (24 rutas + 745 componentes) **PASS**. TER-11 sigue Parcial por falta de validación live; conteos vigentes: **64 vistas, 45 parciales, 19 pendientes, 63 con E2E**.

### Corte incremental · 07/12/2026 (TER-13 · incidencias del terapeuta y P1 de estado)

- **E2E visual/funcional (`TER-13`):** `tests/e2e/therapist-incidents-visual.spec.ts` pasó **5/5 PASS headed** (mobile `360x800`, tablet `768x1024`, desktop `1440x900`; panel/detalle/nota/cierre y foco; historial 500/reintento/vacío; formulario con destino automático sin enviar), con fixtures loopback, hosts externos bloqueados, mutaciones en 405, **0 escrituras y 0 GET desconocidos**, y revisión manual de capturas.
- **Hallazgo y corrección P1 en `PATCH /incidencias/:id/estado`:** `ADMIN` conserva alcance global; `TERAPEUTA` queda restringido a área `TERAPEUTA` y ticket asignado; `PADRE` y `SOPORTE` quedan denegados en el endpoint genérico (`SOPORTE` conserva su endpoint dedicado). Suite aislada `npm run test:incidencias` **12/12 PASS** usando PGlite.
- **Accesibilidad:** mejoras en tabs, filtros/búsqueda y retorno del foco, sin cambios de estilo.
- **Verificación de build y suites:** `npm test` frontend **PASS** (24 routing + 745 componentes), `npm run check:frontend` **PASS** (608 archivos), `npm run typecheck` completo frontend/backend **PASS** y `npm run build` backend/frontend **PASS** (2148 módulos).
- **Estado y conteos:** `TER-13` queda **Parcial** (no validación live, sin tocar DB real ni proveedores). Conteos vigentes: **64 vistas, 46 parciales, 18 pendientes, 64 con E2E** (`SYS-01` sin E2E).

### Corte incremental · 07/12/2026 (siguiente lote PADRE/ADMIN)

- `PAD-08`, `ADM-08` y `ADM-12` ya tienen evidencia headed revisada en móvil/tablet/escritorio; cada una queda **Parcial**, sin atribuirle validación live.
- Cobertura del lote: reportes familiares **6/6**, operación/incidencias ADMIN **6/6**, configuración ADMIN **4/4**. Se corrigieron fixtures/assertions de PAD-08; asignación ADMIN valida terapeutas activos y paginación estable; las notas de soporte se leen/escriben bajo el mismo bloqueo transaccional y ámbito autorizado.
- `PAD-03/PAD-15` ya tienen E2E headed **7/7** entre ambas vistas, en móvil/tablet/escritorio; se revisaron las capturas. Ayuda valida ARIA, teclado y acceso a incidencias sin envío. Laberinto valida práctica libre sin persistencia, flujo recomendado con un POST interceptado, opciones deshabilitadas mientras habla la síntesis, y áreas táctiles/teclado. Pruebas de componente **7/7** también pasan.
- `ADM-09` auditado estáticamente: pantalla placeholder, sin API de autoría/publicación y con acceso ADMIN. Mantenerlo honesto; requiere decisión de producto antes de construir un catálogo.
- **Siguientes bloques:** corregir y probar el KPI/filtro de terapeuta en `TER-09`; completar la cobertura sintética de `SOP-03`; continuar las 12 vistas pendientes por prioridad; reauditar las 52 parciales; después correr regresión integrada y actualizar el inventario de dependencias.
- La matriz registra **64 vistas, 52 parciales y 12 pendientes**. `SYS-01` ya tiene E2E responsive por rol, sin validación live. WhatsApp/Google OAuth y validación clínica del ML no pueden cerrarse solo con cambios locales: faltan credenciales/configuración de proveedor y aprobación clínica. No se ejecutaron acciones contra producción.

### Corte incremental · 07/12/2026 (TER-09 · alcance de analítica)

- `GET /sesiones?solo_mias=true` ahora permite a TERAPEUTA filtrar por el terapeuta autenticado; sin el parámetro se conserva el listado existente. ADMIN y otros roles no pueden usar ese filtro.
- La evolución fonológica exige una sesión propia del terapeuta y filtra resultados al revisor autenticado; el endpoint no devuelve transcripciones ni observaciones clínicas. La denegación responde sin revelar si existe otro expediente.
- Verificación: pruebas backend dirigidas **5/5 PASS**, regresión aislada de handoff clínico **2/2 PASS**, E2E visual headed **4/4 PASS** en 360×800, 768×1024 y 1440×900 más estados vacío/error-reintento. Las capturas se inspeccionaron; APIs con fixtures sintéticos loopback, hosts externos bloqueados y mutaciones respondidas 405 (**0 escrituras**). Build backend, typecheck/build frontend y `check:frontend` PASS.
- `TER-09` queda **Parcial**: pruebas locales satisfactorias, sin datos reales ni revisión clínica. El corte queda en **64 vistas, 53 parciales y 11 pendientes**. El trabajo remoto contra producción sigue excluido.
- Próximo bloque: completar estados y autorización sintéticos de `SOP-03`, seguir las 11 pendientes por prioridad y reauditar las 53 parciales; después ejecutar regresión integrada y actualizar las dependencias/integraciones externas.

### Corte incremental · 07/12/2026 (SOP-03 · cuenta y seguridad de soporte)

- El spec `tests/e2e/support-account-settings-visual.spec.ts` pasó **7/7 headed Chromium**: estado 2FA desactivado, error/reintento, contraseña con mismatch (0 requests) y cambio exitoso interceptado, setup/confirmación 2FA inválida y exitosa, desactivación 2FA y foco/responsive en 360×800, 768×1024 y 1440×900.
- Las respuestas de `auth/me`, `auth/2fa/status`, `auth/change-password`, `auth/2fa/setup`, `auth/2fa/verify-setup` y `auth/2fa/disable` son sintéticas e interceptadas. Hosts externos se abortan; API desconocida responde 404/405; mutaciones locales fuera de `/api` se bloquean. No se accedió a DB, producción ni proveedor externo.
- Capturas de vista y flujo 2FA revisadas en `frontend/output/playwright/support-account-settings/`. No se detectó un fallo funcional que requiera cambiar la pantalla; el alcance queda **Parcial** al ser validación sintética, no una auditoría completa de cuenta.
- El corte queda en **64 vistas, 54 parciales y 10 pendientes**. Próximo: priorizar las pendientes P1 (`PUB-10`, `PAD-13`), completar auditorías de contenido público y revisar las 54 parciales antes de regresión integrada.

### Corte incremental · 07/12/2026 (PUB-10 · onboarding familiar)

- Se corrigió el mensaje: la cuenta y el enlace de activación llegan solo si el personal autorizado aprueba la solicitud. También se quitó el callback `onComplete` que simulaba una finalización inexistente; no se habilitó auto-registro ni se cambiaron recuperación/verificación.
- `tests/e2e/public-onboarding-visual.spec.ts` pasó **5/5 headed Chromium** en 360×800, 768×1024 y 1440×900, más navegación a login e inicio. Comprueba contenido real, CTA de WhatsApp y atributos de seguridad sin abrir el enlace, ausencia de formulario/registro y ausencia de tráfico API inesperado. APIs inesperadas y mutaciones locales se rechazan; hosts externos se bloquean. Capturas revisadas en `frontend/output/playwright/public-onboarding/`.
- Regresión dirigida: `tests/frontend/phase3-coherence.test.tsx` **35/35 PASS** y `npm run test:routing` **24/24 PASS**. No hubo llamadas a creación de cuentas, navegación a WhatsApp, DB ni proveedores externos.
- `PUB-10` queda **Parcial**: la validación no confirma que el número/canal de WhatsApp esté activo en Meta ni define redirección para una sesión ya autenticada que visite la ruta pública. El corte queda en **64 vistas, 55 parciales y 9 pendientes**.
- Próximo bloque P1: `PAD-13`; después abordar las 8 pendientes restantes y continuar la revisión de las 55 parciales, sin convertir placeholders o integraciones desconectadas en funciones aparentes.

### Corte incremental · 07/12/2026 (PAD-13 · Mundo ASHA y recompensas)

- Se corrigió la concordancia de `medalla/medallas`, se alineó `/padre/recompensas` con la vista de insignias existente y se etiquetó el contador como `intentos de nivel` para diferenciarlo de actividades lúdicas adaptativas.
- El backend ahora evita entregar XP de nuevo por repetir un nivel completado, conserva los intentos, calcula la medalla en la fecha de la primera completación de todos los niveles requeridos y valida sus números exactos. Se añadió cobertura pura de la política de recompensa.
- `tests/e2e/family-world-hub-visual.spec.ts` pasó **5/5 headed Chromium** (360×800, 768×1024, 1440×900, cambio de hijo, ruta de insignias y estados vacío/error-reintento) con fixtures sintéticos loopback, hosts externos bloqueados, mutaciones 405 y **0 escrituras**. Se revisó la captura `frontend/output/playwright/family-world-hub/rewards-insignias-desktop.png`.
- Backend `npm run build`, frontend `npm run typecheck`/`npm run build` (2148 módulos) y `git diff --check` **PASS**; tests puros `level-reward-policy.test.ts` **6/6 PASS**. Revisión independiente detectó y se corrigió el import de la prueba y la validación de niveles extras antes de ejecutar la suite.
- `PAD-13` queda **Parcial**: faltan 390 px, sesión real contra entorno aislado y revisión de otros estados de la experiencia. El progreso histórico existente no se recalculó; no hubo acceso a base remota ni proveedores. Conteos vigentes: **64 vistas, 56 parciales, 8 pendientes y 64 con E2E**.
- Siguiente lote: `PUB-12` a `PUB-17`, `PAD-16` y el placeholder `ADM-09`; después reauditar las **56 parciales**, completar regresión integrada en entorno aislado y cerrar las dependencias externas (WhatsApp, OAuth/Calendar/Gmail, Gemini y validación clínica del ML) con configuración y aprobaciones del responsable.

### Corte incremental · 07/12/2026 (PUB-12 a PUB-16 · contenido público)

- Recursos ahora describe con precisión sus fichas breves y filtros, sin tiempos de lectura que el contenido no sustenta; sus controles usan botones con `aria-pressed`. Ayuda busca sin distinguir acentos y mantiene estable el acordeón al filtrar. FAQ y Contacto explican que el enlace de activación llega si la solicitud es aprobada.
- ASHI se mantiene como demostración local y no envía preguntas a Gemini. «Sobre nosotros» requiere confirmación del responsable para la fecha de fundación y los datos del equipo. Se revisaron los enlaces WhatsApp sin abrirlos; la activación del canal en Meta sigue sin verificar.
- `tests/e2e/public-content-visual.spec.ts`: **15/15 headed Chromium**, cinco rutas × tres viewports (360×800, 768×1024, 1440×900); filtros, diálogo, búsqueda, acordeón, navegación, foco y textos revisados. Fixtures de API en loopback, hosts externos bloqueados, mutaciones rechazadas y cero escrituras. Diez capturas móvil/escritorio revisadas en `frontend/output/playwright/public-content/`; sin overflow horizontal.
- Reejecución de regresión frontend: `typecheck`, `check:frontend` (608 archivos), `build` (2148 módulos) y `npm test` (**24/24 rutas, 752/752 componentes**) **PASS**, después de completar Playwright para evitar concurrencia con los resultados.
- `PUB-12` a `PUB-16` pasan a **Parcial**, no Revisada: la prueba no valida login ni entrega real. El corte vigente pasa a **64 vistas, 61 parciales, 3 pendientes y 64 con E2E**. `PUB-17`, `PAD-16` y `ADM-09` siguen pendientes.
- La prueba exploratoria conjunta de `PUB-17`/`PAD-16` quedó incompleta por dos GET legítimos que faltaban en fixtures sintéticos (`/api/v1/terapeutas` y `/api/v1/admin/solicitudes-acceso`). No se confirmó fallo de producto ni hubo tráfico externo/escrituras. Se agotaron las tres rondas de Antigravity previstas para esa pieza; el spec que quedaba rojo se retiró y no se reporta como aprobado.
- Próximo: continuar con las vistas pendientes y reauditar las 61 parciales por prioridad; luego correr la regresión integrada. Mantener WhatsApp, OAuth/Calendar/Gmail, Gemini y validación clínica de ML como dependencias externas hasta reunir evidencia live y aprobaciones correspondientes.

### Corte incremental · 07/12/2026 (TER-06, PAD-05, TER-08 y ADM-05 · auditoría clínica)

- En TER-06, Codex revisó el handoff por lectura estática; no confirmó una vía para que un terapeuta anterior lea el roster/plan actual. Los planes se filtran por identidad del terapeuta y las sesiones/reportes se autorizan por reserva propia.
- Se corrigió el total de paginación de `pacientesService.tratamientos`: conteo sin `LIMIT/OFFSET` con el mismo filtro de paciente/terapeuta. Backend build **PASS** y pruebas PGlite `family-plan-visibility.test.ts` + `clinical-access-handoff.test.ts` **6/6 PASS**, sin conexión externa. TER-06 sigue **Parcial** hasta probar el handoff desde UI con dos terapeutas.
- Auditoría estática de PAD-05 no encontró fuga entre hijos ni acceso no autorizado. Antigravity tiene en curso la confirmación previa a revocar, el panel destino permanente de `aria-controls` y cobertura sintética que comprueba cancelación sin POST y revocación solo del hijo seleccionado; esa pieza aún no está verificada.
- TER-08/ADM-05: sin fallo P0/P1 confirmado. El servicio valida propiedad/estado antes de firmar; ADMIN solo obtiene reportes firmados. Restan inspección completa del editor clínico y descarga PDF desde E2E.
- Sin cambio de matriz: **64 vistas, 61 parciales, 3 pendientes y 64 con E2E**. No hubo escritura en PostgreSQL remoto ni llamadas a proveedores.

### Corte incremental · 07/12/2026 (PAD-05 y foco de Ayuda · verificación)

- PAD-05: diálogo accesible de revocación que identifica al hijo y explica efectos; cancelar/cerrar no muta, confirmar afecta al hijo elegido. El panel `consent-audio-info` está siempre presente y oculto con `hidden` para mantener el destino de `aria-controls`.
- Pruebas: `padre-consentimiento.test.tsx` **2/2 PASS**; `family-consent-isolation.spec.ts` **1/1 PASS headed** con APIs sintéticas, sin DB/proveedores. Fixture corregido a `NO_SOLICITADO`. Estado de vista **Parcial** hasta cobertura responsive y persistencia en entorno aislado.
- En `/ayuda`, Antigravity retiró el contorno interno duplicado del buscador y conservó el indicador exterior; captura nueva inspeccionada y prueba focal **3/3 headed** (360, 768 y 1440 px).
- Regresión del frontend: `npm test` **24/24 rutas y 753/753 componentes**, `typecheck`, `check:frontend` (**608 archivos**) y `build` (**2148 módulos**) **PASS**.
- La matriz permanece en **64 vistas, 61 parciales y 3 pendientes**; sin acceso a PostgreSQL de producción ni llamadas a Google, Meta o Gemini.

### Corte incremental · 08/12/2026 (acceso clínico, traspasos y readiness de retención · worktree local)

> Snapshot histórico; supersedido por el corte operativo vigente del 08/12/2026 al inicio del documento.

- **Evidencia actual del worktree:**
  - `npm --prefix backend run build`: **PASS**.
  - `node --experimental-strip-types --test tests/backend/clinical-access-handoff.test.ts`: **4/4 PASS** con PGlite en memoria. Cubre que A pierde acceso general después de la asignación posterior a B incluso al cerrar B con `ALTA`/`ABANDONO`, A conserva solo su propia reserva/sesión, la primera sesión de B no queda bloqueada por plan terminal anterior de A y un plan propio más nuevo de A restaura acceso.
  - `node --experimental-strip-types --test tests/backend/session-handoffs.test.ts`: **19/19 PASS** con PostgreSQL 18 aislado en Docker, loopback `127.0.0.1`, DB `ashakids_handoff_test` (sufijo `_test`) y esquema base `docker/init.sql`. Incluye la prueba de handoff con cita completada: A pierde acceso general, conserva su propio reporte, no lee ni edita el de B y B puede guardar el suyo. El fixture de tratamiento cumple `ck_plan_profesional`. El contenedor temporal fue detenido y removido.
  - `node --experimental-strip-types --test tests/backend/database-readiness.test.ts`: **3/3 PASS** con mocks (procedimiento de retención requerido, ausente y error de consulta).
- **Estado y límites vigentes:**
  - La autorización de traspaso y su fixture quedan **verificados localmente** en el checkout actual, pero **no está desplegado ni probado contra producción**.
  - El readiness detecta localmente si falta `public.purge_stale_mensajes()`. La migración manual de mensajes/adjuntos a 30 días sigue pendiente/no revalidada en producción; no se purgó contenido ni se aplicó migración.
  - Ningún proveedor externo ni DB remota fue contactado, ni hubo commit, push o deploy. Sin cambios en los totales de vistas ni en hallazgos históricos.

### Corte incremental · 08/12/2026 (PUB-17 · Mundo ASHA público y regresión frontend)

- **PUB-17 (`/mundo-asha` cuando rol ≠ `PADRE`):**
  - `tests/e2e/public-mundo-asha-roles.spec.ts`: **12/12 PASS** en Playwright headed Chromium. Cubre visitante y roles `TERAPEUTA`, `ADMIN`, `SOPORTE_TECNICO`, cada uno en móvil `360×800`, tablet `768×1024` y desktop `1440×900`, con APIs sintéticas loopback, hosts externos bloqueados y mutaciones bloqueadas (**0** escrituras). Revisa catálogo público de cinco mundos, redirect y CTA de visitante, rechazo de acceso familiar para staff, foco/modal/`Escape`, overflow, consola y que el último control del pie quede encima del dock fijo en móvil/tablet.
  - **Ajuste CSS:** `frontend/src/modules/public/presentation/landing/landing-unified.css` reserva el dock móvil + `safe-area` inferior dentro del scroll de landing para impedir que tape el CTA del pie. No altera desktop ni otros portales.
  - **Capturas e inspección visual:** capturas `heading` y `last-card` en `frontend/output/playwright/public-mundo-asha/` para `visitor`/`therapist`/`admin`/`support` en móvil y desktop. Se inspeccionaron visualmente `visitor` móvil y desktop, confirmando cards y CTA visibles sin solape del dock ni overflow; tablet tiene aserción de geometría E2E (no se afirma inspección visual manual de todas las capturas/roles).
- **Regresión frontend completa:**
  - `npm test` **PASS** (`routing` **24/24** y Vitest **757/757** en **123 archivos**), `npm run typecheck` **PASS**, `npm run build` **PASS** (**2148 módulos**), `npm run check:frontend` **PASS** (**613 archivos**), `git diff --check` sin errores (solo advertencias normales LF/CRLF).
- **Totales, límites y conclusión:**
  - **Totales vigentes:** **64 vistas concretas**, **64 parciales**, **0 pendientes**, **64 con E2E**. `PUB-17` queda **Parcial**, no cerrada ni live. `ADM-07` y `ADM-11` siguen **Parcial** por revisión manual/live y la revisión visual manual global continúa incompleta.
  - Producción, DB remota y proveedores externos no usados; la suite de `PUB-17` solo usa mocks. Permanecen sin cambio los pendientes de integraciones/live (Gmail outbox, Google/Meta/Gemini/ML, BD/TLS) y el resto de hallazgos.

### Corte incremental · 08/12/2026 (ADM-07 cuentas/roles, PUB-02 sesión/Recordarme, brecha de privacidad y Meet/mensajes/soporte)

- **ADM-07 (edición de cuentas y roles):**
  - Se quitó `descripcion_profesional` del payload de edición porque el modal no lo ofrece y la API estricta lo rechazaba.
  - El backend rechaza con `409` cambios a rol `TERAPEUTA`/`PADRE` si falta el perfil correspondiente, sin cambiar usuario, roles ni auditoría; con tutoría/terapeuta existentes mantiene transiciones.
  - `npm --prefix backend run build` **PASS**; `node --experimental-strip-types --test tests/backend/admin-account-profile-update.test.ts`: **1/1 top-level PASS** con `memoryApp`/PGlite.
  - Playwright headed `tests/e2e/admin-accounts-single-dialog.spec.ts`: **3/3 PASS** (`PADRE` `360×800` y `1440×900` + edición `TERAPEUTA` `1440×900`; verifica API real `PUT` sintética acepta perfil y excluye `descripcion_profesional`; APIs loopback, mutaciones sintéticas interceptadas, **0** escrituras reales).
- **PUB-02 / sesión («Recordarme» y cookie HttpOnly):**
  - Login normal y 2FA dejan el JWT solo en cookie `HttpOnly` (no se devuelve en JSON).
  - «Recordarme» implementado con decisión expresa del usuario: sin marcar es cookie de sesión (sin `Max-Age`); marcada persiste hasta el TTL ya configurado (máximo **3 h**); ni JWT ni TTL se alargaron y el estado fluye también durante 2FA.
  - `npm --prefix backend run build` **PASS**; `node --experimental-strip-types --test tests/backend/auth-reset-controller.test.ts`: **11/11 PASS** (cookie, ausencia del JWT en JSON, ambos modos de `remember` en login y 2FA con mocks, sin DB).
- **Suite E2E combinada y regresión frontend:**
  - `tests/e2e/auth-critical-flows.spec.ts` y `tests/e2e/admin-accounts-single-dialog.spec.ts`: **9/9 PASS** headed Chromium (mocks loopback, proveedores externos bloqueados; incluye envío de `remember=true` a login y 2FA).
  - `npm --prefix frontend run typecheck` **PASS**, `npm --prefix frontend run build` **PASS** (**2148 módulos**), `npm --prefix frontend run check:frontend` **PASS** (**613**), `npm --prefix frontend test` **PASS** (`routing` **24/24**, Vitest **757/757**, **123 archivos**).
- **PUB-17:** permanece **Parcial** (**12/12** Playwright); no está live ni `Revisada`.
- **Brecha que necesita responsable (dependencia P1):** la auditoría Codex confirmó que el footer público no enlaza política/aviso de privacidad y la landing toma email para boletín con consentimiento promocional, sin URL ni texto oficial aprobado dentro del repo. No se inventan finalidad, base legal ni plazos; queda documentado como dependencia **P1 / owner input pendiente**, con pregunta ya planteada al usuario para compartir URL/texto oficial o pedir inventario factual.
- **Meet / mensajes / soporte:** la revisión actual no confirmó **P0/P1** nuevos: la sesión se inicia con cita confirmada, horario y enlace válido, con notificación familiar al iniciar; el aislamiento de mensajes/adjuntos y soporte está cubierto. No se infiere prueba contra proveedores.
- **Totales y límites:** **64 vistas concretas**, **64 parciales**, **0 pendientes**, **64 con E2E**. Los E2E son sintéticos y no cierran la revisión visual manual de las 64 vistas. DB remota/producción y proveedores externos no usados; sin commit, push ni deploy.

### Corte incremental · 08/12/2026 (auditoría estática de integraciones, ML, retención y política de privacidad · trabajo en curso)

- **Conteo de vistas sin cambio:** **64 vistas concretas**, **64 parciales**, **0 pendientes**, **64 con E2E**. La revisión manual visual de las 64 vistas sigue incompleta; los E2E existentes son sintéticos y no equivalen a validación `live` ni `Revisada`.
- **Política de privacidad (bloqueo P1):** el responsable confirmó que aún no existe una política oficial. El enlace y la redacción quedan bloqueados a aprobación del responsable; no se inventan textos legales. **P1:** la landing captura correo para boletín.
- **Integraciones (revisión estática sin llamadas a proveedores):**
  - **Gmail:** los nombres de variables requeridas están presentes y no vacíos en `backend/.env`; la validez de OAuth y la entrega real no fueron verificadas. Falta probar con correo sandbox del responsable.
  - **Calendar / Meet:** no hay configuración activa de OAuth Calendar; faltan `GOOGLE_CALENDAR_ENABLED`, `GOOGLE_CALENDAR_CLIENT_ID`, `GOOGLE_CALENDAR_CLIENT_SECRET` y `GOOGLE_CALENDAR_REFRESH_TOKEN` en `backend/.env`. `MEET_ENABLED` existe sin inspeccionar su valor. Las pruebas actuales son mocks.
  - **WhatsApp / Meta:** faltan `WHATSAPP_ENABLED`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN` y `WHATSAPP_TEMPLATE_ACTIVACION` en `backend/.env`. La activación exige cuenta Meta de sandbox, número, webhook HTTPS, plantilla aprobada y opt-in.
  - **Gemini:** apagado localmente, sin clave en `backend/.env`. Sus nombres de configuración aparecen comentados en `backend/.env.example`. La política aprobada sigue implementada: solo intenciones predefinidas, el texto libre se responde localmente y los datos sensibles se bloquean; existen mock tests. Activarlo requiere sandbox y autorización de cuota del responsable.
- **ML estático:**
  - **Wav2Vec:** ofrece transcripción tentativa, no detección ni medición acústica de fonemas; los indicadores de apoyo son heurísticos sobre texto y no tienen validación clínica.
  - **Harness / evaluación:** no hay evidencia de conjunto consentido con referencia profesional ni métricas de precisión. El harness antes indicaba `CERTIFICADO` por controles técnicos; ahora indica controles del harness sin validación clínica.
  - **Predictor tabular:** sigue en `503`/cerrado y no hay artefacto aprobado; requiere cohorte desidentificada autorizada, split train/validación, calibración, informe con hashes y aprobación clínica.
  - No se ejecutó captura de audio ni se contactó a `ml-service` externo o proveedor en este corte.
- **Retención (ya aprobada por el responsable):**
  - Transcripción clínica: **30 días**; mensajes y adjuntos: **30 días**; PII de solicitudes `APROBADAS` se elimina **30 días** desde revisión; `PENDIENTE`/`PROCESANDO` se conserva hasta revisión.
  - El código está preparado, pero la migración manual de mensajes/adjuntos debe aplicarla el propietario de BD y `readiness` exige la función/permisos. No se verificó ni aplicó en producción en este corte.
  - El aviso visible antes de aceptar el permiso de voz ahora explica la retención de transcripción a 30 días y lo que permanece; prueba `family-consent-prompt` **4/4** local con mocks.
- **Límites del corte:** no se llamó a producción, PostgreSQL remoto, AWS para cambios, Gemini, Google, Meta ni correo; **0** escrituras remotas; sin commit, push ni deploy.
- **Plan de desbloqueo ordenado (trabajo en curso, no terminado):**
  1. Política de privacidad oficial aprobada por el responsable (redacción y URL/enlace).
  2. Revalidar de forma read-only en producción/BD (cuando el acceso AWS/túnel SSM esté disponible) el estado de `docker/migrations/20261206_message_retention.sql`, `public.purge_stale_mensajes()` y `/health/ready` (última observación SSM del 08/12/2026: aplicada y scheduler saludable; sin revalidación en el turno actual ni evidencia de purga manual).
  3. Credenciales de sandbox para Calendar/Meet, Gmail y Meta (WhatsApp).
  4. Clave y cuota de Gemini solo para sandbox e intenciones permitidas.
  5. Datos desidentificados y responsable clínico para validación ML (Wav2Vec con referencia profesional y cohorte/artefacto para predictor tabular).
  6. Completar revisión visual manual de las 64 vistas.

### Corte incremental · 08/12/2026 (mensajería PADRE, textos clínicos y regresión responsive)

- **PAD-12 · `/padre/mensajes`:** se reorganizó la cabecera móvil para agrupar volver, avatar, nombre y estado; el historial ahora conserva 140–180 px con desplazamiento propio, y deja visibles el compositor, metadatos y aviso de retención. Se quitó el segundo contorno de foco de la barra de escritura.
- **Precisión de contenido:** ADMIN ve explícitamente que la transcripción es tentativa y carece de validación clínica; el encabezado de solicitudes se acortó para caber en móvil; la sesión de TERAPEUTA describe asistencia, voz opcional y reporte sin insinuar captura obligatoria.
- **SOP-03:** el título superior en móvil ahora es «Perfil» y la pestaña mantiene el nombre completo «Perfil y seguridad».
- **Comprobación local:** Playwright headed **10/10** combinado para `admin-ml-supervision-visual.spec.ts`, `admin-solicitudes-visual.spec.ts` y `therapist-session-workspace-visual.spec.ts`; mensajería PADRE **2/2** (360×800 y 1440×900); encabezado SOP **1/1** a 360×800; consentimiento de voz **4/4**. `npm test`: routing **24/24** y Vitest **757/757** en 123 archivos; `npm run typecheck` **PASS**; `npm run build` **PASS** (2148 módulos). Capturas recientes revisadas en `frontend/output/playwright/`.
- **Estado:** las filas relacionadas siguen **Parcial**. El inventario conserva **64 vistas, 64 parciales, 0 pendientes y 64 con E2E**; la revisión visual manual integral de las 64 vistas no está terminada.
- **Límites:** E2E locales con fixtures sintéticos; APIs de escritura rechazadas y hosts externos bloqueados. No se llamó a producción, PostgreSQL remoto ni proveedores; **0 escrituras remotas**, sin commit, push ni deploy. Sigue bloqueada la publicación de una política oficial de privacidad porque aún no existe texto aprobado.

### Corte incremental · 08/12/2026 (PAD-08, PAD-10, PAD-11, TER-07, SOP-01/02 y regresión completa)

- **PAD-08 · `/padre/reportes`:** el contador ya muestra `0` al terminar sin sesiones; la carga y el error conservan `—`. E2E headed **1/1** sobre fixture vacía; captura revisada. La vista continúa **Parcial** y sus flujos previos mantienen sus resultados anteriores.
- **PAD-10 · `/padre/psicologos`:** subtítulo más corto: «Elige a tu profesional y revisa sus horarios al reservar». E2E headed **4/4** en 360×800, 390×844, 768×1024 y 1440×900; no overflow.
- **PAD-11 · `/padre/agenda`:** cuando el calendario no ofrece horarios, el pie mantiene visible el motivo y lo enlaza con `aria-describedby` al botón «Revisar cita» deshabilitado; el componente común `Btn` ya reenvía ese atributo al DOM. E2E headed **2/2** (390×844 y 1440×900), capturas revisadas, fixture sin slots y **0** escrituras.
- **TER-07 · `/terapeuta/mensajes`:** E2E headed **2/2** a 768×900 y 1440×900; identidad/acciones no se pisan y el historial/compositor mantienen área útil.
- **SOP-01/02 · `/soporte/incidencias`:** E2E headed **5/5** entre 360×800, 390×844, 768×1024 y 1440×900 más escenarios vacío/error; el encabezado móvil «Casos» se ve completo. Fixtures sintéticas y **0** escrituras.
- **Regresión obligatoria y navegador:** `npm test` **PASS**: routing **24/24**, Vitest **757/757** (123 archivos), backend **303/309** y **6** pruebas omitidas porque requieren `ASHAKIDS_RUN_DB_E2E=1`, `ENVIRONMENT=test` y PostgreSQL local aislado. `npm run typecheck` **PASS** en frontend/backend; `npm run build` **PASS** (backend y frontend; Vite transforma **2148 módulos**). La suite completa `npx playwright test ../tests/e2e --headed --workers=1` pasó **367/367** en Chromium, después de corregir el recorte del textarea familiar y hacer que `therapist-activity-visual.spec.ts` herede la `baseURL` local.
- **Alcance y estado:** las vistas siguen **Parcial**; se añade evidencia puntual, no se declara auditoría visual integral terminada. Los E2E de esta tanda fueron headed con API sintética, hosts externos bloqueados y sin mutaciones reales. No se usó producción, proveedor externo ni DB remota; sin commit, push ni deploy.
- **Bloqueos globales sin cambio:** falta política de privacidad oficial aprobada; aplicar/validar migración de retención en la BD por su propietario; cuentas y claves sandbox para Calendar/Meet, Gmail, Meta/WhatsApp y Gemini; conjunto desidentificado consentido y evaluación clínica para ML; completar revisión visual manual de las 64 vistas. AWS no renovó sesión tras error 400 de `aws login` y falta `session-manager-plugin`, por lo que tampoco se abrió túnel de prueba.

### Corte incremental · 08/12/2026 (hallazgos visuales y cobertura móvil)

- PAD-05 evita el estado CTA naranja mientras consulta el consentimiento; al resolver, la revocación se muestra en rojo. PAD-07 ya muestra completa la explicación para la familia sobre voz opcional, autorización y revisión profesional; el clamp se desactiva solo en esta vista.
- Los cambios PAD-05/PAD-07 y la cobertura móvil nueva pasaron **18/18** E2E headed dirigidos. La suite completa previa pasó **367/367**; no se repitió tras este bloque puntual. `npm test`, typecheck y build se volverán a ejecutar después de estos cambios.
- Codex no encontró defectos visuales nuevos en las capturas disponibles de ADMIN/SOPORTE/Públicas; quedan huecos documentados de captura y revisión manual. Las 64 vistas siguen Parciales.
- La política oficial de privacidad continúa bloqueada hasta recibir contenido aprobado. Las integraciones externas, la migración de retención en BD y la validación clínica de ML mantienen las dependencias ya registradas; no se usaron datos ni servicios remotos.

### Cierre incremental · 08/12/2026 (ADM-07, TER-05/12 y regresión)

- **ADM-07:** botonera del modal de cuenta ajustada para etiquetas y objetivos táctiles en móvil. Flujo detalle/edición/hijos y edición TERAPEUTA **3/3**. La aparente falla inicial era Vite apagado; con `E2E_START_SERVER=true` pasó.
- **TER-12:** actividad clínica/juego, estado sin pacientes y reintento de analíticas capturados y revisados en 390×844, 768×900 y 1440×900 (**3/3**).
- **TER-05:** agenda y modal/detalle de sesión y plan verificados en 360×800, 768×900 y 1440×900 (**5/5**), sin overflow horizontal.
- **Verificación final:** routing **24/24**, frontend **757/757** (123 archivos), backend **303/309** con **6 omitidas** porque requieren PostgreSQL local aislada; `typecheck`, `build` y `git diff --check` **PASS**. La suite headed completa encontró inicialmente **370/371** por el cierre accidental del detalle tras cerrar Hijos. Antigravity eliminó el umbral de 400 ms que se inicializaba tarde en `useEffect` y protegió ambos backdrops con `pointerdown` en el mismo backdrop y descarte de doble clic; Codex verificó primero **16/16** y luego la suite completa **371/371** en Chromium (7,4 min).
- **Siguiente trabajo:** completar el recorrido visual manual pendiente por los 64 ítems y levantar PostgreSQL aislada para cubrir las seis pruebas omitidas. Resolver primero la política de privacidad oficial y la migración/permisos de retención con el responsable de datos; después probar integraciones con credenciales de sandbox y completar validación clínica autorizada de ML.
- **Bloqueo documental/ML P1:** el PDF de automatización (pp. 3–5) describe evaluación acústica/diagnóstica y un Random Forest entrenado como si fueran parte del flujo; el sistema actual solo produce una transcripción tentativa Wav2Vec y el predictor sigue cerrado sin artefacto clínico aprobado. El responsable clínico debe actualizar el PDF o marcar esas partes como propuesta histórica antes de usarlo como especificación vigente. También falta fijar/distribuir los pesos Wav2Vec o documentar su caché para que un cold start sin acceso a Hugging Face no falle readiness.
- **Retención:** la UI informa purga de mensajes/adjuntos a 30 días; el backend exige función y permiso mediante `database-readiness`, y aborta el arranque si faltan. Sigue pendiente que el propietario de BD aplique la migración y verifique readiness en el entorno desplegado.
- **AWS / prueba contra servidor:** `aws login` regresó HTTP 400 al usar la sesión activa y `session-manager-plugin` no está instalado; no se pudo abrir el túnel ni verificar la BD remota. Se canceló el login fallido y no se consultó ni escribió AWS/producción.
- **Totales y límites:** **64 parciales, 0 pendientes, 64 con E2E**; las vistas siguen «Parcial» hasta revisar manualmente todos sus estados. Pruebas sintéticas en localhost, 0 escrituras remotas; sin commit, push ni deploy.

### Corte incremental · 08/12/2026 (PAD-11 conflicto, ADM-03 pacientes, TER-05 plan expandido)

- **PAD-11 · reserva 409:** si la cita ya fue tomada, «Confirmar cita» queda deshabilitado y la familia recibe indicación para elegir otro horario. «Editar selección» limpia el error al cambiar de turno; un error distinto de 409 conserva el reintento.
- **ADM-03 · `/admin/pacientes`:** el PageHeader de esta vista muestra completa la instrucción para usar «Gestión de cuentas» en 360×800, 768×900 y escritorio. Se añadió comprobación de que el texto está visible y no tiene `line-clamp-2`.
- **TER-05 · plan expandido:** la tarjeta «Ver plan completo» se oculta al abrir el detalle; el encabezado de la región ahora es «Detalle del plan», el botón «Volver al detalle» cierra y restaura el foco. La vista interior conserva el título del plan. Captura móvil revisada.
- **Regresión tras los cambios:** `npm test` **PASS**: routing 24/24, frontend **757/757** en 123 archivos, backend **303/309** con seis pruebas omitidas por requerir PostgreSQL local aislada. `typecheck`, `build`, `check:frontend` (643 archivos; componente más largo 500 líneas) y `git diff --check` **PASS**. Pruebas ML desde `ml-service/.venv`: **39/39 PASS**.
- **E2E focal:** agenda/pacientes **12/12**, y pacientes/plan expandido **6/6**. En la primera pasada de la regresión del modal de cuentas la vista móvil cayó en la pantalla de error de carga; al repetir únicamente ese caso pasó **1/1**. Desktop y edición de TERAPEUTA pasaron en la primera pasada. La suite headed completa previa permanece en **371/371**; no se repitió por estos cambios puntuales.
- **Límites:** las pruebas usan localhost, API sintética y bloqueo de hosts externos. Se detectó PostgreSQL local, pero solicita contraseña; no se creó una BD desconocida ni se usó el secreto de producción. Las seis pruebas DB quedan pendientes. AWS `login` sigue bloqueado por HTTP 400 y falta `session-manager-plugin`; 0 escrituras remotas, sin commit, push ni deploy.
- **Huecos visuales:** aún faltan capturas completas recientes de `/`, `/register`, `/register/padre`, `/register/verify`, parte de `/admin/cuentas`, tablet para `/ayuda` y `/contacto`, gameplay/recompensas y segunda partida en Mundo ASHA, `/padre/psicologos`, `/padre/config`, semana despejada de agenda TERAPEUTA, 360 px de actividad, dashboard/workspace de sesión y configuración móvil. Por ello el inventario sigue en **64 vistas Parciales**.
- Continúan los bloqueos ya acordados: falta política oficial de privacidad; el dueño de BD debe aplicar la purga de mensajes/adjuntos y validar readiness; Calendar/Meet, Meta/WhatsApp, Gmail y Gemini requieren credenciales/sandbox; Wav2Vec necesita caché/dependencias reproducibles y ML necesita revisión clínica con datos autorizados. El PDF clínico requiere que su responsable corrija o marque como propuesta las capacidades que no están implementadas.

### Corte incremental · 08/12/2026 (PAD-10 y TER-01 · auditoría visual familiar y profesional)

- **PAD-10 · `/padre/psicologos`:** la auditoría Codex confirmó el subtítulo cortado en móvil (P3). Se desactivó el clamp solo en esta vista. Playwright headed **7/7**: 360×800, 390×844, 768×1024, 1440×900, estado vacío, error/reintento y apertura/cierre del diálogo sin confirmar ni crear una cita. Sin overflow; capturas de móvil/tablet/escritorio revisadas. El recorrido completo desde una tarjeta hasta seleccionar horario y confirmar sigue pendiente.
- **TER-01 · dashboard:** descripciones truncadas en los accesos rápidos a 360 y 768 px (P3) ahora envuelven naturalmente. El E2E verifica texto íntegro, ausencia de elipsis y ajuste dentro del ancho en 360×800, 768×900 y 1440×900; **4/4 headed** incluyendo estado vacío. Capturas de móvil/tablet revisadas.
- **Otras auditorías de rol:** en las rutas públicas y cuentas ADMIN no se confirmó un defecto nuevo. `/register/verify` es una pantalla informativa; el token se procesa en `/crear-contrasena`. La captura reciente de `/admin/cuentas` cayó en fallback por no encontrar el usuario sintético, así que no se considera evidencia nueva de los diálogos; hay capturas válidas anteriores, pero falta una repetición actual válida.
- **Huecos de evidencia:** falta la portada pública completa, capturas actuales de registro/verificación y cuentas ADMIN; flujo de agenda desde la tarjeta familiar; estados profundos de privacidad/notificaciones/seguridad; partidas y recompensas reales de los mundos; agenda semanal TERAPEUTA despejada, workspace desplazado y estados Meet, actividad a 360 px y configuración en viewport móvil con horario desplazado.
- **Regresión tras este corte:** `npm test` **PASS** (routing **24/24**, frontend **757/757** en **123 archivos**, backend **303/309**, **6** omitidas porque requieren PostgreSQL local `_test`/`_e2e`); `npm run typecheck`, `npm run build` (**2148 módulos**) y `npm run check:frontend` (**646 archivos**) **PASS**. E2E dirigidos de este corte: **11/11**. La suite headed completa se repitió después de estos cambios: **371/371 PASS**.
- **Estado global y límites:** las **64 vistas siguen Parciales** hasta revisar manualmente todos sus estados. Pruebas en localhost con fixtures sintéticos, hosts externos bloqueados y sin escrituras remotas; sin commit, push ni deploy. La política oficial de privacidad no existe todavía, según confirmó el responsable; su contenido y enlace siguen bloqueados y no se redactaron términos legales.


### Corte incremental · 08/12/2026 (ADM-07 responsive y PAD-09 modal hijos)

- **ADM-07 · `/admin/cuentas`:** la descripción y tarjetas de indicadores ya caben a 360 px; en tablet la tabla cambia a tarjetas para evitar una columna de acciones fuera de pantalla. E2E dirigido verifica etiquetas completas, ausencia de elipsis/desbordamiento y flujo de un solo diálogo en 360×800, 768×1024 y 1440×900.
- **PAD-09 · `/padre/config?tab=hijos`:** se corrigió la capa del modal «Agregar hijo» para que Ashi no tape el botón fijo inferior. Capturas y E2E headed comprueban la superposición a 360×800 y 1440×900; el diálogo se cerró sin enviar formularios ni escribir.
- **Verificación del corte:** prueba dirigida ADMIN/familia **6/6 PASS**; suite headed completa posterior **372/372 PASS** en Chromium (9,4 min). No se usaron servidores ni cuentas reales.
- La política de privacidad oficial sigue bloqueada: el responsable confirmó que aún no existe contenido aprobado. No se redactan términos por cuenta propia. Las **64 vistas** siguen Parciales hasta completar revisión visual manual de todos sus estados.

### Corte incremental · 08/12/2026 (PAD-09 modales, Meet y verificación posterior)

- **PAD-09 · modales familiares:** Editar hijo, Dar de baja y Desactivar cuenta quedan por encima del dock Ashi (z-[80]). En móvil, el formulario de edición se desplaza dentro del diálogo y el pie Cancelar/Guardar queda fijo y visible. Playwright headed sintético **2/2 PASS** en 360×800 y 1440×900; se comprobaron la capa, geometría de acciones y cierre sin enviar, con **0 escrituras**. Capturas móvil revisadas.
- **Meet:** el panel de sesión activa usa el enlace validado del detalle de cita y elimina el enlace duplicado no validado de la agenda. Se restauró el import `Video`, se corrigió la forma del fixture de `/citas` y el recorrido enfocado pasó **5/5**. La suite headed global posterior terminó con **373** casos, salida 0 y un caso TER-06 desktop recuperado al reintentar.
- **Alcance de suites:** el resultado global de 373 casos es anterior a la confirmación de revocación del consentimiento documentada abajo. `git diff --check` termina con código 0 (avisos informativos LF/CRLF).
- **Estado global y límites sin cambio:** las **64 vistas siguen Parciales**; falta el barrido visual manual completo. Las pruebas actuales son locales/sintéticas y no mutaron base de datos remota ni producción. La política oficial de privacidad sigue bloqueada por falta de texto aprobado.
### Corte de verificación integral · 08/12/2026 (resultado final local)

- **Playwright headed global:** 373 casos con retry=1; 372 pasaron en primer intento y un caso TER-06 desktop falló una vez y pasó al reintentar. Salida 0 y suite concluida en 9,3 min. La corrida anterior fue 370/373 por fixtures/selectores de Meet; corregidos, el bloque focal de Meet pasó **5/5**.
- **PAD-09:** modales de hijos y pie fijo de edición pasan **2/2** en móvil/escritorio; capturas revisadas, cero escrituras.
- **Regresión no E2E:** npm test pasa routing **24/24**, frontend **757/757**, backend **303/309** con **6** casos omitidos por requerir BD aislada. npm run build (backend + frontend, **2148** módulos), npm run typecheck, check:frontend (**669** archivos) y git diff --check pasan.
- **Límite vigente:** toda la evidencia es local/sintética; no se conectó ni escribió producción. La revisión visual manual integral sigue pendiente: **64 vistas Parciales**. La política oficial de privacidad no existe aún; ver bloqueos de BD/retención, sandboxes externos y validación clínica en el corte previo.

### Corte incremental · 08/12/2026 (confirmación de revocación de voz)

- **PAD-05/PAD-09 · consentimiento familiar:** se unificó la confirmación de revocación en `/padre/consentimiento`, configuración familiar y reserva. Se añadió un nivel de capa opcional a `Modal`; el consentimiento dentro de `BookingDialog` solicita `z-[1050]` y los modales estándar conservan `z-[80]`. La información visible aclara retención de transcripciones a 30 días y los datos clínicos que permanecen.
- **Playwright headed:** configuración familiar **2/2 PASS** en 360×800 y 1440×900; capturas del modal, autorización activa tras cancelar y **0 escrituras**. Los tres casos anteriores de reserva pasaron; el nuevo caso de capa anidada no llegó a abrir el permiso porque el fixture declara `terapia_habilitada: true` (la UI solo muestra ese permiso para una cita introductoria). Resultado conjunto **5/6**; el z-index dentro de reserva queda sin verificar. Vitest de consentimiento/coherencia **37/37 PASS**.
- **Verificación actual:** `npm run build`, `npm run typecheck` (frontend y backend), `npm run check:frontend` (**669 archivos**) y `git diff --check` pasan. La suite global de 373 casos descrita arriba es anterior a este cambio puntual y no se repitió después.
- **Evidencia y alcance:** capturas en `frontend/output/playwright/family-settings/` (`pad09-privacidad-modal-revocar-mobile-360x800.png` y `pad09-privacidad-modal-revocar-desktop-1440x900.png`). Fixtures sintéticos, solo localhost, hosts externos bloqueados, sin pruebas ni escrituras en producción.
- **Pendiente:** corregir el fixture de cita a estado introductorio y repetir el caso de capa anidada (Antigravity ya agotó sus tres rondas para esta pieza); las 64 vistas siguen Parciales y falta el barrido visual manual integral. Política de privacidad aprobada, migración/readiness de retención, credenciales sandbox externas, BD aislada y validación clínica de ML siguen bloqueos.

### Corte incremental · 08/12/2026 (rutas públicas, onboarding y 404)

- **Playwright headed 28/28 PASS:** contenido público `/recursos`, `/ashi`, `/sobre-nosotros`, `/ayuda`, `/contacto` en 360×800, 768×1024 y 1440×900; onboarding `/onboarding` en los tres viewports más navegación interna; ruta 404 en tres viewports, anónimo y los cuatro roles.
- Se revisaron las capturas de móvil/escritorio de contenido público y las tres de onboarding/404. No se confirmó un defecto visual nuevo; los filtros, búsqueda/acordeón, navegación y CTA condicionados funcionan con mocks. Hosts externos y escrituras bloqueados; no se abrió WhatsApp ni se envió formulario.
- No se marcaron filas como «Revisada»: las rutas aún no cubren 390 px y algunos estados profundos/entregas requieren verificación adicional. La landing y registro siguen en el barrido visual pendiente.

### Corte incremental · 08/12/2026 (Mundo ASHA y acceso por rol)

- **Playwright headed 21/21 PASS:** Mundo ASHA familiar en 360×800, 768×1024 y 1440×900; selector de hijo, vista de insignias y estados vacío/error; laberinto en tres viewports y reglas de voz; `/mundo-asha` público para visitante y acceso restringido a TERAPEUTA, ADMIN y SOPORTE_TECNICO en móvil/tablet/escritorio.
- Se revisaron capturas del hub, insignias, laberinto libre/recomendado y portada pública. No se confirmó defecto nuevo de composición o desbordamiento. Las llamadas de guardar del laberinto usaron un mock local; no se enviaron datos reales ni audio.
- **Pendiente de producto:** terminar una partida completa por etapas, validar su resultado y relación con recompensas en partidas sucesivas. La UI de hub/insignias está revisada visualmente, pero esas vistas permanecen Parciales por el criterio de 390 px y el flujo de juego completo.

### Corte incremental · 08/12/2026 (agenda y sesión TERAPEUTA)

- **Playwright headed 10/10 PASS:** agenda de siete días con domingo y selector a 360/375 px; detalle y plan en 360×800, 768×900 y 1440×900; sesión activa con permisos/consentimiento y Meet en 360×800, 768×900 y 1440×900; configuración (perfil, disponibilidad, notificaciones, seguridad) en 360×800 y 1440×900.
- Capturas revisadas de sesión, plan y cuatro pestañas de configuración; no se confirmó defecto visual nuevo. E2E con fixtures sintéticos y sin escrituras remotas.
- Se mantienen Parciales: falta 390 px, semana vacía y desplazada, navegación completa de las secciones inferiores del workspace y validación real de Meet/alerta familiar.

### Corte incremental · 08/12/2026 (modal PADRE y tabla de cuentas ADMIN)

- **PAD-09 · modal «Añadir hijo»:** la captura móvil mostraba que el dock de Ashi se superponía al botón fijo. Antigravity movió el diálogo a un portal del documento y elevó su capa; el backdrop y los handlers quedaron intactos.
- **ADM-07 · lista de cuentas:** el E2E sintético confirmó que el área de acciones debe seguir en tarjetas hasta anchos amplios. La tabla aparece desde `xl`; las tarjetas mantienen «Ver» y «Editar» en tablet y escritorio estrecho.
- **Playwright headed focal 5/5 PASS:** `/admin/cuentas` conserva un solo diálogo y acciones dentro del viewport a 360×800, 768×1024 y 1440×900; configuración familiar valida el modal y su capa a 360×800 y 1440×900. `npm run typecheck` PASS.
- Fixtures sintéticos y locales; mutaciones rechazadas/interceptadas, hosts externos bloqueados y cero escrituras remotas. No se llamó a producción ni se hizo commit, push o deploy.
- **Pendiente global:** las 64 vistas aún están Parciales hasta cerrar su revisión manual. Continúan los bloqueos documentados de política oficial de privacidad, PostgreSQL aislado/migración de retención, sandboxes de proveedores y validación clínica de ML.

### Corte incremental · 08/12/2026 (privacidad WhatsApp, ML y recompensas)

- WhatsApp: el aviso ahora distingue solicitud rechazada (se elimina la solicitud) de aprobada (se eliminan de la solicitud nombres, apellidos, correo, DNI y teléfono; la cuenta creada permanece). La aserción se alineó con la redacción factual; backend build y `tests/backend/whatsapp.test.ts` pasan. No se conectó Meta.
- ML/audio: AdminML conserva ADMIN en modo de supervisión/reportes y aclara que la captura la realiza TERAPEUTA. El límite de tamaño se aplica temprano también a `/transcribe/file`, antes de procesar multipart. Prueba Python del servicio 6/6; el flujo completo de captura y calidad clínica siguen sin validación clínica.
- Mundo ASHA: la pantalla vacía de medallas explica que se otorgan por completar todos los niveles del mundo; las actividades de participación no otorgan medallas.
- E2E focales de estos cambios: recompensas 6/6, AdminML 4/4 y WhatsApp 39/39. Suite global posterior: 373/375; dos fallos en corrida completa, uno de disponibilidad ML que pasó al repetirlo aislado y uno del fixture de consentimiento anidado que permanece pendiente.
- No confundir esta tanda con cierre global: las 64 vistas siguen Parciales. Persisten revisión manual, juego completo, estado de DB aislada/migración, política oficial, sandboxes de proveedores y validación clínica ML. Sin escrituras remotas, producción, commit, push o deploy.

### Corte incremental · 08/12/2026 (ADM-04 · usabilidad de filtro Modalidad en `/admin/citas`)

- **ADM-04 · `/admin/citas`:** en la captura móvil anterior (`360×800`), el select `Modalidad` recortaba el texto visible «Todas las modalidades».
- Se cambió la etiqueta visible de la opción vacía a «Todas» en `frontend/src/modules/admin/presentation/AdminModulosGenerales/AdminCitasFilters.tsx`, conservando el `value` vacío y los filtros existentes.
- Se reforzó `tests/e2e/admin-citas-visual.spec.ts` para comprobar por etiqueta «Modalidad», el `value` vacío y el texto seleccionado «Todas».
- **Playwright headed Chromium (`admin-citas-visual.spec.ts`):** **3/3 PASS** a `360×800`, `768×900` y `1440×900`, con APIs mediante fixtures sintéticos, mutaciones bloqueadas y 0 escrituras remotas. La captura regenerada `frontend/output/playwright/admin-citas/admin-citas-list-360x800.png` fue revisada visualmente y confirma que «Todas» se ve completo.
- **Estado y alcance:** `ADM-04` se mantiene en estado **Parcial** (no `Revisada` ni `live`) y se conservan los totales globales de **64 vistas Parciales**. Sin contacto con producción, base de datos remota ni proveedores.

### Corte incremental · 08/12/2026 (PAD-11 y PAD-12 · notificación familiar y CTA Meet)

- **Nuevo E2E (`tests/e2e/family-session-notification-meet.spec.ts`):** Playwright headed Chromium **2/2 PASS** en `360×800` y `1440×900`. El rol `PADRE` abre Notificaciones en `/padre/mensajes`, visualiza `SESION_INICIADA` y el enlace Meet sintético con `href`/`target`/`rel` seguros, pulsa «Ver cita», navega a `/padre/agenda?cita=501` y ve el CTA familiar «Entrar a la reunión» en el detalle; valida ausencia de errores de página y de overflow horizontal.
- **Aislamiento y límites:** APIs sintéticas interceptadas en loopback, hosts externos bloqueados, fail-closed para rutas API desconocidas y mutaciones bloqueadas/contabilizadas con resultado **0**. Sin audio, backend real, base de datos ni proveedor; no se inspeccionaron capturas ni se valida producción/live.
- **Cobertura relacionada previa:** existen `tests/backend/session-handoffs.test.ts` (**19/19 PASS** en DB temporal `_test` aislada, evidencia previa registrada) y `tests/frontend/session-handoffs.test.tsx`; en esta tanda no se ejecutó backend ni otras suites.
- **Estado y totales:** `PAD-11` y `PAD-12` permanecen en estado **Parcial** y se conservan los totales vigentes (el spec no aumenta el total de vistas con E2E porque ambas ya tenían cobertura).

### Corte incremental · 09/12/2026 (comprobación técnica de ML y bloqueos)

- **Suite Python (`ml-service`):** `ml-service/.venv/Scripts/python.exe -m unittest discover -s ml-service -p 'test*.py'` terminó **39/39 PASS**.
- **Transcripción técnica (Wav2Vec):** con `HF_HUB_OFFLINE=1` y `TRANSFORMERS_OFFLINE=1`, el modelo fijado a la revisión `96d7e9b4e4a78af515a3c6d3cee7c0826045d276` cargó desde caché local y `/health/ready` devolvió **200**. `POST /predict/phonetics` devolvió **200** y transcribió «carro» en estado `PENDIENTE_REVISION_TERAPEUTA` usando el audio público pregrabado `frontend/public/words/voice/v106/8c03df8328afbf14.mp3` extendido en memoria con silencio hasta 2.5 s; no es audio de paciente, no valida pronunciación clínica, no guardó audio ni usó red externa o DB.
- **ML clínico (`POST /predict/treatment-plan`):** devolvió **503** por ausencia de artefacto clínico aprobado (`ml-artifacts/` solo contiene `README.md`, sin manifiesto ni modelo).
- **Dependencia externa y bloqueo:** el predictor clínico debe permanecer cerrado hasta contar con cohorte real anonimizada suficiente (mínimo 300 según procedimiento), validación independiente, informe y aprobación clínica; no generar datos sintéticos ni aprobar por código. Se conserva el estado de trabajo en curso y las 64 vistas Parciales.

### Corte incremental · 09/12/2026 (gate ML, 40/40 Python y builds/tests frontend-backend)

- **Gate ML:** se endureció el mínimo técnico de `validation.sample_count` a `100` en manifests aprobados, compartiendo la constante con el default del entrenador.
- **Suite Python (`ml-service`):** `ml-service/.venv/Scripts/python.exe -m unittest discover -s ml-service -p 'test*.py'` **40/40 PASS** offline (la nueva aserción rechaza `99` y acepta `100`).
- **Predictor clínico:** continúa cerrado (**HTTP 503**) por falta de cohorte real, artefacto aprobado y validación humana.
- **Frontend y Backend:** `npm --prefix frontend test` **PASS** (routing **24/24**, Vitest **758/758**); `npm --prefix frontend run typecheck`, `npm --prefix backend run build` y `npm --prefix frontend run build` **PASS** (frontend **2148 módulos**). Se conservan las **64 vistas Parciales**.

### Corte incremental · 09/12/2026 (verificación ML, `/admin/ml`, WhatsApp/retención y acceso clínico)

- **Suite Python (`ml-service`):** **40/40 PASS**.
- **Playwright headed (`/admin/ml`):** **4/4 PASS** en `360`, `768`, `1440` y estado de servicio no disponible, con fixtures sintéticos, hosts externos bloqueados y **0 escrituras**.
- **Backend y WhatsApp:** `backend` build **PASS** y `tests/backend/whatsapp.test.ts` **39/39 PASS**, incluyendo la aserción de retención fonética a 30 días.
- **Pruebas clínicas de acceso estáticas:** **2/2 PASS**.
- **Alcance y estado:** no se escribió ni consultó DB real, no hubo red externa ni conexión a Meta. Wav2Vec realiza únicamente transcripción tentativa y el predictor de tratamiento continúa en **HTTP 503** por falta de cohorte y modelo aprobado. Se mantienen las **64 vistas Parciales** y el barrido visual sigue abierto.

### Corte incremental · 09/12/2026 (cierre operativo offline: ML, Meet-gate, agenda y mensajería)

- **Suite ML Python (`ml-service`):** **40/40 PASS** offline.
- **Pruebas backend Meet y Meet-gate:** **19/19 PASS** con Google simulado/local (sin llamadas externas).
- **Playwright headed (estados de agenda y compuerta Meet):** **21/22 PASS**, con **1 fallo aislado** del fixture anidado de revocación de consentimiento (su fixture es de terapia, mientras la acción probada solo existe en cita `INTRODUCTORIA`).
- **Mensajería familiar:** **2/2 PASS**.
- **Integridad de formato:** `git diff --check` **PASS** con avisos normales LF/CRLF.
- **Estado y alcance:** las **64 vistas siguen Parciales**. Google, Meta y Gmail no se verificaron en vivo; producción no se tocó por sesión AWS expirada, sin SSM y sin Chrome disponible. El predictor clínico permanece en **HTTP 503** por falta de cohorte real, artefacto y aprobación; Wav2Vec solo transcribe tentativamente.

### Corte incremental · 09/12/2026 (suite Playwright completa y CI PR #182)

- **Suite completa Playwright (`qa:e2e -- --headed`):** **392 tests, 391 passed, 1 failed**. El fallo en `tests/e2e/booking-dialog-focus.spec.ts:416` espera «Autorización activa» dentro de la confirmación de una «Sesión de terapia», mientras el flujo de revocación se presenta para `INTRODUCTORIA`; se inspeccionó la captura y no hay evidencia de fallo visual funcional en el flujo mostrado, pero la prueba no se marca como aprobada.
- **Entorno de ejecución:** Base URL loopback `127.0.0.1:5174` con frontend local; no se usó producción ni base remota.
- **GitHub Actions (PR #182, head `fda81455dc659b63bbd4570fb902e18a8bd4f027`):** `backend`, `frontend`, `container` y `ml-service` terminaron en `success`, y `deploy-production` en `skipped`.
- **Estado de vistas:** las **64 vistas** tienen cobertura E2E y continúan **Parciales** en revisión visual manual; el conteo automatizado no completa la auditoría visual.

### Corte incremental · 09/12/2026 (Gemini y política de asistente, verificado por Codex)

- **Backend build:** **PASS**.
- **Pruebas focales:** `tests/backend/assistant-safety.test.ts` y `tests/backend/asistente-gemini.test.ts`, **13/13 PASS** con `fetch` simulado.
- **Comportamiento verificado:** el asistente mantiene el texto libre para reglas locales; Gemini recibe únicamente prompts fijos de temas allowlist, bloquea texto sensible o ambiguo antes de llamar y filtra la respuesta; el endpoint queda limitado a los roles `PADRE` y `TERAPEUTA`.
- **Alcance y bloqueos:** no se llamó a Google en vivo ni se comprobó entrega o calidad del proveedor; no se usaron datos reales. No se afirma que Gemini esté activo en producción. Se conservan el bloqueo de política de privacidad y las **64 vistas Parciales**.

### Corte incremental · 09/12/2026 (prioridad ML, retención y responsive móvil)

- **ML Python:** `ml-service/.venv/Scripts/python.exe -m unittest discover -s ml-service` terminó **41/41 PASS**. El servicio informa que Wav2Vec usa su caché local; este resultado unitario no prueba calidad clínica. El predictor de tratamiento sigue correctamente en **HTTP 503** sin artefacto/manifiesto aprobado ni cohorte real.
- **Retención fonética:** el código local de `purgeStaleData` elimina las respuestas de voz del JSON de progreso y pone a NULL las transcripciones detectadas/revisadas de evaluaciones clínicas mayores a 30 días, conservando sus filas, indicadores y reportes. `npm --prefix backend run build` y los dos tests dirigidos de `privacy-retention.test.ts` (**2/2**) pasaron. Los tests usan `pool.connect` simulado; no conectaron a PostgreSQL.
- **PAD-03 ayuda familiar:** se añadió espacio inferior móvil con safe-area para que Ashi no cubra la última pregunta. Playwright headed a 360×800, 768×1024 y 1440×900: **3/3 PASS**, incluyendo no solapamiento, teclado y navegación.
- **PAD-13 mapa de Mundo ASHA:** el código responsive conserva el `background-image` y el recurso WEBP existe. La prueba ahora espera la decodificación del asset local antes de capturar. Playwright headed serial: **6/6 PASS** en fixtures sintéticos; una corrida inicial de 6 workers se quedó en la pantalla de carga antes de llegar a la aserción del asset, y la repetición serial pasó.
- **PUB-17 ilustración Orofacial:** `WorldCards` usa `loading="lazy"`; el test de roles ahora espera que la imagen de la última tarjeta complete y se decodifique tras desplazarla a la vista. Playwright headed serial: **12/12 PASS** para visitante y los roles TERAPEUTA, ADMIN y SOPORTE_TECNICO en móvil/tablet/escritorio. La captura de visitante en móvil ya muestra la ilustración; no se cambió código de producto.
- **TER-13 detalle de incidencias:** el header y los filtros se ocultan en móvil/tablet mientras se ve el detalle, y la captura muestra el botón de regreso arriba. Playwright headed serial: **3/5 PASS**; móvil y tablet siguen fallando la aserción nueva de foco inicial en «Volver a incidencias». Antigravity agotó tres rondas; el foco inicial queda bloqueado y no se declara resuelto. Escritorio, historial y formulario pasaron.
- **Frontend:** `npm --prefix frontend run typecheck` y `git diff --check` **PASS** para los archivos revisados.
- **Entrega:** commits `0bb0dcb` y `fb3c6c2` actualizaron PR #182 a `dev` con el arreglo FAQ y pruebas visuales de recursos locales. Para `0bb0dcb`, backend, frontend, container y ml-service pasaron y deploy-production se omitió; CI para el head actual `fb3c6c2` seguía en curso al corte. Los cambios de incidencias y el resto del worktree no se incluyeron en esos commits.
- **Pendiente global:** las **64 vistas siguen Parciales** en el barrido manual. No se ejecutaron pruebas contra la base de producción ni llamadas live a Google, Gmail, Meta o Gemini. El predictor clínico necesita cohorte real, evaluación independiente y aprobación humana; también falta la política oficial de privacidad.

### Corte incremental · 09/12/2026 · 17:18 COT (cierre de middleware ML offline y estado de CI PR #182)

- **Suite `ml-service`:** **41/41 PASS**, ejecutada por Codex después de ampliar la cobertura del middleware.
- **Prueba de runtime offline:** con `HF_HUB_OFFLINE=1` y `TRANSFORMERS_OFFLINE=1`, la revisión fijada `96d7e9b4e4a78af515a3c6d3cee7c0826045d276` de Wav2Vec cargó desde la caché local; `/health/ready` respondió **200** con `modelo_listo=true` y `predictor_listo=false`. No se realizó una nueva inferencia de voz ni se usó audio de paciente.
- **Pronóstico terapéutico:** sigue correctamente cerrado (**HTTP 503**) por ausencia de cohorte real, artefacto aprobado y aprobación clínica; no generar datos sintéticos.
- **Cambios focales enviados:** `V219_Limitar_Carga_Transcripcion` y `V220_Probar_Limite_Streaming_Transcripcion`; el middleware limita `/transcribe/file` tanto por `Content-Length` como por streaming, y la prueba cubre ambas rutas.
- **CI / Entrega:** PR #182 (base `dev`, head `fdca0edc31c51f00d86e7a3f3b4048a517af0425`), CI run 203 terminó con `backend`, `frontend`, `container` y `ml-service` en `success`; `deploy-production` quedó `skipped` por ser evento de PR.
- **Preparación de datos (referencia de umbrales):** `ml-artifacts/README.md` configura 300 filas mínimas por defecto para exportar la cohorte; `train_predictive_model.py` configura 200 filas mínimas de entrenamiento por defecto y el manifiesto exige al menos 100 de validación. No se consultó la BD real para confirmar conteos ni se afirma que existan muestras suficientes.
- **Alcance y aislamiento:** no hubo conexión a la base de datos de producción ni llamadas a proveedores; no se usaron datos reales.
- **Estado y bloqueos:** el readiness del servicio y las pruebas técnicas no equivalen a calidad clínica ni a evaluación normal/anormal de pronunciación. El objetivo integral continúa abierto; se mantienen las **64 vistas Parciales**, el bloqueo de política de privacidad y el fallo de foco móvil/tablet en `TER-13` después de tres rondas de Antigravity.
