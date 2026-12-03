# Auditoría de flujos · Público, Administración y Soporte

**Fecha:** 03/12/2026 · **Entorno:** local (frontend http://127.0.0.1:5184, API http://127.0.0.1:8010, BD `ashakids_rediseno`, datos demo).

**Alcance:** recorrido real en Chromium (Playwright) de la landing y páginas públicas, acceso y activación de cuentas; panel de administración (Dashboard, Cuentas, Usuarios, Solicitudes, Citas, Sesiones, Pacientes, Auditoría, Asistencia con IA, Contenido, Operación, Configuración); soporte técnico (lista, detalle, respuesta, nota interna, resolver) y el lado del solicitante (familia y terapeuta reportan y leen la respuesta).

**Método:** dos anchos, 1440×900 y 375×812. Por cada pantalla: título (h1), desbordes de página, tablas con scroll oculto, texto visible y capturas de página completa. Se creó una familia de prueba por la API de administración (`POST /api/v1/admin/familias`), se activó con el enlace devuelto y se entró con ella. Se reportó una incidencia desde familia y desde terapeuta, y se respondió, anotó y resolvió desde soporte. Las capturas están en `docs/rediseno-v2/_local/capturas/flujos/admin-publico/`. Los scripts están en `docs/rediseno-v2/_local/entorno/auditoria-*.mjs`.

**Limitaciones:** el login tiene límite de 20 intentos cada 15 min por IP (429), así que se espació la ejecución. No se probó la entrada por WhatsApp (webhook de Meta), el envío real de correos (en local `correo_bienvenida: NO_CONFIGURADO`), ni la sesión en vivo con la puerta de Meet. Se revisó código sin modificarlo.

**Cumplimiento de AGENTS.md (verificado):** registro público cerrado (`/register`, `/register/padre`, `/register/terapeuta` muestran «Solicitar acceso por WhatsApp»); alta solo por administración con enlace de activación; pronóstico apagado con texto claro en `/admin/ml`; el texto de la pantalla de voz dice que Administración no procesa audio; soporte no ve notas internas (comprobado desde la cuenta familiar); `/admin/config` no muestra datos clínicos.

## Flujo de alta familiar (verificado de punta a punta)

Admin crea la familia y su hijo (201, `activation_url` devuelto) → el enlace abre `/crear-contrasena?token=…` → contraseña nueva de 12+ caracteres («¡Contraseña Creada!») → login con el código `p26019` → `/padre/welcome` con «Tus primeros pasos» (1 de 3). **Funciona.** Pendiente: no comprobé si la pantalla de Cuentas muestra al admin el enlace y el código tras crear la familia (en local no hay correo). Si no lo muestra, la familia no tiene forma de entrar sin un correo.

## Hallazgos

Severidad: P0 rompe el flujo o una regla de AGENTS.md · P1 confunde o se ve mal en la demo · P2 pulido notable · P3 detalle.

| ID | Sev | Flujo / paso | Pantalla (ruta) | Archivo:línea | Problema (qué ve el usuario) | Propuesta concreta |
| --- | --- | --- | --- | --- | --- | --- |
| PUB-01 | P1 | Landing · confianza | `/` (sección «Cómo una familia podría usar la plataforma») | `frontend/src/modules/public/presentation/landing/LandingComoUnaFamiliaPodria.tsx:7` | Tres testimonios de «Valeria M.», «Diego R.» y «Carolina P.» que parecen reales. Para una plataforma clínica es un riesgo de credibilidad. | Quitar los testimonios hasta tener opiniones reales autorizadas, o marcarlos como «Ejemplo ilustrativo». |
| PUB-02 | P1 | Landing · especialistas | `/` (sección «Terapeutas certificados») | Datos: usuario `T00002` en la BD. Render en `landing-specialists`, `LandingTerapeutasCertificados.tsx:57` | Aparece «Terapeuta Sin Datos · Terapia de demostracion» como especialista de la plataforma. | Limpiar o desactivar cuentas demo en la BD de presentación. Ocultar en la API pública los perfiles sin área ni foto. |
| PUB-03 | P1 | Landing · Ashi | `/` (héroe y franja de Ashi) | `frontend/src/modules/public/presentation/landing/LandingElApoyoQue.tsx:21` | La burbuja de Ashi dice «¡Hola! Soy Ashi» y debajo «Demostración del asistente». | Cambiar el subtítulo por una frase real, por ejemplo «Pregúntame cómo funciona», o quitarlo. |
| PUB-04 | P1 | Landing · entrada | `/`, `/register`, `/login` | `LandingElApoyoQue.tsx:14` («Solicitar cuenta»); `LandingTerapeutasCertificados.tsx:239` («Solicitar cuenta familiar»); `shared/presentation/components/assistant/AshhiFloat.tsx:57` («Solicitar acceso»); `modules/auth/presentation/LoginPage.tsx:279` («Solicitar enlace») | Cuatro nombres para la misma acción: pedir acceso por WhatsApp. El glosario (RESUMEN §5) fija «Solicitar acceso». | Unificar en «Solicitar acceso» en los CTA y en «Pedir enlace de activación» en el login. |
| PUB-05 | P2 | Landing · escritorio | `/` (1440 px) | `modules/public/presentation/landing/landing-reference.css:19` (`.landing-assistant-dock` fijo a la derecha) | Los botones flotantes de Ashi y WhatsApp (x≈1315–1416, y≈691–872) tapan el número «03» de la tarjeta «Reserva y conecta». | Mover el dock o dejar un margen de 120 px en las tarjetas de pasos en escritorio. |
| PUB-06 | P2 | Landing · Mundo ASHA | `/mundo-asha` (visitante) | `core/router/AppRouter.tsx:63` (la ruta existe) | Un visitante anónimo que abre `/mundo-asha` acaba en la landing (`/`). | Confirmar si es intencional. Si no, mostrar la vista pública de Mundo ASHA. |
| PUB-07 | P2 | Login · primer acceso | `/login` | `modules/auth/presentation/LoginPage.tsx:279` | «¿Es tu primer acceso? Revisa tu correo para crear tu contraseña. Solicitar enlace». Si no llegó el correo, no está claro qué hacer. | Texto: «¿Aún no tienes contraseña? Pide tu enlace de activación» y, debajo, «¿No llegó el correo? Escríbenos por WhatsApp». |
| PUB-08 | P3 | Landing · Mundo ASHA | `/` (tarjetas de mundos) | Textos de la sección de mundos | «3 niveles a más por mundo» no se entiende. | Escribir «Desde 3 niveles» o «3 niveles o más». |
| ADM-01 | P1 | Admin · cuentas | `/admin/usuarios` y `/admin/cuentas` | `modules/admin/presentation/AdminModulosGenerales/AdminUsuarios.tsx:93` (remite a «Gestión de cuentas»); `AppRouter.tsx:89` y `:95` | Dos pantallas listan las mismas personas, con botones de alta distintos («Registrar familias y cuentas», «Nueva cuenta», «Crear usuario»). Usuarios dice «para registrar una familia usa Gestión de cuentas». | Fusionar en Cuentas (pestañas: Familias, Terapeutas, Soporte, Administración) y dejar Usuarios solo para desactivar o reactivar. Quitar la entrada «Usuarios y accesos» del menú. |
| ADM-02 | P1 | Admin · usuarios | `/admin/usuarios` | `AdminUsuarios.tsx:33` (`roleLabel` sin `soporte_tecnico`), uso en `:146` | El rol de Soporte Demo se ve como «soporte_tecnico» en crudo. | Añadir `soporte_tecnico: "Soporte Técnico"` a `roleLabel`. |
| ADM-03 | P1 | Admin · seguridad | `/admin/usuarios` (fila de `a00001`) | `AdminUsuarios.tsx:47` (`changeStatus` sin guarda) y botones `:122`, `:159` | El administrador ve «Desactivar» en su propia cuenta. La API de cambio de rol sí protege; no vi la misma guarda para desactivar (verificar en el servicio). | Ocultar o deshabilitar la acción sobre la propia cuenta, con texto «No puedes desactivar tu cuenta». Comprobar también en backend. |
| ADM-04 | P1 | Admin · contenido | `/admin/contenido` | `modules/admin/presentation/AdminContenido.tsx` (página entera de ejemplo); `AppRouter.tsx:97` | Muestra un catálogo de «Publicado (ejemplo)» con cuentos y canciones. En la presentación se puede leer como contenido real. | Quitar del menú hasta que exista contenido real, o cambiar a estado vacío: «El catálogo se está preparando». |
| ADM-05 | P2 | Admin · móvil 375 px | `/admin/cuentas`, `/admin/pacientes`, `/admin/operacion` | Tablas en `modules/admin/presentation/` (scroll horizontal dentro de contenedor) | Las tablas miden 403, 481 y 910 px en un viewport de 375. Se cortan columnas (Acciones, Estado) sin pista visible de desplazamiento. (Usuarios ya usa tarjetas en móvil: resuelto.) | Vista en tarjetas en móvil, como Usuarios; o indicador de desplazamiento y acciones fijadas a la derecha. |
| ADM-06 | P2 | Admin · accesibilidad | `/admin/usuarios`, `/admin/citas`, `/admin/sesiones` | Cabecera de página sin `<h1>` | Estas tres pantallas no tienen título principal: lectores de pantalla y la pestaña del navegador no tienen referencia. | Usar `<h1>` en el encabezado de página, como en Pacientes o Auditoría. |
| ADM-07 | P2 | Admin · glosario | Menú lateral; `/admin/cuentas`; `/admin/usuarios` | `AdminCuentasStats.tsx:92` («Solicitudes de baja»); `AdminUsuarios.tsx:33` («Padre o madre»); cuentas («Familias / Padres») | El rol de familia se nombra de tres formas («Familia», «Padre o madre», «Padres»). «Solicitudes de baja» no está en el glosario. | Un solo término: «Familia» (rol PADRE). «Solicitudes de baja» → «Bajas pendientes». |
| ADM-08 | P2 | Admin · citas | `/admin/citas` | `modules/admin/presentation/AdminModulosGenerales/AdminCitas.tsx` (contadores) | Los contadores dicen «21 Confirmadas · 1 Pendientes · 1 Canceladas», pero la lista dice «Mostrando 55 de 55 citas». No cuadra o el total no se lee (verificar en la captura). | Mostrar un total visible con etiqueta, y que los contadores sumen el total. |
| ADM-09 | P3 | Admin · auditoría | `/admin/auditoria` | `modules/admin/presentation/AdminAuditoria.tsx:224` | «1 eventos visibles de 1 cargados». | Pluralizar: «1 evento visible de 1 cargado». |
| SOP-01 | P1 | Solicitante → soporte · título | `/padre/incidencias`, `/terapeuta/incidencias`, `/soporte/incidencias/3` | `backend/src/modules/incidencias/incidencias.service.ts:276` (`const solicitud = data.descripcion \|\| data.titulo`) | El formulario pide un «Título», pero el título se descarta cuando hay descripción. Ni la lista, ni el historial, ni el detalle de soporte lo muestran. Lo verifiqué con «Prueba auditoría 60107». | Guardar el título (columna o campo propio) y mostrarlo en lista, historial y detalle. Mientras tanto, no pedir el campo. |
| SOP-02 | P1 | Solicitante · lectura | `/padre/incidencias` (Mis incidencias → Ver) | `shared/presentation/components/common/IncidentsTable.tsx:391` («Destino: SOPORTE_TECNICO»); `:293` y `:382` (rol `PADRE` por defecto) | La familia ve códigos internos: «Destino: SOPORTE_TECNICO» y «Solicitante PADRE». | Usar `getAreaLabel` («Soporte técnico») y «Familia» en vez de `PADRE`. |
| SOP-03 | P2 | Soporte · lista | `/soporte/incidencias` y `/padre/incidencias` | Estados y filtros en `frontend/src/modules/soporte/presentation/SoporteIncidencias.tsx` | «RECIBIDA», «EN ATENCIÓN», «RESUELTA» en mayúsculas en filtros y listas. Va contra la regla de texto sin mayúsculas del sistema. | Mostrar «Recibida», «En atención», «Resuelta». |
| SOP-04 | P2 | Soporte · responder | `/soporte/incidencias/3` | `modules/soporte/presentation/SoporteDetalle.tsx` (textarea «Mensaje») | El área de texto no tiene etiqueta asociada. Un lector de pantalla no la anuncia. | Asociar `<label for>` a la textarea. |
| SOP-05 | P2 | Solicitante · formulario | `/padre/incidencias`, `/terapeuta/incidencias` | `frontend/src/shared/presentation/components/common/IncidentForm.tsx` (dos selectores) | Hay que elegir «Tipo general» y luego «Selecciona la variedad que describe el problema». «Variedad» no es una palabra de familia. Sin la segunda elección, el botón queda deshabilitado sin explicación. | Renombrar a «¿Qué tipo de problema es?» y «¿Qué pasa exactamente?». Decir por qué el botón está apagado. |
| SOP-06 | P3 | Soporte · lista | `/soporte/incidencias` | `modules/soporte/presentation/SoporteIncidencias.tsx:48` | «1 incidencias». | Pluralizar: «1 incidencia». |
| SOP-07 | P3 | Soporte · fechas | `/soporte/incidencias/3` y listas | `SoporteDetalle.tsx` (formato `toLocaleString`) | Mismo flujo, dos formatos de fecha: «3/12/2026, 12:41:32 p. m.» y «03 dic. 2026». | Un formato único, por ejemplo «3 dic 2026, 12:41». |
| SOP-08 | P3 | Soporte · cabecera | `/soporte/incidencias` | Cabecera de la vista | Botón «Solicitar permisos» en la cabecera; no está claro a quién se le piden. | Revisar el texto o moverlo a Configuración. |
| SOP-09 | P3 | Terapeuta · navegación | Menú de `/terapeuta/incidencias` | `core/layouts/Sidebar.tsx`; pestañas «Incidencias», «Reportar un problema», «Mis incidencias» | Tres nombres para la misma zona. | Una sola entrada en el menú («Incidencias») con dos pestañas. |

**Conteo:** P0: 0 · P1: 10 · P2: 10 · P3: 6 (26 hallazgos). PUB-06 y ADM-08 necesitan confirmación antes de corregir.

**Qué funciona (mantener):**
- Landing con jerarquía clara, relieve de botones del sistema «Bloques de juguete» y sin desbordes a 375 px.
- Login, activación y «Crea tu contraseña» con textos correctos.
- Panel de administración sin hex fijos en `modules/admin` (cumple el barrido).
- La sección de Asistencia con IA explica la privacidad y el pronóstico apagado en lenguaje claro.
- Solicitudes vacías: «No hay solicitudes pendientes» con una explicación del siguiente paso.
- Soporte: la nota interna no llega a la familia (comprobado), y la respuesta sí.
- Familia y terapeuta reportan con un flujo sin desbordes a 375 px.

**No probado:** entrada por WhatsApp (webhook de Meta); envío real del correo de activación y de «Recuperar contraseña»; sesión en vivo y puerta de Meet; crear usuario desde Usuarios.

## Top 5 para la presentación

1. **PUB-01** Testimonios inventados en la landing (quitar o marcar como ejemplo).
2. **PUB-02** «Terapeuta Sin Datos» aparece como especialista público (limpiar datos de demo).
3. **ADM-04** `/admin/contenido` muestra un catálogo de ejemplo «Publicado» (ocultar del menú).
4. **SOP-01** El título que escribe la familia se pierde (`incidencias.service.ts:276`).
5. **ADM-01 + ADM-02** Cuentas y Usuarios duplicados, y el rol «soporte_tecnico» en crudo.

## Capturas

Carpeta base: `docs/rediseno-v2/_local/capturas/flujos/admin-publico/`
- `publico/` · `inicio-1440.png`, `inicio-375.png`, `inicio-375-viewport.png`, `inicio-1440-viewport.png` y una captura por cada página pública (`ashi`, `sobre-nosotros`, `recursos`, `ayuda`, `contacto`, `login`, `forgot-password`, `register`, `register-padre`, `register-terapeuta`, `crear-contrasena`, `no-existe`) a 1440 y 375.
- `admin/` · una captura por ruta admin a 1440 y 375 (`admin-cuentas-375.png`, `admin-usuarios-375.png`, …).
- `admin-375/` · `admin-usuarios.png`, `admin-cuentas.png`, `admin-pacientes.png`, `admin-operacion.png`, `admin-ml.png`, `admin-citas.png`, `admin-sesiones.png`, `admin-auditoria.png`.
- `activacion/` · `1-enlace-1440.png`, `1-enlace-375.png`, `2-formulario-relleno.png`, `3-despues-de-enviar.png`.
- `familia-nueva/` · `1-primera-vez-1440.png`, `1-primera-vez-375.png`.
- `soporte/` · `soporte-1-lista.png`, `soporte-2-detalle.png`, `soporte-3-respondida.png`, `soporte-4-nota-guardada.png`, `soporte-5-resuelta.png`, `familia-2-formulario.png`, `familia-3-enviada.png`, `familia-4-mis-incidencias.png`, `familia-5-movil-historial.png`, `familia-6-detalle-respuesta.png`, `terapeuta-1-formulario.png`, `terapeuta-2-enviada.png`.

## Datos de prueba que quedan en la BD local

- Familia `p26019` (Prueba Auditoria841398) (contraseña de prueba guardada solo en local) y su paciente `PAC-106`.
- Incidencias de prueba: `INC-00003` (asignada a Soporte, ya resuelta) y otras creadas por los intentos de la familia `p00001` y el terapeuta `t00001`.
- Nota interna de prueba en `INC-00003`.
