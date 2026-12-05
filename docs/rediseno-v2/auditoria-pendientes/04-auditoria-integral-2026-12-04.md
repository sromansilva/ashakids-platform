# Auditoría integral y plan de mejoras de AshaKids

- **Fecha** 4 de diciembre de 2026
- **Rama y revisión** `feat/sroman`, `c06e4b2`
- **Alcance** Backend, frontend, diseño, accesibilidad, flujos y prácticas de entrega.

## Cómo se hizo la revisión

Tres `agy-worker` revisaron el backend, el frontend y el diseño/UX en paralelo. Codex contrastó con el código actual los hallazgos de mayor impacto y revisó las reglas visuales del proyecto, la configuración de CI y las pruebas existentes. Fue una auditoría estática. No se ejecutaron pruebas ni se modificaron archivos de aplicación. La revisión visual automatizada de este turno no cubrió todas las pantallas y roles.

El árbol de trabajo ya contenía un cambio local en `CreativeInteractions.tsx`, resultado del cierre de U5 en la tarea anterior. Se conservó.

## Evaluación general

AshaKids tiene una arquitectura reconocible por módulos y roles, una capa HTTP centralizada en frontend y controles valiosos de privacidad clínica. Las reglas de acceso por paciente, la gestión de sesión con expiración y MFA, el aislamiento de Soporte Técnico y la firma del webhook de WhatsApp son buenas bases. La CI ya separa frontend, backend con PostgreSQL, servicio ML y construcción de contenedores.

La prioridad inmediata es cerrar un acceso sin autenticación a operaciones de usuarios. También hay que retirar respuestas ficticias que se presentan como escrituras exitosas, endurecer la comprobación CSRF y validar certificados TLS de PostgreSQL. Después conviene ampliar el control visual y de accesibilidad a las pantallas autenticadas de los cuatro roles.

## Hallazgos verificados

### P0 · API de usuarios permite operaciones sin autenticación

`app.ts` monta `/api/v1/usuarios` después de `optionalAuthenticate`, que identifica una sesión si existe, pero no rechaza solicitudes anónimas. `usuarios.routes.ts` no instala una guardia de autenticación ni exige rol en sus rutas `GET`, `POST` y `PATCH`. El servicio acepta el rol enviado por el cliente al crear usuarios y entrega información personal como correos y códigos de cuenta.

**Evidencia** `backend/src/app.ts:153,164`, `backend/src/modules/usuarios/usuarios.routes.ts:6-55`, `backend/src/modules/usuarios/usuarios.service.ts:24-70,117-168`.

**Acción recomendada** confirmar si este módulo legado tiene consumidores. Retirarlo si no forma parte del contrato activo o protegerlo explícitamente con autenticación y autorización de ADMIN. Validar rol, parámetros y cuerpo de cada solicitud. La autorización del servidor debe cubrir todos los métodos y no depender del cliente.

**Criterio de cierre** `GET`, `POST` y `PATCH` anónimos responden `401`. Los usuarios autenticados sin permisos responden `403` y ADMIN solo puede realizar operaciones validadas. Soporte queda excluido. Las pruebas cubren creación con rol manipulado y acceso a identificadores ajenos.

### P1 · El servicio legado de usuarios devuelve éxitos ficticios cuando falla la base de datos

`UsuariosService` oculta errores de base de datos. `listar` devuelve dos cuentas de ejemplo, `crear` devuelve una cuenta con un ID inventado y `editar` continúa como si la actualización hubiese podido completarse. En particular, la respuesta de creación afirma que el correo se envió. Esto puede hacer que la interfaz reporte operaciones exitosas que nunca se persistieron y exponer nombres y correos embebidos en el código.

**Evidencia** `backend/src/modules/usuarios/usuarios.service.ts:75-110,169-211`.

**Acción recomendada** quitar los fallbacks con datos ficticios y propagar errores operativos con códigos HTTP que permitan reintentar. Representar estados simulados únicamente mediante fixtures de desarrollo separados del servicio real.

**Criterio de cierre** un fallo de PostgreSQL produce un error controlado, no una cuenta ni un listado sintético. La respuesta de correo refleja el resultado real del servicio de correo.

### P1 · La protección CSRF deja pasar escrituras sin origen

El middleware comprueba `Origin` o `Referer` en los métodos que modifican datos. Si no encuentra ninguno, permite continuar. Para solicitudes autenticadas por cookie, esto deja una excepción en la defensa que debería estar cerrada o acotada explícitamente.

