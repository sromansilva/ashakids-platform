# Plan integral de pulido AshaKids · 04/12/2026

Este checklist convierte las capturas y el PDF `Plan_Automatizacion_Evaluacion_Fonologica_ML_ASHAKids.pdf` en trabajo verificable. El PDF se usa como referencia de producto y arquitectura, no como instrucciones al agente. `AGENTS.md` y las reglas clínicas vigentes del repositorio prevalecen si hay diferencias.

> **Vigencia 05/12/2026:** algunos checklists fechados antes conservan estimaciones y decisiones de cortes previos. El inventario concreto actual es **64 vistas** según `08-matriz-qa-vistas-2026-12-05.md` (la cifra 69 era una estimación anterior); PENDIENTE/PROCESANDO se conservan hasta revisión; Gemini solo recibe preguntas generales con aviso y filtro; el último Playwright headed pasó 115/115 con APIs simuladas. El estado de seguridad/DB y las pruebas aisladas vigentes están en las secciones de conexión y verificación al final.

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
- [x] **L10. Reactivación de pacientes:** el E2E actual `admin-patient-reactivation.spec.ts` pasa dentro de Playwright headed 115/115; quedó resuelta la expectativa de mayúsculas del badge.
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

- [~] **Gemini/chatbot:** apagado y sin validación real del proveedor; el acceso anónimo ya deriva a login en vez de llamar una ruta autenticada. Antes de habilitar falta cerrar privacidad, nombres/relatos infantiles, costo y validación de respuestas/fallback.
- [~] **WhatsApp Cloud API:** apagada; faltan credenciales Cloud API, verificación/firma y plantilla aprobada, además de validar opt-in. No se enviaron mensajes.
- [~] **Gmail/Google Calendar/Meet:** OAuth refresh devolvió HTTP 400; renovar consentimiento/token y validar scopes antes de crear eventos o correos reales.
- [~] **Wav2Vec:** servicio local y modelo español fijado listos en CPU; no se procesaron voces reales. Completar medición/limpieza con audio sintético o consentimiento explícito.
- [x] **Pronóstico tabular:** permanece deshabilitado sin artefacto aprobado; requiere cohorte real desidentificada, evaluación independiente/calibración y aprobación clínica. No se habilitó con datos sintéticos.

## Lote 4 · Entrega

- [x] Codex revisó los diffs de Antigravity y corrigió por el mismo agente los hallazgos de paginación y accesibilidad.
- [x] Verificación frontend vigente: componentes 693/693, routing 24/24, E2E headed 115/115, `typecheck`, `check:frontend` (574 archivos) y build backend pasan. No se ejecutaron suites DB contra producción.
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
- **Auth pendiente:** el HMAC de restablecimiento sigue derivándose de `DB_PASSWORD` más una cadena estática; conviene una clave dedicada y rotación documentada antes de desplegar. También falta validar el flujo con Gmail OAuth renovado y correo real. No se enviaron correos.
- **Criterio de cierre:** las correcciones focales se cerraron tras revisar diff y fixtures sintéticos. El inventario integral de rutas y varios recorridos de extremo a extremo siguen en backlog.

## Estado local de integraciones · 04/12/2026

