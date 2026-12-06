# Matriz ejecutable de QA visual por vista · 05/12/2026

## Resultado del inventario

El manifiesto contiene **83 patrones de ruta**. Al deduplicar redirects y rutas que montan la misma pantalla, el inventario da **64 vistas concretas**: 63 pantallas de la aplicación por rol/componente y la vista global de ruta no encontrada.

- Se excluyen 16 rutas que solo redirigen: /nosotros; /padre/camino, /padre/hijos, /padre/progreso, /padre/dashboard, /padre/pacientes, /padre/mi-camino; los siete aliases antiguos de juegos; /admin/sesion/:appointmentId y /admin/sesion/espera/:appointmentId/:destination.
- Se consolidan cinco solapamientos con el mismo componente: crear/restablecer contraseña, inicio de soporte, configuración/perfil PADRE, recompensa/inicio del Mundo ASHA PADRE, y /admin con /admin/dashboard.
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
| PUB-02 | Inicio de sesión · /login | Autenticación | S public-smoke.spec.ts; A accessibility.spec.ts; F/layout login-mobile-layout.spec.ts | Parcial | P0 | G+F |
| PUB-03 | Crear/restablecer contraseña · /crear-contrasena, /reset-password | Autenticación | S route-smoke-public.spec.ts; F negativa de token vencido create-password-recovery.spec.ts | Parcial | P0 | G+F |
| PUB-04 | Selector de registro · /register | Registro | S route-smoke-public.spec.ts | Parcial | P1 | G+F |
| PUB-05 | Registro PADRE · /register/padre | Registro familiar | S route-smoke-public.spec.ts | Parcial | P1 | G+F |
| PUB-06 | Verificación de registro · /register/verify | Registro | S route-smoke-public.spec.ts | Parcial | P1 | G+F |
| PUB-07 | Registro TERAPEUTA · /register/terapeuta | Registro profesional | S route-smoke-public.spec.ts | Pendiente | P1 | G+F |
| PUB-08 | Landing TERAPEUTA · /register/terapeuta/landing | Registro profesional | S route-smoke-public.spec.ts | Pendiente | P2 | G+P |
| PUB-09 | Registro TERAPEUTA completado · /register/terapeuta/success | Registro profesional | S route-smoke-public.spec.ts | Pendiente | P2 | G+P |
| PUB-10 | Onboarding · /onboarding | Activación familiar | S route-smoke-public.spec.ts | Pendiente | P1 | G+F |
| PUB-11 | Recuperar contraseña · /forgot-password | Autenticación | S route-smoke-public.spec.ts; F desde enlace vencido create-password-recovery.spec.ts | Parcial | P0 | G+F |
| PUB-12 | Recursos · /recursos | Contenido público | S route-smoke-public.spec.ts | Pendiente | P2 | G+P |
| PUB-13 | Presentación de Asha · /ashi | Contenido público | S route-smoke-public.spec.ts | Pendiente | P2 | G+P |
| PUB-14 | Sobre nosotros · /sobre-nosotros | Contenido público | S route-smoke-public.spec.ts; /nosotros redirige aquí | Pendiente | P2 | G+P |
| PUB-15 | Ayuda pública · /ayuda | Contenido público | S route-smoke-public.spec.ts | Pendiente | P2 | G+P |
| PUB-16 | Contacto público · /contacto | Contenido público | S route-smoke-public.spec.ts | Pendiente | P2 | G+F |
| PUB-17 | Mundo ASHA público · /mundo-asha cuando rol ≠ PADRE | Mundo/marketing | S public-smoke.spec.ts; la rama PADRE es una vista distinta | Pendiente | P2 | G+J |

## Vistas PADRE

