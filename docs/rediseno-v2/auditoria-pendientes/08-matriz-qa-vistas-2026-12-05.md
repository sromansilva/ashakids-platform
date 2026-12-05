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
| PUB-06 | Verificación de registro · /register/verify | Registro | S route-smoke-public.spec.ts | Pendiente | P1 | G+F |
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
| PAD-05 | Consentimiento · /padre/consentimiento | Privacidad infantil | S route-smoke-family.spec.ts | Pendiente | P0 | G+F |
| PAD-06 | Seguimiento · /padre/seguimiento | Seguimiento | S route-smoke-family.spec.ts | Pendiente | P1 | G+L |
| PAD-07 | Evaluación inicial · /padre/evaluacion | Evaluación | S route-smoke-family.spec.ts | Pendiente | P1 | G+F |
| PAD-08 | Reportes familiares · /padre/reportes | Evolución/reportes | S route-smoke-family.spec.ts | Pendiente | P1 | G+L |
| PAD-09 | Configuración/perfil · /padre/config, /padre/perfil | Cuenta PADRE | S route-smoke-family.spec.ts; ambas montan PadreConfig | Pendiente | P1 | G+F |
| PAD-10 | Directorio de terapeutas · /padre/psicologos | Profesionales | S route-smoke-family.spec.ts; navegación al destino en family-mobile-navigation.spec.ts | Pendiente | P1 | G+L |
| PAD-11 | Agenda familiar · /padre/agenda | Citas | F parent-agenda-ux.spec.ts y booking-dialog-focus.spec.ts; sin smoke dedicado | Pendiente | P1 | G+L+M |
| PAD-12 | Mensajes familiares · /padre/mensajes | Mensajería | F composer/emoji y móvil PADRE/TERAPEUTA en critical-ux.spec.ts | Pendiente | P1 | G+H |
| PAD-13 | Inicio del Mundo ASHA/recompensas · /padre/recompensas, /mundo-asha como PADRE | Juegos/progreso | S route-smoke-family.spec.ts y public-smoke.spec.ts; F tarjeta/mundo/consentimiento en critical-ux.spec.ts y voice-consent-block.spec.ts | Pendiente | P1 | G+J |
| PAD-14 | Incidencias familiares · /padre/incidencias | Soporte familiar | S route-smoke-family.spec.ts | Pendiente | P1 | G+F |
| PAD-15 | Laberinto · /mundo-asha/laberinto | Juego | S route-smoke-family.spec.ts | Pendiente | P2 | G+J |
| PAD-16 | Retos · /mundo-asha/retos | Juego con disponibilidad futura declarada | S route-smoke-family.spec.ts; no valida gameplay | Pendiente | P2 | G+J |
| PAD-17 | Insignias · /mundo-asha/insignias | Juego/progreso | S route-smoke-family.spec.ts | Pendiente | P2 | G+J |
| PAD-18 | Perfil de jugador · /mundo-asha/perfil | Juego/perfil | S route-smoke-family.spec.ts | Pendiente | P2 | G+J |

## Vistas TERAPEUTA

