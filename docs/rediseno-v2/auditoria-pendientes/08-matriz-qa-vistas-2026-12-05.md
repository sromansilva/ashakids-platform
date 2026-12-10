# Matriz ejecutable de QA visual por vista · 05/12/2026

## Resultado del inventario

El manifiesto contiene **83 patrones de ruta**. Al deduplicar redirects y rutas que montan la misma pantalla, el inventario da **64 vistas concretas**: 63 pantallas de la aplicación por rol/componente y la vista global de ruta no encontrada.

- Se excluyen 16 rutas que solo redirigen: /nosotros; /padre/camino, /padre/hijos, /padre/progreso, /padre/dashboard, /padre/pacientes, /padre/mi-camino; los siete aliases antiguos de juegos; /admin/sesion/:appointmentId y /admin/sesion/espera/:appointmentId/:destination.
- Se consolidan cinco solapamientos con el mismo componente: crear/restablecer contraseña, inicio de soporte, configuración/perfil PADRE, las rutas de insignias/recompensas del Mundo ASHA PADRE, y /admin con /admin/dashboard.
- /mundo-asha cuenta como dos vistas porque el router elige una pantalla diferente para PADRE y para los demás roles.
- Los parámetros dinámicos (:id, :appointmentId, :destination) representan una sola clase de pantalla, no una vista por cada registro o valor.
- Los estados de carga, vacío, error y diálogo se validan dentro de la fila de su vista; no se cuentan como rutas adicionales.
- Este conteo no confirma las 69 vistas estimadas en una auditoría anterior. Se deriva de AppRouter.tsx y routeManifest.ts con el criterio anterior, no del número de endpoints.

## Leyenda y criterio de aceptación

- **S**: smoke de ruta; comprueba render limpio con API simulada.
- **F**: flujo/interacción E2E; el tipo de comprobación y sus límites se anotan en cada fila.
- **A**: Axe/accesibilidad automatizada.
- Sin marca: no encontré una prueba E2E dirigida a esa vista.
- **Manual**: todas las filas empiezan como **Pendiente**. Usa **Parcial** cuando se revisaron algunos viewports/estados pero falta completar los criterios; **Revisada** solo cuando todos los criterios de esa fila se cumplen; **Bloqueada** si una dependencia impide evaluarlos. Capturas generadas por E2E o aportadas como reporte no equivalen por sí solas a revisión visual aprobatoria.
- **P0**: acceso, consentimiento o seguridad clínica; **P1**: flujo diario principal; **P2**: información secundaria, contenido o módulo con disponibilidad limitada.

Criterios responsive abreviados:

- **G**: revisar 360, 390, 768 y 1440 px; sin scroll horizontal accidental, texto cortado ni foco oculto; controles táctiles principales de al menos 44×44 px.
- **F**: formularios en una columna hasta 767 px; etiquetas, ayuda, validación y error junto al campo; teclado y foco utilizables.
- **L**: listas/tablas largas se adaptan a tarjetas o desplazamiento contenido; filtros y acciones permanecen visibles y sin solaparse.
- **M**: modal a 390 px dentro del viewport, scroll interno, acciones alcanzables, foco inicial, trampa y retorno correctos.
- **C**: vista clínica apilada en móvil; agenda, datos, plan y acciones legibles, con separación entre lectura y escritura por rol.
- **H**: conversación sin desborde; compositor y botones caben, el foco no produce doble contorno y adjuntos se pueden seleccionar/eliminar por teclado.
- **J**: juego usable al tacto y teclado; instrucciones y controles visibles; no depende de precisión clínica ni de audio sin consentimiento.
- **P**: contenido público apilado, navegación y CTA accesibles, sin recortar hero, texto ni formularios.

## Cobertura registrada

Los route-smoke localizados enumeran 16 rutas PADRE, 9 TERAPEUTA, 3 SOPORTE_TECNICO, 10 ADMIN, 15 de público/auth y 3 públicas base. Hay flujos específicos de aliases, modal de cuentas, Meet con cita virtual confirmada, composer, planes, accesibilidad móvil y escalamientos. Esta matriz no ejecuta las pruebas.

La suite de accesibilidad revisada cubre una vista inicial por rol (PADRE en bienvenida, TERAPEUTA y ADMIN en dashboard, SOPORTE_TECNICO en bandeja) a 390 y 1440 px; para soporte contempla datos, vacío y error. Axe bloquea violaciones críticas, adjunta otras infracciones y el test de teclado se concentra en un control principal. Esto no sustituye una evaluación WCAG completa de cada pantalla.

El resultado registrado por el equipo es Playwright headed **116/116** (un worker), con APIs interceptadas y fixtures sintéticos. Comprueba los escenarios simulados; no demuestra autenticación real, persistencia, entrega de notificaciones ni integración con proveedores.

### Evidencia manual adicional · PUB-01 Landing

Playwright CLI headed revisó `/` a 1440×900 (primer viewport) y a 390×844 (hero, desplazamiento por los pasos y pie), con catálogo de cinco mundos y directorio vacío simulados. A 390 px, `#root.scrollWidth` coincide con `clientWidth` (384 px), y el dock ocupa una banda independiente de 72 px debajo de la zona desplazable; no tapa el paso 03 ni el pie. El botón «Sobre Nosotros» del pie navega a `/sobre-nosotros`. La consola solo mostró el 401 esperado de `/auth/me` para visitante sin sesión. No se abrió WhatsApp ni se envió el formulario del boletín. La vista queda **Parcial** hasta revisar 360/768 px y esos envíos.

### Evidencia manual adicional · autenticación P0

- **PUB-02 Login:** Playwright CLI headed revisó 360×800, 390×844, 768×900 y 1440×900. No hubo overflow horizontal; a 360×800 el botón de inicio queda visible (y=448–496). `Contraseña` es el nombre accesible del campo. No aparece el aviso de solo lectura. Aún falta validar error de credenciales y transición 2FA.
- **PUB-03 Activación:** `/crear-contrasena` y `/reset-password` sin token muestran ahora «Solicita un enlace para continuar», no muestran campos de contraseña y explican pedir un enlace. Verificado a 390×844 y 1440×900; pruebas de componente también cubren el estado sin token. Falta enlace válido y ejecución real de creación.
- **PUB-11 Recuperación:** a 390×844, campo vacío muestra alerta asociada y una dirección de prueba con respuesta HTTP 200 simulada muestra el estado genérico «Si la cuenta existe…». La API ahora exige exactamente un correo o código de usuario y limita a 3 solicitudes por hora por identificador normalizado. No se contactó Gmail; falta outbox durable/reintentos y validar entrega real.

**Bloqueo de persistencia real:** la instancia local no inicia el backend contra la base remota con SSL desactivado; el guard de configuración exige TLS para el host remoto. No se sortea el guard ni se hacen escrituras en producción. Hasta configurar TLS válido o un túnel cifrado aprobado, se pueden revisar interfaz y requests mockeados, pero no cerrar persistencia/backend real.

## Vistas públicas y autenticación

| ID | Vista concreta · ruta(s) | Módulo | E2E localizado | Visual manual | Prio | Siguiente aceptación responsive |
|---|---|---|---|---|---|---|
| PUB-01 | Landing · / | Marketing | S public-smoke.spec.ts; A accessibility.spec.ts; F landing-assistant-dock.spec.ts (1440×900: badge y apertura) | Parcial | P1 | G+P |
| PUB-02 | Inicio de sesión · /login | Autenticación | S public-smoke.spec.ts; A accessibility.spec.ts; F/layout login-mobile-layout.spec.ts; F behavioral E2E 6/6 en tests/e2e/auth-critical-flows.spec.ts (Chromium headed loopback, APIs sintéticas, hosts externos bloqueados: responsive 360/390/768/1440, errores de auth, reto 2FA y envío de `remember=true` en login y 2FA; no cierra revisión visual manual ni auth real) | Parcial | P0 | G+F |
| PUB-03 | Crear/restablecer contraseña · /crear-contrasena, /reset-password | Autenticación | S route-smoke-public.spec.ts; F negativa de token vencido create-password-recovery.spec.ts; F behavioral E2E en tests/e2e/auth-critical-flows.spec.ts (5/5 suite: mismatch/success con API sintética; no cierra revisión visual manual ni entrega de correo) | Parcial | P0 | G+F |
| PUB-04 | Selector de registro · /register | Registro | S route-smoke-public.spec.ts; F `tests/e2e/public-onboarding-visual.spec.ts` (14/14 headed Chromium; los 14 casos abarcan `/onboarding` (`PUB-10`), `/register` (`PUB-04`) y `/register/padre` (`PUB-05`) en 360×800, 390×844, 768×1024 y 1440×900; API local interceptada, hosts externos y mutaciones bloqueados, cero contacto y cero escrituras remotas; capturas locales de los casos pertinentes revisadas) | Parcial | P1 | G+F |
| PUB-05 | Registro PADRE · /register/padre | Registro familiar | S route-smoke-public.spec.ts; F `tests/e2e/public-onboarding-visual.spec.ts` (14/14 headed Chromium; los 14 casos abarcan `/onboarding` (`PUB-10`), `/register` (`PUB-04`) y `/register/padre` (`PUB-05`) en 360×800, 390×844, 768×1024 y 1440×900; API local interceptada, hosts externos y mutaciones bloqueados, cero contacto y cero escrituras remotas; capturas locales de los casos pertinentes revisadas) | Parcial | P1 | G+F |
| PUB-06 | Verificación de registro · /register/verify | Registro | S route-smoke-public.spec.ts | Parcial | P1 | G+F |
| PUB-07 | Registro TERAPEUTA · /register/terapeuta | Registro profesional | S route-smoke-public.spec.ts; F responsive headed 12/12 suite en tests/e2e/therapist-registration-responsive.spec.ts (360×800, 390×844, 768×1024, 1440×900; APIs bloqueadas, sin envío a WhatsApp; renderiza AccountAccessInfo) | Parcial | P1 | G+F |
| PUB-08 | Landing TERAPEUTA · /register/terapeuta/landing | Registro profesional | S route-smoke-public.spec.ts; F responsive headed 12/12 suite en tests/e2e/therapist-registration-responsive.spec.ts (360×800, 390×844, 768×1024, 1440×900; APIs bloqueadas, sin envío a WhatsApp; renderiza AccountAccessInfo) | Parcial | P2 | G+P |
| PUB-09 | Registro TERAPEUTA completado · /register/terapeuta/success | Registro profesional | S route-smoke-public.spec.ts; F responsive headed 12/12 suite en tests/e2e/therapist-registration-responsive.spec.ts (360×800, 390×844, 768×1024, 1440×900; APIs bloqueadas, sin envío a WhatsApp; renderiza AccountAccessInfo, /success no confirma solicitud enviada) | Parcial | P2 | G+P |
| PUB-10 | Onboarding · /onboarding | Activación familiar | S route-smoke-public.spec.ts; `tests/e2e/public-onboarding-visual.spec.ts` 14/14 headed Chromium (cubre `/onboarding`, `/register` y `/register/padre` en 360×800, 390×844, 768×1024 y 1440×900; API local interceptada, hosts externos y mutaciones bloqueados, sin contacto ni escritura remota; capturas locales de los casos pertinentes revisadas). `phase3-coherence.test.tsx` 35/35 y `test:routing` 24/24 PASS. Copy corregido: solo se envía activación si la solicitud se aprueba. Sin integración WhatsApp live. | Parcial | P1 | G+F |
| PUB-11 | Recuperar contraseña · /forgot-password | Autenticación | S route-smoke-public.spec.ts; F desde enlace vencido create-password-recovery.spec.ts; F behavioral E2E en tests/e2e/auth-critical-flows.spec.ts (5/5 suite: formulario vacío, 429, error de red y respuesta genérica con API sintética; no cierra revisión visual manual ni entrega de correo) | Parcial | P0 | G+F |
| PUB-12 | Recursos · /recursos | Contenido público | S route-smoke-public.spec.ts; F `tests/e2e/public-content-visual.spec.ts` (4/4 headed, 360×800/390×844/768×1024/1440×900; filtros, diálogo, foco y captura 390 revisada visualmente; suite 29/29 con `system-not-found-visual`) | Parcial | P2 | G+P |
| PUB-13 | Presentación de Asha · /ashi | Contenido público | S route-smoke-public.spec.ts; F `tests/e2e/public-content-visual.spec.ts` (4/4 headed, 360×800/390×844/768×1024/1440×900; demo, navegación, contenido sin llamadas externas y captura 390 revisada visualmente; suite 29/29 con `system-not-found-visual`) | Parcial | P2 | G+P |
| PUB-14 | Sobre nosotros · /sobre-nosotros | Contenido público | S route-smoke-public.spec.ts; /nosotros redirige aquí; F `tests/e2e/public-content-visual.spec.ts` (4/4 headed, 360×800/390×844/768×1024/1440×900; captura 390 revisada visualmente; suite 29/29 con `system-not-found-visual`); datos del equipo y fundación requieren confirmación del responsable | Parcial | P2 | G+P |
| PUB-15 | Ayuda pública · /ayuda | Contenido público | S route-smoke-public.spec.ts; F `tests/e2e/public-content-visual.spec.ts` (4/4 headed, 360×800/390×844/768×1024/1440×900; búsqueda sin acentos, acordeón y captura 390 revisada visualmente; suite 29/29 con `system-not-found-visual`); fix CSS del foco duplicado revisado (un único indicador exterior) | Parcial | P2 | G+P |
| PUB-16 | Contacto público · /contacto | Contenido público | S route-smoke-public.spec.ts; F `tests/e2e/public-content-visual.spec.ts` (4/4 headed, 360×800/390×844/768×1024/1440×900; solicitud y canal inspeccionados sin envío ni apertura externa; captura 390 revisada visualmente; suite 29/29 con `system-not-found-visual`) | Parcial | P2 | G+F |
| PUB-17 | Mundo ASHA público · /mundo-asha cuando rol ≠ PADRE | Mundo/marketing | S public-smoke.spec.ts; F `tests/e2e/public-mundo-asha-roles.spec.ts` (12/12 Playwright headed Chromium: visitante, `TERAPEUTA`, `ADMIN`, `SOPORTE_TECNICO` en `360×800`, `768×1024`, `1440×900`; APIs sintéticas loopback, hosts externos bloqueados, mutaciones bloqueadas/0 escrituras; catálogo público de cinco mundos, redirect y CTA de visitante, rechazo de acceso familiar para staff, foco/modal/Escape, overflow, consola y geometría sobre dock fijo). Ajuste en `landing-unified.css` (reserva dock móvil + safe-area inferior en scroll de landing). Capturas en `frontend/output/playwright/public-mundo-asha/` (móvil/desktop para 4 roles; inspeccionadas visualmente `visitor` móvil/desktop; tablet con aserción de geometría E2E; falta completar inspección visual manual de todos los roles/breakpoints); la rama PADRE es una vista distinta | Parcial | P2 | G+J |

## Vistas PADRE

| ID | Vista concreta · ruta(s) | Módulo | E2E localizado | Visual manual | Prio | Siguiente aceptación responsive |
|---|---|---|---|---|---|---|
| PAD-01 | Inicio familiar · /padre | Panel PADRE | S route-smoke-family.spec.ts; V family-dashboard-visual.spec.ts (3/3 headed en 360×800, 768×900, 1440×900, GETs sintéticos de solo lectura, hosts externos bloqueados, 0 escrituras) | Parcial | P1 | G+L |
| PAD-02 | Bienvenida · /padre/welcome | Panel PADRE | A accessibility.spec.ts (390/1440); F tests/e2e/family-welcome-flow.spec.ts (7/7 headed PASS: selector de perfiles, vacío/CTA, error/reintento de progreso y pacientes, responsive 390/768/1440; fixtures loopback y mutaciones bloqueadas); capturas manualmente revisadas en 390, 768 y 1440, error/reintento y vacío | Parcial | P1 | G+L |
| PAD-03 | Ayuda familiar · /padre/ayuda | Familia | S route-smoke-family.spec.ts; V family-help-visual.spec.ts (3/3 PASS headed en 360×800, 768×1024 y 1440×900; FAQ con teclado/ARIA, quick link a incidencias sin enviar, sin overflow; fixtures loopback, 0 escrituras; capturas revisadas) | Parcial | P2 | G+P |
| PAD-04 | Recorrido familiar · /padre/recorrido | Onboarding familiar | S route-smoke-family.spec.ts; F/L `tests/e2e/family-journey-tracking-visual.spec.ts` (8/8 Playwright headed Chromium en 360×800, 390×844, 768×1024 y 1440×900; fixture PADRE sintético, APIs loopback interceptadas, hosts externos bloqueados, mutaciones 405 y 0 escrituras; comprueba heading/región/CTA, objetivos táctiles >=44 px y ausencia de overflow horizontal; capturas headed de 360×800 y 1440×900 revisadas por Codex sin solape ni overflow confirmado; a 360 el itinerario sigue bajo el primer viewport y falta recorrer el scroll hasta el CTA como cobertura pendiente, no defecto confirmado) | Parcial | P1 | G+F |
| PAD-05 | Consentimiento · /padre/consentimiento | Privacidad infantil | S route-smoke-family.spec.ts; `tests/e2e/family-consent-isolation.spec.ts` **1/1 headed** (API sintética; hijos aislados, `aria-controls` con destino abierto/cerrado, cancelar sin POST y confirmar solo Mateo); `tests/frontend/padre-consentimiento.test.tsx` **2/2**. Sin cobertura responsive completa ni DB/proveedor live. | Parcial | P0 | G+F |
| PAD-06 | Seguimiento · /padre/seguimiento | Seguimiento | S route-smoke-family.spec.ts; F/L `tests/e2e/family-journey-tracking-visual.spec.ts` (8/8 Playwright headed Chromium en 360×800, 390×844, 768×1024 y 1440×900; fixture PADRE sintético, APIs loopback interceptadas, hosts externos bloqueados, mutaciones 405 y 0 escrituras; comprueba heading/región/CTA, objetivos táctiles >=44 px y ausencia de overflow horizontal; capturas headed de 360×800 y 1440×900 revisadas por Codex sin solape ni overflow confirmado; a 360 el itinerario sigue bajo el primer viewport y falta recorrer el scroll hasta el CTA como cobertura pendiente, no defecto confirmado) | Parcial | P1 | G+L |
| PAD-07 | Evaluación inicial · /padre/evaluacion | Evaluación | S route-smoke-family.spec.ts; V family-initial-evaluation-visual.spec.ts (4/4 Playwright headed en Chromium a 360×800, 390×844, 768×1024 y 1440×900; fixture PADRE sintético, loopback GET/HEAD interceptados, hosts externos bloqueados, mutaciones 405 y 0 escrituras; valida contenido informativo, aviso explícito de que no aplica pruebas ni guarda clínica, tarjetas de sesión, controles sin captura de voz, botón agenda >=44×44 y sin overflow; capturas 360 y 1440 inspeccionadas; no revisada/live) | Parcial | P1 | G+F |
| PAD-08 | Reportes familiares · /padre/reportes | Evolución/reportes | S route-smoke-family.spec.ts; V family-reports-visual.spec.ts (6/6 PASS headed en 360×800, 390×844, 768×1024 y 1440×900; lista, detalle de reporte firmado, plan vacío neutral, error 500/reintento y recuperación; fixtures loopback, mutaciones bloqueadas; capturas revisadas sin overflow; regresión incremental 1/1 confirma contador `0` con datos vacíos) | Parcial | P1 | G+L |
| PAD-09 | Configuración/perfil · /padre/config, /padre/perfil | Cuenta PADRE | S route-smoke-family.spec.ts; ambas montan PadreConfig; V family-settings-visual.spec.ts (2/2 Playwright headed Chromium en 360×800 y 1440×900; recorre Cuenta, Hijos, Notificaciones, Privacidad y Seguridad; captura Cuenta/Hijos/Privacidad; fixtures PADRE e hijo sintéticos, loopback GET/HEAD, APIs GET desconocidas 404, hosts externos bloqueados, mutaciones 405, 0 GET desconocidos y 0 escrituras; capturas de cuenta móvil/escritorio, hijos móvil y privacidad móvil/escritorio revisadas sin overflow horizontal; no revisada/live) | Parcial | P1 | G+F |
| PAD-10 | Directorio de terapeutas · /padre/psicologos | Profesionales | S route-smoke-family.spec.ts; navegación en family-mobile-navigation.spec.ts; family-therapist-directory-visual.spec.ts (7/7 PASS headed Chromium: 360×800, 390×844, 768×1024, 1440×900, 3 terapeutas sintéticos, >=44×44, vacío/error+reintento, BookingDialog abrir/cerrar sin crear cita; 5 capturas revisadas; loopback/405/0 escrituras); regresión del subtítulo 4/4 headed en 360/390/768/1440, sin overflow | Parcial | P1 | G+L |
| PAD-11 | Agenda familiar · /padre/agenda | Citas | F responsive tests/e2e/route-smoke-family.spec.ts; F parent-agenda-ux.spec.ts y booking-dialog-focus.spec.ts; política 24 h (dominio permite >=24 h, rechaza -1 ms, citas pasadas/fechas inválidas y exime ADMIN/TERAPEUTA; backend revalida al cancelar y reprogramar incluida revalidación post-bloqueo de fila; UI familiar oculta cancelar/reprogramar con puede_editar=false; `npm --prefix backend run build` PASS; Playwright headed `parent-agenda-ux.spec.ts` filtrada por política 24 h 1/1 PASS con API sintética; `node --experimental-strip-types --test tests/backend/family-appointment-change-policy.test.ts` 7/7 PASS tras corregir la aserción para detectar sentencias DML al inicio y no confundir `SELECT ... FOR UPDATE`; regresión de ausencia de horarios 2/2 headed a 390×844 y 1440×900: aviso visible en el pie, asociado al botón deshabilitado; fixtures sintéticas, 0 escrituras; `tests/e2e/family-session-notification-meet.spec.ts` headed 2/2 PASS (360×800 y 1440×900): llegada vía notificación a `/padre/agenda?cita=501` con CTA «Entrar a la reunión», APIs sintéticas, 0 mutaciones, sin capturas ni live) | Parcial | P1 | G+L+M |
| PAD-12 | Mensajes familiares · /padre/mensajes | Mensajería | F responsive tests/e2e/route-smoke-family.spec.ts; F composer/emoji/foco/tacto PADRE y TERAPEUTA en critical-ux.spec.ts y accessibility.spec.ts (27/27 combinados); E2E tablet 768×900 headed 1/1 en tests/e2e/family-messages-tablet-layout.spec.ts; E2E visual 2/2 headed en tests/e2e/family-messages-visual.spec.ts (4/4 combinado con therapist-messages-visual.spec.ts; 360×800 y 1440×900, APIs sintéticas de solo lectura, hosts bloqueados, 0 escrituras; lista/hilo, compositor accesible, envío en blanco deshabilitado, diálogos emoji/adjunto abrir/cerrar, selección de adjunto local/sintético, botón «Quitar archivo» >=44×44 px y desaparición al pulsarlo sin enviar/subir ni proveedor real, controles >=44px, sin overflow; corrección móvil: historia legible de 140–180 px y compositor/ayuda/retención visibles; capturas revisadas; `tests/e2e/family-session-notification-meet.spec.ts` headed 2/2 PASS (360×800 y 1440×900): notificación `SESION_INICIADA` con enlace Meet seguro y navegación «Ver cita» a `/padre/agenda?cita=501`, APIs sintéticas, 0 mutaciones, sin capturas ni live) | Parcial | P1 | G+H |
| PAD-13 | Inicio del Mundo ASHA · /mundo-asha como PADRE | Juegos/progreso | S route-smoke-family.spec.ts y public-smoke.spec.ts; F tarjeta/mundo/consentimiento en critical-ux.spec.ts y voice-consent-block.spec.ts; V `tests/e2e/family-world-hub-visual.spec.ts` 6/6 headed (360×800, 768×1024, 1440×900, cambio de hijo, vacío y error/reintento), API sintética loopback, mutaciones bloqueadas, hosts externos bloqueados y capturas revisadas. | Parcial | P1 | G+J |
| PAD-14 | Incidencias familiares · /padre/incidencias | Soporte familiar | S route-smoke-family.spec.ts; E2E visual 4/4 headed en tests/e2e/family-incidents-visual.spec.ts (360×800, 768×1024 y 1440×900, historial vacío con error 500, reintento y recuperación; asignación automática a terapeuta relacionado en «Datos de mis hijos», advertencia contra contraseñas/datos clínicos, descripción maxlength 600, habilitación del botón sin pulsar, controles >=44×44, sin overflow; GET/HEAD loopback, API desconocida 404, hosts bloqueados, mutaciones 405, 0 escrituras; 4 capturas revisadas sin validación live ni envío real); F envío sintético 2/2 headed Chromium en tests/e2e/family-incidents-submit.spec.ts (loopback con fixtures API sintéticos, hosts externos bloqueados, sin backend/DB: POST único pese a doble clic, payload/envio_id y sin area_destino aportada por cliente, confirmación, ticket en historial, error 503 y reintento conservando campos; no completa auditoría visual/live) | Parcial | P1 | G+F |
| PAD-15 | Laberinto · /mundo-asha/laberinto | Juego | S route-smoke-family.spec.ts; V family-labyrinth-visual.spec.ts (4/4 PASS headed: tres viewports sin recomendaciones y flujo recomendado con síntesis; 0 POST sin recomendación, un POST solo interceptado con fixture al jugar con recomendación, respuesta deshabilitada durante voz, controles táctiles/teclado; capturas revisadas) | Parcial | P2 | G+J |
| PAD-16 | Retos · /mundo-asha/retos | Juego con disponibilidad futura declarada | `pending-placeholders-visual.spec.ts` (6/6 headed Chromium: 360×800, 768×1024, 1440×900; capturas en `frontend/output/playwright/pending-placeholders/`); `FamilyTopNav` corregido a `min-width/min-height: 44px` en `family-top-nav.css` tras detectar `42×36` en 360 y alto `40` en 768/1440; sin gameplay ni backend propio | Parcial | P2 | G+J |
| PAD-17 | Insignias · /mundo-asha/insignias, /padre/recompensas | Juego/progreso | S route-smoke-family.spec.ts; F V214 progreso persistido y E2E responsive sintético (360×800, 390×844, 768×900, 1440×900); `family-world-hub-visual.spec.ts` valida el alias `/padre/recompensas`, dos medallas y cambio de hijo; captura headed `rewards-insignias-desktop.png` revisada. | Parcial | P2 | G+J |
| PAD-18 | Perfil de jugador · /mundo-asha/perfil | Juego/perfil | S route-smoke-family.spec.ts; F V214 progreso persistido y E2E responsive sintético (360×800, 390×844, 768×900, 1440×900) | Parcial | P2 | G+J |