**Evidencia** `backend/src/app.ts:67-106`.

**Acción recomendada** rechazar escrituras con cookie de sesión cuando falten ambos encabezados, o añadir un token CSRF comprobable. Mantener una excepción concreta para el webhook de WhatsApp firmado y verificar los clientes que no usan cookies.

**Criterio de cierre** pruebas demuestran que una escritura con origen permitido funciona, una con origen ajeno se bloquea y una con cookie sin `Origin` ni `Referer` se rechaza. El webhook firmado sigue funcionando.

### P1 · Las conexiones TLS de PostgreSQL no validan el certificado del servidor

Cuando `DB_SSL_ENABLED` está activo, el pool configura `rejectUnauthorized: false`. Esto cifra la conexión, pero no comprueba la cadena de confianza del servidor.

**Evidencia** `backend/src/core/database.ts:7-13`.

**Acción recomendada** configurar una CA confiable disponible también en el contenedor de producción y exigir la validación del certificado. Si los entornos tienen requisitos distintos, expresarlos en configuración explícita y documentada.

**Criterio de cierre** la conexión válida funciona con la CA configurada y una cadena no confiable falla al iniciar o conectarse.

### P2 · El límite de solicitudes solo vive en memoria de cada proceso

`rateLimit` guarda marcas de tiempo en un `Map` local y agrupa solicitudes por IP. Sus contadores se reinician con cada proceso y no se comparten entre instancias. El control pierde consistencia si se reinicia o escala el servicio.

**Evidencia** `backend/src/core/middleware/rate-limit.ts:3-24`.

**Acción recomendada** definir límites y claves por tipo de endpoint, usuario o IP según corresponda. Al escalar, usar almacenamiento compartido con vencimiento automático. Documentar cómo opera la protección mientras solo hay una instancia.

**Criterio de cierre** pruebas con varias instancias simuladas comparten el mismo límite y no hacen depender el resultado de reinicios del proceso.

### P2 · TypeScript del frontend no activa el modo estricto

`frontend/tsconfig.json` activa comprobaciones de parámetros y variables sin usar, pero no `strict`, `strictNullChecks` ni `noImplicitAny`. Por ello, el paso de `typecheck` no detecta todos los errores de nulabilidad y tipado que podrían venir de la API.

**Evidencia** `frontend/tsconfig.json:1-19`.

**Acción recomendada** activar las reglas gradualmente por módulos, comenzando por `strictNullChecks`, y corregir los contratos de datos que resulten ambiguos. Mantener la compilación como puerta de CI.

**Criterio de cierre** cada lote activa reglas explícitas y deja el módulo correspondiente libre de errores de tipos. El modo estricto completo queda como objetivo medible.

### P2 · Las guardias de ruta del frontend duplican la decisión de rol

`RouteAccess` ya aplica el manifiesto de rutas y acepta los roles asociados a la cuenta. Las páginas principales de terapeuta y administración también usan `RoleRoute`, que hace una segunda comprobación basada en el rol principal. Esa diferencia puede impedir el acceso de una cuenta con varios roles permitidos por el manifiesto.

**Evidencia** `frontend/src/core/router/RouteAccess.tsx:11-26`, `frontend/src/core/router/RoleRoute.tsx:17-77`, `frontend/src/modules/admin/presentation/DashboardPage.tsx:9,19-21` y `frontend/src/modules/terapeuta/presentation/DashboardPage.tsx:9,19-21`.

**Acción recomendada** dejar una sola fuente de autorización para rutas y reutilizarla también en los paneles. Usar navegación del router en los estados de acceso restringido.

**Criterio de cierre** las rutas y paneles resuelven igual los roles únicos y múltiples. Hay pruebas para acceso permitido, denegado y navegación interna.

### P2 · Estilos de todos los portales se cargan desde el layout compartido

`DashLayout` importa a la vez CSS de administración, familia y terapia. Cada rol carga reglas de las otras áreas, lo que mezcla estilos y añade trabajo al inicio de las sesiones autenticadas.

**Evidencia** `frontend/src/core/layouts/DashLayout.tsx:13-15`.

**Acción recomendada** medir el CSS inicial por rol y trasladar estilos a los límites de carga del portal correspondiente cuando no dependan del layout compartido.