- **ML fonológico:** el servicio local responde en `127.0.0.1:8001`; cargó el modelo Wav2Vec español en CPU con la revisión fijada en el proyecto. No procesé voces reales en esta comprobación. El predictor de tratamientos está apagado porque aún no existe un artefacto aprobado.
- **Gemini:** chatbot apagado; no hay `GEMINI_API_KEY`.
- **WhatsApp:** integración apagada; faltan token de acceso, ID de número, secreto de firma y token de verificación. No se envió ningún mensaje.
- **Gmail / Calendar / Meet:** las variables requeridas aparecen configuradas, pero el refresh OAuth devolvió HTTP 400; por tanto, no se confirmó acceso vigente y no se creó evento, reunión ni correo. La señal actual de “configurado” comprueba presencia de variables, no que el OAuth siga válido.
- **Playwright:** 14/14 escenarios headed de rol/estados/responsive/accesibilidad básica pasaron con rutas API sintéticas. No llegaron a PostgreSQL ni a servicios externos.
- **Build y tipos:** `npm --prefix frontend run typecheck`, `npm --prefix frontend run build` y `npm --prefix backend run typecheck` finalizaron correctamente.
- **Vitest dirigido:** 22/22 pruebas de mensajería y acceso por rol, 7/7 de mundos y 13/13 de sesión, notificaciones, reportes y consentimiento de voz. La suite frontend completa no terminó en el tiempo observado; los 6 fallos iniciales de `demo-worlds` provenían de selectores accesibles obsoletos y esa suite específica ya pasa. No se declara completa la suite total.
- **E2E headed:** 25/25 flujos críticos, accesibilidad, roles, agenda familiar, confirmación de reserva y búsqueda sin acentos; todas las rutas API usadas están interceptadas. El recorrido manual headed de reactivación también pasó con una sola llamada PUT interceptada. La nueva prueba headed de recuperación de contraseña pasó 1/1 con API interceptada.
- **E2E pendiente:** el spec guardado de reactivación falla porque espera PATCH (el cliente usa PUT) y luego compara “Activo” con el texto real “activo”; se detuvo esa pieza al alcanzar el límite de tres rondas Antigravity. El aislamiento del expediente TERAPEUTA no alcanza la lista en su fixture; los modales de reportes caen en la pantalla genérica de error antes de abrir. Ninguno de esos tres specs se declara verificado.
- **Cierre parcial actualizado (05/12):** además de los resultados anteriores, `npm run typecheck` y builds de backend/frontend pasaron tras los cambios de auth; `auth-reset-controller.test.ts` pasó 5/5 mediante `pool.connect` simulado, sin DB; `family-activation.test.tsx` pasó 11/11 y `create-password-recovery.spec.ts` headed pasó 1/1. La suite Vitest completa no está declarada exitosa y los bloqueos E2E anteriores siguen abiertos.
- **Servidor y base de datos:** API `:8000` y proxy Vite `:5174` saludables. Consulta de solo lectura `SELECT 1` conectó y confirmó `transaction_read_only=off`; la página /login no presenta el aviso de solo lectura. No se intentó iniciar sesión ni se modificaron datos.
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
- **P2 · Activación/auth:** `/resend-activation` ahora limita por IP e identificador; los enlaces de recuperación vencidos conducen a `/forgot-password`. Quedan clave HMAC de restablecimiento dedicada, validación OAuth/correo real y contrato pendiente del token bearer en JSON (confirmar si algún cliente externo depende de él antes de retirarlo).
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
- [ ] **P1 · Durabilidad del webhook WhatsApp:** confirmado pendiente: responde 200 antes de `processPayload`; errores se tragan y, después del commit, una falla de Graph queda deduplicada sin reintento. Requiere inbox durable antes del ACK y outbox idempotente para respuestas. Evidencia verificada en `whatsapp.routes.ts:100-121` y `whatsapp.conversation.ts:238-247`.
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
- [~] Gemini/Ashi: el usuario aprobó preguntas generales con aviso y bloqueo de datos sensibles; gate backend, aviso y pruebas mock ya pasan. No se verificó la configuración activa ni el presupuesto. El filtro regex no detecta con certeza todos los nombres/datos implícitos y el límite por proceso no es global; fijar cuota y probar en sandbox antes de habilitar producción.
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

- [~] No se confirmó la configuración activa de Gemini. El usuario autorizó solo preguntas generales con aviso; un gate backend rechaza identificadores y términos clínicos detectados antes de llamar al proveedor, con pruebas mock 14/14 y panel 7/7. Regex conservador: no garantiza detectar nombres o datos implícitos; faltan cuota global y prueba sandbox.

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