## Vistas TERAPEUTA

| ID | Vista concreta · ruta(s) | Módulo | E2E localizado | Visual manual | Prio | Siguiente aceptación responsive |
|---|---|---|---|---|---|---|
| TER-01 | Panel terapeuta · /terapeuta | Dashboard | A accessibility.spec.ts (390/1440); sin smoke directo; E2E visual 4/4 headed en tests/e2e/therapist-dashboard-visual.spec.ts (flujo sintético de cita próxima vs iniciada a 360×800, 768×900 y 1440×900 más estado vacío en desktop; fixtures loopback de solo lectura; hosts externos bloqueados; escrituras rechazadas y 0 observadas) | Parcial | P1 | G+L |
| TER-02 | Espacio profesional · /terapeuta/sesion | Sesiones | S route-smoke-therapist-support.spec.ts; V therapist-session-workspace-visual.spec.ts (3/3 headed en 360×800, 768×900, 1440×900, sesión activa sintética, texto de consentimiento/revisión, escrituras bloqueadas y 0 observadas; subtítulo de sesión simplificado y visible en móvil) | Parcial | P1 | G+C |
| TER-03 | Sesión clínica activa · /terapeuta/sesion/:appointmentId | Sesión/Meet/plan | F critical-ux.spec.ts (casos 2a y 2b, 2/2 PASS headed Chromium con navegación `meet.google.com` sintética local y sin POST de sesión/notificación): oculta «Abrir Google Meet» en cita completada/cancelada/pendiente o sin URL y lo muestra en `VIRTUAL` + `CONFIRMADA` + URL válida aunque `estado_sesion` sea `NO_INICIADA`; más modal del plan | Parcial | P0 | G+C+M |
| TER-04 | Puerta de lanzamiento · /terapeuta/sesion/espera/:appointmentId/:destination | Navegación de sesión | S con parámetros sintéticos route-smoke-therapist-support.spec.ts; F gate de lanzamiento headed local 9/9 en tests/e2e/therapist-session-launch-gate.spec.ts (API interceptada, responsive/capturas 390 y 1440, estado virtual EN_CURSO con Meet pendiente y reintentos, URL válida interceptada sin abrir proveedor, destino al panel terapéutico y terminal/presencial; no Revisada ni validación live) | Parcial | P0 | G+C |
| TER-05 | Agenda · /terapeuta/agenda | Citas | S y F responsive `tests/e2e/therapist-agenda-mobile.spec.ts` (3/3 headed con APIs sintéticas loopback, un solo diálogo, panel del plan >=90% del ancho útil del cuerpo del modal, sin overflow; capturas del plan expandido inspeccionadas en 360×800, 768×900 y 1440×900; vista completa pendiente de revisión de todos sus estados, no Revisada) | Parcial | P1 | G+L+M |
| TER-06 | Pacientes · /terapeuta/pacientes | Expediente | F búsqueda y selección al filtrar therapist-patient-search.spec.ts; privacidad headed 1/1 en tests/e2e/therapist-clinical-privacy.spec.ts (filtrado visual local de sesiones/acordeón); `patient-treatment-status.test.tsx` 5/5. Backend `npm run build` PASS; `family-plan-visibility.test.ts` **4/4** + `clinical-access-handoff.test.ts` **2/2** con PGlite en memoria: terapeuta A pierde roster/ficha/creación de planes al traspasar o cerrar, conserva lectura de su propia sesión, y no ve planes de B; PADRE conserva alcance familiar. Se corrigió `total` paginado para que refleje todos los planes del mismo filtro, incluso una página vacía fuera de rango; `total` de TERAPEUTA usa el mismo `ter.id_usuario` que la consulta de items. | Parcial | P0 | G+L |
| TER-07 | Mensajes · /terapeuta/mensajes | Mensajería | S route-smoke-therapist-support.spec.ts; F móvil sintético critical-ux.spec.ts; E2E visual 2/2 headed en tests/e2e/therapist-messages-visual.spec.ts (4/4 combinado con family-messages-visual.spec.ts; 768×900 y 1440×900, APIs sintéticas de solo lectura, hosts externos bloqueados, 0 escrituras; capturas revisadas incluyendo TERAPEUTA tablet 768×900; el nombre y las acciones quedan en filas separadas sin solape y el historial/compositor conservan altura utilizable; fix textarea min-height 64px <1024px y dock Ashi al área segura inferior izquierda desde 768px; selección de adjunto local/sintético, botón «Quitar archivo» >=44×44 px y desaparición al pulsarlo sin enviar/subir ni proveedor real; aserciones >=44px, métricas de altura/scroll, sin solape del dock con compositor o nav y sin overflow) | Parcial | P1 | G+H |
| TER-08 | Reportes clínicos · /terapeuta/reportes | Reporte/plan | F de foco/modales, vacíos/filtro y fallo 503/reintento headed 4/4 en tests/e2e/therapist-report-modals.spec.ts y critical-ux.spec.ts; sin smoke directo | Parcial | P0 | G+C+M |
| TER-09 | Analíticas · /terapeuta/analiticas | Métricas | S route-smoke-therapist-support.spec.ts; `tests/e2e/therapist-analytics-visual.spec.ts` 4/4 headed Chromium (360×800, 768×1024, 1440×900, vacío y error/reintento; fixtures sintéticos loopback, hosts externos bloqueados, mutaciones 405 y 0 escrituras); screenshots revisadas en `frontend/output/playwright/therapist-analytics`; `tests/backend/therapist-analytics-own-sessions.test.ts` y `therapist-phoneme-analytics-scope.test.ts` 5/5, regresión `clinical-access-handoff.test.ts` 2/2; build backend y typecheck/build/check frontend PASS. La analítica consulta solo sesiones del terapeuta autenticado y evolución fonológica de sesiones propias; sin transcript ni observaciones. Sin DB/proveedor live; cobertura de la vista completa pendiente. | Parcial | P2 | G+L |
| TER-10 | Valoraciones · /terapeuta/valoraciones | Seguimiento | S route-smoke-therapist-support.spec.ts; F visual E2E en tests/e2e/therapist-reviews-visual.spec.ts (6/6 Playwright headed Chromium en 360×800, 390×844, 768×1024 y 1440×900 con dos comentarios sintéticos y media 4.5/5, estado vacío y error 500 con reintento/recuperación; APIs GET interceptadas con fixtures loopback, sin backend/DB ni proveedor real) | Parcial | P1 | G+L |
| TER-11 | Configuración · /terapeuta/config | Cuenta/disponibilidad | S route-smoke-therapist-support.spec.ts; F tests/e2e/therapist-settings-visual.spec.ts 2/2 PASS headed (360×800 y 1440×900; Perfil, Disponibilidad, Notificaciones, Seguridad); API sintética, 0 escrituras y 0 GET desconocidos; ocho capturas manualmente revisadas | Parcial | P1 | G+F |
| TER-12 | Datos de actividad · /terapeuta/datos-actividad | Actividad | S route-smoke-therapist-support.spec.ts; F tests/e2e/therapist-activity-visual.spec.ts (3/3 PASS headed: 390×844, 768×900 y 1440×900, más error/reintento y vacío a 1440×900; fixtures sintéticos loopback, mutaciones bloqueadas y 0 escrituras) | Parcial | P2 | G+L |
| TER-13 | Incidencias · /terapeuta/incidencias | Soporte | S route-smoke-therapist-support.spec.ts + tests/e2e/therapist-incidents-visual.spec.ts (5/5 PASS headed: mobile 360x800, tablet 768x1024, desktop 1440x900; panel/detalle/nota/cierre y foco; historial 500/reintento/vacío; formulario con destino automático sin enviar; fixtures loopback, hosts externos bloqueados, mutaciones 405, 0 escrituras y 0 GET desconocidos; revisión manual de capturas) | Parcial | P1 | G+F |

## Vistas ADMIN

| ID | Vista concreta · ruta(s) | Módulo | E2E localizado | Visual manual | Prio | Siguiente aceptación responsive |
|---|---|---|---|---|---|---|
| ADM-01 | Dashboard ADMIN · /admin, /admin/dashboard | Operación | S /admin/dashboard route-smoke-admin.spec.ts; A /admin accessibility.spec.ts; V admin-dashboard-visual-readonly.spec.ts (4/4 headed Chromium PASS en /admin a 360×800, 768×900, 1440×900 y alias /admin/dashboard a 1440×900; fixture corregido con `paciente_nombre` y `terapeuta_nombre`, capturas 360 y 1440 muestran Lucía Prueba y Sofía Terapeuta sin overflow aparente; evidencia parcial, no Revisada/live); ambas montan AdminDashboardPage | Parcial | P1 | G+L |
| ADM-02 | Usuarios · /admin/usuarios | Cuentas | S route-smoke-admin.spec.ts; F diálogo/responsive tests/e2e/admin-user-dialog.spec.ts (3/3 headed Chromium en 360×800, 768×900 y 1440×900; Ver y Editar mantienen un solo diálogo, Escape/Cancelar lo cierran y restauran la lista; APIs sintéticas loopback y mutaciones bloqueadas) | Parcial | P1 | G+L+M |
| ADM-03 | Pacientes · /admin/pacientes | Gestión clínica | S y F de reactivación `tests/e2e/admin-patient-reactivation.spec.ts` (lista, perfil, confirmación y reactivación con fixture sintético, Playwright headed, vistas `360×800`, `768×900` y `1440×900`, 9 capturas en `frontend/output/playwright/admin-pacientes/`) | Parcial | P1 | G+L+M |
| ADM-04 | Citas · /admin/citas | Agenda | S route-smoke-admin.spec.ts; V admin-citas-visual.spec.ts (3/3 headed Chromium PASS a 360×800, 768×900 y 1440×900, API con fixtures sintéticos, mutaciones bloqueadas y 0 escrituras remotas; aserción reforzada por etiqueta «Modalidad», `value` vacío y texto seleccionado «Todas» tras cambiar la etiqueta visible en `AdminCitasFilters.tsx`; captura regenerada `frontend/output/playwright/admin-citas/admin-citas-list-360x800.png` revisada visualmente confirma que «Todas» se ve completo; capturas lista/detalle a 360 y detalle a 1440 revisadas; no Revisada/live) | Parcial | P1 | G+L+M |
| ADM-05 | Sesiones/reportes de solo lectura · /admin/sesiones | Supervisión clínica | S route-smoke-admin.spec.ts; F reporte, refresh y bloqueo de deep links headed 3/3 en tests/e2e/admin-sessions-readonly.spec.ts | Parcial | P0 | G+C+M |
| ADM-06 | Solicitudes de acceso · /admin/solicitudes | Accesos | S route-smoke-admin.spec.ts; `admin-solicitudes-visual.spec.ts` 3/3 headed en 360×800, 768×900 y 1440×900 con fixtures sintéticos; subtítulo completo visible | Parcial | P1 | G+L+M |
| ADM-07 | Cuentas familiares/terapeutas · /admin/cuentas | Gestión de cuentas | F de modal único detalle/edición/hijos critical-ux.spec.ts; F admin-accounts-single-dialog.spec.ts (3/3 headed: `PADRE` 360×800 y 1440×900 + edición `TERAPEUTA` 1440×900, verifica API real `PUT` sintética acepta perfil y excluye `descripcion_profesional`; APIs loopback, mutaciones sintéticas interceptadas, 0 escrituras reales); backend PGlite `admin-account-profile-update.test.ts` (1/1 top-level PASS: rechaza con `409` cambios a `TERAPEUTA`/`PADRE` sin perfil correspondiente sin cambiar usuario/roles/auditoría y mantiene transiciones con perfiles existentes) + regresión de roles atómicos; sin smoke dedicado | Parcial | P1 | G+L+M |
| ADM-08 | Operación/incidencias · /admin/operacion | Soporte/escalamientos | F paginación sintética critical-ux.spec.ts y escalamiento support-escalations-flow.spec.ts; V admin-operation-visual.spec.ts (6/6 PASS headed en 360×800, 768×1024 y 1440×900; filtros, listado, detalle y asignación vacía/disponible; fixtures loopback, mutaciones bloqueadas, 0 escrituras); `npm run test:incidencias` 13/13 y `incidencias-redireccion-revocacion` 1/1 con PGlite | Parcial | P1 | G+L+M |
| ADM-09 | Contenido · /admin/contenido | Gestión de contenido | `pending-placeholders-visual.spec.ts` (6/6 headed Chromium: 360×800, 768×1024, 1440×900; capturas en `frontend/output/playwright/pending-placeholders/`); sin gestión CRUD/API | Parcial | P2 | G+L+M |
| ADM-10 | Asistencia ML · /admin/ml | Supervisión ML | S route-smoke-admin.spec.ts; visual headed 4/4 en tests/e2e/admin-ml-supervision-visual.spec.ts (fixtures loopback sintéticos 360×800, 768×900, 1440×900 y salud ML offline; estado identifica transcripción como tentativa y sin validación clínica; no mide la calidad real del modelo) | Parcial | P1 | G+L |
| ADM-11 | Auditoría · /admin/auditoria | Seguridad/auditoría | F detalle móvil y retorno de foco critical-ux.spec.ts; E2E visual/funcional 5/5 headed con mocks en tests/e2e/admin-audit-visual.spec.ts (360×800, 768×900, 1440×900; error/reintento, vacío, filtros, detalle, foco y campos operativos seguros; API sintética loopback, hosts externos bloqueados, mutaciones 405, 0 escrituras; capturas revisadas); proyección backend allowlist excluye PII, objetos anidados y clínicos (solo etiqueta/marca para nombres, apellidos, email y activo); falta flujo integrado de edición real -> API -> auditoría | Parcial | P1 | G+L+M |
| ADM-12 | Configuración · /admin/config | Configuración | S route-smoke-admin.spec.ts; V admin-config-visual.spec.ts (4/4 PASS headed en 360×800, 768×1024 y 1440×900; pestañas/configuración y 2FA con error 500, reintento y recuperación; API loopback sintética y mutaciones bloqueadas) | Parcial | P1 | G+F |

## Vistas SOPORTE_TECNICO

| ID | Vista concreta · ruta(s) | Módulo | E2E localizado | Visual manual | Prio | Siguiente aceptación responsive |
|---|---|---|---|---|---|---|
| SOP-01 | Bandeja de incidencias · /soporte, /soporte/incidencias | Tickets | S route-smoke-therapist-support.spec.ts; A de datos/vacío/error accessibility.spec.ts; F escalamiento support-escalations-flow.spec.ts; `support-inbox-detail-visual.spec.ts` 5/5 headed (360×800, 390×844, 768×1024, 1440×900, vacío/error); encabezado compacto «Casos» completo a 360 px; datos sintéticos y 0 escrituras | Parcial | P1 | G+L |
| SOP-02 | Detalle · /soporte/incidencias/:id | Tickets/respuestas | S con id sintético; F de nota interna y respuesta pública support-escalations-flow.spec.ts; `support-inbox-detail-visual.spec.ts` cubre detalle responsive y estado de error dentro del lote 5/5 headed; 0 escrituras | Parcial | P1 | G+L+F |
| SOP-03 | Configuración · /soporte/config | Perfil de soporte | S route-smoke-therapist-support.spec.ts; `tests/e2e/support-account-settings-visual.spec.ts` 7/7 headed Chromium: 2FA desactivado y error/reintento; contraseña con mismatch sin request y éxito sintético; activación con código inválido/éxito; desactivación sintética; viewports 360×800, 768×1024, 1440×900 con foco y sin overflow. API interceptada; hosts externos y mutaciones locales no esperadas bloqueados; capturas revisadas en `frontend/output/playwright/support-account-settings/`. regresión dirigida 1/1 confirma encabezado «Perfil» completo en 360×800. Sin DB/proveedor live. | Parcial | P2 | G+F |

## Vista global

| ID | Vista concreta · ruta(s) | Módulo | E2E localizado | Visual manual | Prio | Siguiente aceptación responsive |
|---|---|---|---|---|---|---|
| SYS-01 | No encontrada · * | Sistema | V system-not-found-visual.spec.ts (9/9 PASS headed: sesión anónima, retorno por rol PADRE/TERAPEUTA/ADMIN/SOPORTE, foco y responsive 360×800, 390×844, 768×1024, 1440×900; fixtures loopback, mutaciones 405, captura 390 y vista 404 revisadas visualmente; suite 29/29 con `public-content-visual`) | Parcial | P2 | G+P |

## Seguimiento de ejecución

- [~] **Corte 08/12/2026 (Gmail HTML escaping, retiro de `initialPassword` y auditoría estática)**: `npm --prefix backend run build` **PASS**; `tests/backend/gmail-html-escaping.test.ts` **3/3 PASS**; `tests/backend/gmail.test.ts` **7/7 PASS**; `git diff --check` **PASS** (solo advertencias CRLF/LF). Escape de datos dinámicos en HTML y retiro de `initialPassword` en `sendWelcomeEmail`; sin Gmail real ni envíos. Auditoría estática: sin bypass de roles actual (endurecer rutas futuras faltantes en tabla de acceso); `ADMIN` administra perfiles de pacientes manteniendo alcance *report-only* clínico; Gmail OAuth local no demuestra entrega real y confirmaciones de cita siguen sin outbox durable; Calendar/Meet sin credenciales OAuth locales, Meta/WhatsApp y Gemini apagados en local, predictor ML espera artefacto/cohorte/aprobación clínica y Wav2Vec es orientativo; Meet *notification-to-family CTA* E2E y adjunto de mensajería sobre PostgreSQL aislado siguen pendientes; política oficial de privacidad sigue bloqueada. Se mantiene el total de **64 vistas Parciales** (sin cierre global ni llamadas a DB/AWS).
- [~] **Corte 08/12/2026 (`public-onboarding-visual.spec.ts`)**: Playwright headed Chromium **14/14 PASS** para `/onboarding` (`PUB-10`), `/register` (`PUB-04`) y `/register/padre` (`PUB-05`) en `360×800`, `390×844`, `768×1024` y `1440×900`, con API local interceptada, hosts externos y mutaciones bloqueados (sin contacto ni escritura remota) e inspección visual de capturas locales de los casos pertinentes. `PUB-06` (`/register/verify`) no forma parte de estos 14 casos y mantiene su estado/evidencia anterior. Se mantiene el total de **64 vistas Parciales** (sin marcar filas como `Revisada` ni afirmar barrido completo).

- [~] PUB-02 · Login revisado visualmente en 1440×900, 768×900, 390×844 y 360×800. Capturas en `output/playwright/login-{1440x900,768x900,390x844,360x800}-2026-12-05.png`. La tarjeta no desborda horizontalmente en ninguno de esos anchos; medición DOM en 768 y 360 px dio `scrollWidth === innerWidth`. El aviso de solo lectura ya no aparece.
- [!] PUB-02 · La revisión funcional de autenticación está bloqueada en esta instancia: `GET /api/v1/auth/me` devuelve 500 porque el backend local no está levantado en `127.0.0.1:8000`. No intenté iniciar sesión ni enviar solicitudes de autenticación.
- [~] PUB-01 · Landing revisada visualmente en 1440×900, 768×900, 390×844 y 360×800; no hay desborde horizontal (`scrollWidth === innerWidth` en los cuatro anchos). Capturas previas en `output/playwright/landing-{1440x900,768x900,390x844,360x800}-2026-12-05.png`. La nueva comprobación Playwright a 1440×900 confirma que el dock deja libre el distintivo «03» y abre Ashi con clic. En móvil la banda inferior de 72 px queda fuera del área desplazable y no tapa tarjetas ni pie. Landing ya no aplica un gesto de arrastre inerte. La vista sigue Parcial hasta probar envíos externos y revisar 360/768 con fixtures normales.
- [!] PUB-01 · Los bloques de Mundo ASHA y terapeutas muestran estado de error/reintento por HTTP 500 en `/api/v1/juegos/catalogo` y `/api/v1/terapeutas?limit=50`, con el backend local apagado. No se puede confirmar su estado normal desde esta instancia.
- [~] PUB-03 · `/crear-contrasena` y alias `/reset-password` sin token: el encabezado ahora solicita el enlace y no muestra campos ni instrucción para crear contraseña. Confirmado en Playwright CLI a 390×844 y 1440×900; los cuatro viewports siguen sin overflow y el test de componente cubre el estado. Falta inspeccionar un token vigente y el resultado de activación real.
- [~] PUB-11 · Recuperación revisada en 1440×900, 768×900, 390×844 y 360×800; no hay overflow. A 390×844 probé validación vacía y respuesta genérica con HTTP 200 sintético para dirección ficticia; no se contactó Gmail ni la API real. La solicitud limita por identificador y exige correo o código exclusivo; falta outbox durable/reintento y entrega real.
- [~] PUB-04/PUB-05 · `/register` y `/register/padre` inspeccionados en los cuatro anchos; ambas pantallas explican que las cuentas las crea personal autorizado y el CTA solicita acceso por WhatsApp. No hay overflow. Capturas: `output/playwright/register-{1440x900,768x900,390x844,360x800}-2026-12-05.png` y `output/playwright/register-padre-{1440x900,768x900,390x844,360x800}-2026-12-05.png`. No abrí WhatsApp; falta confirmar el número de atención y probar el handoff con Meta/sandbox.
- [ ] Completar los ocho casos parciales y revisar las 56 vistas restantes en 1440, 768, 390 y 360 px; adjuntar captura y anotar viewport, estado y defecto.
- [ ] Priorizar P0 y luego P1; marcar una fila revisada solo después de comparar captura y criterio de aceptación.
- [ ] Completar comportamientos faltantes como tests sintéticos; no confundir smoke de render con flujo funcional.
- [ ] Cuando exista conexión segura a un entorno aislado, ejecutar flujos de persistencia/integración allí. No usar producción para fixtures o pruebas destructivas.

## Alcance y límites

La matriz se construyó por inspección estática de AppRouter.tsx, routeManifest.ts, routeCapabilities.ts y expectativas/nombres de tests/e2e; no es por sí misma un runner de pruebas. Los resultados de tests se documentan en las secciones de cobertura y seguimiento. No se visitaron proveedores ni se abrió .env para elaborar esta matriz. Las rutas sin evidencia explícita son brechas de cobertura, no fallos observados.

## Evidencia agregada · 05/12/2026

- La sesión de Playwright está en `http://127.0.0.1:5174/login`. El único error de consola observado es el 500 del proxy local para `/api/v1/auth/me`; no representa una prueba de credenciales inválidas.
- PostgreSQL local aparece como servicio `postgresql-x64-18` en 5432 y escucha en `0.0.0.0`/`::`. No se identificó como base aislada ni se consultó o modificó; por tanto, no hay credenciales por rol confirmadas para entregar.
- La base remota sigue fuera de la validación de escritura. El checkout mantiene el guard TLS y no se ejecutaron migraciones ni fixtures contra producción.
- **Corte histórico anterior a la revisión responsive parcial (`feat/sroman`, `HEAD da65b10`):** PR `#180` a `dev` sigue abierto y CI `#185` aprobado. `V214` implementa vistas distintas de Insignias (`PAD-17`) y Perfil (`PAD-18`) con progreso persistido y E2E responsive sintético (`360×800`, `390×844`, `768×900`, `1440×900`); al no haberse inspeccionado manualmente todas las capturas en este turno, ambas filas conservan estado visual manual **Pendiente**. Totales de matriz en ese corte histórico: **64 vistas concretas** (63 de app + 404), **6 parciales**, **58 pendientes**, **63 con E2E** y **1 sin E2E dedicado (`SYS-01`)** *(superado por el corte posterior con `8` parciales y `56` pendientes)*.

### Corte de validación · 05/12/2026 (working tree con cambios sin commit en `feat/sroman`, base `da65b10`)