| ID | Vista concreta · ruta(s) | Módulo | E2E localizado | Visual manual | Prio | Siguiente aceptación responsive |
|---|---|---|---|---|---|---|
| PAD-01 | Inicio familiar · /padre | Panel PADRE | S route-smoke-family.spec.ts | Pendiente | P1 | G+L |
| PAD-02 | Bienvenida · /padre/welcome | Panel PADRE | A accessibility.spec.ts (390/1440); sin smoke directo | Pendiente | P1 | G+L |
| PAD-03 | Ayuda familiar · /padre/ayuda | Familia | S route-smoke-family.spec.ts | Pendiente | P2 | G+P |
| PAD-04 | Recorrido familiar · /padre/recorrido | Onboarding familiar | S route-smoke-family.spec.ts | Pendiente | P1 | G+F |
| PAD-05 | Consentimiento · /padre/consentimiento | Privacidad infantil | S y F responsive tests/e2e/route-smoke-family.spec.ts; F aislamiento por hijo family-consent-isolation.spec.ts | Parcial | P0 | G+F |
| PAD-06 | Seguimiento · /padre/seguimiento | Seguimiento | S route-smoke-family.spec.ts | Pendiente | P1 | G+L |
| PAD-07 | Evaluación inicial · /padre/evaluacion | Evaluación | S route-smoke-family.spec.ts | Pendiente | P1 | G+F |
| PAD-08 | Reportes familiares · /padre/reportes | Evolución/reportes | S route-smoke-family.spec.ts | Pendiente | P1 | G+L |
| PAD-09 | Configuración/perfil · /padre/config, /padre/perfil | Cuenta PADRE | S route-smoke-family.spec.ts; ambas montan PadreConfig | Pendiente | P1 | G+F |
| PAD-10 | Directorio de terapeutas · /padre/psicologos | Profesionales | S route-smoke-family.spec.ts; navegación al destino en family-mobile-navigation.spec.ts | Pendiente | P1 | G+L |
| PAD-11 | Agenda familiar · /padre/agenda | Citas | F responsive tests/e2e/route-smoke-family.spec.ts; F parent-agenda-ux.spec.ts y booking-dialog-focus.spec.ts | Parcial | P1 | G+L+M |
| PAD-12 | Mensajes familiares · /padre/mensajes | Mensajería | F responsive tests/e2e/route-smoke-family.spec.ts; F composer/emoji y móvil PADRE/TERAPEUTA en critical-ux.spec.ts | Parcial | P1 | G+H |
| PAD-13 | Inicio del Mundo ASHA/recompensas · /padre/recompensas, /mundo-asha como PADRE | Juegos/progreso | S route-smoke-family.spec.ts y public-smoke.spec.ts; F tarjeta/mundo/consentimiento en critical-ux.spec.ts y voice-consent-block.spec.ts | Pendiente | P1 | G+J |
| PAD-14 | Incidencias familiares · /padre/incidencias | Soporte familiar | S route-smoke-family.spec.ts | Pendiente | P1 | G+F |
| PAD-15 | Laberinto · /mundo-asha/laberinto | Juego | S route-smoke-family.spec.ts | Pendiente | P2 | G+J |
| PAD-16 | Retos · /mundo-asha/retos | Juego con disponibilidad futura declarada | S route-smoke-family.spec.ts; no valida gameplay | Pendiente | P2 | G+J |
| PAD-17 | Insignias · /mundo-asha/insignias | Juego/progreso | S route-smoke-family.spec.ts; F V214 progreso persistido y E2E responsive sintético (360×800, 390×844, 768×900, 1440×900) | Parcial | P2 | G+J |
| PAD-18 | Perfil de jugador · /mundo-asha/perfil | Juego/perfil | S route-smoke-family.spec.ts; F V214 progreso persistido y E2E responsive sintético (360×800, 390×844, 768×900, 1440×900) | Parcial | P2 | G+J |

## Vistas TERAPEUTA

| ID | Vista concreta · ruta(s) | Módulo | E2E localizado | Visual manual | Prio | Siguiente aceptación responsive |
|---|---|---|---|---|---|---|
| TER-01 | Panel terapeuta · /terapeuta | Dashboard | A accessibility.spec.ts (390/1440); sin smoke directo | Pendiente | P1 | G+L |
| TER-02 | Espacio profesional · /terapeuta/sesion | Sesiones | S route-smoke-therapist-support.spec.ts | Pendiente | P1 | G+C |
| TER-03 | Sesión clínica activa · /terapeuta/sesion/:appointmentId | Sesión/Meet/plan | F critical-ux.spec.ts: Meet por estado/enlace y modal del plan | Pendiente | P0 | G+C+M |
| TER-04 | Puerta de lanzamiento · /terapeuta/sesion/espera/:appointmentId/:destination | Navegación de sesión | S con parámetros sintéticos route-smoke-therapist-support.spec.ts | Pendiente | P0 | G+C |
| TER-05 | Agenda · /terapeuta/agenda | Citas | S y F responsive therapist-agenda-mobile.spec.ts | Pendiente | P1 | G+L+M |
| TER-06 | Pacientes · /terapeuta/pacientes | Expediente | F búsqueda y selección al filtrar therapist-patient-search.spec.ts; privacidad therapist-clinical-privacy.spec.ts; sin smoke directo | Pendiente | P0 | G+L |
| TER-07 | Mensajes · /terapeuta/mensajes | Mensajería | S route-smoke-therapist-support.spec.ts; F móvil sintético critical-ux.spec.ts; sin flujo desktop TERAPEUTA localizado | Pendiente | P1 | G+H |
| TER-08 | Reportes clínicos · /terapeuta/reportes | Reporte/plan | F de foco/modales, vacíos/filtro y fallo 503/reintento therapist-report-modals.spec.ts y critical-ux.spec.ts; sin smoke directo | Pendiente | P0 | G+C+M |
| TER-09 | Analíticas · /terapeuta/analiticas | Métricas | S route-smoke-therapist-support.spec.ts | Pendiente | P2 | G+L |
| TER-10 | Valoraciones · /terapeuta/valoraciones | Seguimiento | S route-smoke-therapist-support.spec.ts | Pendiente | P1 | G+L |
| TER-11 | Configuración · /terapeuta/config | Cuenta/disponibilidad | S route-smoke-therapist-support.spec.ts | Pendiente | P1 | G+F |
| TER-12 | Datos de actividad · /terapeuta/datos-actividad | Actividad | S route-smoke-therapist-support.spec.ts | Pendiente | P2 | G+L |
| TER-13 | Incidencias · /terapeuta/incidencias | Soporte | S route-smoke-therapist-support.spec.ts | Pendiente | P1 | G+F |