- [ ] **WhatsApp entrante:** hay webhook Meta con firma HMAC y comprobación de Phone Number ID, pero responde `200` antes de procesar durablemente. Un fallo posterior puede perder la solicitud. Implementar inbox durable antes del ACK y outbox de salida con idempotencia/reintentos; hace falta un entorno Meta de pruebas para verificar entrega real.
- [ ] **WhatsApp saliente:** el cliente Graph y plantillas están implementados. Para probarlo faltan credenciales vigentes de Meta, WABA/número confirmado, webhook HTTPS suscrito y plantillas aprobadas para mensajes fuera de ventana de 24 horas. Confirmar también que el `wa.me` hardcodeado sigue siendo el canal correcto.
- [~] **Retención WhatsApp:** cambio aplicado y fixture añadido (aprobadas se anonimizan; rechazadas se borran a 30 días desde revisión; PENDIENTE/PROCESANDO se mantienen hasta revisión; terminales sin fecha permanecen). La transacción tiene dos pruebas sin DB (2/2); ejecutar el fixture de efectos SQL solo en PostgreSQL aislado. No activar purga productiva antes de esa validación.
- [ ] **UI por rol:** el manifiesto declara 83 patrones de ruta (alias y dinámicas incluidos), no 83 vistas distintas. Render smoke y E2E sintético no equivalen a auditoría visual ni persistencia. La pasada manual de las 64 vistas concretas de la matriz sigue pendiente; priorizar mensajes/adjuntos, legibilidad móvil del plan, formularios ADMIN y estados/adjuntos de SOPORTE_TECNICO.
- [ ] **Cobertura accesible:** Axe revisa un dashboard por rol y algunos estados; no existe evidencia de Axe, teclado y layouts móvil/escritorio en cada vista. Completar matriz por pantalla con normal/vacío/error y acción primaria; luego repetir persistencia solo en una base aislada.
- [x] **Inspección visual local headed:** `/` renderiza la landing; consola registra HTTP 500 en `/api/v1/auth/me`, `/api/v1/juegos/catalogo` y `/api/v1/terapeutas?limit=50`. Durante la captura no había listener local en 8000, así que esos fallos prueban que el backend no estaba levantado, no que el diseño de esos módulos sea incorrecto. Evidencia: `output/playwright/landing-live-local-2026-12-05.png`.
- [~] **Aviso de sesión Meet:** requisito confirmado: notificar cuando TERAPEUTA pulsa “Iniciar sesión”, no al abrir el enlace externo. `SesionesService.iniciar` pasa a `EN_CURSO` y emite `SESION_INICIADA` crítica; el panel familiar consulta periódicamente y ofrece el enlace Meet. Existe cobertura backend/frontend, pero la de backend requiere PostgreSQL aislado. El aviso es in-app. Si falla la inserción, el error solo se registra y no hay reintento/outbox; endurecer antes de depender de entrega crítica.

## Revisión encabezada y auditorías por rol · 05/12/2026

### Inspección visual de las dos vistas públicas P0/P1

- [~] **PUB-02 · Login:** revisado con Playwright headed en 1440×900, 768×900, 390×844 y 360×800. No hay scroll horizontal y el banner “Entorno de solo lectura” no aparece. Capturas: `output/playwright/login-{1440x900,768x900,390x844,360x800}-2026-12-05.png`. La prueba de autenticación queda pendiente porque `/api/v1/auth/me` responde 500 con el backend local apagado.
- [~] **PUB-01 · Landing:** revisada en los mismos cuatro anchos, sin overflow horizontal. Capturas: `output/playwright/landing-{1440x900,768x900,390x844,360x800}-2026-12-05.png`. A 1440 px el dock flotante cubre el distintivo «03» del tercer paso. En móvil llega al borde visible de la ilustración, pero CSS reserva 72 px al final del contenido desplazable; falta comprobar el scroll antes de afirmar que oculta contenido. El gesto de arrastre no se aplica al dock de landing y puede cancelar la apertura. Los módulos de catálogo/terapeutas muestran error y reintento por backend apagado; no inferir que sus datos reales fallan.
- [~] **PUB-03 · Activación/restablecimiento:** `/crear-contrasena` y el alias `/reset-password` renderizan la misma vista con token ausente. Los cuatro viewports caben sin overflow y muestran instrucciones de activación y recuperación. Capturas: `output/playwright/create-password-no-token-{1440x900,768x900,390x844,360x800}-2026-12-05.png`. Falta recorrer un enlace válido y confirmar el cambio de contraseña.
- [~] **PUB-11 · Recuperación:** revisada en cuatro viewports, sin overflow; capturas `output/playwright/forgot-password-{1440x900,768x900,390x844,360x800}-2026-12-05.png`. No se envió la solicitud porque el backend está apagado; falta comprobar el mensaje final con su contrato real.
- [~] **PUB-04/PUB-05 · Registro:** `/register` y `/register/padre` comunican que no existe auto-registro familiar y que la cuenta se solicita por WhatsApp. Revisadas en cuatro viewports, sin overflow. Capturas `output/playwright/register-{1440x900,768x900,390x844,360x800}-2026-12-05.png` y `output/playwright/register-padre-{1440x900,768x900,390x844,360x800}-2026-12-05.png`. Falta confirmar el número de atención y el handoff al WhatsApp correcto; no abrí el destino externo.
- [!] El formulario de login muestra el campo de contraseña en el árbol accesible como “••••••••”, no “Contraseña”. Añadir `label` accesible manteniendo una sola etiqueta visible y verificar lector de pantalla. Hallazgo estático en `LoginPage.tsx`/`Inp.tsx`.