- **Estado de rama:** working tree con cambios sin commit en `feat/sroman` sobre base `da65b10` (PR `#180` y CI `#185` corresponden al estado histórico anterior y no incluyen estos cambios).
- **Revisión visual parcial (`PAD-17`, `PAD-18`):** se revisaron capturas responsive de Insignias (`PAD-17`) y Perfil (`PAD-18`) en `360`, `390`, `768` y `1440` px sin scroll horizontal; por ser revisión parcial, ambas filas pasan de `Pendiente` a **Parcial**. Totales actualizados de matriz: **64 vistas concretas** (63 de app + 404), **8 parciales**, **56 pendientes**, **63 con E2E** y **1 sin E2E dedicado (`SYS-01`)**.
- **Playwright headed:** `therapist-agenda-mobile.spec.ts` **5/5 PASS** (`360×800`, `768×900`, `1440×900` y pruebas responsive anteriores; `Escape` cierra solo el plan y deja la cita padre, devolviendo foco, con fix en `SessionPlan.tsx`); accesibilidad headed de conjunto previo **14/14 PASS**; compositor de mensajes **3/3 PASS**.
- **Dock de Ashi (`360px`):** el E2E de dock de Ashi falla el check geométrico en `360px` por `4px` (`scroll container bottom=732`, `dock top=728`); queda explícitamente **abierto/pendiente**.
- **Bloqueo de validación live:** no se hizo prueba real de producción, escritura en DB ni captura de voz. `mcp__cua_repl` falla al crear sus assets de kernel (`os error 3`), `frontend/.env.local` usa base URL relativa y el backend `.env` corre en `development` con PostgreSQL directo y TLS desactivado. Se exige endpoint API HTTPS y PostgreSQL TLS antes de validación live.

### Corte de cierre acotado · 05/12/2026 (working tree en `feat/sroman`, base `da65b10`)

- **Cambios acotados y cobertura E2E:**
  - Resueltos con cambios acotados: `TER-06`, `TER-04`, `PAD-05` y `ADM-05`; `TER-08` cubre estados vacíos/filtro y fallo `503`/reintento.
  - Nuevos/actualizados E2E sintéticos en matriz para `PAD-05` (`family-consent-isolation.spec.ts`), `TER-06` (`therapist-patient-search.spec.ts`), `ADM-05` (`admin-sessions-readonly.spec.ts`) y `TER-08` (`therapist-report-modals.spec.ts`). Todas mantienen estado visual manual **Pendiente**; la cobertura sintética no equivale a recorrido en producción ni sustituye la revisión visual aprobatoria.
  - `TER-04` mantiene pruebas de componente dirigidas **5/5 PASS** (no E2E).
  - `SOP-01` (captura mobile: estado vacío de incidencias mostraba «Anterior/Siguiente» sin páginas): corrección funcional cerrada (oculta paginación cuando `total <= 30` o en carga/error); `soporte.test.tsx` dirigido **4/4 PASS** (prueba unitaria/de componente, no E2E; no modifica la columna E2E de la matriz), con inspección visual manual todavía pendiente.
- **Resultados de verificación:**
  - Suite frontend completa: **121 archivos, 728/728 PASS**.
  - Playwright headed `therapist-report-modals.spec.ts`: **4/4 PASS**; `therapist-agenda-mobile.spec.ts`: **5/5 PASS**.
  - E2E sintético combinado (`family-consent-isolation.spec.ts` + `therapist-patient-search.spec.ts` + `admin-sessions-readonly.spec.ts`): **6/6 PASS**.
  - `npm run typecheck`, `npm --prefix frontend run build`, `npm --prefix backend run build`, `npm --prefix frontend run check:frontend` (**594 archivos**) y `git diff --check`: **PASS**.
- **Totales vigentes de matriz:** **64 vistas**, **8 parciales**, **56 pendientes** de inspección visual manual, **63 con E2E** y **`SYS-01` sin E2E dedicado**.
- **Abiertos y gates:** el fallo geométrico del dock de Ashi en `360px` (`4px`) sigue **abierto** (no se volvió a tocar tras tres rondas). Se conserva la retención de 30 días autorizada para transcripciones de **VOZ** de juegos exclusivamente (solo JSONB `respuestas`, nunca filas/progreso/estrellas ni informes clínicos). No hubo escrituras a producción ni captura de voz; API HTTPS/Browser live, PostgreSQL TLS/aislada, proveedores sandbox y ML clínico siguen como gates.

### Corte final verificado · 05/12/2026 (supersede los cortes anteriores)

> **Nota de vigencia:** este corte final sustituye y superseda los cortes anteriores, que se conservan arriba como registro histórico.

- **Totales vigentes de matriz:** **64 vistas**, **9 parciales**, **55 pendientes** de inspección visual manual, **63 con E2E** y **`SYS-01` sin E2E**.
- **Resultados de verificación local:**
  - Suite frontend completa: **121 archivos / 729 tests PASS** con 2 workers.
  - Playwright headed con APIs sintéticas: **24/24 PASS** en `route-smoke-family`, `voice-consent-block` y `therapist-agenda-mobile`.
  - Backend educativo + retención: **22/22 PASS** (PostgreSQL aislado omitido/no ejecutado).
  - ML usando `ml-service/.venv`: **39/39 PASS**; Wav2Vec cargó desde caché; predictor terapéutico deshabilitado por falta de artefacto clínico aprobado.
  - `npm run typecheck` **PASS**, backend build **PASS**, frontend build **PASS**, `check:frontend` **PASS** (**595 archivos**), `git diff --check` **PASS**.
- **Correcciones verificadas:**
  - **Dock de Ashi (`360px`) — superado por PASS:** la E2E inicial falló por desfase de `4px`; Antigravity aumentó solo la reserva móvil `+12px` y la repetición pasó **24/24 PASS** (las notas previas de fallo abierto quedan como históricas).
  - **Modal anidado de plan en Agenda:** eliminado; dos pruebas unitarias consultan `role=region`, **9/9** dirigidas **PASS** y suite completa **PASS**.
  - **Retención 30 días:** afecta solo respuestas JSONB de intentos `VOZ` y no informes ni progreso.
- **Producción (solo lecturas):**
  - `GET https://ashakids.life/health/ready` dio `200` (`status: ready`, `database: connected`).
  - Playwright headed en `https://ashakids.life/login` mostró `Bienvenido de vuelta` a `1440×900`, sin aviso de solo lectura, imagen cargada, ninguna solicitud fallida y `GET auth/me=401` esperado sin sesión.
  - No hubo login, escrituras, cita, Meet ni audio en producción porque los cambios de `feat/sroman` no están desplegados y el CUA falla con `os error 3`; no se afirman pruebas live completas.
- **Abiertos y gates:** proveedores live Meta/WhatsApp, Gmail, Calendar/Meet y Gemini en sandbox permanecen abiertos; predictor ML requiere aprobación clínica y cohorte autorizada; PostgreSQL directo TLS apagado no se usó y las credenciales compartidas deben rotarse.
- **Revisión visual parcial (`PUB-04`, `PUB-05`, `PUB-06`) · 06/12/2026:** verificación con Playwright headed contra Vite local `127.0.0.1:5174` y API interceptada (sin servicios externos) en **12 checks** (`/register`, `/register/padre` y `/register/verify` en `360×800`, `390×844`, `768×900` y `1440×900`): todas las rutas respondieron HTTP 200, con `document.documentElement.scrollWidth === innerWidth` y `#root.scrollWidth === innerWidth` en los 12 tamaños, y sin contenido cortado, desbordes ni CTA recortados en la inspección visual de las 12 capturas guardadas en `output/playwright/auth-visual-2026-12-06/`. Queda pendiente probar entrega real por WhatsApp/correo, enlace válido y flujo de activación.

### Corte incremental · 05/12/2026 (PADRE, ADMIN y retención VOZ)

> **Totales vigentes de matriz:** **64 vistas**, **13 parciales**, **51 pendientes** de inspección visual manual, **63 con E2E** y **`SYS-01` sin E2E** (`PAD-05`, `PAD-11`, `PAD-12` y `ADM-02` pasan de `Pendiente` a **Parcial**).

- **Playwright headed PADRE (API local interceptada, hosts externos bloqueados):** 1 E2E **PASS**; inspeccionó `/padre/consentimiento` (`PAD-05`), `/padre/agenda` (`PAD-11`) y `/padre/mensajes` (`PAD-12`) en `360×800`, `390×844`, `768×900` y `1440×900` (12 capturas). Consentimiento y Agenda se ven completos; Mensajes se ve bien en móvil y escritorio. El E2E pasa sus aserciones actuales (controles táctiles, scroll interno, área del compositor dentro del contenido móvil, textarea `>=120px` en tablet, sin intersección Ashi/Enviar y sin overflow).
- **Playwright headed ADMIN `/admin/usuarios` (`ADM-02`, API sintética):** **3/3** tamaños (`360`, `768`, `1440`) **PASS**. En cada uno: Ver = un solo diálogo, `Escape` lo cierra y devuelve foco; Editar = un solo diálogo, `Cancelar` lo cierra; capturas verificadas sin overflow. Sin cambios guardados ni escrituras.
- **Retención (`VOZ` 30 días):** confirmado el plazo de **30 días** para la transcripción guardada en intentos de `VOZ`; el código purga solo el campo `respuestas` del JSONB de intentos `VOZ >30d` y conserva puntaje, progreso, estrellas e informes clínicos. `privacy-retention.test.ts`: **17/17 PASS** con DB forzada a loopback local; el bloque E2E de DB aislada fue omitido y no se conectó a remoto.
- **Evidencia de capturas:** `output/playwright/padre-admin-responsive-2026-12-05/` (12 imágenes PADRE y 6 del panel ADMIN).
- **Abiertos y limitaciones:** en `PAD-12` (`/padre/mensajes`) a `768×900` sigue abierto el defecto visual donde el placeholder del textarea se parte y queda cortado verticalmente, y el contador/meta del compositor llega al borde inferior (por ello `PAD-12` queda **Parcial**). Toda la evidencia de este corte usa APIs simuladas y DB en loopback local/aislada; no se realizaron pruebas en producción ni contra proveedores externos reales (calendario, correo, WhatsApp o Meet).

### Corte incremental · 06/12/2026 (Comprobaciones de backend real e integraciones)

> **Totales vigentes de matriz:** **64 vistas**, **13 parciales**, **51 pendientes** de inspección visual manual, **63 con E2E** y **`SYS-01` sin E2E**. El corte visual previo queda vigente; el defecto `PAD-12` a `768px` sigue abierto.