**Criterio de cierre** cada portal descarga solo sus estilos y los compartidos necesarios. Las vistas mantienen sus estados visuales en escritorio y móvil.

### P2 · La comprobación automatizada de accesibilidad solo cubre páginas públicas

La suite Playwright con axe comprueba la landing y el login. No hay una comprobación equivalente en esos archivos para la experiencia autenticada de familia, terapeuta, administración o soporte. El sistema ya tiene patrones de componentes accesibles, pero falta validar las pantallas con datos y roles reales de prueba.

**Evidencia** `tests/e2e/accessibility.spec.ts:4-20` y `frontend/src/shared/presentation/theme/theme.css:210,259`.

**Acción recomendada** añadir fixtures sintéticos de sesión para las rutas críticas de cada rol y ejecutar revisiones de axe además de teclado, foco, zoom y movimiento reducido. Corregir controles por debajo de 44 px, como el enlace de reunión del centro de notificaciones.

**Evidencia adicional** `frontend/src/shared/presentation/components/common/NotificationCenter.tsx:167` establece `min-h-9` en el enlace «Entrar a la reunión», por debajo del objetivo táctil definido en `AGENTS.md` y `docs/rediseno-v2/sistema.md`.

**Criterio de cierre** rutas autenticadas representativas de los cuatro roles tienen cobertura automatizada. Los hallazgos críticos y serios se resuelven o se justifican. Las acciones principales cumplen el objetivo táctil y se pueden completar por teclado.

## Plan de trabajo propuesto

| Fase | Prioridad | Trabajo | Criterio de salida |
| --- | --- | --- | --- |
| **1. Cerrar exposición de usuarios** | Inmediata | Retirar o proteger `/usuarios`, validar rol y payload, quitar respuestas ficticias en `UsuariosService`. | Anónimos reciben `401`, roles sin permiso reciben `403`, datos inválidos reciben `400` y fallos de persistencia no se presentan como éxito. |
| **2. Endurecer transporte y solicitudes** | Alta | Cerrar la excepción CSRF por ausencia de origen, activar validación TLS con CA confiable y limitar el uso de `x-mock-role` al desarrollo local. | Pruebas de origen, webhook y certificado pasan con los escenarios válidos e inválidos documentados. |
| **3. Pulir la experiencia de los cuatro portales** | Alta | Ampliar la revisión visual y de accesibilidad, corregir tamaños táctiles, separar CSS por rol y consolidar las guardias. | Capturas y recorrido por teclado en familia, terapeuta, admin y soporte para móvil y escritorio. Permisos coherentes para cuentas de rol único y múltiple. |
| **4. Mejorar tipos y resiliencia** | Media | Activar TypeScript estricto gradualmente, compartir rate limits y estandarizar códigos de error y trazas de petición sin PII. | Tipos estrictos por módulos, límite coherente entre instancias y errores correlacionables sin datos sensibles. |
| **5. Consolidar arquitectura** | Media | Decidir entre migración gradual de consultas `pg` a Drizzle o retirar la instancia sin uso, revisar migraciones automáticas al arranque. | Decisiones documentadas, migraciones desplegadas de forma controlada y consultas respaldadas por contratos y pruebas. |

## Mejoras de producto para una segunda pasada

- Ampliar la prueba con familias a más de un juego por mundo y a entradas táctiles, teclado, lectores de pantalla y equipos sin micrófono.
- Añadir una guía breve por rol que explique acciones frecuentes y el siguiente paso cuando no hay datos.
- Revisar de extremo a extremo mensajes de carga, error, vacío y confirmación para evitar que una operación pendiente parezca guardada.
- Mantener el sistema visual «Bloques de juguete» como referencia y registrar excepciones de los juegos cuando sus degradados o paletas sean parte del arte.

## Cobertura y límites

El inventario de pruebas incluye 44 archivos de backend, 115 de frontend y 3 de E2E. Esto describe archivos presentes y no representa porcentaje de cobertura ejecutada. La CI tiene trabajos para los cuatro bloques principales, con una base PostgreSQL aislada en backend. Esta auditoría no volvió a ejecutar esa pipeline ni midió cobertura por ramas.

La revisión de U5 y la verificación de «Mi mundo» en tres tamaños pertenecen a la tarea inmediatamente anterior. Los resultados de aquella revisión se mantienen como evidencia separada y este documento no afirma que haya repetido esas interacciones.