| ID | Vista concreta · ruta(s) | Módulo | E2E localizado | Visual manual | Prio | Siguiente aceptación responsive |
|---|---|---|---|---|---|---|
| TER-01 | Panel terapeuta · /terapeuta | Dashboard | A accessibility.spec.ts (390/1440); sin smoke directo | Pendiente | P1 | G+L |
| TER-02 | Espacio profesional · /terapeuta/sesion | Sesiones | S route-smoke-therapist-support.spec.ts | Pendiente | P1 | G+C |
| TER-03 | Sesión clínica activa · /terapeuta/sesion/:appointmentId | Sesión/Meet/plan | F critical-ux.spec.ts: Meet por estado/enlace y modal del plan | Pendiente | P0 | G+C+M |
| TER-04 | Puerta de lanzamiento · /terapeuta/sesion/espera/:appointmentId/:destination | Navegación de sesión | S con parámetros sintéticos route-smoke-therapist-support.spec.ts | Pendiente | P0 | G+C |
| TER-05 | Agenda · /terapeuta/agenda | Citas | S y F responsive therapist-agenda-mobile.spec.ts | Pendiente | P1 | G+L+M |
| TER-06 | Pacientes · /terapeuta/pacientes | Expediente | F búsqueda therapist-patient-search.spec.ts; privacidad therapist-clinical-privacy.spec.ts; sin smoke directo | Pendiente | P0 | G+L |
| TER-07 | Mensajes · /terapeuta/mensajes | Mensajería | S route-smoke-therapist-support.spec.ts; F móvil sintético critical-ux.spec.ts; sin flujo desktop TERAPEUTA localizado | Pendiente | P1 | G+H |
| TER-08 | Reportes clínicos · /terapeuta/reportes | Reporte/plan | F de foco/modales therapist-report-modals.spec.ts y critical-ux.spec.ts; sin smoke directo | Pendiente | P0 | G+C+M |
| TER-09 | Analíticas · /terapeuta/analiticas | Métricas | S route-smoke-therapist-support.spec.ts | Pendiente | P2 | G+L |
| TER-10 | Valoraciones · /terapeuta/valoraciones | Seguimiento | S route-smoke-therapist-support.spec.ts | Pendiente | P1 | G+L |
| TER-11 | Configuración · /terapeuta/config | Cuenta/disponibilidad | S route-smoke-therapist-support.spec.ts | Pendiente | P1 | G+F |
| TER-12 | Datos de actividad · /terapeuta/datos-actividad | Actividad | S route-smoke-therapist-support.spec.ts | Pendiente | P2 | G+L |
| TER-13 | Incidencias · /terapeuta/incidencias | Soporte | S route-smoke-therapist-support.spec.ts | Pendiente | P1 | G+F |

## Vistas ADMIN

| ID | Vista concreta · ruta(s) | Módulo | E2E localizado | Visual manual | Prio | Siguiente aceptación responsive |
|---|---|---|---|---|---|---|
| ADM-01 | Dashboard ADMIN · /admin, /admin/dashboard | Operación | S /admin/dashboard route-smoke-admin.spec.ts; A /admin accessibility.spec.ts; ambas montan AdminDashboardPage | Pendiente | P1 | G+L |
| ADM-02 | Usuarios · /admin/usuarios | Cuentas | S route-smoke-admin.spec.ts | Pendiente | P1 | G+L+M |
| ADM-03 | Pacientes · /admin/pacientes | Gestión clínica | S y F de reactivación admin-patient-reactivation.spec.ts | Pendiente | P1 | G+L+M |
| ADM-04 | Citas · /admin/citas | Agenda | S route-smoke-admin.spec.ts | Pendiente | P1 | G+L+M |
| ADM-05 | Sesiones/reportes de solo lectura · /admin/sesiones | Supervisión clínica | S route-smoke-admin.spec.ts; F reporte y bloqueo de deep links admin-sessions-readonly.spec.ts | Pendiente | P0 | G+C+M |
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
- [ ] Completar los seis casos parciales y revisar las 58 vistas restantes en 1440, 768, 390 y 360 px; adjuntar captura y anotar viewport, estado y defecto.
- [ ] Priorizar P0 y luego P1; marcar una fila revisada solo después de comparar captura y criterio de aceptación.
- [ ] Completar comportamientos faltantes como tests sintéticos; no confundir smoke de render con flujo funcional.
- [ ] Cuando exista conexión segura a un entorno aislado, ejecutar flujos de persistencia/integración allí. No usar producción para fixtures o pruebas destructivas.

## Alcance y límites

La matriz se construyó por inspección estática de AppRouter.tsx, routeManifest.ts, routeCapabilities.ts y expectativas/nombres de tests/e2e; no es por sí misma un runner de pruebas. Los resultados de tests se documentan en las secciones de cobertura y seguimiento. No se visitaron proveedores ni se abrió .env para elaborar esta matriz. Las rutas sin evidencia explícita son brechas de cobertura, no fallos observados.

## Evidencia agregada · 05/12/2026

- La sesión de Playwright está en `http://127.0.0.1:5174/login`. El único error de consola observado es el 500 del proxy local para `/api/v1/auth/me`; no representa una prueba de credenciales inválidas.
- PostgreSQL local aparece como servicio `postgresql-x64-18` en 5432 y escucha en `0.0.0.0`/`::`. No se identificó como base aislada ni se consultó o modificó; por tanto, no hay credenciales por rol confirmadas para entregar.
- La base remota sigue fuera de la validación de escritura. El checkout mantiene el guard TLS y no se ejecutaron migraciones ni fixtures contra producción.