- **Producción (lectura no mutante):** `GET https://ashakids.life/health/ready` respondió **HTTP 200** con `status=ready` y `database=connected`. No se probaron login, reserva/cita, Meet ni audio.
- **PostgreSQL directo (`backend/.env`):** apunta a un host remoto con `DB_SSL_ENABLED=false`; el backend exige TLS para hosts no loopback y el handshake solo con TLS devolvió `The server does not support SSL connections`. No hubo conexión sin cifrado ni escrituras.
- **CI (PR #180, `feat/sroman` → `dev`):** run `47610999518` terminó **SUCCESS** (`backend`, `frontend`, `ml-service` y `container` **PASS**; `deploy-production` **SKIPPED**). El PR sigue **OPEN**.
- **Gmail OAuth (entorno local):** configurado localmente, pero la prueba de refresh de token sin envío de correo recibió **HTTP 400 `invalid_grant`**; no se envió ningún mensaje.
- **Google Calendar / Meet (entorno local):** en `backend/.env` local no están configuradas `GOOGLE_CALENDAR_CLIENT_ID`, `GOOGLE_CALENDAR_CLIENT_SECRET` ni `GOOGLE_CALENDAR_REFRESH_TOKEN`; aunque `MEET_ENABLED=true`, `MeetService` no queda configurado en esta instancia local (no se afirma lo mismo del host productivo sin leer su entorno).
- **WhatsApp (entorno local):** desactivado y sin credenciales en esta instancia local; no se llamó a Meta.
- **Gemini (entorno local):** apagado por defecto y sin clave local; no se llamó a Gemini. El código solo permite enviar prompts construidos por intención permitida, manteniendo el texto libre en local.
- **ML y voz:** el predictor de tratamientos mantiene **HTTP 503** hasta aprobación humana y cohorte real conforme a `ml-artifacts/README.md`. El servicio Wav2Vec cuenta con pruebas en CI; no hubo captura de voz.
- **Retención (`VOZ` 30 días):** se mantiene la retención de **30 días** para la transcripción guardada de intentos de juego `VOZ`, sin purgar informes clínicos ni puntuaciones.

### Corte operativo · 06/12/2026 (TLS de PostgreSQL y smoke de roles)

> **Nota de vigencia:** esta sección actualiza la evidencia del corte anterior sin borrar ni reescribir el historial previo.

- **PostgreSQL 18 con TLS en EC2 (`us-east-2`):** la instancia ejecuta PostgreSQL 18 en Docker. Se habilitó TLS con certificado de SAN IP y el parámetro se aplicó por recarga sin reiniciar el servicio; la llave del servidor quedó con permisos `0600` y ownership de `postgres`. El backend local ignorado por Git quedó configurado con `DB_SSL_ENABLED=true` y CA pública para verificación estricta.
- **Acceso de red y autenticación:** PostgreSQL permite conexiones internas de la red Docker existente y exige TLS más SCRAM para acceso externo; el Security Group restringe TCP `5432` únicamente a la IP pública actual de la estación en `/32`.
- **Prueba directa de solo lectura (`ashakids`):** desde el backend se consultó `pg_stat_ssl`, verificando `ssl=true`, `TLSv1.3` y `TLS_AES_256_GCM_SHA384`. No se ejecutó ninguna escritura, migración ni fixture sobre producción.
- **Health de la aplicación:** `GET https://ashakids.life/health/ready` y el health de la app respondieron healthy / **HTTP 200** con `status=ready` y `database=connected`.
- **Smoke de roles (solo lectura):** se verificó login y carga de vistas en PADRE (`/padre/agenda`), TERAPEUTA (`/terapeuta/agenda` y `/terapeuta/sesion`), ADMIN (`/admin/sesiones` y `/admin/ml`) y SOPORTE (`/soporte/incidencias`). No se reservó cita, no se abrió Meet ni se capturó voz. Para el paciente ficticio `id_paciente=3` el consentimiento está concedido, pero no hay cita activa/iniciable; el predictor de pronóstico continúa no disponible (**HTTP 503**) por la aprobación/cohorte requerida.
- **CI (PR #180 → `dev`):** run `47613122830` terminó con `backend`, `frontend`, `ml-service` y `container` en **PASS**, y `deploy-production` en **SKIPPED**. El PR sigue abierto hacia `dev`.
- **Estado visual e integraciones:** el corte visual previo se mantiene sin cambios (**64 vistas**, **13 parciales**, **51 pendientes** y `SYS-01` sin E2E; persiste `PAD-12` en tablet `768 px`). En integraciones externas, Gmail OAuth local sigue con `invalid_grant`, y Calendar, WhatsApp y Gemini permanecen no disponibles/no configurados en la instancia local según el corte previo.

### Actualización operativa 06/12/2026 (evidencia de producción y corrección local)

- **Agenda familiar (`/padre/agenda`):** el `06/12/2026` (domingo) no mostró turnos; el lunes `07/12` aparecieron seis horarios disponibles (`09:00`, `10:00`, `11:00`, `14:00`, `15:00`, `16:00`, hora Lima).
- **Estado de recorrido y citas en producción:** el endpoint de recorrido devolvió simultáneamente introducción pendiente y terapia habilitada. La lista autorizada de citas mostró una introducción `CONFIRMADA` con sesión `FINALIZADA` y otra `CANCELADA`; todas las seis citas del perfil son pasadas. Tras elegir uno de los horarios del lunes, el botón *Revisar cita* siguió deshabilitado por el aviso de primera consulta; no se envió la reserva ni se modificaron citas.
- **Causa confirmada en backend:** el selector de `introduccion_pendiente` tomaba estados `CONFIRMADA`/`PENDIENTE` e ignoraba sesión `FINALIZADA`.
- **Corrección y regresión local:** corrección en `PacientesService.recorrido` y regresión en `critical-rules.test.ts`; `npm run build` **PASS**; suite dirigida **13 PASS**, **2 SKIPPED**, **0 FAIL**. No hubo pruebas con escritura ni cambios a producción.
- **Bloqueos vigentes:** citas, Meet y prueba fonética quedan bloqueadas hasta que se publique la corrección y exista una cita futura en ventana válida; el predictor clínico de tratamientos sigue apagado/no disponible en el health chequeado anteriormente.

### Actualización 06/12/2026 (regresión E2E `PAD-12` y reconciliación)

> **Totales vigentes de matriz:** **64 vistas**, **13 parciales**, **51 pendientes** de inspección visual manual (**63 con E2E** y **`SYS-01` sin E2E dedicado**). Se conservan los cortes anteriores como históricos.

- **Regresión `PAD-12` (`/padre/mensajes`):** `tests/e2e/family-messages-tablet-layout.spec.ts` se ejecutó headed y pasó **1/1** con API interceptada local a `768×900` (valida textarea/placeholder y metadatos visibles dentro del viewport, scroll interno del historial, compositor fijo al desplazarse, sin overflow horizontal y un solo contorno de foco).
- **Estado:** el error de recorte del corte previo se considera corregido por esa regresión E2E, pero el estado manual de `PAD-12` permanece **Parcial** porque el E2E sintético no sustituye una inspección visual manual completa.

### Corte incremental · 06/12/2026 (Flujo funcional sintético PAD-02 y divergencia PDF/Meet)

> **Totales vigentes de matriz:** **64 vistas**, **13 parciales**, **51 pendientes** de inspección visual manual (**63 con E2E** y **`SYS-01` sin E2E**). `tests/e2e/family-welcome-flow.spec.ts` añade cobertura funcional a `PAD-02`, pero no cierra su inspección visual manual (permanece **Pendiente**) ni modifica los conteos.

- **Playwright headed local (`PAD-02`, `tests/e2e/family-welcome-flow.spec.ts`):** **6/6 PASS** en Chromium headed local con fixture sintético; cubre selector de dos perfiles en escritorio/móvil, estado vacío con CTA de registro, error/reintento y ausencia de overflow horizontal en `390`, `768` y `1440` px.
- **Ejecuciones dirigidas adicionales (12/12 PASS, headed locales con APIs sintéticas):** `critical-ux.spec.ts` (ADMIN detalle/edición/hijos, foco del plan y CTA de plan amplio: **5/5**), `therapist-agenda-mobile.spec.ts` (detalle y plan sin overflow en `360×800`, `768×900` y `1440×900`: **3/3**) y `critical-ux.spec.ts` + `therapist-session-launch-gate.spec.ts` (gate Meet, CTA oculto cuando corresponde y espera de cita virtual no iniciada: **4/4**, con URL externo de Meet interceptado sin abrir sala ni enviar `POST` a Google). Se superponen con cobertura previa y no alteran el total de escenarios de la suite histórica; sin DB, credenciales, mutaciones remotas ni proveedor real.
- **Aislamiento de la corrida:** se bloquearon hosts externos y métodos API distintos de `GET`/`HEAD`; sin base de datos, credenciales, escrituras ni producción. No se afirma inspección visual manual ni funcionamiento live.
- **Divergencia documental PDF vs. regla vigente (Meet):** el PDF `Plan_Automatizacion_Evaluacion_Fonologica_ML_ASHAKids.pdf` indica habilitar el acceso familiar a Meet en `T-5`; la regla vigente en `AGENTS.md` restringe `meet_url` para el rol `PADRE` hasta que la sesión esté en `EN_CURSO`, y la decisión explícita del usuario es notificar a la familia al iniciar la sesión. Se conserva la regla vigente y se registra el PDF como referencia que debe actualizarse (sin cambios de código ni de política).

### Corte verificado · 06/12/2026 (traspasos, retención 30 días y pruebas backend dirigidas)

> **Totales vigentes de matriz:** **64 vistas**, **13 parciales**, **51 pendientes** de inspección visual manual (**63 con E2E** y **`SYS-01` sin E2E**). Los **153/153** headed anteriores corresponden a fixtures/mocks locales, no a producción. No se alteran estos totales.

- **Backend build y pruebas dirigidas:** backend build local **PASS**; **69/69** pruebas dirigidas **PASS** (`tests/backend/session-handoffs.test.ts`, `tests/backend/whatsapp.test.ts` y `tests/backend/privacy-retention.test.ts`) ejecutadas con `ASHAKIDS_ENV_FILE` inexistente, `ENVIRONMENT=test`, `DB_HOST=127.0.0.1`, `DB_NAME=ashakids_dev`, `DATABASE_URL` eliminada y `ASHAKIDS_RUN_DB_E2E` ausente, sin conexión a DB real ni integración DB habilitada.
- **Traspasos (código local no desplegado) y prueba DB pendiente:** el código local restringe al terapeuta anterior a sus propias sesiones/reportes y permite un handoff por cita completada posterior; no está desplegado ni validado contra DB. La nueva prueba DB aislada de traspaso bajo `canRunDatabaseTests` aún no ha corrido y su `INSERT` a `tratamientos` con `id_sesion_origen` requiere cumplir `ck_plan_profesional` (`area` válida, `sesiones_recomendadas` 1–31, `mundos_asignados` 1–5), por lo que permanece **pendiente de corregir y ejecutar en DB `_test`/`_e2e` aislada** (no PASS).
- **Retención 30 días:** el usuario definió plazo de **30 días** para conversaciones/adjuntos; la función `SECURITY DEFINER`, el índice y la migración manual están en el checkout, pero **la migración a producción NO está aplicada**.
- **WhatsApp:** el 503 anterior no se atribuye a race; las pruebas aisladas pasaron y se observó dependencia de `DEVELOPMENT_SKIP_BOOTSTRAP` heredado desde `.env`. `whatsapp.test.ts` fuerza entorno de test local y serializa el grupo que muta settings.
- **Alcance live:** no se realizaron consultas ni escrituras a producción, ni login live, Meet, voz ni proveedores (CUA/Chrome había fallado al inicializar).

#### 1. Cerrado localmente
- Backend build local **PASS** y **69/69** pruebas dirigidas **PASS** en entorno aislado sin DB real.
- Aislamiento de `whatsapp.test.ts` (entorno de test local forzado y serialización de mutaciones de settings).
- Artefactos de retención a 30 días en el checkout.
- Autorización de terapeuta anterior (solo sus propias sesiones/reportes y un handoff por cita completada posterior): **implementada en checkout; verificación funcional pendiente** (no cerrada hasta que pase la regresión DB aislada).

#### 2. Pendiente antes de merge/despliegue
- Corregir el fixture `INSERT` a `tratamientos` (`ck_plan_profesional`: `area` válida, `sesiones_recomendadas` 1–31, `mundos_asignados` 1–5), ejecutar la prueba DB aislada de traspaso en DB `_test`/`_e2e` y mantener pendiente la autorización de terapeuta anterior hasta que la prueba aislada pase.
- Integrar mediante PR aprobado.
- Ejecutar la migración manual de retención como owner **antes** de desplegar el código que la llama.

#### 3. Validación live pendiente y requisitos
- **Login live y recorrido en producción:** requiere navegador operativo (sin fallo CUA/Chrome); las credenciales de roles ya fueron aportadas en esta conversación.
- **Google Calendar / Meet / Gmail:** requiere credenciales y consentimiento OAuth vigentes.
- **WhatsApp Cloud API y Gemini:** requiere credenciales de proveedor, firma/verificación y plantilla aprobada (WhatsApp) y API key/cuota en sandbox (Gemini).
- **Voz / ML clínico:** requiere disponibilidad del usuario para hablar durante la prueba de voz con consentimiento vigente en ventana válida (Wav2Vec) y cohorte real + aprobación clínica (predictor).
- **Nota de seguridad:** se recomienda rotar las credenciales de producción que quedaron expuestas en el chat.

### Corte final de auditoría · 06/12/2026 (evidencia local simulada vs. pendientes bloqueantes)

> **Totales vigentes de matriz:** **64 vistas**, **13 parciales**, **51 pendientes** de inspección visual manual (**63 con E2E** y **`SYS-01` sin E2E**). Las capturas puntuales y los E2E sintéticos no sustituyen la revisión visual por vista. **No listo para publicar** mientras sigan abiertos los pendientes **P1** y la migración manual de retención.

- **Evidencia local (APIs interceptadas / loopback, sin producción ni proveedores):**
  - `npm run build` (**PASS**, frontend **2148 módulos**), `npm run typecheck` (**PASS** frontend + backend), `npm --prefix frontend run check:frontend` (**PASS**, **608 archivos**).
  - `test:components`: **121 archivos, 737/737 PASS** (incluye paginación de Soporte solo con `total > 30` para 1 y 31 registros, y fixture corregido de `GET /terapeutas/me` en titularidad del tratamiento).
  - Routing: **24/24 PASS**.
  - Playwright headed (`E2E_BASE_URL` loopback, APIs interceptadas): **149/153** en ejecución paralela (4 fallos iniciales: 2 de foco en `booking dialog` y 2 capturas responsive de `PADRE` bajo contención/timeout); repetición aislada con **1 worker** pasó **4/4**. No se presenta como una única suite completa `153/153`.
  - Agenda móvil `TERAPEUTA`: domingo y cuadrícula de 7 días de `44×44` añadidos; E2E sin desbordamiento inicial **2/2 PASS** a `360/375 px`.
  - Modal único `ADMIN`, gate Meet, compositor `PADRE`/tablet y selector de agenda validados con APIs sintéticas locales.
  - Capturas revisadas: `admin-usuarios-ver-360x800`, `admin-usuarios-editar-1440x900`, mensaje tablet `768×900` y plan `TERAPEUTA` `360/768/1440` (no cierran la inspección manual global).
- **Pendientes abiertos (alta prioridad):**
  1. **P1 acceso clínico:** el terapeuta anterior puede recuperar acceso general al paciente si el terapeuta nuevo cierra su plan mientras el plan anterior sigue `ACTIVO`; la regla aprobada exige conservar solo sus propias sesiones/reportes. Bloquea merge/despliegue hasta resolver y cubrir ciclo completo.
  2. **P1 fixture DB handoff:** `INSERT tratamientos` en `tests/backend/session-handoffs.test.ts` omite `area`, `sesiones_recomendadas` y `mundos_asignados` (`ck_plan_profesional`); prueba DB aislada pendiente (no usar producción).
  3. **Retención 30 días *(snapshot histórico del 06/12/2026, superado por el último registro SSM disponible del 08/12/2026)*:** en aquel corte la función y migración manual estaban en checkout pero figuraban como **NO aplicadas en producción**. **Conciliación:** según el último registro SSM disponible del `08/12/2026`, la migración `docker/migrations/20261206_message_retention.sql` **sí consta aplicada** y `/health/ready` devolvió `200` con scheduler saludable; en el turno actual no hubo revalidación de DB/producción ni evidencia de una purga de filas ejecutada manualmente (no se afirma borrado de datos). Evidencia local posterior: `backend/src/core/database-readiness.ts` incluye `public.purge_stale_mensajes()` en la consulta read-only de esquema y devuelve schema incompleto si falta; `npm --prefix backend run build` pasó y `node --experimental-strip-types --test tests/backend/database-readiness.test.ts` pasó **3/3**.
  4. **Validación live y proveedores:** sin ejecución live en este turno; WhatsApp (Meta/plantilla/opt-in), Gmail (`invalid_grant` previo), Calendar/Meet (OAuth/flags), Gemini (apagado sin clave, solo plantillas aprobadas), Wav2Vec (apoyo transcriptivo) y predictor clínico (cerrado hasta cohorte/validación/aprobación) siguen pendientes.
  5. **Seguridad y estado Git:** mantener recomendación de rotar credenciales de producción expuestas en el chat; sin commit, push, PR ni despliegue nuevo, conservando `frontend/output/` preexistente.

### Corte incremental · 06/12/2026 (consentimiento de voz y flujos PADRE)

- **PAD-05 · Privacidad y consentimientos:** la descripción breve ahora es una oración completa y cabe en dos líneas a 360 px. El detalle distingue sesión clínica y juegos de voz: elimina solo la transcripción tras 30 días desde el registro de la evaluación o del intento; conserva evaluaciones/reportes y progreso/puntaje/estrellas. Se comprobó visualmente la captura headed a 360×800 y se mantuvo visible la acción de revocación.
- **Comprobaciones locales:** prueba de componente `padre-consentimiento.test.tsx` **1/1 PASS**; `typecheck` **PASS**; `check:frontend` **PASS** (608 archivos); E2E headed responsive Consentimiento/Agenda/Mensajes **1/1 PASS** (360, 390, 768 y 1440 px); aislamiento de consentimiento por hijo **1/1 PASS**. APIs interceptadas, sin producción ni proveedores.
- **Estado de matriz:** PAD-05, PAD-11 y PAD-12 siguen **Parcial** hasta completar la inspección manual de todos sus estados/viewports. Totales sin cambio: **64 vistas**, **13 parciales**, **51 pendientes**. Los P1 de autorización clínica/fixture de traspaso y la migración manual siguen abiertos.

### Actualización posterior · 06/12/2026 (suite completa y conectividad AWS de solo lectura)

- **Suite de componentes:** ejecución completa tras añadir el consentimiento PADRE: **122 archivos, 738/738 pruebas PASS**. Typecheck, arquitectura frontend y pruebas headed responsive dirigidas constan en el corte anterior de este documento.
- **AWS/producción, solo lectura:** instancia EC2 activa en `us-east-2` y SSM Online; `/health/ready` respondió 200 con DB conectada y esquema listo. PostgreSQL 18.6 corre dentro de Docker y negocia TLS 1.3 desde la red de EC2; el certificado es autofirmado con SAN coincidente con la IP.
- **Límite de conectividad:** el contenedor PostgreSQL no publica el puerto 5432 en el host; la conexión TCP desde el equipo local falla. No se abrió el puerto ni se amplió el security group. Falta el plugin de Session Manager local para crear un túnel SSM desde herramientas de escritorio.
- **Retención de mensajes/adjuntos *(snapshot histórico del 06/12/2026, superado por el último registro SSM disponible del 08/12/2026)*:** el usuario confirmó 30 días. En aquel corte, la consulta de solo lectura a `to_regprocedure('public.purge_stale_mensajes()')` no encontró la función en producción. **Conciliación:** según el último registro SSM disponible del `08/12/2026`, la migración `docker/migrations/20261206_message_retention.sql` **sí consta aplicada** y `/health/ready` devolvió `200` con scheduler saludable; en el turno actual no hubo revalidación de DB/producción ni evidencia de una purga de filas ejecutada manualmente (no se afirma borrado de datos). Evidencia local posterior muestra que `backend/src/core/database-readiness.ts` incluye `public.purge_stale_mensajes()` en la consulta read-only de esquema y devuelve schema incompleto si falta, con `npm --prefix backend run build` **PASS** y `node --experimental-strip-types --test tests/backend/database-readiness.test.ts` **3/3 PASS**.
- **Alcance de este corte:** ninguna escritura a la DB, purga, cita, Meet, evaluación de voz, proveedor externo ni cambio de red en producción. El conteo manual continúa en **64 vistas / 13 parciales / 51 pendientes**; permanecen abiertos el P1 de acceso clínico, el fixture DB de traspaso y la migración de retención.
- **Revisión de hallazgos frontend:** el paginador de `SoporteEscalamientos` solo se muestra si `total > 30` y sus pruebas componentes cubren 1 y 31 registros. La E2E de semana móvil mide los siete botones dentro del ancho visible a 360 px y verifica objetivos táctiles ≥44 px; el supuesto deslizamiento obligatorio no se reproduce con esta evidencia. La E2E aún llama `scrollIntoViewIfNeeded` para domingo después de comprobar límites.
- **Lanzamiento de sesión:** Antigravity añadió `isTerminalState` a las dependencias del efecto que lo consulta en `ScheduledSessionLaunchGate.tsx`. `typecheck` **PASS** y Playwright headed con APIs simuladas **6/6 PASS** para reservas presenciales, pendientes, canceladas, completadas y sesiones terminadas.
- **Privacidad de mensajería:** el compositor común ahora comunica «Los mensajes y adjuntos se eliminan tras 30 días». La prueba de componentes de mensajería pasó **24/24** y la E2E headed PADRE pasó **1/1** en 360/390/768/1440 px; se revisaron capturas móvil y escritorio. El texto queda en el checkout; producción sigue sin la función de retención, por lo que no se afirma que la política ya esté activa.
- **Suite E2E headed completa:** la corrida integral posterior se ejecutó en loopback con APIs simuladas, Chromium visible y un worker: **153/153 PASS** en 2.9 min. Esto actualiza el resultado histórico de ejecución paralela 149/153 más su repetición aislada; ninguna llamada se dirigió a producción.

### Corte visual headed y correcciones Meet · 06/12/2026

> **Totales vigentes de matriz (supersede solo los totales de inspección visual; los cortes históricos anteriores se mantienen intactos):** **64 vistas**, **17 parciales**, **47 pendientes**, **63 con E2E**, **`SYS-01` sin E2E**. `TER-03`, `TER-06`, `TER-08` y `ADM-05` pasan de `Pendiente` a **Parcial** (`PAD-05` ya lo estaba); ninguna pasa a `Revisada` porque falta cumplir `360`/`768` y completar otros estados/criterios.

- **Evidencia visual headed (Chromium):** **10/10 capturas** para `PAD-05`, `TER-03`, `TER-06`, `TER-08` y `ADM-05`, cada una a `390×844` y `1440×900`, ubicadas en `frontend/test-results/critical-visual-audit-*`.
- **Límites de entorno y fixtures:** API loopback sintética; solo `GET`/`HEAD`; las escrituras API responden `405`; hosts externos bloqueados; sin DB, producción, credenciales ni proveedores.
- **Inspección visual de las 10 imágenes:**
  - `TER-03`: muestra un solo CTA de apertura Meet en el encabezado, conserva tarjeta de estado/edición y el texto indica que la familia ya puede entrar cuando la sesión está `EN_CURSO` con enlace.
  - `TER-06`: expande el historial completado y no muestra CTA de iniciar sesión.
  - `TER-08` y `ADM-05`: mantienen paneles legibles en las dos resoluciones.
  - `PAD-05`: muestra consentimiento claro en ambas resoluciones.
- **Pruebas asociadas:** unitarias Meet **22/22 PASS**; E2E focalizada de acción Meet única **1/1 PASS**; E2E visual **10/10 PASS**; `typecheck` frontend **PASS**.
- **Correcciones locales de Meet:** nueva prop opcional que oculta únicamente el enlace duplicado dentro de `activeSessionPanel`; las demás vistas y controles se conservan. No equivale a validación live.
- **Retención y gate de migración a producción:** el usuario eligió **30 días** para mensajes/adjuntos; la migración/función están en checkout. Producción requiere correr manualmente la migración como owner; no se aplicó ni se purgaron datos en esta corrida.
- **Hallazgo estático en `TER-06` (bloqueante P1):** conforme a la decisión vigente de que el terapeuta anterior conserva solo sus propias sesiones/reportes, `GET /pacientes/:key/tratamientos` valida `assertPatientAccess` pero selecciona los planes del paciente sin filtro por terapeuta y expone `terapeuta_nombre` (en UI, `PatientTreatmentStatus` muestra ese plan en «Solo lectura» ocultando solo «Cerrar tratamiento»). Esto bloquea cerrar `TER-06` y el P1 de acceso clínico hasta filtrar el endpoint y probar la revocación de acceso en el ciclo de handoff; la captura sintética acredita legibilidad visual, no autorización.
- **Verificación posterior al corte visual:** suite completa de componentes frontend **122 archivos, 743/743 PASS**; build frontend **PASS** (Vite transformó 2148 módulos); arquitectura frontend **PASS** (608 archivos); `typecheck` frontend **PASS**; Playwright headed focal combinado **11/11 PASS** (10 capturas P0 + 1 E2E de enlace Meet único); unitarias Meet dirigidas **22/22 PASS**; `git diff --check` sin errores (solo avisos de normalización LF/CRLF).

### Corte incremental · 06/12/2026 (E2E auth/launch-gate y filtro TER-06)

> **Totales vigentes de matriz (supersede solo los totales de inspección visual; los cortes históricos anteriores se mantienen intactos):** **64 vistas**, **18 parciales**, **46 pendientes**, **63 con E2E**, **`SYS-01` sin E2E**. Solo `TER-04` pasa de `Pendiente` a **Parcial** (`PUB-02`, `PUB-03`, `PUB-11` y `TER-06` permanecen **Parcial**).

- **Entorno:** loopback `127.0.0.1:5174` con APIs sintéticas y hosts externos bloqueados; backend local con `DB_HOST=127.0.0.1`. Sin escrituras, mutaciones, proveedor Google en producción ni pruebas contra DB AWS. El intento directo de conexión PostgreSQL remota no quedó disponible/confirmado.
- **Evidencia agregada:** `tests/e2e/auth-critical-flows.spec.ts` (**5/5 PASS** headed), `tests/e2e/therapist-session-launch-gate.spec.ts` (**9/9 PASS** headed), filtro de planes en `PacientesService` + backend `build` **PASS**, y `tests/backend/family-plan-visibility.test.ts` (**3/4**, error `ERR_MODULE_NOT_FOUND` en `@electric-sql/pglite`; 3 rondas Antigravity agotadas, pieza detenida).


### Corte incremental · 06/12/2026 (PAD-11 agenda familiar, purga de retención y revisión integración/ML/PDF)

> **Totales vigentes de matriz (sin cambios):** **64 vistas**, **18 parciales**, **46 pendientes**, **63 con E2E**, **`SYS-01` sin E2E**. `PAD-11` permanece **Parcial**.

- **Entorno:** sin conexión a PostgreSQL de producción, sin escrituras y sin llamadas a proveedores externos.
- **PAD-11 · Agenda familiar (evidencia local):** Playwright headed local con APIs sintéticas **6/6 PASS** (disponibilidad, éxito sintético y conflicto `409`/recuperación) en `390×844` y `1440×900`. Tras detectar en capturas que el error `409` se ocultaba/superponía, se movió al footer como fila independiente; la revisión final confirmó alerta, acciones y ayudas dentro del viewport y sin solapamientos. Sigue **Parcial** porque no usa API live, no persiste cita y no se revisó tablet `768` para este flujo.
- **Purga de retención (evidencia local vs. producción):** backend `build` **PASS**; `privacy-retention.test.ts` y `whatsapp.test.ts` **58/58 PASS** en conjunto con configuración aislada y tests de BD omitidos. La primera transacción confirma purgas de PII/transcripciones aun si falta `public.purge_stale_mensajes()`, mientras que la segunda falla y propaga el error, sin eludir RLS ni borrar mensajes directamente. El estado/migración en producción sigue **no verificado / no aplicado**, por lo que **no debe desplegarse** esta ruta antes de aplicar y confirmar la migración.
- **Proveedores externos, ML y plan PDF:** pruebas live de Google/Gmail/WhatsApp/Gemini **no ejecutadas**; Wav2Vec live **no verificado**; predictor **fail-closed** a la espera de artefacto/cohorte/aprobación. El plan PDF original mantiene contradicciones vigentes frente a `AGENTS.md`/código sobre Meet T-5 y evaluación acústica/diagnóstico, y requiere errata/documento revisado antes de uso clínico.

### Corte incremental · 06/12/2026 (TER-05, critical-visual-audit, PAD-12, valoraciones, handoff y retención)

> **Totales vigentes de matriz (supersede solo los totales de inspección visual; los cortes históricos anteriores se mantienen intactos):** **64 vistas**, **19 parciales**, **45 pendientes**, **63 con E2E**, **`SYS-01` sin E2E**. Solo `TER-05` pasa de `Pendiente` a **Parcial**; `PAD-05`, `PAD-12`, `TER-03`, `TER-06`, `TER-08` y `ADM-05` permanecen **Parcial** sin modificar conteos.

- **TER-05 (`/terapeuta/agenda`):** `tests/e2e/therapist-agenda-mobile.spec.ts` pasó **3/3** headed con APIs sintéticas loopback, un solo diálogo, panel del plan `>=90%` del ancho útil del cuerpo del modal, sin overflow y capturas del plan expandido inspeccionadas en `360×800`, `768×900` y `1440×900` con fixture `Treatment` sintético corregido tras descubrir que el fixture anterior no seguía el DTO; el producto actual ya ocupa el ancho útil del modal y no se cambió UI. La vista completa de Agenda sigue pendiente de revisión de todos sus estados (no `Revisada`).
- **Playwright headed `critical-visual-audit.spec.ts`:** **10/10** en `PAD-05`, `TER-03`, `TER-06`, `TER-08` y `ADM-05` a `390×844` y `1440×900`; APIs sintéticas, hosts externos bloqueados e inspección de las 10 capturas. Todas mantienen su estado actual (**Parcial**) y no modifican conteos.
- **PAD-12 (`/padre/mensajes`):** `tests/e2e/family-messages-tablet-layout.spec.ts` **1/1** headed a `768×900`; placeholder/metadatos visibles, scroll interno, estilos del input sin doble contorno y captura revisada. El defecto de recorte anterior no se reprodujo en este corte; `PAD-12` sigue **Parcial** porque falta revisar todos los viewports/estados.
- **API `/api/v1/valoraciones`:** `requireRoles(['TERAPEUTA'])`, `ADMIN`/`PADRE`/`SOPORTE` devuelven `403` antes de DB y `TERAPEUTA` `200` con scope; backend `build` **PASS** y `admin-clinical-readonly.test.ts` **7/7 PASS** en ejecución aislada.
- **`family-plan-visibility.test.ts`:** reintentada desde backend sigue **3/4**; el caso PGlite falla `ERR_MODULE_NOT_FOUND` porque el test ubicado en raíz no resuelve la devDependency instalada bajo `backend/node_modules`; **no** declarar handoff/privacidad cerrados.
- **Retención:** `privacy-retention.test.ts` + `whatsapp.test.ts` **58/58 PASS** y backend `build` **PASS** en entorno aislado; las pruebas BD se omitieron. No aplicar cambios a producción.
- **Entorno y requisitos pendientes:** sin conexión ni escrituras a PostgreSQL de producción ni llamadas a Google, Gmail, Meta/WhatsApp, Gemini o ML externo. AWS MCP `run_script` sigue respondiendo `Unknown tool: aws___run_script`, por lo que la cuenta AWS no se validó en este corte. Quedan pendientes respecto de la evidencia sintética local: fixture DB handoff, migración manual de retención, integración de proveedores, modelo Wav2Vec/predictor y el resto de vistas (**45** por revisar visualmente).

### Corte incremental · 06/12/2026 (`/admin/usuarios`, `/admin/cuentas` y protección single-modal)

> **Totales vigentes de matriz (sin cambios):** **64 vistas**, **19 parciales**, **45 pendientes**, **63 con E2E**, **`SYS-01` sin E2E**. Estas pruebas no equivalen a una inspección visual completa.

- **Entorno y alcance:** cero DB, sin mutaciones de API, sin producción y sin proveedores externos (APIs sintéticas).
- **`/admin/usuarios`:** modal de detalle protegido de cierre por backdrop durante 400 ms tras abrir; E2E headed Chromium con APIs sintéticas **3/3 PASS** a `360×800`, `768×900` y `1440×900`. Se verificó apertura por doble clic de detalle y edición y exactamente un diálogo.
- **`/admin/cuentas`:** modales detalle e hijos tienen protección equivalente; E2E headed Chromium con APIs sintéticas **1/1 PASS** (`tests/e2e/critical-ux.spec.ts` filtrada por el flujo `single-modal`): doble clic en detalle e hijos, un diálogo persistente tras esperar 450 ms y backdrop que vuelve a cerrar después del intervalo.
- **Higiene de diff:** `git diff --check` **PASS** para los archivos de esta corrección.

### Corte incremental · 06/12/2026 (ADM-03 `/admin/pacientes`)

> **Totales vigentes de matriz (supersede solo los totales de inspección visual; los cortes históricos anteriores se mantienen intactos):** **64 vistas**, **20 parciales**, **44 pendientes**, **63 con E2E** y **`SYS-01` sin E2E**. `ADM-03` pasa de `Pendiente` a **Parcial**.

- **Playwright headed del flujo `ADM-03`:** **3/3 PASS** en Chromium (`tests/e2e/admin-patient-reactivation.spec.ts`), con APIs interceptadas y host externo bloqueado; una reactivación sintética por escenario y sin DB, producción ni proveedores.
- **Capturas revisadas:** **9 capturas** de lista, perfil y confirmación a `360×800`, `768×900` y `1440×900` en `frontend/output/playwright/admin-pacientes/`; sin overflow horizontal y con diálogos principales visibles.
- **Hallazgos corregidos en `AdminPacientes.tsx`:** el badge `Inactivo` cambió de `teal` a `gray` en tarjetas y tabla; el contador ahora maneja singular/plural.
- **Verificación local:** `npm --prefix frontend run typecheck` **PASS**; `npm --prefix frontend run build` **PASS** (**2148 módulos transformados**); `git diff --check` **PASS**.
- **Estado y alcance:** `ADM-03` queda **Parcial** porque falta revisar estados vacíos, error, búsqueda y comportamiento live; los conteos no implican que las **64 vistas** estén auditadas.

### Corte incremental · 06/12/2026 (ADM-06 `/admin/solicitudes` y bloqueo de fixture en ADM-04)

> **Totales vigentes de matriz (supersede solo los totales de inspección visual; los cortes históricos anteriores se mantienen intactos):** **64 vistas**, **21 parciales**, **43 pendientes**, **63 con E2E** y **`SYS-01` sin E2E**. `ADM-06` pasa de `Pendiente` a **Parcial** (`ADM-04` permanece `Pendiente`).

- **Playwright headed del flujo `ADM-06`:** **3/3 PASS** en Chromium (`tests/e2e/admin-solicitudes-visual.spec.ts`) a `360×800`, `768×900` y `1440×900` usando fixtures GET sintéticos; hosts externos bloqueados, todos los métodos de escritura bloqueados, sin mutaciones ni persistencia/datos live.
- **Capturas revisadas:** **6 capturas** bajo `frontend/output/playwright/admin-solicitudes/`; sin overflow horizontal. La nota de retención indica correctamente que las solicitudes pendientes persisten hasta su revisión y que nombres, apellidos y correo de las aprobadas se purgan a los 30 días tras la revisión. El detalle usa layout responsivo de panel único en móvil y lista/detalle dividido en escritorio.
- **Corrección visual verificada:** el ajuste en `SolicitudDetalle.tsx` hace que solo la tarjeta `Correo` abarque ambas columnas desde `sm+`, manteniendo una columna en móvil (corregido y reverificado). El E2E incluye aserción de bounding-box en tablet/escritorio y se reejecutó headed con APIs sintéticas de solo lectura: **3/3 PASS**. Se re-revisaron las capturas actualizadas de detalle a `360×800` y `1440×900`: sin overflow, correo legible en una línea en escritorio y controles visibles.
- **Verificación local:** `npm run typecheck`, `npm run build` (**2148 módulos**) y `git diff --check` **PASS** tras esta corrección. `ADM-06` permanece **Parcial** porque faltan estados completos e integración live.
- **Estado de `ADM-04` (`/admin/citas`):** permanece **Pendiente** (sin cambios). Su prueba visual falló por un bloqueo de fixture de prueba (`apiClient.page` espera un arreglo JSON crudo y usa `X-Total-Count`, mientras que el fixture actual devuelve `{items,total}`), sin defecto de producto confirmado.

### Corte incremental · 06/12/2026 (PAD-12 `/padre/mensajes` y TER-07 `/terapeuta/mensajes`)

> **Totales vigentes de matriz (supersede solo los totales de inspección visual; los cortes históricos anteriores se mantienen intactos):** **64 vistas**, **22 parciales**, **42 pendientes**, **63 con E2E** y **`SYS-01` sin E2E**. `TER-07` pasa de `Pendiente` a **Parcial** (`PAD-12` permanece **Parcial**).

- **PAD-12 (`/padre/mensajes`):** `tests/e2e/family-messages-visual.spec.ts` **2/2 PASS** headed a `360×800` y `1440×900` con APIs sintéticas de solo lectura, hosts externos bloqueados, todas las escrituras rechazadas y **0** observadas. Valida lista/hilo de conversación, compositor accesible, envío en blanco deshabilitado, apertura/cierre de diálogos de emoji y adjunto sin enviar ni subir, controles `>=44px` y ausencia de overflow horizontal. Se revisaron **4 capturas** en `frontend/output/playwright/messages-padre/`. `tests/e2e/family-messages-tablet-layout.spec.ts` sigue **1/1 PASS** headed a `768×900`. `PAD-12` permanece **Parcial** porque no cubre todos los estados ni integración live.
- **TER-07 (`/terapeuta/mensajes`):** `tests/e2e/therapist-messages-visual.spec.ts` **2/2 PASS** headed a `768×900` y `1440×900` con APIs sintéticas de solo lectura, hosts externos bloqueados y **0** escrituras; se revisaron **4 capturas** en `frontend/output/playwright/messages-terapeuta/`. En `768×900`, la captura inicial mostró placeholder de textarea recortado y el dock de Ashi solapando metadatos del compositor; se corrigió con `min-height: 64px` exclusivo de terapeuta por debajo de `1024px` y moviendo el dock al área segura inferior izquierda del portal profesional desde `768px`. El E2E ahora afirma herramientas `>=44px`, métricas de altura/scroll del textarea, ausencia de solape del dock con el compositor o la navegación lateral y ausencia de overflow horizontal. Reejecución tras el fix **2/2 PASS**; `typecheck`, `build` (**2148 módulos**) y `git diff --check` **PASS**. `TER-07` queda **Parcial** porque solo cubre los viewports y estados listados.
- **Alcance compartido y aislamiento:** el cambio de breakpoint del dock es compartido por los portales profesionales; se verificó en terapeuta y la mensajería familiar no se ve afectada. Como regresión tablet acotada (no una auditoría completa de ninguna de las dos vistas), Playwright headed **2/2 PASS** a `768×900` para `/admin/sesiones` y `/soporte/incidencias` usando fixtures GET sintéticos, hosts externos bloqueados, todas las escrituras rechazadas y **0** escrituras; se revisaron las capturas en `frontend/output/playwright/pro-dock/`, confirmando que el dock de Ashi está intencionalmente ausente en los layouts de `ADMIN` y `SOPORTE`, los controles principales son alcanzables y no hay overflow horizontal. Sin escrituras en base de datos de producción ni proveedores externos.

### Corte incremental · 06/12/2026 (ADM-10 `/admin/ml` supervisión ML)

> **Totales vigentes de matriz (supersede solo los totales de inspección visual; los cortes históricos anteriores se mantienen intactos):** **64 vistas**, **23 parciales**, **41 pendientes**, **63 con E2E** y **`SYS-01` sin E2E**. `ADM-10` pasa de `Pendiente` a **Parcial**.

- **ADM-10 (`/admin/ml`):** `tests/e2e/admin-ml-supervision-visual.spec.ts` **4/4 PASS** en Playwright headed usando fixtures sintéticos en loopback a `360×800`, `768×900` y `1440×900`, más un escenario de salud ML offline; todos los hosts remotos bloqueados, mutaciones rechazadas y **0** escrituras. Se revisaron **3 capturas** en `frontend/output/playwright/admin-ml/`. Confirma que `ADMIN` puede leer los estados de uso clínico y salud, no tiene controles de captura o envío de audio, y el pronóstico de tratamiento permanece deshabilitado por diseño. Se acortó la descripción del `PageHeader` en móvil para que la restricción clave de `ADMIN` («no captura audio ni activa modelos») siga visible dentro del límite de 2 líneas. No se probó la calidad real del servicio ni del modelo.

### Corte incremental · 06/12/2026 (TER-01 `/terapeuta` panel del terapeuta)

> **Totales vigentes de matriz (supersede solo los totales de inspección visual; los cortes históricos anteriores se mantienen intactos):** **64 vistas**, **24 parciales**, **40 pendientes**, **63 con E2E** y **`SYS-01` sin E2E**. `TER-01` pasa de `Pendiente` a **Parcial**.

- **TER-01 (`/terapeuta`):** `tests/e2e/therapist-dashboard-visual.spec.ts` **4/4 PASS** en Playwright headed (flujo sintético de cita próxima vs iniciada a `360×800`, `768×900` y `1440×900`, más estado vacío en desktop; fixtures loopback de solo lectura; hosts externos bloqueados; escrituras rechazadas y **0** observadas). Se revisaron las capturas en `frontend/output/playwright/therapist-dashboard/`, confirmando ausencia de overflow horizontal y controles del panel alcanzables.
- **Hallazgo y corrección móvil (`360×800`):** el dock flotante de Ashi cubría «Consultar agenda» a `360×800`; se movió al espacio derecho de `44px` en la cabecera móvil exclusivamente para el rol terapeuta, conservando el menú y sin alterar el resto de los roles.
- **Regresiones tras el cambio en el layout compartido:** mensajería familiar **3/3 PASS** (`360`/`768`/`1440`), mensajería terapeuta **2/2 PASS** (`768`/`1440`), tablet Admin/Soporte **2/2 PASS** (`768`), además de `typecheck` y `build` del frontend **PASS**. El comportamiento de `ADMIN`, `SOPORTE` y familias permanece sin cambios; no se probó base de datos live, proveedores externos ni calidad de modelos.

### Corte incremental · 06/12/2026 (PAD-01 `/padre`, TER-02 `/terapeuta/sesion` y limitación de fixture en ADM-01 `/admin`)

> **Totales vigentes de matriz (supersede solo los totales de inspección visual; los cortes históricos anteriores se mantienen intactos):** **64 vistas**, **26 parciales**, **38 pendientes**, **63 con E2E** y **`SYS-01` sin E2E**. `PAD-01` y `TER-02` pasan de `Pendiente` a **Parcial**; `ADM-01` permanece **Pendiente**.

- **PAD-01 (`/padre` -> `/padre/welcome`):** `tests/e2e/family-dashboard-visual.spec.ts` **3/3 PASS** en Playwright headed (`360×800`, `768×900`, `1440×900`) con GETs sintéticos de solo lectura, hosts externos bloqueados y **0** escrituras. Se comprobó la redirección de `/padre` a `/padre/welcome`, saludo, contexto del niño, CTAs principales y navegación; se revisaron las **3 capturas** sin overflow horizontal ni escrituras.
- **TER-02 (`/terapeuta/sesion`):** `tests/e2e/therapist-session-workspace-visual.spec.ts` **3/3 PASS** en Playwright headed (`360×800`, `768×900`, `1440×900`) con sesión activa sintética que incluye `id_sesion` de la cita, escrituras bloqueadas y **0** observadas. En el estado de sesión activa no se muestran «Sin sesión registrada» ni la acción de lanzamiento «Iniciar sesión», y son visibles el aviso/control de consentimiento/revisión y los controles de Meet/finalización; no se abrió Meet, no se capturó audio, no se guardó reporte y hubo **0** escrituras. Se revisaron las capturas sin overflow horizontal.
- **ADM-01 (`/admin`, `/admin/dashboard`):** `tests/e2e/admin-dashboard-visual-readonly.spec.ts` **4/4 PASS** en Playwright headed como evidencia parcial. La revisión de capturas detectó que el fixture de próxima cita omite `paciente_nombre` y `terapeuta_nombre`, por lo que los nombres visibles de paciente y terapeuta están ausentes; no se confirma defecto de producto y no cierra la auditoría visual. Las comprobaciones de ruta, encabezado y diseño responsive pasaron, pero la fidelidad de contenido requiere corregir el fixture sintético de cita antes de cambiar el estado.

### Corte incremental · 06/12/2026 (PUB-07..09, ADM-07 y verificaciones backend puntuales)

> **Totales vigentes de matriz (supersede solo los totales de inspección visual; los cortes históricos anteriores se mantienen intactos):** **64 vistas**, **30 parciales**, **34 pendientes**, **63 con E2E** y **`SYS-01` sin E2E**. `PUB-07`, `PUB-08`, `PUB-09` y `ADM-07` pasan de `Pendiente` a **Parcial** (actualiza desde 26 parciales / 38 pendientes).

- **ADM-07 (`/admin/cuentas`):** `tests/e2e/admin-accounts-single-dialog.spec.ts` **2/2 PASS** en Playwright headed (`360×800` y `1440×900`), verificando un único diálogo al cambiar entre detalle, edición e hijos; fixture sintético loopback, APIs externas bloqueadas, mutaciones rechazadas con **405** y **0** escrituras.
- **PUB-07, PUB-08, PUB-09 (`/register/terapeuta`, `/register/terapeuta/landing`, `/register/terapeuta/success`):** `tests/e2e/therapist-registration-responsive.spec.ts` **12/12 PASS** en Playwright headed (`360×800`, `390×844`, `768×1024` y `1440×900`); capturas revisadas en `frontend/test-results/` bajo los nombres `pub-07`, `pub-08` y `pub-09`, sin overflow horizontal y botones `>=44px`, con las mismas APIs bloqueadas y sin envío a WhatsApp. **Nota:** estas tres rutas renderizan actualmente el mismo componente `AccountAccessInfo`; `/success` no confirma solicitud enviada, por lo que las tres vistas permanecen **Parcial**.
- **Verificaciones backend puntuales (sin corrida de suite completa):** `assistant-safety.test.ts` **3/3 PASS** tras `backend build`, y bloqueo de `ADMIN`/`PADRE`/`SOPORTE` a `GET` valoraciones **1/1 PASS**. No se afirma que la suite completa de backend se haya ejecutado.

### Corte incremental · 06/12/2026 (PAD-04, PAD-06, SOP-01 y SOP-02)

> **Totales vigentes de matriz (supersede solo los totales de inspección visual; los cortes históricos anteriores se mantienen intactos):** **64 vistas**, **34 parciales**, **30 pendientes**, **63 con E2E** y **`SYS-01` sin E2E**. `PAD-04`, `PAD-06`, `SOP-01` y `SOP-02` pasan de `Pendiente` a **Parcial** (actualiza desde 30 parciales / 34 pendientes).

- **Playwright headed combinado:** **15/15 PASS** en Chromium con fixtures sintéticos GET de solo lectura, hosts externos bloqueados y **0** escrituras.
- **PAD-04 (`/padre/recorrido`) y PAD-06 (`/padre/seguimiento`):** **8/8 PASS** en `360×800`, `390×844`, `768×1024` y `1440×900`.
- **FamilyTopNav:** **2/2 PASS** confirmando la pestaña activa correcta en recorrido/seguimiento y agenda.
- **SOP-01 (`/soporte`, `/soporte/incidencias`) y SOP-02 (`/soporte/incidencias/:id`):** **5/5 PASS** con estados vacío/error y lista-detalle-retorno en `360×800`, `390×844`, `768×1024` y `1440×900`.
- **Capturas y corrección:** se revisaron las capturas de recorrido/seguimiento móvil y escritorio y las capturas de soporte registradas; se corrigió el botón «Actualizar el camino» de menos de `44px` a mínimo `44×44` px y se volvieron a pasar las aserciones de tamaño en todos los viewports.
- **Compilación y alcance:** `frontend build` **PASS** (**2148 módulos**). `PAD-04`, `PAD-06`, `SOP-01` y `SOP-02` quedan **Parcial**, no `Revisada`, porque esta evidencia solo cubre los estados y viewports descritos; sin validación live.

### Corte incremental · 06/12/2026 (PAD-07 y PAD-08)

> **Totales vigentes de matriz (supersede solo los totales de inspección visual; los cortes históricos anteriores se mantienen intactos):** **64 vistas**, **35 parciales**, **29 pendientes**, **63 con E2E** y **`SYS-01` sin E2E**. `PAD-07` pasa de `Pendiente` a **Parcial**; `PAD-08` se mantiene en **Pendiente** (sin cambio de conteos por `PAD-08`).

- **PAD-07 (`/padre/evaluacion`):** `tests/e2e/family-initial-evaluation-visual.spec.ts` pasó **4/4 PASS** en Playwright headed (Chromium) a `360×800`, `390×844`, `768×1024` y `1440×900`, con fixture `PADRE` sintético, loopback con `GET`/`HEAD` interceptados, hosts externos bloqueados, mutaciones `405` y **0** escrituras. Valida contenido informativo, aviso explícito de que no aplica pruebas ni guarda clínica, tarjetas de sesión, controles sin captura de voz, botón de agenda `>=44×44` px y sin overflow. Se inspeccionaron las capturas de `360` y `1440`. Queda **Parcial** (no `Revisada`/live).
- **PAD-08 (`/padre/reportes`):** se creó `tests/e2e/family-reports-visual.spec.ts`; primera y segunda ejecución produjeron **2/6 PASS** (estado vacío y error/reintento). Los cuatro viewports comprueban encabezado, contador, fila de Mateo, ocultamiento de otro hijo, altura `>=44` px y sin overflow, pero falla al verificar el texto del reporte dentro del modal porque el fixture `GET /citas/:id` carece de `id_sesion`, campo que `SessionActions` usa para cargar sesión/reporte (fixture incompleto, no defecto de producto confirmado). Se revisó la captura móvil de `360×800`. El test **no se acepta como PASS**, `PAD-08` permanece **Pendiente** y el próximo paso es corregir el fixture (sin nuevas rondas de Antigravity en esta actualización).

### Corte incremental · 06/12/2026 (TER-10)

> **Totales vigentes de matriz (supersede solo los totales de inspección visual; los cortes históricos anteriores se mantienen intactos):** **64 vistas**, **36 parciales**, **28 pendientes**, **63 con E2E** y **`SYS-01` sin E2E**. `TER-10` pasa de `Pendiente` a **Parcial** (no `Revisada`).

- **TER-10 (`/terapeuta/valoraciones`):** `tests/e2e/therapist-reviews-visual.spec.ts` pasó **6/6 PASS** en Playwright headed (Chromium) en los cuatro viewports (`360×800`, `390×844`, `768×1024` y `1440×900`) con dos comentarios sintéticos y media `4.5/5`, estado vacío y error `500` con reintento/recuperación. Todas las APIs `GET` conocidas fueron interceptadas con fixtures loopback; `GET`/`HEAD` de API desconocidos quedaron bloqueados con asserts vacíos, hosts externos bloqueados, mutaciones en `405` y **0** escrituras. Se inspeccionaron las capturas de `360×800`, `1440×900` y `empty`. No hubo backend/DB ni proveedor real (falta validación live).

### Corte incremental · 06/12/2026 (PAD-09 y TER-11)

> **Totales vigentes de matriz (supersede solo los totales de inspección visual; los cortes históricos anteriores se mantienen intactos):** **64 vistas**, **38 parciales**, **26 pendientes**, **63 con E2E** y **`SYS-01` sin E2E**. `PAD-09` y `TER-11` pasan de `Pendiente` a **Parcial** (actualiza desde 36 parciales / 28 pendientes); `PAD-08` se mantiene en **Pendiente** (sin cambio de conteos por `PAD-08`).

- **PAD-09 (`/padre/config`):** `tests/e2e/family-settings-visual.spec.ts` pasó **2/2 PASS** en Playwright headed (Chromium) a `360×800` y `1440×900`, recorriendo Cuenta, Hijos, Notificaciones, Privacidad y Seguridad, y capturando Cuenta, Hijos y Privacidad; con fixtures `PADRE` e hijo sintéticos, loopback `GET`/`HEAD`, APIs `GET` desconocidas en `404`, hosts externos bloqueados, mutaciones en `405`, **0** `GET` desconocidos y **0** escrituras. Se revisaron las capturas de cuenta móvil/escritorio, hijos móvil y privacidad móvil/escritorio sin overflow horizontal. Pasa de `Pendiente` a **Parcial** (no `Revisada`/live).
- **TER-11 (`/terapeuta/config`):** `tests/e2e/therapist-settings-visual.spec.ts` se ejecutó en `360×800` y `1440×900`, pero ambas pruebas fallan antes de completar el flujo porque el locator busca por texto el correo `terapeuta@example.test`, que es el valor de un `input` y debe usar `getByDisplayValue` para corregirlo (no es defecto de producto confirmado). Se inspeccionaron las capturas de fallo del perfil en ambos viewports: perfil legible y sin overflow horizontal; las otras pestañas aún no se verificaron. Pasa de `Pendiente` a **Parcial** solo por revisión visual parcial (no declarar el test `PASS`; sin validación live). Próximo paso: corregir ese selector y ejecutar las cuatro pestañas.
- **PAD-08 (`/padre/reportes`):** se reitera que sigue **Pendiente** y su spec (`tests/e2e/family-reports-visual.spec.ts`) **no se acepta como PASS** por fixture de cita sin `id_sesion`; no se mueven conteos por `PAD-08`.

### Corte incremental · 06/12/2026 (ADM-01 `/admin` y `/admin/dashboard`)

> **Totales vigentes de matriz (supersede solo los totales de inspección visual; los cortes históricos anteriores se mantienen intactos):** **64 vistas**, **39 parciales**, **25 pendientes**, **63 con E2E** y **`SYS-01` sin E2E**. `ADM-01` pasa de `Pendiente` a **Parcial** (actualiza desde 38 parciales / 26 pendientes; no `Revisada`/live).

- **ADM-01 (`/admin`, `/admin/dashboard`):** se corrigió exclusivamente el fixture de `tests/e2e/admin-dashboard-visual-readonly.spec.ts` para incluir `paciente_nombre` y `terapeuta_nombre`; `frontend/src` no cambió. La spec Playwright headed pasó **4/4 PASS** en Chromium en `/admin` a `360×800`, `768×900` y `1440×900`, y en el alias `/admin/dashboard` a `1440×900`, con `GET` sintéticos loopback, hosts externos bloqueados, mutaciones bloqueadas con `405` y **0** escrituras. Se revisaron las capturas de `360` y `1440` y ahora la tarjeta muestra **Lucía Prueba** y **Sofía Terapeuta**, sin overflow aparente. Pasa de `Pendiente` a **Parcial** (no `Revisada`/live).

### Corte incremental · 06/12/2026 (PAD-10 `/padre/psicologos`)

> **Totales vigentes de matriz (supersede solo los totales de inspección visual; los cortes históricos anteriores se mantienen intactos):** **64 vistas**, **40 parciales**, **24 pendientes**, **63 con E2E** y **`SYS-01` sin E2E**. `PAD-10` pasa de `Pendiente` a **Parcial** (actualiza desde 39 parciales / 25 pendientes; no `Revisada`/live; el conteo E2E queda en 63 porque `PAD-10` ya tenía smoke/navegación).

- **PAD-10 (`/padre/psicologos`):** se creó `tests/e2e/family-therapist-directory-visual.spec.ts` y pasó **7/7 PASS** en Playwright headed (Chromium) en `360×800`, `390×844`, `768×1024` y `1440×900`, con directorio de 3 terapeutas sintéticos, controles de agendar `>=44×44` px sin overflow, estados vacío y error con reintento, y apertura/cierre de `BookingDialog` sin confirmar ni crear cita. Todo `GET`/`HEAD` se interceptó con fixtures loopback, `GET`/`HEAD` de API no conocidos respondieron `404`, hosts externos quedaron bloqueados, mutaciones respondieron `405` y el contador de escrituras fue **0** (sin backend, base de datos, proveedores, credenciales ni datos reales). Se inspeccionaron visualmente 5 capturas (directorio móvil `360`/`390`, tablet `768`, escritorio `1440` y estado vacío desktop), legibles y sin overflow. Pasa de `Pendiente` a **Parcial** (no `Revisada`/live; agendar y comprobar disponibilidad contra un backend de prueba aislado siguen sin validación).

### Corte incremental · 07/12/2026 (PAD-14 `/padre/incidencias`)

> **Totales vigentes de matriz (supersede solo los totales de inspección visual; los cortes históricos anteriores se mantienen intactos):** **64 vistas**, **41 parciales**, **23 pendientes**, **63 con E2E** y **`SYS-01` sin E2E**. `PAD-14` pasa de `Pendiente` a **Parcial** (actualiza desde 40 parciales / 24 pendientes; no `Revisada`/live; el conteo E2E queda en 63 porque `PAD-14` ya tenía smoke).

- **PAD-14 (`/padre/incidencias`):** se creó `tests/e2e/family-incidents-visual.spec.ts` y pasó **4/4 PASS** en Playwright headed (Chromium): formulario `PADRE` a `360×800`, `768×1024` y `1440×900`, e historial vacío con error `500`, reintento y recuperación. Verifica asignación automática a terapeuta relacionado para el tipo `Datos de mis hijos`, advertencia contra contraseñas/datos clínicos, descripción con `maxlength` `600`, habilitación del botón al llenar datos (nunca se pulsa), botones táctiles `>=44×44` y ausencia de overflow. Todo `GET`/`HEAD` conocido se sirvió solo por fixtures loopback, API desconocida respondió `404`, hosts externos quedaron bloqueados, mutaciones respondieron `405` y hubo **0** solicitudes de escritura (sin backend, base de datos, proveedores, credenciales ni datos reales). Se revisaron 4 capturas (móvil con formulario completado, tablet, escritorio y escritorio historial vacío), legibles y sin overflow. `PAD-14` pasa de `Pendiente` a **Parcial** (sin validación live ni envío real del ticket).

### Corte incremental · 07/12/2026 (PAD-12 y TER-07 · área táctil de quitar adjunto en mensajería)

> **Totales vigentes de matriz (supersede solo los totales de inspección visual; los cortes históricos anteriores se mantienen intactos):** **64 vistas**, **41 parciales**, **23 pendientes**, **63 con E2E** y **`SYS-01` sin E2E**. `PAD-12` y `TER-07` se mantienen en **Parcial** (no se amplía el alcance de vistas ni cambian los conteos vigentes).

- **Cambio aplicado:** `.message-file-pill button` en `workspace.css` se ajustó a un área táctil de `44×44` px con icono centrado y foco visible con tokens.
- **E2E combinado:** `tests/e2e/family-messages-visual.spec.ts` y `tests/e2e/therapist-messages-visual.spec.ts` pasaron **4/4 PASS** en Playwright headed (Chromium) al final. Ambos specs seleccionan un archivo local/sintético, validan que «Quitar archivo» mida `>=44×44` px, lo pulsan y verifican que desapareció; no envían mensajes ni suben archivos, sin proveedor real. Se usaron fixtures sintéticos, con escritura en la red interceptada/contada y **0** escrituras.
- **Capturas revisadas:** se inspeccionaron visualmente las capturas de `PADRE` móvil (`360×800`) y `TERAPEUTA` tablet (`768×900`); el chip no se deforma de forma problemática y no hay overflow.

### Corte incremental · 07/12/2026 (PAD-02, PAD-08, política de citas y Meet)

> **Totales vigentes:** 64 vistas, 41 parciales, 23 pendientes, 63 con E2E y SYS-01 sin E2E. PAD-02 y PAD-08 permanecen Pendientes porque este corte no cierra su inspección visual completa; PAD-08 además mantiene aserciones E2E sin resolver.

- **PAD-02:** tests/e2e/family-welcome-flow.spec.ts pasó 7/7 headed. El error de progreso ya no deja disponible el botón Jugar y ofrece reintento; al recuperar, vuelve a mostrarse. Se validaron selector de perfiles, estado sin hijos, fallo/reintento de pacientes y responsive 390/768/1440 con API sintética. No se marca Parcial porque falta inspección visual manual completa.
- **PAD-08:** la última ejecución headed fue 2/6 PASS (estado vacío y recuperación de error). El reporte firmado carga en los cuatro tamaños, pero el corte no se acepta: la narrativa fallback de parseFamilyPlanNarrative se cuenta como contenido útil y mantiene una ficha vacía; el test de no-solape de fecha a 768px también requiere reconciliarse con la captura. Fixtures loopback y 0 escrituras.
- **Política familiar de citas:** backend aplica 24 horas para PADRE al cancelar/reprogramar, incluida revalidación bajo bloqueo transaccional; ADMIN y TERAPEUTA no tienen esa restricción. Pruebas unitarias puras 4/4 PASS y el caso E2E sintético de agenda PASS; no hubo backend/DB real.
- **Meet:** ante HTTP 5xx, timeout, respuesta inválida o resultado incierto ya no se activa un fallback que pudiera crear un duplicado. Backend build PASS y pruebas sintéticas Meet 19/19 PASS; Google no fue contactado.
- **Acceso en SessionPlan:** PADRE deja de solicitar historial fonológico y evaluaciones clínicas destinadas a TERAPEUTA. Se confirmó por código y fixtures locales, sin lectura clínica remota.

### Corte incremental · 07/12/2026 (TER-03 · gate de Meet y notificación al iniciar sesión)

> **Totales vigentes de matriz (supersede solo los totales de inspección visual; los cortes históricos anteriores se mantienen intactos):** **64 vistas**, **41 parciales**, **23 pendientes**, **63 con E2E** y **`SYS-01` sin E2E**. `TER-03` se mantiene en **Parcial** (no `Revisada`/live; sin cambio de conteos).

- **E2E sintético (`TER-03`):** `tests/e2e/critical-ux.spec.ts` con grep `2a|2b` pasó **2/2 PASS** en Playwright headed (Chromium). Cubre ocultar «Abrir Google Meet» para cita completada, cancelada, pendiente o con URL ausente, y mostrarlo para cita `VIRTUAL` + `CONFIRMADA` + URL válida aunque `estado_sesion` sea `NO_INICIADA`. La navegación a `meet.google.com` se resuelve con página de prueba local/sintética y no hay `POST` de sesión ni de notificación.
- **Backend y pruebas unitarias/transaccionales:** `npm run build` del backend **PASS**. `tests/backend/session-handoffs.test.ts` filtrado a los dos casos de inicio/aviso transaccional pasó **2/2 PASS** (sintético sin DB), confirmando `COMMIT` conjunto de `EN_CURSO` y `SESION_INICIADA`, y rollback de `EN_CURSO` si falla la persistencia del aviso. `tests/backend/meet-gate.test.ts` **no se ejecutó** porque inserta/elimina registros y exige `ENVIRONMENT=test`, host PostgreSQL local y DB con sufijo `_test`/`_e2e`; esta actualización no confirmó ese entorno aislado.
- **Verificación estática de gate y notificaciones:** en `backend/src/modules/citas/citas.service.ts`, la familia no recibe `meet_url` hasta `estado_sesion = EN_CURSO` (solo muestra «Entrar» en `EN_CURSO` y refresca periódicamente). El terapeuta puede abrir desde `ActiveClinicalSessionPage` antes de iniciar si la cita está confirmada y hay URL `meet.google.com` válida; `ScheduledSessionLaunchGate` abre tras iniciar (comportamiento/decisión a conservar o revisar, no defecto confirmado, dado que el requisito explícito es que el botón solo exista cuando Meet ya tiene URL). La notificación interna al inicio usa clave idempotente y no depende de preferencias; no se probó entrega a un proveedor externo.
- **Riesgo estático separado:** `meet.service.ts` trata HTTP no exitoso de Google como `null` y el fallback de Calendar podría crear evento duplicado ante `5xx` ambiguo (sin incidente de producción confirmado).

### Corte incremental · 07/12/2026 (ADM-04, ADM-11, PAD-02, PAD-08 y pruebas backend/sintéticas)

> **Totales vigentes de matriz (supersede solo los totales de inspección visual; los cortes históricos anteriores se mantienen intactos):** **64 vistas**, **42 parciales**, **22 pendientes**, **63 con E2E** y **`SYS-01` sin E2E**. `ADM-04` pasa de `Pendiente` a **Parcial** (no `Revisada`/live); `PAD-02`, `PAD-08` y `ADM-11` se mantienen **Pendientes**.

- **Compilación, tipado y formato:** backend `npm run build` **PASS**; frontend `npm run typecheck` **PASS**; frontend `npm test` **PASS** (routing `24/24`; Vitest `122` archivos y `743/743` pruebas); frontend `npm run check:frontend` **PASS** en `608` archivos; frontend `npm run build` **PASS**, `2148` módulos; `git diff --check` **PASS** (solo avisos de normalización LF/CRLF).
- **Pruebas unitarias/sintéticas (`28/28 PASS`):** `node --experimental-strip-types --test` sobre `admin-audit-projection.test.ts`, `family-appointment-change-policy.test.ts` y `meet.test.ts` continúa **28/28 PASS** con APIs/mocks sintéticos (la primera ejecución descubrió import fuente inexistente; se cambió solo el test a `backend/dist` y la reejecución pasó). Incluye política 24h solo para `PADRE` (**4/4**, `ADMIN`/`TERAPEUTA` fuera), Meet sintético (**19/19**) y proyección de auditoría `ADM-11`. La suite backend completa no se ejecutó: `backend/.env` apunta al host de producción y `DEVELOPMENT_READ_ONLY=false`; el conjunto incluye pruebas que insertan/eliminan registros, así que se limitó este corte a pruebas sintéticas focalizadas sin conexión externa.
- **ADM-04 (`/admin/citas`):** `tests/e2e/admin-citas-visual.spec.ts` pasó **3/3 PASS** en Chromium headed (`360×800`, `768×900`, `1440×900`) con API sintética, mutaciones bloqueadas y **0** escrituras; se revisaron capturas de lista/detalle a `360` y detalle a `1440`. Estado manual **Parcial** (no `Revisada`/live).
- **Playwright combinado (`13/17 PASS`):** `PAD-02` (**7/7** headed, se mantiene **Pendiente** hasta completar revisión visual manual) y agenda pasaron; `PAD-08` obtuvo **2/6 PASS** (estado vacío y error/reintento) y 4 fallos por viewport. En `PAD-08`, el resumen vacío muestra texto genérico fallback de `parseFamilyPlanNarrative` como si fuera contenido persistido, y la aserción de no solape de fecha a `768` sigue fallando aunque la captura parece completa (discrepancia abierta). Se mantiene `PAD-08` **Pendiente** (el bloqueo actual ya no es el fixture sin `id_sesion`).
- **ADM-11 (`/admin/auditoria`):** cuenta con proyección de auditoría backend de allowlist y UI para mostrar solo cambios operativos seguros (el helper excluye PII, objetos anidados y clínicos), con prueba pura incluida en el **28/28**. No se ha realizado revisión E2E/visual de la vista; se mantiene **Pendiente**.
- **Alcance real:** sin llamadas a producción/DB remota ni proveedores de Google/Meta/Gemini; no se grabó audio.

### Corte incremental · 07/12/2026 (autorización clínica TERAPEUTA y notas SOPORTE)

> **Totales de vistas sin cambio:** 64 vistas, 42 parciales, 22 pendientes, 63 con E2E y `SYS-01` sin E2E. Esta corrección de backend no cuenta como inspección visual.

- **TERAPEUTA tras handoff:** pruebas PGlite `clinical-access-handoff.test.ts`, `admin-clinical-readonly.test.ts` y `family-plan-visibility.test.ts`: **13/13 PASS**. El terapeuta anterior conserva su propio historial de sesiones/reportes y pierde acceso al expediente/roster y a crear planes cuando el paciente tiene otro plan activo o el previo terminó. Backend `build` **PASS**. Sin DB remota.
- **SOPORTE tras reasignación:** backend `build` **PASS**; `tests/backend/soporte.test.mjs` **9/9 PASS** con PGlite. GET/POST de notas exigen el área SOPORTE bajo `SELECT ... FOR UPDATE` en la misma transacción de lectura/escritura. Después de reasignar a ADMIN, las dos operaciones responden 404 y no insertan nota. El flujo normal conserva respuestas públicas e internas. Sin UI live ni mutaciones remotas.
- **Integraciones Google:** no se contactaron proveedores. `isConfigured()` solo confirma flags/credenciales presentes y no prueba que el refresh token siga vigente. El `invalid_grant` observado el 05/12 requiere reautorización/verificación por el responsable de la cuenta; estado actual no confirmado.

### Corte incremental · 07/12/2026 (ADM-11 · auditoría y seguridad)

> **Totales vigentes:** 64 vistas, 43 parciales, 21 pendientes, 63 con E2E y `SYS-01` sin E2E. `ADM-11` pasa de Pendiente a **Parcial**; aún no tiene validación live.

- `tests/e2e/admin-audit-visual.spec.ts` pasó **5/5** en Chromium headed a `360×800`, `768×900` y `1440×900`, cubriendo filtros de categoría y búsqueda, detalle de evento, retorno/foco cuando aplica, error con reintento y estado vacío. La respuesta usa fixture sintético; bloquea hosts externos, rechaza mutaciones y confirma **0** escrituras.
- Se inspeccionaron capturas de móvil, tablet y escritorio. En `360px` los KPI ahora muestran etiquetas breves completas (“Eventos”, “Creados”, “Cambios”, “Bajas”) y conservan los rótulos completos para lectores de pantalla; tablet/escritorio conserva los rótulos y notas extensos.
- Se añadieron aserciones de que campos sintéticos extra de email y detalle clínico no aparecen en el DOM. Esto verifica la presentación de la vista; el control del payload backend se mantiene cubierto por la prueba de proyección allowlist.
- Verificación frontend posterior al ajuste: `npm run typecheck`, `npm run check:frontend` (**608 archivos**), `npm test` (**24/24 routing y 743/743 componentes**) y `npm run build` (**2148 módulos**) **PASS**; `git diff --check` **PASS** (avisos LF/CRLF).

### Corte incremental · 07/12/2026 (TER-12 · fecha y estado sin pacientes)

> **Totales vigentes:** **64 vistas**, **44 parciales**, **20 pendientes**, **63 con E2E** y **SYS-01 sin E2E**. TER-12 pasa de Pendiente a Parcial; el total E2E se mantiene en 63 porque la ruta ya tenía smoke.

- Se corrigió el desfase de fecha por zona horaria del host: dateLabel fija America/Lima. Con host TZ=UTC, 2026-10-10T02:30:00Z se presenta como 9 oct. 2026.
- Se resolvió el estado sin pacientes: la consulta de analíticas y sus estados solo se presentan cuando hay un paciente activo; si deja de estarlo, se limpia la selección y no se conservan paneles vacíos ni datos anteriores.
- El test de componente pasó 4/4. therapist-activity-visual.spec.ts pasó 3/3 en Playwright headed; API sintética loopback, hosts externos bloqueados, mutaciones en 405 y 0 escrituras.
- Se revisaron capturas de móvil 390×844, escritorio 1440×900, error/reintento y estado vacío corregido. La prueba responsiva también verificó 768×900 sin overflow.
- Frontend npm test: routing 24/24, componentes 745/745 (122 archivos); check:frontend PASS (608 archivos), typecheck PASS, build PASS (2148 módulos). Backend build PASS. Suite ML 39/39 PASS con ml-service/.venv; Python global no tiene soundfile/pydantic. Sin PostgreSQL remoto ni proveedores externos.

### Corte incremental · 07/12/2026 (PAD-02 · bienvenida familiar)

> **Totales vigentes:** **64 vistas**, **45 parciales**, **19 pendientes**, **63 con E2E** y **SYS-01 sin E2E**. PAD-02 pasa de Pendiente a Parcial; ya tenía E2E de ruta/flujo, por lo que el conteo E2E no cambia.

- La prueba headed de tests/e2e/family-welcome-flow.spec.ts pasó **7/7** con selección de hijo, CTA cuando no hay hijos, fallo/reintento y responsive. Los endpoints GET usan datos sintéticos loopback; las mutaciones se bloquean.
- Se inspeccionaron capturas de 390×900, 768×900 y 1440×900, más estado vacío, error de progreso con Reintentar y recuperación con el mundo cargado. No se detectó overflow ni truncamiento crítico en estos estados.
- Estado **Parcial**: la prueba no usa sesión ni datos de producción y no representa la revisión de todas las rutas o módulos restantes.

### Corte incremental · 07/12/2026 (TER-11 · configuración del terapeuta)

> **Totales vigentes:** **64 vistas**, **45 parciales**, **19 pendientes**, **63 con E2E** y **SYS-01 sin E2E**. TER-11 ya estaba Parcial; se completa evidencia visual funcional, sin cambiar conteos.

- tests/e2e/therapist-settings-visual.spec.ts pasó **2/2** en Chromium headed a **360×800** y **1440×900**, recorriendo Perfil, Disponibilidad, Notificaciones y Seguridad. Se guardaron y revisaron ocho capturas, una por pestaña y viewport.
- Las APIs usan fixture sintético loopback; hosts externos bloqueados, cambios responden 405, y el test confirma 0 escrituras y 0 GET desconocidos. No se activaron switches ni se envió una contraseña.
- Se asoció correctamente el nombre visible con los inputs de solo lectura de Idiomas y Sobre mí para acceso por lector de pantalla. El test usa labels accesibles para verificar los campos.
- typecheck, check:frontend (608 archivos), build (2148 módulos) y npm test (24 rutas + 745 componentes) **PASS**. TER-11 permanece **Parcial** porque no hubo validación live.

### Corte incremental · 07/12/2026 (TER-13 · incidencias del terapeuta)

> **Totales vigentes:** **64 vistas**, **46 parciales**, **18 pendientes**, **64 con E2E** y **SYS-01 sin E2E**. `TER-13` pasa de `Pendiente` a **Parcial**.

- `tests/e2e/therapist-incidents-visual.spec.ts` pasó **5/5 PASS headed** (mobile `360x800`, tablet `768x1024`, desktop `1440x900`; panel/detalle/nota/cierre y foco; historial 500/reintento/vacío; formulario con destino automático sin enviar).
- Ejecución con fixtures loopback, hosts externos bloqueados, mutaciones en 405, **0 escrituras y 0 GET desconocidos**, más revisión manual de capturas.
- Estado **Parcial**: sin validación live, sin tocar DB real ni proveedores externos.

### Corte incremental · 07/12/2026 (PAD-08, ADM-08, ADM-12, SYS-01 y auditoría PAD-03/PAD-15/ADM-09)

> **Totales vigentes:** **64 vistas**, **52 parciales**, **12 pendientes**, **64 con E2E**. `PAD-08`, `ADM-08`, `ADM-12`, `PAD-03`, `PAD-15` y `SYS-01` pasan de Pendiente a **Parcial** por cobertura headed revisada; siguen sin validación live.

- **PAD-08:** `family-reports-visual.spec.ts` pasó **6/6** en cuatro tamaños y escenarios de lista, reporte firmado, plan vacío, error/reintento y recuperación. El plan vacío ya no presenta el texto fallback como dato guardado; capturas revisadas sin overflow. Fixtures locales y mutaciones bloqueadas.
- **ADM-08:** `admin-operation-visual.spec.ts` pasó **6/6** en móvil, tablet y escritorio, incluyendo filtros, detalle y disponibilidad de terapeutas para asignación. Pruebas aisladas con PGlite: `npm run test:incidencias` **13/13**, y `incidencias-redireccion-revocacion.test.mjs` **1/1**. Cero escrituras remotas.
- **ADM-12:** `admin-config-visual.spec.ts` pasó **4/4** headed en tres tamaños; cubre configuración, 2FA, fallo, reintento y recuperación con fixtures loopback. Mutaciones bloqueadas.
- **PAD-03:** `family-help-visual.spec.ts` pasó **3/3** headed (360×800, 768×1024, 1440×900), con teclado/ARIA, foco, enlace a incidencias sin enviar, cero overflow y cero escrituras; capturas revisadas.
- **PAD-15:** `family-labyrinth-visual.spec.ts` pasó **4/4** headed (tres tamaños sin recomendación y caso recomendado con síntesis de voz); se comprobó cero persistencia en práctica libre, una sola petición POST interceptada para juego recomendado, respuestas bloqueadas mientras se reproduce audio, controles táctiles/teclado y overflow. Capturas revisadas; cero escrituras remotas.
- Las pruebas de componente de Ayuda y Laberinto también pasaron **7/7**.
- **ADM-09:** auditoría estática sin P0/P1. `/admin/contenido` es un placeholder honesto y protegido por rol, sin API de autoría/publicación; conservar ese alcance hasta definir catálogo, responsables y flujo editorial. Pendiente de aceptación visual/E2E.
- **SOP-03:** sin defecto confirmado de autorización; la cobertura se limita a smoke. Faltan pruebas sintéticas de estado 2FA, errores/reintentos y formularios.
- **SYS-01:** el enlace ahora devuelve al panel principal del rol autenticado; conserva `/` para sesión anónima. `system-not-found-visual.spec.ts` pasó **8/8** headed; tres capturas responsivas revisadas, foco visible, objetivo táctil ≥44 px y sin overflow. Fixtures loopback, 405 para mutaciones y cero escrituras reales.
- No se usó DB de producción ni Google, Meta o Gemini. Los resultados son sintéticos/locales; WhatsApp, OAuth y validación clínica de ML siguen en dependencias externas.

### Corte incremental · 07/12/2026 (PAD-13 · Mundo ASHA y recompensas)

> **Totales vigentes:** **64 vistas**, **56 parciales**, **8 pendientes**, **64 con E2E**. `PAD-13` pasa de `Pendiente` a **Parcial**; `PAD-17` se mantiene **Parcial** y ahora incluye la ruta alias `/padre/recompensas`.

- `tests/e2e/family-world-hub-visual.spec.ts` pasó **5/5 PASS headed Chromium**: mapa a 360×800, 768×1024 y 1440×900, cambio de hijo, vista de insignias por `/padre/recompensas`, perfil de Camila con dos medallas y estados vacío/error-reintento. Se inspeccionó la captura `frontend/output/playwright/family-world-hub/rewards-insignias-desktop.png`; la pantalla muestra insignias legibles y sin overflow horizontal. API loopback sintética; hosts externos bloqueados, métodos de escritura respondidos 405 y **0 escrituras**.
- Backend: los intentos de niveles completados ahora otorgan 0 XP; los fallidos previos conservan 10 XP y el primer acierto 50 XP. La fecha de medalla usa la primera completación de cada nivel requerido y exige los números configurados del mundo. El alias `/padre/recompensas` presenta las insignias; el contador se aclara como `intentos de nivel`.
- Verificación: backend `npm run build` **PASS**; frontend `npm run typecheck` y `npm run build` (**2148 módulos**) **PASS**; pruebas puras `tests/backend/level-reward-policy.test.ts` **6/6 PASS**; `git diff --check` **PASS** con avisos normales de CRLF.
- La cobertura usa fixtures locales y no ejercitó guardado de intentos en PostgreSQL. El progreso histórico ya guardado no se recalculó ni modificó. La fila queda **Parcial**, sin datos reales ni validación live.

### Corte incremental · 07/12/2026 (PUB-12 a PUB-16 · contenido público)

> **Totales vigentes:** **64 vistas**, **61 parciales**, **3 pendientes**, **64 con E2E**. `PUB-12` a `PUB-16` pasan de `Pendiente` a **Parcial**; siguen pendientes `PUB-17`, `PAD-16` y `ADM-09`.

- `tests/e2e/public-content-visual.spec.ts` pasó **15/15 headed Chromium**, cubriendo cinco rutas en 360×800, 768×1024 y 1440×900. Las APIs usan fixtures loopback; los hosts externos se bloquean y las mutaciones se rechazan. Las capturas móvil/escritorio están en `frontend/output/playwright/public-content/` y fueron revisadas sin overflow horizontal.
- Regresión tras el cambio: frontend `typecheck`, `check:frontend` (608 archivos), `build` (2148 módulos) y `npm test` (**24/24 rutas, 752/752 componentes**) **PASS**.
- Ayuda busca sin distinguir acentos y conserva la pregunta abierta correcta al filtrar. Contacto y FAQ explican que la activación depende de la aprobación de la solicitud. Recursos presenta fichas breves con controles de filtro accesibles; ASHI queda identificado como demo sin conexión a Gemini.
- La prueba inspecciona los enlaces de contacto sin abrir WhatsApp ni enviar formularios. **WhatsApp no queda validado en Meta**. El equipo y la fecha de fundación publicados en «Sobre nosotros» requieren confirmación del responsable.
- La prueba de `PUB-17`/`PAD-16` quedó incompleta por fixtures sintéticos faltantes para dos GET válidos de la página de inicio y del layout ADMIN; no confirmó un defecto del producto. Al agotarse las tres rondas permitidas para esa pieza, su spec fallido se retiró y estas filas permanecen **Pendientes** junto con `ADM-09`. Sin escrituras remotas ni llamadas a proveedores.
- Las cinco filas continúan **Parciales**: la cobertura responsive fue sintética y no valida autenticación ni integraciones live.

### Corte incremental · 07/12/2026 (TER-06, PAD-05, TER-08 y ADM-05 · auditoría clínica)

- Auditoría Codex estática: no se confirmó acceso de un terapeuta anterior al roster/plan del terapeuta actual; el acceso a sesiones y reportes se limita a sus propias reservas/sesiones y las mutaciones requieren propiedad vigente.
- Se corrigió el total de paginación de los planes: el conteo no usa `LIMIT/OFFSET` y mantiene el mismo filtro de paciente/terapeuta que la consulta de elementos. Verificación: backend build **PASS**; `family-plan-visibility.test.ts` + `clinical-access-handoff.test.ts` **6/6 PASS** con PGlite en memoria, incluyendo páginas parciales/fuera de rango y handoff. Sin conexión a PostgreSQL externo.
- `TER-06` permanece **Parcial**: el E2E visual cubre búsqueda/filtro/acordeón, todavía no el handoff entre dos identidades en la ruta de UI.
- Auditoría estática de `TER-08`/`ADM-05`: sin fallo P0/P1 confirmado; el backend restringe edición/firma clínica y ADMIN solo consulta reportes firmados. Restan inspección completa de campos en TER-08 y descarga PDF desde ADM-05 en E2E.
- Auditoría estática de `PAD-05`: sin fallo de aislamiento/autorización; consentimiento consultado por hijo y lecturas de voz con bloqueo por falta de permiso. Pendientes de pulido: confirmación antes de revocar y destino persistente de `aria-controls`; no se cambió política de vencimiento.
- Conteos visuales sin cambio: **64 vistas, 61 parciales, 3 pendientes y 64 con E2E**. No se usó la DB de producción ni proveedores externos.

### Corte incremental · 07/12/2026 (PAD-05 y foco de Ayuda · verificación)

- PAD-05 ahora muestra un modal que identifica al hijo y explica revocación/capturas temporales. Cerrar o cancelar no manda POST; confirmar revoca solo el consentimiento del hijo seleccionado. El panel de información permanece en el DOM mientras está cerrado, con `hidden`, para que `aria-controls` siempre apunte a un elemento existente.
- Verificación PAD-05: `padre-consentimiento.test.tsx` **2/2 PASS**; `family-consent-isolation.spec.ts` **1/1 PASS headed** con API sintética y cambio del estado del fixture a `NO_SOLICITADO`. La fila se mantiene **Parcial**: este E2E no completa 360/390/768/1440 ni valida persistencia live.
- El buscador de `/ayuda` ya conserva un solo indicador de foco; la captura `frontend/output/playwright/public-content/ayuda-desktop.png` fue regenerada e inspeccionada, y la prueba focal de Ayuda pasó **3/3 headed** en 360/768/1440.
- Regresión tras estos cambios: frontend `npm test` **24/24 rutas y 753/753 componentes PASS**, `typecheck` **PASS**, `check:frontend` **PASS (608 archivos)**, `build` **PASS (2148 módulos)**. Sin escrituras remotas ni llamadas a proveedores.

### Corte incremental · 07/12/2026 (ADM-09 y PAD-16 · placeholders)

> **Totales vigentes:** **64 vistas**, **63 parciales**, **1 pendiente** (`PUB-17`), **64 con E2E**. `ADM-09` y `PAD-16` pasan de `Pendiente` a **Parcial**; `PUB-17` se mantiene **Pendiente**.

- `tests/e2e/pending-placeholders-visual.spec.ts` pasó **6/6 headed Chromium**: `/admin/contenido` con `ADMIN` sintético y `/mundo-asha/retos` con `PADRE` sintético; cada ruta en `360×800`, `768×1024` y `1440×900`.
- Playwright detectó el botón de marca de `FamilyTopNav` por debajo de `44 px` (`42×36` en `360` y altura `40` en `768/1440`), Codex verificó las capturas y Antigravity añadió `min-width/min-height: 44px` en `family-top-nav.css`; la reejecución pasó **6/6**.
- Comprueba mensajes honestos de «próxima versión»/«Próximamente», navegación de retorno desde Retos, cero overflow horizontal, targets `>=44×44` y cero escrituras, con APIs loopback sintéticas y hosts externos bloqueados.
- Capturas de móvil y escritorio revisadas manualmente en `frontend/output/playwright/pending-placeholders/`; ambas vistas legibles y sin overflow.
- Brechas funcionales abiertas: **Retos (`PAD-16`)** continúa sin gameplay ni backend propio; **AdminContenido (`ADM-09`)** continúa sin gestión CRUD/API. Sin DB remota ni proveedores externos.

### Corte incremental · 08/12/2026 (acceso clínico, traspasos y readiness de retención · worktree local)

> Snapshot histórico; supersedido por el corte operativo vigente del 08/12/2026 en `07-plan-pulido-integral-2026-12-04.md`.

- **Evidencia actual del worktree:**
  - `npm --prefix backend run build`: **PASS**.
  - `node --experimental-strip-types --test tests/backend/clinical-access-handoff.test.ts`: **4/4 PASS** con PGlite en memoria. Cubre que A pierde acceso general después de la asignación posterior a B incluso al cerrar B con `ALTA`/`ABANDONO`, A conserva solo su propia reserva/sesión, la primera sesión de B no queda bloqueada por plan terminal anterior de A y un plan propio más nuevo de A restaura acceso.
  - `node --experimental-strip-types --test tests/backend/session-handoffs.test.ts`: **19/19 PASS** con PostgreSQL 18 aislado en Docker, loopback `127.0.0.1`, DB `ashakids_handoff_test` (sufijo `_test`) y esquema base `docker/init.sql`. Incluye la prueba de handoff con cita completada: A pierde acceso general, conserva su propio reporte, no lee ni edita el de B y B puede guardar el suyo. El fixture de tratamiento cumple `ck_plan_profesional`. El contenedor temporal fue detenido y removido.
  - `node --experimental-strip-types --test tests/backend/database-readiness.test.ts`: **3/3 PASS** con mocks (procedimiento de retención requerido, ausente y error de consulta).
- **Estado y límites vigentes:**
  - La autorización de traspaso y su fixture quedan **verificados localmente** en el checkout actual, pero **no está desplegado ni probado contra producción**.
  - El readiness detecta localmente si falta `public.purge_stale_mensajes()`. La migración manual de mensajes/adjuntos a 30 días sigue pendiente/no revalidada en producción; no se purgó contenido ni se aplicó migración.
  - Ningún proveedor externo ni DB remota fue contactado, ni hubo commit, push o deploy. Se conservan sin cambios los totales de vistas (**64 vistas**, **63 parciales**, **1 pendiente** `PUB-17`, **64 con E2E**) y los hallazgos históricos.

### Corte operativo · 08/12/2026 (pruebas visuales recientes y totales vigentes)

> **Totales vigentes:** **64 vistas**, **63 parciales**, **1 pendiente** (`PUB-17`), **64 con E2E**. Las secciones históricas previas conservan su conteo de aquel corte; este resumen es el vigente. La actualización vigente de infraestructura, producción y retención está documentada en `07-plan-pulido-integral-2026-12-04.md`.

- **Pruebas visuales recientes (Playwright headed local/sintético):**
  - **5/5** de diálogos `ADMIN` con fixtures sintéticos (no producción).
  - **23/23** en mensajería familiar/terapeuta, plan/reportes y gate/workspace de Meet con fixtures sintéticos (no producción).
  - `public-smoke.spec.ts`: **3/3 PASS** (solo carga/texto con mocks genéricos).
- **Límites y estado de `PUB-17`:**
  - `public-smoke.spec.ts` era insuficiente en ese corte previo para cerrar `PUB-17`, que permanecía **Pendiente** *(actualizado a **Parcial** en el corte del 08/12/2026)*.
  - La auditoría manual de las 64 vistas no está completa; resultados E2E puntuales mantienen estados **Parcial** y no equivalen a revisión live. Se mantienen los hallazgos funcionales pendientes ya documentados.

### Corte incremental · 08/12/2026 (hardening auth/MFA, bypass dev, readiness y PAD-14 envío)

> **Totales vigentes:** **64 vistas**, **63 parciales**, **1 pendiente** (`PUB-17`), **64 con E2E**. `PAD-14` ya contaba con E2E visual, por lo que el total de vistas con E2E no aumenta y `PAD-14` se mantiene en **Parcial** porque el E2E sintético no completa auditoría visual/live.

- **Backend y pruebas aisladas (no producción):**
  - `npm --prefix backend run build`: **PASS** después de las correcciones.
  - `tests/backend/auth-hardening.test.ts`: **1/1 PASS** contra PostgreSQL 18 efímero en loopback `127.0.0.1:54333`, DB `ashakids_backend_test` con esquema sin filas clínicas de ejemplo y roles sintéticos mínimos (bloqueo MFA agregado en múltiples tickets, emisión bloqueada, revocación, recuperación al expirar y `401`/recuento sin cambio al usar sesión ya verificada contra `/login/2fa`; contenedor `--rm` detenido y eliminado).
  - `tests/backend/auth-development-bypass.test.ts` + `tests/backend/database-readiness.test.ts`: **10/10 PASS** (subproceso aislado/mocks).
  - **Bypass auth dev y migración MFA:** en `development`, el bypass exige `HOST` loopback además de opt-in, DB loopback y `DB_NAME` aislada; en `production` queda siempre desactivado y los tests se conservan. Las columnas MFA nuevas se migran automáticamente en arranque normal y `readiness` ahora las exige; ni la migración aditiva de MFA ni estos cambios se han desplegado ni ejecutado contra la DB de producción.
- **Playwright headed Chromium (`PAD-14`):**
  - `tests/e2e/family-incidents-submit.spec.ts`: **2/2 PASS** en loopback con fixtures API sintéticos, hosts externos bloqueados y sin backend/DB (verifica `POST` único pese a doble clic, payload/`envio_id` y sin `area_destino` aportada por cliente, confirmación, ticket en historial, error `503` y reintento conservando campos).
- **Pendientes vigentes:** `PUB-17`, revisión manual de vistas, dependencias OAuth/WhatsApp/Gemini/artefacto ML y acceso live no completado.

### Snapshot/corte previo · 08/12/2026 (PAD-14, ADM-02/ADM-11, TER-07, ADM-05 y regresión completa local; supersedido por el corte incremental al final del documento)

> **Totales en ese corte:** **64 vistas concretas**, **63 parciales**, **1 pendiente** (`PUB-17`), **64 con E2E**. Estas correcciones de código no completan nuevas auditorías visuales por ruta.

- **Correcciones verificadas localmente (evidencia simulada/aislada, sin producción):**
  - **`PAD-14` (enrutamiento server-side):** el servidor ignora `area_destino`/`id_terapeuta` enviados por `PADRE`, deriva el terapeuta relacionado, excluye terapeutas previos inactivos, recurre a `ADMINISTRACION` cuando no hay relación y deshabilita el fallback arbitrario al primer terapeuta para `PADRE`; las nuevas regresiones ya integran `npm test` del backend.
  - **`ADM-02` / `ADM-11` (ruta alterna de edición de usuario `ADMIN`):** pasa el `id` del actor, impide que `ADMIN` desactive su propia cuenta (`409`), hace atómica la actualización con la auditoría y evita PII en el payload; una regresión aislada fuerza el fallo de auditoría y verifica `ROLLBACK`.
  - **`TER-07` (autorización de mensajería tras handoff):** el terapeuta anterior pierde acceso a listado, detalle, mensajes, envío y adjuntos; `PADRE` puede leer historial pero no enviar; el terapeuta actual conserva acceso. Prueba aislada en PostgreSQL 18 con fixtures sintéticos A/B y limpieza posterior.
  - **`ADM-05` (resiliencia frontend):** conserva el reporte firmado en caché ante errores transitorios y lo oculta ante `401`/`403`/`404`; prueba dirigida **5/5 PASS** y `typecheck` frontend **PASS**.
- **Regresión completa local:**
  - **Backend (`npm test`):** **338 pruebas**, **334 PASS**, **0 FAIL**, **4 omitidas opcionales**, contra PostgreSQL 18 Docker temporal solo loopback `ashakids_test` en `127.0.0.1:54334` con esquema sintético `docker/init.sql`; contenedor detenido y eliminado al terminar.
  - **Frontend:** `routing` **24/24**, Vitest **123 archivos / 757 pruebas PASS**, `typecheck` **PASS**, Vite `build` **PASS** (**2148 módulos**), `check:frontend` **PASS** (**613 archivos**); `git diff --check` **PASS** (solo advertencias LF/CRLF).
- **Pendientes y límites (no probados en este corte):** revisión visual manual completa rol por rol de las 64 vistas; `PUB-17` seguía **Pendiente** en ese corte; recuperación por correo sin reintento/outbox durable (manteniendo respuesta genérica); proyección de auditoría `ADMIN` descarta `campos_modificados` en ediciones de identidad; ruta live BD/TLS de producción e integraciones externas (Google Meet/Calendar/Gmail, WhatsApp, Gemini, inferencia/validación clínica ML) sin ejercitar.

### Corte incremental · 08/12/2026 (PUB-17 · Mundo ASHA público y regresión frontend)

> **Totales vigentes de matriz:** **64 vistas concretas**, **64 parciales**, **0 pendientes**, **64 con E2E**. `PUB-17` pasa de `Pendiente` a **Parcial** (no `Revisada` ni live). `ADM-07` y `ADM-11` siguen **Parcial** por revisión manual/live y la revisión visual manual global de las 64 vistas continúa incompleta.

- **PUB-17 (`/mundo-asha` cuando rol ≠ `PADRE`):**
  - `tests/e2e/public-mundo-asha-roles.spec.ts`: **12/12 PASS** en Playwright headed Chromium. Cubre visitante y roles `TERAPEUTA`, `ADMIN`, `SOPORTE_TECNICO`, cada uno en móvil `360×800`, tablet `768×1024` y desktop `1440×900`, con APIs sintéticas loopback, hosts externos bloqueados y mutaciones bloqueadas (**0** escrituras). Verifica catálogo público de cinco mundos, redirect y CTA de visitante, rechazo de acceso familiar para staff, foco/modal/`Escape`, overflow, consola y que el último control del pie quede por encima del dock fijo en móvil/tablet.
  - **Ajuste CSS:** `frontend/src/modules/public/presentation/landing/landing-unified.css` reserva el dock móvil + `safe-area` inferior dentro del scroll de landing para impedir que tape el CTA del pie; no altera desktop ni otros portales.
  - **Capturas e inspección visual:** capturas `heading` y `last-card` en `frontend/output/playwright/public-mundo-asha/` para `visitor`/`therapist`/`admin`/`support` en móvil y desktop. Se inspeccionaron visualmente `visitor` móvil y desktop, confirmando cards y CTA visibles sin solape del dock ni overflow. Tablet cuenta con aserción de geometría E2E (no se afirma inspección visual manual de todas las capturas/roles).
- **Regresión frontend completa:**
  - `npm test` **PASS** (`routing` **24/24** y Vitest **757/757** en **123 archivos**), `npm run typecheck` **PASS**, `npm run build` **PASS** (**2148 módulos**), `npm run check:frontend` **PASS** (**613 archivos**), `git diff --check` sin errores (solo advertencias normales LF/CRLF).
- **Límites y pendientes vigentes:** no se usaron producción, base de datos remota ni proveedores externos; la suite de `PUB-17` solo usa mocks. `PUB-17` queda **Parcial**, no cerrada ni live. Permanecen sin cambio los pendientes de integraciones/live (Gmail outbox, Google/Meta/Gemini/ML, BD/TLS) y el resto de hallazgos documentados.

### Corte incremental · 08/12/2026 (ADM-07 cuentas/roles, PUB-02 sesión/Recordarme, brecha de privacidad y Meet/mensajes/soporte)

> **Totales vigentes de matriz:** **64 vistas concretas**, **64 parciales**, **0 pendientes**, **64 con E2E**. `PUB-17` permanece **Parcial** (**12/12** Playwright; no live ni `Revisada`). No se completó la revisión visual manual de las 64 vistas; los E2E son sintéticos.

- **ADM-07 (`/admin/cuentas`):** se retiró `descripcion_profesional` del payload de edición; el backend rechaza con `409` cambios a `TERAPEUTA`/`PADRE` sin perfil correspondiente sin alterar usuario/roles/auditoría. `npm --prefix backend run build` **PASS**; `admin-account-profile-update.test.ts`: **1/1 top-level PASS** (`memoryApp`/PGlite). `tests/e2e/admin-accounts-single-dialog.spec.ts`: **3/3 PASS** headed (`PADRE` `360×800`/`1440×900` + edición `TERAPEUTA` `1440×900`; API real `PUT` sintética acepta perfil y excluye `descripcion_profesional`; loopback, mutaciones sintéticas interceptadas, **0** escrituras reales).
- **PUB-02 / sesión («Recordarme»):** login normal y 2FA dejan el JWT solo en cookie `HttpOnly` (no en JSON); sin marcar es cookie de sesión (sin `Max-Age`), marcada persiste hasta el TTL configurado (máx. **3 h**), fluyendo también en 2FA. `npm --prefix backend run build` **PASS**; `auth-reset-controller.test.ts`: **11/11 PASS** (mocks, sin DB).
- **Suite E2E combinada y regresión frontend:** `auth-critical-flows.spec.ts` (**6** casos) + `admin-accounts-single-dialog.spec.ts` (**3** casos): **9/9 PASS** headed Chromium (mocks loopback, externos bloqueados, incluye `remember=true` en login y 2FA). Frontend `typecheck` **PASS**, `build` **PASS** (**2148 módulos**), `check:frontend` **PASS** (**613**), `npm --prefix frontend test` **PASS** (`routing` **24/24**, Vitest **757/757**, **123 archivos**).
- **Brecha de privacidad (dependencia P1 / owner input pendiente):** auditoría Codex confirmó que el footer público no enlaza política/aviso de privacidad y la landing toma email para boletín con consentimiento promocional, sin URL ni texto oficial aprobado en el repo. No se inventan finalidad, base legal ni plazos; pregunta ya planteada al usuario.
- **Meet / mensajes / soporte:** la revisión actual no confirmó **P0/P1** nuevos (sesión inicia con cita confirmada/horario/enlace válido, notificación familiar al iniciar; aislamiento de mensajes/adjuntos y soporte cubierto). Sin pruebas contra proveedores ni DB remota/producción; sin commit, push ni deploy.

### Corte incremental · 08/12/2026 (auditoría estática de integraciones, ML, retención y política de privacidad · trabajo en curso)

> **Totales vigentes de matriz:** **64 vistas concretas**, **64 parciales**, **0 pendientes**, **64 con E2E**. La revisión manual visual de las 64 vistas sigue incompleta; los E2E existentes son sintéticos y no equivalen a `live`/`Revisada`.

- **Política de privacidad (bloqueo P1):** el responsable confirmó que aún no existe una política oficial. El enlace y la redacción quedan bloqueados a aprobación del responsable; no se inventan textos legales. **P1:** la landing captura correo para boletín.
- **Integraciones (revisión estática sin llamadas a proveedores):**
  - **Gmail:** nombres de variables requeridas presentes y no vacíos en `backend/.env`; la validez de OAuth y la entrega real no fueron verificadas. Falta probar con correo sandbox del responsable.
  - **Calendar / Meet:** no hay configuración activa de OAuth Calendar; faltan `GOOGLE_CALENDAR_ENABLED`, `GOOGLE_CALENDAR_CLIENT_ID`, `GOOGLE_CALENDAR_CLIENT_SECRET` y `GOOGLE_CALENDAR_REFRESH_TOKEN` en `backend/.env`. `MEET_ENABLED` existe sin inspeccionar su valor. Las pruebas actuales son mocks.
  - **WhatsApp / Meta:** faltan `WHATSAPP_ENABLED`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN` y `WHATSAPP_TEMPLATE_ACTIVACION` en `backend/.env`. La activación exige cuenta Meta de sandbox, número, webhook HTTPS, plantilla aprobada y opt-in.
  - **Gemini:** apagado localmente, sin clave en `backend/.env`. Sus nombres de configuración aparecen comentados en `backend/.env.example`. La política aprobada sigue implementada: solo intenciones predefinidas, el texto libre se responde localmente y los datos sensibles se bloquean; existen mock tests. Activarlo requiere sandbox y autorización de cuota del responsable.
- **ML estático:**
  - **Wav2Vec:** ofrece transcripción tentativa, no detección/medición acústica de fonemas; los indicadores de apoyo son heurísticos sobre texto y no tienen validación clínica.
  - **Harness / evaluación:** no hay evidencia de conjunto consentido con referencia profesional ni métricas de precisión. El harness antes indicaba `CERTIFICADO` por controles técnicos; ahora indica controles del harness sin validación clínica.
  - **Predictor tabular:** sigue `503`/cerrado y no hay artefacto aprobado; requiere cohorte desidentificada autorizada, split train/validación, calibración, informe con hashes y aprobación clínica.
  - No se ejecutó captura de audio ni se contactó a `ml-service` externo o proveedor en este corte.
- **Retención (aprobada por el responsable):**
  - Transcripción clínica **30 días**; mensajes y adjuntos **30 días**; PII de solicitudes `APROBADAS` se elimina **30 días** desde revisión; `PENDIENTE`/`PROCESANDO` se conserva hasta revisión.
  - Código preparado, pero la migración manual de mensajes/adjuntos debe aplicarla el propietario de BD y `readiness` exige la función/permisos; no se verificó ni aplicó en producción.
  - El aviso visible antes de aceptar el permiso de voz ahora explica la retención de transcripción a 30 días y lo que permanece; prueba `family-consent-prompt` **4/4** local con mocks.
- **Límites del corte:** no se llamó a producción, PostgreSQL remoto, AWS para cambios, Gemini, Google, Meta ni correo; **0** escrituras remotas; sin commit, push ni deploy. Estado general: **trabajo en curso**.

### Corte incremental · 08/12/2026 (mensajería PADRE y legibilidad de encabezados)

> **Totales vigentes:** 64 vistas concretas, 64 parciales, 0 pendientes y 64 con E2E. La revisión visual manual de todas las vistas sigue incompleta; ninguna fila cambia a «Revisada» por esta tanda.

- `PAD-12`: Playwright headed **2/2** (móvil 360×800 y escritorio 1440×900). En móvil la historia tiene 140–180 px de alto con scroll propio; se revisó una burbuja completa y siguen visibles compositor, ayuda de archivos, contador y aviso de retención. El control volver comparte la fila de identidad; no hay doble contorno ni scroll horizontal.
- `ADM-06`, `ADM-10` y `TER-02`: Playwright headed **10/10** combinado a 360×800, 768 px y 1440 px con fixtures sintéticos. Las capturas confirman subtítulo completo de solicitudes, transcripción descrita como tentativa/sin validación clínica y explicación breve de sesión con voz opcional.
- `SOP-03`: Playwright headed **1/1** a 360×800; «Perfil» ya cabe completo y la pestaña «Perfil y seguridad» permanece identificable.
- Consentimiento previo de voz: prueba frontend **4/4**, incluyendo el plazo de transcripción y los datos clínicos que permanecen.
- Regresión del frontend: routing **24/24**, Vitest **757/757** (123 archivos), `typecheck` **PASS**, `build` **PASS** (2148 módulos). Capturas revisadas en `frontend/output/playwright/`.
- Las comprobaciones usan datos sintéticos, bloquean hosts externos y rechazan escrituras. No se contactó a producción, DB remota ni proveedores; 0 escrituras remotas. La política de privacidad oficial continúa bloqueada hasta que el responsable la apruebe.

### Corte incremental · 08/12/2026 (PAD-05, PAD-07 y cobertura móvil de agenda/mensajes)

- **PAD-05 · `/padre/consentimiento`:** durante la consulta del permiso aparece «Consultando autorización…» neutral y deshabilitado; ya no se muestra primero el CTA naranja ni se anima el cambio a «Revocar autorización». En estado confirmado, la captura conserva semántica roja. E2E headed **2/2** a 390×844 y 1440×900; API sintética y aserciones de fondo/texto rojos.
- **PAD-07 · `/padre/evaluacion`:** `PageHeader` conserva su clamp predeterminado en las demás rutas y lo desactiva solo aquí; se ve completa la explicación de voz opcional, autorización del tutor y transcripción tentativa revisada por profesional. Playwright headed **4/4** (360×800, 390×844, 768×1024 y 1440×900), sin recorte vertical ni overflow.
- **Cobertura responsive:** PAD-11 agenda y TER-07 mensajes incluyen 360×800 en los escenarios existentes. Playwright headed **12/12** a 360×800, 390×844, 768×900 y 1440×900; API sintética, hosts externos bloqueados y sin escrituras.
- **Revisión visual Codex:** no se confirmaron nuevos defectos en las capturas disponibles de ADM-02/05/08/09/12, SOP-01/02/03 y rutas públicas/auth revisadas. La revisión familiar confirmó PAD-05/PAD-07 como hallazgos; las correcciones se inspeccionaron en capturas nuevas. Faltan capturas suficientes de `/`, `/ayuda` pública, `/contacto`, `/admin/cuentas` y vistas TERAPEUTA dashboard/actividad/agenda completa/sesión workspace en el barrido final.
- **Estado:** ninguna fila pasa a «Revisada»; el inventario conserva **64 vistas parciales** hasta terminar el recorrido visual manual por todos los estados. Todas las comprobaciones de esta tanda usaron localhost y fixtures sintéticos; no se llamó a producción, DB remota ni proveedores.

### Cierre incremental · 08/12/2026 (ADM-07, TER-05/12 y regresión)

- **ADM-07 · `/admin/cuentas`:** se compactó la botonera del detalle para que «Editar datos», «Suspender/Activar» y «Eliminar cuenta permanentemente» conserven tamaño táctil y no rompan las etiquetas a 360 px. Flujo detalle/edición/hijos y edición TERAPEUTA **3/3**, con geometría/altura de botones y sin enviar el campo profesional. La suite completa confirmó un bug real adicional: el umbral de 400 ms del backdrop de Hijos podía evaluar el ref antes de que `useEffect` lo inicializara; cerrar Hijos dejaba cero diálogos. Se eliminó el timer y ambos backdrops ahora requieren que el `pointerdown` y el click simple empiecen sobre el mismo backdrop.
- **TER-12 · `/terapeuta/datos-actividad`:** Playwright headed **3/3** (vista normal, error con reintento y estado sin pacientes); se generaron capturas frescas a 390×844, 768×900 y 1440×900, revisadas visualmente. No se confirmó desbordamiento ni defecto nuevo.
- **TER-05 · agenda/detalle de atención:** Playwright headed **5/5**, incluyendo agenda y detalle/modal del plan a 360×800, 768×900 y 1440×900. Las capturas del modal se revisaron; el contenido se desplaza dentro de la vista y no presenta overflow horizontal.
- **Regresión local:** `npm test` pasó: routing **24/24**, Vitest **757/757** en **123 archivos**, backend **303/309** con **6 omitidas** porque requieren una PostgreSQL local aislada. `npm run typecheck`, `npm run build` y `git diff --check` pasaron. Playwright crítico y admin **16/16**; suite headed completa **371/371** en Chromium (7,4 min).
- **Seguridad y alcance:** pruebas con fixtures sintéticos en localhost, sin escritura remota ni llamadas a producción/proveedores. No se hizo commit, push ni deploy. La política oficial sigue bloqueada por aprobación del responsable; la revisión manual completa continúa pendiente.
- **Bloqueo documental/ML P1:** el PDF de automatización (pp. 3–5) describe evaluación acústica/diagnóstica y un Random Forest entrenado como si fueran capacidades vigentes; el sistema actual solo produce transcripción tentativa Wav2Vec y el predictor permanece cerrado sin artefacto clínico aprobado. El responsable clínico debe actualizar el PDF o etiquetar esas partes como propuesta histórica antes de usarlo como especificación vigente. También falta fijar/distribuir pesos Wav2Vec o documentar la caché para que un cold start sin Hugging Face no deje readiness en 503.
- **Retención:** la UI informa purga de mensajes/adjuntos a 30 días; el arranque exige función y permiso con `database-readiness`. La migración y readiness siguen sin validación en producción.
- **AWS / prueba contra servidor:** `aws login` regresó HTTP 400 al aceptar la sesión activa y falta `session-manager-plugin`; el túnel y la conexión PostgreSQL remota no se validaron. No se consultó ni escribió producción.
- **Totales:** se mantienen **64 vistas concretas, 64 parciales, 0 pendientes y 64 con E2E**. Las nuevas capturas y comprobaciones no convierten una vista a «Revisada» sin terminar el barrido manual de todos sus estados.

### Corte incremental · 08/12/2026 (hallazgos y correcciones visuales adicionales)

- **PAD-11:** el conflicto 409 ahora impide reenviar la misma reserva; se habilita de nuevo al elegir otro horario. Prueba de recuperación incluida.
- **ADM-03:** descripción completa en `/admin/pacientes`; el E2E comprueba texto visible y ausencia de `line-clamp-2` en los tres tamaños.
- **TER-05:** se oculta la tarjeta promocional del plan abierto; el encabezado cambia a «Detalle del plan» y volver restaura el foco. Captura nueva de móvil revisada.
- Playwright headed posterior: agenda/pacientes **12/12**; pacientes/plan **6/6**. El E2E del modal de cuentas tuvo una primera falla en la pantalla de carga en 360 px; la repetición aislada pasó **1/1**. La suite completa previa sigue **371/371**.
- `npm test` **PASS**: routing 24/24, frontend **757/757**, backend **303/309** (seis omitidas: DB local aislada); typecheck, build, `check:frontend` y `git diff --check` **PASS**. ML en `.venv`: **39/39 PASS**.
- La prueba DB no se habilitó: PostgreSQL local exige una contraseña no disponible y AWS `login` devolvió HTTP 400; `session-manager-plugin` falta. No se conectó ni escribió producción.
- **Evidencia que falta:** inicio público y registros familiar/verificación, captura válida reciente de cuentas, ayuda/contacto tablet, gameplay completo de juegos, directorio/configuración familiar, agenda TERAPEUTA despejada, actividad a 360 px, dashboard/workspace fresco y configuración TERAPEUTA móvil. Las 64 vistas permanecen **Parciales** hasta recorrer todos sus estados.

### Corte incremental · 08/12/2026 (PAD-10 y TER-01 · hallazgos de auditoría visual por rol)

- **PAD-10 · `/padre/psicologos`:** P3 confirmado por truncamiento del texto introductorio en móvil; corregido al permitir que el subtítulo se muestre completo solo en esta vista. E2E headed **7/7** en 360×800, 390×844, 768×1024 y 1440×900, además de vacío, error con reintento y diálogo de agenda sin confirmar; sin overflow ni escrituras. Capturas revisadas. Falta seguir desde una tarjeta hasta elegir un horario y confirmar.
- **TER-01 · `/terapeuta`:** P3 confirmado en descripciones de accesos rápidos a 360 y 768 px; el texto ahora envuelve y el E2E comprueba contenido/estilo/ancho a 360×800, 768×900 y 1440×900. **4/4 headed** contando estado vacío; capturas móvil y tablet revisadas.
- **Público y ADMIN:** la revisión por agentes no confirmó problemas visuales nuevos. El registro familiar y `/register/verify` son pantallas informativas; el procesamiento del token ocurre en `/crear-contrasena`. La evidencia actual de `/admin/cuentas` no fue válida por fixture sintético ausente; no se reporta como defecto, pero falta regenerar captura de cuenta y diálogos.
- **Siguiente evidencia visual:** `/` y rutas informativas; cuentas ADMIN válidas; flujo de agendamiento iniciado en `/padre/psicologos`; preferencias de notificación/seguridad y modales de `/padre/config`; gameplay y vínculo de recompensas; agenda TERAPEUTA sin modal, secciones inferiores del workspace y estados Meet, 360 px de actividad, viewport y horario desplazado de configuración.
- **Regresión del corte:** `npm test` routing **24/24**, frontend **757/757** (123 archivos), backend **303/309** (6 pruebas DB omitidas por no contar con PostgreSQL local aislado); typecheck, build (**2148 módulos**) y `check:frontend` (**646 archivos**) **PASS**. Playwright dirigido **11/11**; la suite completa headed se repitió tras este corte y pasó **371/371**.
- **Estado:** 64 vistas concretas, todas **Parciales**; no se afirma cierre del barrido manual. Todo el E2E de esta tanda fue local/sintético, bloqueó hosts externos y verificó cero escrituras. Sin DB remota, proveedores, commit, push o deploy.
- **Bloqueo legal P1:** el responsable confirmó que aún no existe política oficial de privacidad. Enlace y texto quedan pendientes de aprobación; no inventar términos.


### Corte incremental · 08/12/2026 (ADM-07 responsive y PAD-09 modal hijos)

- **ADM-07:** copys e indicadores de cuentas caben en móvil; la lista de cuentas usa tarjetas en móvil/tablet y tabla en escritorio para que acciones no queden fuera de pantalla. Verificado con Playwright headed en 360×800, 768×1024 y 1440×900.
- **PAD-09:** modal «Agregar hijo» queda por encima del asistente Ashi en móvil. Captura revisada a 360×800; prueba también en 1440×900. Cierre sin envío y sin escrituras.
- E2E focal ADMIN/familia **6/6 PASS**; suite headed total posterior **372/372 PASS** en Chromium (9,4 min).
- Las 64 filas conservan estado Parcial: este bloque añade evidencia, no sustituye la revisión visual manual integral. Política oficial de privacidad confirmada como inexistente y queda pendiente de aprobación.

### Corte incremental · 08/12/2026 (PAD-09 modales y Meet)

- PAD-09: modales Editar hijo, Dar de baja y Desactivar cuenta sobre Ashi. El pie Cancelar/Guardar del formulario de edición queda fijo mientras el contenido desplaza. Capturas móvil revisadas; E2E sintético headed **2/2** (360×800, 1440×900), cero escrituras.
- Meet: typecheck y estados válidos dirigidos **5/5** pasan tras consolidar el enlace y restaurar el import `Video`. Se corrigió el fixture sintético de `/citas` y la suite global posterior terminó con **373** casos, salida 0 y un caso TER-06 desktop recuperado en retry.
- La suite global de 373 casos es anterior al cambio puntual de confirmación del consentimiento. Las **64 vistas permanecen Parciales**; no se completó la revisión visual manual global. Sin DB remota/producción ni mutaciones.
### Corte de verificación integral · 08/12/2026

- Playwright headed global: **373** casos con retry=1; **372** en primer intento y **1** caso TER-06 desktop recuperado en retry; salida 0, 9,3 min. Meet focal **5/5** y modales PAD-09 **2/2**.
- npm test: routing **24/24**, frontend **757/757**, backend **303/309** (**6** omitidas: requieren DB aislada). Build backend/frontend (**2148** módulos), typecheck y check:frontend (**669** archivos) pasan.
- No hubo conexión ni escrituras remotas. Las **64 vistas siguen Parciales** hasta completar el barrido manual integral. No se realizaron commit, push ni deploy.

### Corte incremental · 08/12/2026 (confirmación de revocación de voz)

- Revocación del consentimiento: configuración familiar **2/2** en 360×800 y 1440×900; cancelar deja activa la autorización y registra **0 escrituras**. Los tres tests anteriores de reserva pasaron; el nuevo test de capa anidada se detuvo antes de abrir el permiso porque el fixture declara terapia habilitada, condición que oculta ese control. Bloque combinado **5/6**; capa anidada pendiente. Vitest de consentimiento/coherencia **37/37**.
- `npm run build`, `npm run typecheck` (frontend/backend), `npm run check:frontend` (**669 archivos**) y `git diff --check` pasan tras el cambio. La suite global de 373 casos es anterior a este cambio y no se repitió.
- Evidencia local sintética; no hubo acceso ni escritura remota. Para retomar el test anidado se debe corregir el fixture y repetirlo; Antigravity agotó las tres rondas de esta pieza. Las **64 vistas siguen Parciales** hasta completar revisión visual manual. Política oficial, base aislada/migración de retención, sandboxes externas y validación clínica ML continúan pendientes.

### Corte incremental · 08/12/2026 (rutas públicas, onboarding y 404)

- Playwright headed **28/28 PASS**: `/recursos`, `/ashi`, `/sobre-nosotros`, `/ayuda`, `/contacto` a 360×800, 768×1024 y 1440×900; `/onboarding` a esos tres viewports más dos rutas de navegación; 404 en 360/768/1440 px, anónimo y los cuatro roles.
- Capturas mobile/desktop de contenido público y mobile/tablet/desktop de onboarding y 404 revisadas. No se confirmó defecto visual nuevo. Búsqueda, acordeón, filtros, navegación y CTA se verifican con mocks; hosts externos y escrituras permanecen bloqueados.
- Las filas siguen **Parcial** porque los viewports de 390 px y varios estados profundos no están cubiertos. No hubo visitas a producción ni contacto con WhatsApp.

### Corte incremental · 08/12/2026 (Mundo ASHA y acceso por rol)

- Playwright headed **21/21 PASS**: `/mundo-asha` familiar y `/padre/recompensas` en 360/768/1440 px, selector de hijo, estados vacío/error; laberinto en 360/768/1440 y flujo de síntesis; página pública para visitante y guardas de PADRE/TERAPEUTA/ADMIN/SOPORTE_TECNICO en los tres viewports.
- Capturas de hub, insignias, laberinto libre/recomendado y portada pública revisadas; no se confirmó defecto visual nuevo. POST de recomendación interceptado por mock local; sin audio real ni escritura remota.
- Sigue pendiente completar una partida y revisar la entrega de recompensas en una sucesión de partidas. Las filas permanecen **Parcial** porque falta 390 px y validación completa del juego.

### Corte incremental · 08/12/2026 (agenda y sesión TERAPEUTA)

- Playwright headed **10/10 PASS**: agenda semanal a 360/375 px; detalle/plan a 360/768/1440; sesión activa y consentimientos a 360/768/1440; Perfil, Disponibilidad, Notificaciones y Seguridad a 360/1440.
- Capturas de sesión, plan y configuración revisadas. Fixtures sintéticos; no hubo escrituras remotas ni apertura de Google Meet real.
- Las filas quedan **Parcial**: faltan 390 px, semana vacía/desplazada, scroll inferior completo del workspace y prueba de Meet/notificación con sandbox.

### Corte incremental · 08/12/2026 (modal PADRE y tabla de cuentas ADMIN)

- **PAD-09:** el dock Ashi tapaba parcialmente el CTA «Agregar hijo» en 360×800. Antigravity aisló el modal mediante portal y capa `z-[80]`. El test headed `family-settings-visual.spec.ts` comprobó la capa del diálogo y pasó **2/2** (360×800, 1440×900); cancelar no hizo escrituras.
- **ADM-07:** la tabla de `/admin/cuentas` ocultaba parcialmente «Acciones» en el ancho tablet. Antigravity dejó tarjetas hasta `xl` y tabla desde `xl`. `admin-accounts-single-dialog.spec.ts` pasó **3/3** a 360×800, 768×1024 y 1440×900; los botones de fila quedan dentro del viewport y cada flujo conserva un único modal.
- **`npm run typecheck`: PASS.** Evidencia con cuentas sintéticas; la prueba de actualización de terapeuta quedó fuera del filtro ejecutado. Sin servicios externos, producción ni escrituras remotas.
- Las filas mantienen estado **Parcial**: este ajuste cierra dos defectos puntuales, pero no completa la revisión visual manual de las 64 vistas.

### Corte de evidencia · 08/12/2026 (WhatsApp, ML, recompensas y regresión)

- WhatsApp: se sustituyó la promesa imprecisa de «anonimizar» por la purga concreta definida para solicitudes RECHAZADAS y APROBADAS. La aprobación borra de la solicitud nombres, apellidos, correo, DNI y teléfono; no borra la cuenta creada. `npm --prefix backend run build` PASS y `node --experimental-strip-types --test tests/backend/whatsapp.test.ts` **39/39 PASS**; el subflujo de aprobación requiere una BD aislada y no se validó aquí. Sin llamada a Meta.
- Audio/ML: el límite declarado de tamaño cubre `/transcribe/file` en middleware temprano (`ml-service/test_audio_memory.py` **6/6 PASS**). AdminML deja explícito que TERAPEUTA captura audio y ADMIN solo supervisa reportes; prueba visual headed aislada **4/4 PASS**.
- Mundo ASHA: se precisó el estado vacío de medallas; Playwright headed **6/6 PASS**. PAD-09 modal/ADMIN cuentas **5/5 PASS** y axe accessibility **14/14 PASS** (puerta configurada para violaciones críticas).
- Suite Playwright headed global más reciente: **373/375** aprobadas. Dos fallos: servicio ML offline agotó espera en la corrida completa y pasó al repetir el caso aislado; consentimiento anidado no apareció porque el fixture activa terapia y esa reserva no muestra ese permiso. Este segundo test queda pendiente; Antigravity agotó las rondas de esa pieza.
- Alcance: evidencia local con fixtures sintéticos, sin producción ni escritura remota. Las **64 vistas siguen Parciales**; no se completa el barrido manual ni se valida Google Meet/Calendar, Gmail, Meta/WhatsApp, Gemini o calidad clínica ML contra sandboxes reales. Política oficial de privacidad, BD aislada, migración/readiness y dataset/evaluación clínica siguen bloqueos.

### Corte incremental · 09/12/2026 (PAD-04 y PAD-06 responsive)

- **`tests/e2e/family-journey-tracking-visual.spec.ts`:** Playwright headed Chromium **8/8 PASS** para `PAD-04` (`/padre/recorrido`) y `PAD-06` (`/padre/seguimiento`) en `360×800`, `390×844`, `768×1024` y `1440×900`; comprueba heading/región/CTA, objetivos táctiles mínimos de 44 px y ausencia de overflow horizontal.
- **Límites:** fixture `PADRE` sintético, APIs loopback interceptadas, hosts externos bloqueados, mutaciones bloqueadas con `405` y cero escrituras verificadas. Codex inspeccionó las capturas headed de `360×800` y `1440×900` para ambas vistas: no se confirma solape ni overflow; a `360×800` el itinerario continúa bajo el primer viewport y falta aceptar/recorrer el scroll hasta el CTA (cobertura pendiente, no defecto confirmado); sin validación live. `PAD-04` y `PAD-06` mantienen estado **Parcial** y no se modifican los conteos globales (**64 vistas Parciales**).

### Corte incremental · 09/12/2026 (ML, informes y flujo real de agenda)

- **ML local:** `ml-service/.venv/Scripts/python.exe -m unittest discover -s .` pasó **41/41**. El modelo Wav2Vec fijado por revisión se cargó desde caché en modo offline y ejecutó el forward pass con un tono armónico sintético de 2,5 s; al no ser voz, produjo transcripción vacía y el motor fonético la rechazó como está diseñado. Esto no mide reconocimiento de palabras ni pronunciación. Wav2Vec es transcripción tentativa, no detector normal/alterado; el predictor de tratamiento sigue apagado sin artefacto clínico y validación aprobada.
- **Harness ML:** Antigravity quitó las etiquetas de palabras/fonemas sobre tonos sintéticos y el score/certificación global. El reporte ahora indica smoke técnico y guardrails, con `speech_quality_validated=false` y `clinical_validation_performed=false`. `py_compile` y contrato del harness con motor simulado: **PASS**; no se generó audio de paciente ni cohorte de entrenamiento.
- **Interfaz local:** `family-reports-visual.spec.ts` headed **6/6 PASS** en 360, 390, 768 y 1440 px, incluidos estados vacío y error/reintento. `admin-ml-supervision-visual.spec.ts` headed **4/4 PASS** en 360, 768, 1440 px y servicio ML indisponible; ADMIN permanece en supervisión sin capturar audio. Fixtures sintéticos.
- **Mensajería local:** `family-messages-visual.spec.ts`, `therapist-messages-visual.spec.ts` y `family-messages-tablet-layout.spec.ts` headed **6/6 PASS**. El compositor conserva una sola capa de foco/borde en 768 px, el panel no desborda y el adjunto queda disponible; APIs sintéticas y cero escrituras remotas.
- **Producción, cuentas de prueba autorizadas:** se confirmó una cita virtual para el perfil activo de PADRE en `10/12/2026 09:00`, con el terapeuta de prueba. La agenda familiar mostró que no se habilita entrada a Meet hasta que el terapeuta inicie la sesión. El detalle del terapeuta informó que Google Meet automático **no está configurado en este entorno**, ofrece enlace manual y mantiene «Iniciar sesión» deshabilitado hasta `08:55` (hora local). No se pudo probar inicio/notificación de sesión ni captura de voz fuera de esa ventana. La cita permanece confirmada en producción; no se guardaron audio, transcripción ni reporte clínico.
- **Bloqueos vigentes:** se renovó una sesión AWS CLI y se usó SSM solo en lectura; se estableció un túnel temporal al contenedor PostgreSQL y se negoció TLS 1.3, pero `pg_hba` rechazó el origen del túnel con `SQLSTATE 28000` antes de devolver filas. No se ejecutaron consultas de datos, escrituras, migraciones ni cambios de infraestructura. Meet OAuth sigue sin configurar y no se obtuvo una muestra humana de voz validada. Las **64 vistas siguen Parciales**: esta tanda no completa el recorrido visual manual integral.

### Corte verificado · 09/12/2026 (batería Playwright, ML, integraciones y estado de auditoría)

- **Playwright headed:** la ejecución completa registró **392 casos** (**389 PASS**, **3 FAIL** en la primera corrida). Se corrigieron dos defectos reales (foco del detalle `TER-13` en móvil/tablet y propagación de `Escape` del modal de revocación al diálogo de reserva) y se alineó un fixture/selectores de un test. La repetición headed focalizada de ambos specs (**9 casos**) pasó **9/9**. No se volvió a correr la batería completa tras los cambios (no se afirma `392/392`).
- **ML local:** `python -m unittest discover -s ml-service` con `ml-service/.venv` pasó **41/41**. Valida contratos/guardrails y pruebas técnicas, no calidad clínica de reconocimiento. Además, se ejecutó smoke offline Wav2Vec sobre voz sintética local de `System.Speech` en español (`2.87 s`, `22.05 kHz`, mono; el engine remuestrea internamente): transcribió «mi carro rojo rueda por la carretera» y devolvió `PENDIENTE_REVISION_TERAPEUTA` con el aviso clínico esperado. El WAV temporal se eliminó al terminar; no se usó ni escribió audio de paciente en producción. Esto demuestra la ruta técnica de inferencia, no precisión clínica ni reconocimiento de voz infantil.
- **Comprobación read-only de producción:** reportó el servicio de voz Wav2Vec listo y el predictor de tratamientos desactivado hasta que exista artefacto/manifest con aprobación clínica. La transcripción sigue siendo orientativa; no se midió precisión con una muestra humana en este corte.
- **Estado de integraciones observado:** Calendar/Meet habilitados por flag pero sin credenciales OAuth; WhatsApp apagado y sin secretos de Meta; Gemini inactivo (sin clave, chatbot local con intenciones fijas); Gmail configurado pero sin validación de envío. La política de privacidad oficial sigue como bloqueo del usuario.
- **Estado de la matriz:** las **64 vistas** permanecen **Parcial** y ninguna pasa a **Revisada** por ejecución automática; falta inspección visual manual por rol/vista/estado. Las pruebas E2E usan APIs sintéticas, sin mutaciones en producción.

### Corte incremental · 09/12/2026 (batería headed con 6 workers, corrida serial dirigida, PR #182 y estado ML)

- **Batería Playwright headed global (`--workers=6`):** **392 casos** ejecutados con **368 PASS** y **24 FAIL**. No se asume que todas las fallas sean flakiness ni que esos 24 casos estén resueltos.
- **Corrida serial dirigida (`--workers=1`):** **73/73 PASS** sobre flujos críticos seleccionados (modal único admin/citas, Meet con guardas, composer de mensajes, `PAD-01` responsive, welcome familiar, aliases y smoke de vistas `PADRE`/Mundo ASHA, y `PAD-04`/`PAD-06` en 4 tamaños). Esta corrida no equivale a reintentar los 392 casos ni a cubrir todas las vistas o roles; las reejecuciones previas (`6/6` y `9/9` focales) permanecen registradas en las entradas anteriores.
- **Aislamiento de pruebas:** no hubo escrituras productivas durante las pruebas Playwright; se utilizaron interceptores y bloqueo de hosts externos.
- **Estado de PR #182 (`feat/sroman` → `dev`):** permanece `OPEN` con `mergeState CLEAN`; checks de CI `backend`, `frontend`, `ml-service` y `container` en `SUCCESS`, y `deploy-production` en `SKIPPED`.
- **Estado ML sin cambios:** pruebas unitarias `ml-service` **41/41 PASS** y smoke offline de Wav2Vec con voz sintética local transcribió correctamente una frase en español devolviendo `PENDIENTE_REVISION_TERAPEUTA` (prueba ruta técnica, no precisión clínica ni voz infantil). El predictor de tratamiento continúa en **HTTP 503** por falta de cohorte y artefacto/manifiesto clínicamente aprobado.
- **Estado de la matriz y bloqueos:** las **64 vistas** continúan en estado **Parcial** (ninguna **Revisada**); sigue pendiente la inspección visual manual global. No hay integraciones verificadas contra sandbox real (Google Meet/Calendar, envío Gmail, WhatsApp, Gemini) y la política oficial de privacidad sigue como bloqueo confirmado.

### Corte incremental · 09/12/2026 (batería headed con 1 worker y ajuste de fixture en `booking-dialog-focus`)

- **Batería Playwright headed completa (`--workers=1`):** **392 casos** ejecutados con **391 PASS** y **1 FAIL** (`tests/e2e/booking-dialog-focus.spec.ts:124`). Ese caso no llegó a abrir el modal porque `GET /api/v1/padres/me` no estaba incluido en el mock estricto y el `route.abort()` llevó la página a `PageBoundary`.
- **Ajuste de fixture:** Antigravity agregó un mock sintético tipado únicamente para `GET /api/v1/padres/me`, manteniendo los `GET` desconocidos bloqueados, las escrituras simuladas y sin cambios en el código de aplicación.
- **Corrida aislada posterior (`tests/e2e/booking-dialog-focus.spec.ts`):** **4/4 PASS**, incluyendo foco inicial, trampa `Tab`/`Shift+Tab` y retorno de foco.
- **Límites de cobertura:** no se afirma una batería global **392/392** porque no se repitió toda la suite tras el ajuste del fixture. La corrida concurrente anterior (`368/392` con **24 FAIL**) sigue registrada; no se asume que todas las fallas previas fueran flakiness ni que hayan quedado resueltas.
- **Entorno y CI:** las pruebas son headed locales con datos sintéticos y sin escrituras productivas. El CI del commit `bc2f9aa` figura con `backend`, `frontend`, `ml-service` y `container` en `SUCCESS` y `deploy` en `SKIPPED`; ese commit aún no incluye este último ajuste de fixture ni esta actualización documental.
- **Estado de la matriz, ML y bloqueos:** las **64 vistas** permanecen **Parcial** y la auditoría manual completa sigue pendiente. El predictor de tratamiento ML continúa en **HTTP 503** hasta aprobación clínica, el smoke de Wav2Vec sintético no prueba precisión clínica, y la política oficial de privacidad junto con los sandboxes externos continúan pendientes.

### Corte incremental · 09/12/2026 (batería headed completa post-ajuste de fixture: 392/392 PASS)

- **Batería Playwright headed completa (`npm --prefix frontend run qa:e2e -- --headed --workers=1`):** ejecutada tras la corrección del fixture en `tests/e2e/booking-dialog-focus.spec.ts`, finalizó con **392 passed**, **0 failed** y una duración de **10.6m**.
- **Registro de ejecución (`frontend/test-results/.last-run.json`):** reporta `status: "passed"` y `failedTests` vacío (`[]`).
- **Seguimiento de advertencia observada:** durante la cobertura de alias de rutas (*route-alias coverage*) se observó una advertencia del proxy de Vite para `GET /api/v1/notificaciones` hacia `localhost:8000` (`ECONNREFUSED`); dicha prueba pasó, pero queda registrada como punto de seguimiento para investigar.
- **Límites de alcance y preservación histórica:** los cortes anteriores se conservan intactos como registro histórico sin reescribir sus resultados. Este resultado corresponde a pruebas E2E sintéticas locales y **no equivale a una revisión visual manual aprobatoria**; no se afirman escrituras en base de datos de producción, integraciones en vivo, precisión clínica de ML ni revisión manual.
- **Estado de la matriz:** las **64 vistas** se mantienen en estado **Parcial**.

### Corte incremental · 09/12/2026 (fail-closed en `AudioBodySizeLimitMiddleware` y endurecimiento de `route-aliases.spec.ts`)

- **ML local (`ml-service/.venv/Scripts/python.exe -m unittest discover -s ml-service`):** pasó **45/45** tras agregar la validación *fail-closed* de `AudioBodySizeLimitMiddleware` y sus pruebas unitarias. Starlette 1.10.0 declara `MultiPartParser.spool_max_size=1048576` y `MAX_AUDIO_REQUEST_BYTES=699116`; el middleware ahora rechaza límites que no sean enteros positivos menores al umbral.
- **E2E de alias de rutas (`tests/e2e/route-aliases.spec.ts`):** el fixture bloquea cualquier método de escritura hacia `/api/v1/**` y aserta que no se produzca ninguno. En la primera corrida después del cambio se registró **14/15** con timeout en `/padre/hijos`; la repetición aislada pasó **1/1** y el siguiente spec completo en corrida *headed* serial de las 15 rutas pasó **15/15**. La advertencia del proxy de Vite para `/api/v1/notificaciones` no se reprodujo en las corridas focalizadas posteriores.
- **Alcance de la batería global:** la batería global anterior **392/392** sigue siendo un registro histórico ejecutado antes del cambio reciente en el fixture E2E; no se afirma que se haya vuelto a ejecutar globalmente después.
- **Estado de ML, integraciones y matriz:** el predictor clínico sigue deshabilitado a falta de cohorte y aprobación, y Wav2Vec continúa siendo transcripción tentativa (no precisión clínica). No hay nuevas integraciones ni pruebas en producción, y las **64 vistas** permanecen en estado **Parcial** sin revisión visual manual aprobatoria.

### Corte incremental · 10/12/2026 (batería headed completa post-cambios: 392/392 PASS y ML 45/45 OK)

- **Batería Playwright headed completa (`npm --prefix frontend run qa:e2e -- --headed --workers=1`):** ejecutada después de los cambios actuales, finalizó con **392 passed**, **0 failed** y una duración de **9.6m**.
- **Registro de ejecución (`frontend/test-results/.last-run.json`):** registra `status: "passed"` y `failedTests` vacío (`[]`).
- **Aislamiento y cobertura E2E:** la corrida incluye `route-aliases.spec.ts` bloqueando y asertando cero requests de escritura, y `therapist-dashboard-state.spec.ts` congelando un reloj diurno en Lima para evitar el cruce de medianoche. Los demás E2E de la batería son sintéticos y no modifican producción.
- **ML local (`ml-service/.venv/Scripts/python.exe -m unittest discover -s ml-service`):** terminó **45/45 OK** tras el nuevo *fail-closed* que asegura `MAX_AUDIO_REQUEST_BYTES=699116` < `MultiPartParser.spool_max_size=1048576` en Starlette 1.10.0.
- **Límites y estado de la matriz:** los cortes previos se conservan intactos como registro histórico. Las **64 vistas** siguen en estado **Parcial** y sin revisión visual manual completa; la batería E2E sintética no valida integración en vivo ni calidad clínica; el predictor de tratamiento sigue deshabilitado hasta contar con cohorte y aprobación clínica; y Wav2Vec se mantiene como transcripción orientativa. No se afirman escrituras productivas.

### Corte incremental · 10/12/2026 (auditoría visual P0 responsive: 20/20 PASS)

- **Ejecución Playwright headed serial (`tests/e2e/critical-visual-audit.spec.ts`):** **20/20 combinaciones PASS** cubriendo **5 pantallas P0** por **4 viewports** (`360x800`, `390x844`, `768x1024`, `1440x900`).
- **Inspección visual de capturas (Codex):** se inspeccionaron visualmente las capturas `PAD-05` (`360x800` y `768x1024`), `TER-06` (`360x800`) y `ADM-05` (`768x1024`), sin confirmar overflow horizontal, solapamiento P0/P1 ni contenido ilegible en dichas capturas.
- **Límites y estado de la matriz:** es evidencia sintética local/read-only con interceptores, no una prueba de escrituras productivas, integración real ni aprobación de las 64 vistas. Se conservan intactas todas las entradas históricas y las **64 vistas** permanecen en estado **Parcial** (sin revisión manual total).

### Corte incremental · 10/12/2026 (precalentamiento Wav2Vec, limpieza de buffer y AcousticBenchmark offline)

- **Implementación y pruebas unitarias (Antigravity):** se implementó precalentamiento sintético de Wav2Vec en `initialize()` y limpieza/cierre del buffer temporal de `sf.info` en `inferir_fonetica`, en `wav2vec_engine.py`; además se agregó cobertura unitaria en `test_inference.py`.
- **Suite unitaria ML (Codex):** `python -m unittest discover -s ml-service` ejecutado con resultado **48/48 OK**.
- **AcousticBenchmark offline (Codex):** ejecutado con caché local y `HF_HUB_OFFLINE=1`.
  - Smoke previo al warm-up: **fallido** (primera pasada **3455 ms** y **P95 3198.81 ms**).
  - Después del warm-up: **6/6 checks PASS**, **P95 901.53 ms**, **máximo 905.35 ms**; incluye límites de duración y tres *forward passes* sobre tonos sintéticos.
- **Límites de alcance ML:** el smoke mide carga/ejecución y latencia, **no** reconocimiento de habla. No se usó audio humano ni hay validación de precisión infantil/clínica.
- **Predictor de tratamiento:** sigue en **HTTP 503** y *fail-closed* porque no hay cohorte ni artefacto/manifiesto con aprobación humana. No se debe activarlo.
- **Estado de la matriz y datos:** no se modificaron ni probaron datos productivos; las **64 vistas** siguen en estado **Parcial**.