## Vistas ADMIN

| ID | Vista concreta · ruta(s) | Módulo | E2E localizado | Visual manual | Prio | Siguiente aceptación responsive |
|---|---|---|---|---|---|---|
| ADM-01 | Dashboard ADMIN · /admin, /admin/dashboard | Operación | S /admin/dashboard route-smoke-admin.spec.ts; A /admin accessibility.spec.ts; ambas montan AdminDashboardPage | Pendiente | P1 | G+L |
| ADM-02 | Usuarios · /admin/usuarios | Cuentas | S route-smoke-admin.spec.ts; F diálogo/responsive tests/e2e/admin-user-dialog.spec.ts | Parcial | P1 | G+L+M |
| ADM-03 | Pacientes · /admin/pacientes | Gestión clínica | S y F de reactivación admin-patient-reactivation.spec.ts | Pendiente | P1 | G+L+M |
| ADM-04 | Citas · /admin/citas | Agenda | S route-smoke-admin.spec.ts | Pendiente | P1 | G+L+M |
| ADM-05 | Sesiones/reportes de solo lectura · /admin/sesiones | Supervisión clínica | S route-smoke-admin.spec.ts; F reporte, refresh y bloqueo de deep links admin-sessions-readonly.spec.ts | Pendiente | P0 | G+C+M |
| ADM-06 | Solicitudes de acceso · /admin/solicitudes | Accesos | S route-smoke-admin.spec.ts | Pendiente | P1 | G+L+M |
| ADM-07 | Cuentas familiares/terapeutas · /admin/cuentas | Gestión de cuentas | F de modal único detalle/edición/hijos critical-ux.spec.ts; sin smoke dedicado | Pendiente | P1 | G+L+M |
| ADM-08 | Operación/incidencias · /admin/operacion | Soporte/escalamientos | F paginación sintética critical-ux.spec.ts y escalamiento support-escalations-flow.spec.ts; sin smoke dedicado | Pendiente | P1 | G+L+M |
| ADM-09 | Contenido · /admin/contenido | Gestión de contenido | S route-smoke-admin.spec.ts | Pendiente | P2 | G+L+M |
| ADM-10 | Asistencia ML · /admin/ml | Supervisión ML | S route-smoke-admin.spec.ts | Pendiente | P1 | G+L |
| ADM-11 | Auditoría · /admin/auditoria | Seguridad/auditoría | F detalle móvil y retorno de foco critical-ux.spec.ts; sin smoke dedicado | Pendiente | P1 | G+L+M |
| ADM-12 | Configuración · /admin/config | Configuración | S route-smoke-admin.spec.ts | Pendiente | P1 | G+F |

## Vistas SOPORTE_TECNICO

| ID | Vista concreta · ruta(s) | Módulo | E2E localizado | Visual manual | Prio | Siguiente aceptación responsive |
|---|---|---|---|---|---|---|
| SOP-01 | Bandeja de incidencias · /soporte, /soporte/incidencias | Tickets | S route-smoke-therapist-support.spec.ts; A de datos/vacío/error accessibility.spec.ts; F escalamiento support-escalations-flow.spec.ts | Pendiente | P1 | G+L |
| SOP-02 | Detalle · /soporte/incidencias/:id | Tickets/respuestas | S con id sintético; F de nota interna y respuesta pública support-escalations-flow.spec.ts | Pendiente | P1 | G+L+F |
| SOP-03 | Configuración · /soporte/config | Perfil de soporte | S route-smoke-therapist-support.spec.ts | Pendiente | P2 | G+F |

## Vista global

| ID | Vista concreta · ruta(s) | Módulo | E2E localizado | Visual manual | Prio | Siguiente aceptación responsive |
|---|---|---|---|---|---|---|
| SYS-01 | No encontrada · * | Sistema | No encontré E2E dedicado en la suite revisada | Pendiente | P2 | G+P |

## Seguimiento de ejecución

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
