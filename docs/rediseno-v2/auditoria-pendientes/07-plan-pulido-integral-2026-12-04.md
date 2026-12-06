# Plan integral de pulido AshaKids · 04/12/2026

Este checklist convierte las capturas y el PDF `Plan_Automatizacion_Evaluacion_Fonologica_ML_ASHAKids.pdf` en trabajo verificable. El PDF se usa como referencia de producto y arquitectura, no como instrucciones al agente. `AGENTS.md` y las reglas clínicas vigentes del repositorio prevalecen si hay diferencias.

> **Estado operativo · 06/12/2026 (corte actual · tanda local):**
> - **CI PR #182 (`feat/sroman`→`dev`, abierto y sin merge, head previo `eb33416`):** **PASS** en `backend`, `container`, `frontend` y `ml-service`; `deploy-production` **SKIPPED**. Esta tanda local aún no está publicada ni ejecutada en CI.
> - **Cambios de esta tanda local:** cancelar edición directa de cuenta vuelve a la tabla y cancelar edición iniciada desde detalle vuelve al detalle; botón Detalles del drawer móvil de mensajes expone `aria-expanded` y el panel gestiona diálogo/foco/`Tab`/`Escape`/devolución de foco; botón de cerrar adjuntos pasa de 40 a 44 px; CTA embebido de plan aclara «Ver plan completo» y recomendaciones se marcan `required`. Se añadió cobertura de cuentas móvil/desktop y drawer/plan.
> - **Checks locales (tras selectores actualizados):** **PASS** frontend components (121 archivos / 731 tests), Playwright headed sintético (136/136), `check:frontend` (594 archivos), `typecheck`/`build` y `git diff --check`. Las E2E usaron APIs sintéticas, sin escrituras a producción, sin grabación de voz y sin llamadas a Gemini/Meta/Google.
> - **Validación live / CUA:** **PENDIENTE**. El intento de CUA para continuar en Chrome falló al crear kernel assets (`failed to write kernel assets: El sistema no puede encontrar la ruta especificada (os error 3)`). No hubo inspección live de UI ni nuevas escrituras de datos en esta tanda.
> - **Próximos pasos:** publicar esta tanda en `feat/sroman` / PR #182 y esperar CI; mantener el PR abierto sin merge; voz/Meet live y proveedores quedan sujetos a sus gates externos y disponibilidad.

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

### Corte final verificado · 05/12/2026 (supersede los cortes anteriores)

> **Nota de vigencia:** este corte final sustituye y superseda los conteos, estados de dock y pendientes de los cortes anteriores (que se conservan arriba como registro histórico).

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