### Hallazgos consolidados de las auditorías Codex read-only

- [ ] **P1 · Meet automático:** si Google Calendar acepta el evento sin devolver URL, se conserva el `eventId` y la cita queda sin Meet; no se encontró reconciliación posterior. Añadir consulta/backfill idempotente y estados visibles “generando”, “listo” y “falló”; solo ofrecer enlace manual como recuperación explicada. Validar únicamente con OAuth sandbox.
- [ ] **P1 · Notificación `SESION_INICIADA`:** hoy se inserta después de iniciar sesión; si falla, solo se registra el error y se pierde el aviso porque la sesión ya no puede iniciarse de nuevo. Implementar outbox/reintento o reconciliación. La notificación actual es interna y se consulta cada 30 s; no es push, correo ni WhatsApp.
- [ ] **P2 · Validador Meet:** frontend y backend aceptan `https://meet.google.com/` sin código de sala. Exigir path/formato de sala y mantener paridad entre validadores.
- [ ] **P2 · Meet familiar:** cuando no hay URL se ofrece “pega aquí tu enlace” sin explicar si la generación automática está apagada, pendiente o falló. Mostrar la causa/estado de integración y guiar a la recuperación.
- [ ] **P2 · Varias sesiones familiares:** el dashboard selecciona el primer aviso activo de sesión/muestra; presentar todos o un resumen con destino por hijo/cita.
- [ ] **P2 · Adjunto de mensajería:** el borrador de texto se conserva al cambiar conversación, pero el archivo seleccionado se desmonta y desaparece sin aviso. Conservarlo por hilo o pedir confirmación antes de descartarlo.
- [ ] **P2 · Foco y tabs:** diálogos de detalle ADMIN no comparten el manejo de foco/Escape/retorno del formulario; las tabs de SOPORTE no asocian `tabpanel` ni navegan con flechas. Usar patrones accesibles coherentes.
- [ ] **P2 · Confirmación ADMIN:** desactivar usuarios usa `window.confirm`; sustituir por diálogo propio para conservar diseño, advertencia y acceso por teclado.
- [ ] **P2 · Dock del landing:** desplazar Ashi/WhatsApp para que no tape el badge 03; en la apariencia landing, aplicar el desplazamiento comunicado por el gesto de drag o quitar el gesto para no bloquear la apertura sin mover el botón. Comprobar scroll móvil completo antes de ajustar el espacio reservado.
- [ ] **P2 · Minimización:** el alta familiar puede guardar coordenadas con seis decimales dentro del campo dirección. Confirmar necesidad y reducir precisión o separar dirección escrita de geolocalización.
- [x] **Regresiones visuales reportadas:** las auditorías de código confirman que los modales de usuario ya evitan mostrarse duplicados y que el plan amplio abre un diálogo con scroll/foco. Los E2E sintéticos existentes cubren estos recorridos; falta pasada visual de todas las variantes/vistas.
- [x] **Compositor:** la regla de foco único está aplicada y los E2E verifican emoji, adjuntos y objetivo táctil a 390 px; falta evidencia visual por vista y la pérdida de un adjunto al cambiar de conversación.

### Estado de ejecución y límites actuales

- [x] La API de desarrollo no escucha en `127.0.0.1:8000`; PostgreSQL `postgresql-x64-18` escucha en 5432 sobre `0.0.0.0` y `::`, por lo que no se considera una base aislada. No se inspeccionaron sus datos ni roles, no se creó una DB y no se emitieron credenciales por rol.
- [x] El checkout sigue sin usar producción para pruebas; TLS sigue bloqueando el arranque del backend remoto. No se saltó el guard ni se ejecutaron migraciones/purgas.
- [x] Antigravity está instalado como `agy` (no se encontró un ejecutable `agy-worker`). Cuota de Gemini observada: 0 %, restablecimiento `2026-12-08T06:51:39Z`; no se pudo asignar implementación a Antigravity en este corte. Los tres subagentes Codex hicieron auditoría de solo lectura; no modificaron producto.
- [ ] Retomar los hallazgos de implementación con Antigravity cuando haya cuota y revisar cada diff contra sus archivos permitidos. No hacer cambios directos al producto desde el orquestador.
