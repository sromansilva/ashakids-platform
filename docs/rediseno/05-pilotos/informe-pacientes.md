# Informe del piloto 5.3 · Pacientes de Terapeuta

Fecha: 2026-11-29

## Cambios realizados

- Reorganicé el listado como filas compactas con búsqueda etiquetada, estado del paciente, próxima sesión y una sola acción «Abrir expediente».
- Ordené las filas por próxima sesión ascendente; los pacientes «Por programar» quedan al final. Las horas ya no muestran segundos y las fechas y edades usan cifras tabulares.
- Incorporé StatusBadge con patientActiveStatusTone para el estado del paciente y treatmentStatusTone para el plan mostrado en el expediente. «Inactivo» y «Sin plan publicado» quedan en neutro; «Abandono» usa atención.
- En el expediente, fijé una banda contextual con «Volver a Pacientes», nombre, edad, estado del paciente y del plan, y próxima sesión. La banda usa el marcador de selección con borde izquierdo de 3 px y tinte de acento suave.
- Sustituí la navegación por Tabs underline y paneles asociados. «Resumen» muestra el plan y las tres sesiones recientes; «Sesiones» muestra el historial completo; «Reportes» filtra las sesiones con reporte. Los dos últimos paneles tienen contadores cuando el dato está cargado.
- Quité «Ver sesiones» y eliminé la cabecera degradada. El cierre del tratamiento usa Dialog; conserva desenlace, observación, texto de confirmación, payload y llamada existentes.
- Añadí EmptyState, SkeletonList y ErrorState con reintento para la lista y el historial.
- No cambié endpoints, permisos ni escrituras clínicas. El historial ahora envía `id_paciente`, parámetro ya soportado por `GET /api/v1/sesiones`; el estado del plan se consulta solo para el paciente abierto.

## Hallazgos atendidos

| Hallazgo | Resolución |
| --- | --- |
| H-PAC-01 | La fecha ya no incluye segundos y las filas con cita próxima aparecen primero, ordenadas por hora; «Por programar» queda al final. Se conserva la búsqueda existente. |
| H-PAC-02 | Retiré el contador «Sesiones atendidas» de la cabecera, que podía contradecir las sesiones finalizadas del historial. El resumen ahora muestra la actividad reciente y el estado real del plan por separado. |
| H-PAC-03 | Quité el botón duplicado «Ver sesiones». Resumen, Sesiones y Reportes tienen paneles distintos y una pestaña seleccionada accesible. |
| H-PAC-04 | La banda contextual permanece visible al desplazarse y mantiene a la vista la identidad y los estados del paciente. Eliminé el color teal del historial y usé tokens del sistema. |

## Decisiones

- No añadí el filtro «Activos/Todos»: useTerapeutaPacientes solicita pacientes con activo: true, así que el cliente no dispone de inactivos para que «Todos» sea distinto. Cambiar el alcance de la consulta habría incumplido la regla de conservar las llamadas a la API.
- No cambié la interpretación clínica del número de sesiones atendidas. Quité ese resumen ambiguo y conservé la información del plan y del historial por separado.
- Para el conteo de pestañas uso la lista de sesiones ya disponible. Si esa consulta falla, oculto los contadores y ofrezco un reintento sin bloquear el expediente.

## Propuestas de nivel 3 · Fuera de alcance

1. **Filtro Activos/Todos:** confirmar el contrato permitido para listar pacientes inactivos y, si hace falta, añadir el soporte de servidor para seleccionar ese alcance. Después se puede habilitar el filtro segmented sin mostrar opciones indistinguibles.
2. **Estado de plan en la fila sin lecturas adicionales:** incluir estado_tratamiento en la respuesta del listado de pacientes del terapeuta para mostrarlo en la fila sin peticiones adicionales.

## Verificación

- npm.cmd --prefix frontend run typecheck: correcto (tsc --noEmit).
- git diff --check para los archivos del piloto y las pruebas editadas: correcto.
- `npm.cmd --prefix frontend run test:components -- ../tests/frontend/patient-clinical-history.test.tsx`: 1 prueba aprobada. La prueba de `frontend-remediation.test.tsx` se actualizó al contrato y queda pendiente de repetición por el orquestador.
- Actualicé las aserciones afectadas en tests/frontend/frontend-remediation.test.tsx y tests/frontend/interactions.test.tsx para el texto vacío y el rol accesible tab. No relajé reglas de negocio.

## Correcciones tras el veredicto del orquestador

- Cambié los envoltorios de la pantalla de main a div porque DashLayout ya aporta el landmark main único.
- Quité la consulta del plan de cada fila. El listado conserva nombre, edad, estado del paciente y próxima sesión; el estado del plan aparece solo en la banda pegajosa del expediente.
- Dejé una sola instancia de PatientTreatmentStatus para el paciente abierto. Conserva la consulta existente y el cierre del plan, sin lecturas por fila.
- Actualicé la propuesta de nivel 3 para incluir estado_tratamiento en la respuesta del listado y poder mostrarlo en cada fila sin peticiones adicionales.
- La corrección del landmark conserva el main de DashLayout. Posteriormente, actualicé la prueba del expediente para verificar el filtro real `id_paciente` y añadí una prueba con sesiones de varios pacientes.

## Matriz G5 adicional · 2026-11-29

**Entorno:** frontend `127.0.0.1:5178`, API `127.0.0.1:8017` y PostgreSQL ficticio `ashakids_rediseno`, con servicios externos deshabilitados. No se recreó la base ni se escribieron datos clínicos. La autenticación creó sesiones locales; los estados de carga y error se generaron interceptando solicitudes `GET` desde el navegador.

| Caso | Verificación | Evidencia |
| --- | --- | --- |
| Tablet · 768×1024 · listado | Cuenta ficticia `t00001`; aparecen 6 filas y las 6 acciones «Abrir expediente». Ancho del documento 768 px. La reserva lateral termina en x=680 y el dock comienza en x=712. | `../../../output/playwright/fase5-pacientes-matriz/terapeuta-pacientes-tablet-listado-768x1024.png` |
| Tablet · 768×1024 · expediente | Se abrió el primer expediente y se revisó la actividad reciente. | `../../../output/playwright/fase5-pacientes-matriz/terapeuta-pacientes-tablet-expediente-768x1024.png` |
| Vacío | Cuenta ficticia `T00002`; lista sin filas, con búsqueda y mensaje «Aún no tienes pacientes asignados». Sin desbordamiento horizontal. | `../../../output/playwright/fase5-pacientes-matriz/terapeuta-pacientes-tablet-vacio-768x1024.png` |
| Carga | Se retuvieron los `GET /api/v1/pacientes`, `/sesiones` y `/citas`. Se observan cinco filas de skeleton y el estado accesible «Cargando pacientes…». | `../../../output/playwright/fase5-pacientes-matriz/terapeuta-pacientes-tablet-carga-768x1024.png` |
| Error | Los mismos `GET` devolvieron HTTP 500 simulado. Se muestran los tres avisos independientes —pacientes, contadores y próximas sesiones— con sus tres acciones «Reintentar». Sin desbordamiento horizontal. | `../../../output/playwright/fase5-pacientes-matriz/terapeuta-pacientes-tablet-error-768x1024.png` |
| Teclado | `Tab` alcanza la búsqueda y luego «Abrir expediente» con foco visible; `Enter` abre el expediente. `ArrowRight` recorre las pestañas y cambia la selección de Resumen a Sesiones y Reportes. | `../../../output/playwright/fase5-pacientes-matriz/terapeuta-pacientes-tablet-teclado-accion-768x1024.png`, `../../../output/playwright/fase5-pacientes-matriz/terapeuta-pacientes-tablet-teclado-pestanas-768x1024.png` |
| Desplazamiento · sesiones y reportes | En el expediente ficticio se revisaron 37 filas de sesiones y 32 de reportes. La lista conserva 52 px de reserva; el extremo de sus acciones llega a x=692 y el dock comienza en x=712. La separación horizontal se mantiene aunque cambie el desplazamiento. | `../../../output/playwright/fase5-pacientes-matriz/terapeuta-pacientes-tablet-sesiones-scroll-768x1024.png`, `../../../output/playwright/fase5-pacientes-matriz/terapeuta-pacientes-tablet-reportes-scroll-768x1024.png` |

La revisión del scroll de Reportes encontró que su última fila podía quedar bajo el dock en tablet. Extendí a 1024 px la reserva lateral de las listas de pacientes, sesiones y reportes en estilos del rol Terapeuta. El dock sigue visible y compacto, de 44 px; no se modificaron las demás vistas ni roles.

La prueba `qa:e2e` que acompaña la corrección pasó con 7 aprobadas y 1 omitida; cubre las capas de notificaciones y la separación geométrica del dock a 320, 390, 768 y 1024 px. El smoke de login se omitió porque no había credenciales QA aisladas.

### Brechas y límites

### Actualización posterior · aislamiento del historial clínico

Al auditar el contrato se encontró que `PatientClinicalHistory` enviaba `paciente` y `contexto`, aunque `GET /api/v1/sesiones` lee `id_paciente`. El backend ignoraba el filtro y el expediente podía mezclar sesiones de otros pacientes autorizados del terapeuta. Actualicé el cliente para enviar `id_paciente` y el listado para excluir cualquier sesión cuyo `cita.id_paciente` no coincida con el expediente abierto. `sesionesService.listar` construye siempre `cita.id_paciente`, necesario también para ordenar y presentar la fila.

En la base ficticia aislada, una lectura con el filtro incorrecto devolvió 37 sesiones de distintos pacientes; con `id_paciente=2` devolvió 8, todas del paciente 2. No se escribieron datos clínicos ni se modificó el backend. `tests/frontend/patient-clinical-history.test.tsx` cubre sesiones de los pacientes 42 y 77, exige `id_paciente=42`, confirma que no se presente la sesión ajena y mantiene el filtro de reportes guardados. También actualicé la expectativa antigua de `tests/frontend/frontend-remediation.test.tsx` para comprobar el parámetro nuevo y la ausencia de `paciente` y `contexto`.

El contrato del backend arma `cita.id_paciente` en cada sesión. No añadí tolerancia para sesiones sin cita: no forman parte del tipo `Session`, que requiere `cita` para ordenar y presentar el historial. La prueba nueva pasó (1/1) y `frontend typecheck` pasó. La repetición de `frontend-remediation.test.tsx` tras actualizar su expectativa queda pendiente del orquestador.

- La captura de tablet fue a 768 px; la comprobación automatizada de estilos también cubre 1024 px. No se hizo una comparación pixel a pixel contra producción ni contra toda la línea base.
- La carga se mantuvo mediante interceptación del navegador y el error fue HTTP 500 simulado; no representan latencia o fallo real del backend.
- El estado vacío verificado corresponde al listado sin pacientes. No se abrió un expediente para probar historial vacío o error del historial.
- La navegación por teclado cubrió búsqueda, apertura de expediente y pestañas. No se ejercitó el cierre del tratamiento, para no modificar datos clínicos.
- En el encabezado de tablet el título de ruta se trunca visualmente como «Pacient…»; queda como observación de armazón, fuera de este cambio de Pacientes.
- Esta evidencia cubre Pacientes, no aprueba G5 en conjunto. Faltan la matriz del resto de pantallas y la comparación de tareas de los pilotos.

### Comparación T2 antes/después · recorrido instrumental

| Recorrido | Línea base | Rediseño observado | Lectura |
| --- | --- | --- | --- |
| Desde `/terapeuta` al resumen del expediente · escritorio | 2 clics: abrir Pacientes y abrir expediente. | 2 clics; coincide con la línea base y cumple el máximo de 2. | Cumple el umbral de pasos, sin medición de tiempo con personas. |
| Desde `/terapeuta` al resumen · móvil | 3 clics: menú, Pacientes y abrir expediente. | 3 clics; el menú móvil explica el clic adicional. | No aumenta pasos frente a la base. |
| Desde `/terapeuta` a una de las 3 sesiones recientes sin reporte, expandida · escritorio/móvil | 4/5 clics: abrir listado, expediente, pestaña Sesiones y sesión; Resumen antes solo mostraba reportes guardados. | 3/4 clics: abrir listado y expediente, y expandir la sesión desde Resumen; en móvil se suma el menú. | Ahorra 1 clic frente a la línea base y cumple el máximo de 4 también en móvil. |
| Desde `/terapeuta` a una sesión antigua sin reporte, expandida · escritorio/móvil | 4/5 clics: abrir listado, expediente, pestaña Sesiones y sesión. | 4/5 clics: añade la pestaña Sesiones; en móvil se suma el menú. | Sin regresión; el recorrido llega a 5 en móvil, un clic sobre el criterio de 4 si se interpreta para todos los tamaños. |
| Teclado en listado y expediente · 768×1024 | En la captura base `foco`, el contorno queda en «Analíticas» y no en la acción del paciente; el dock invade la zona de «Abrir expediente». | 15 `Tab` hasta la búsqueda, uno más hasta «Abrir expediente», `Enter` abre; `ArrowRight` cambia Resumen → Sesiones → Reportes. El foco de la acción y de la pestaña es visible; el dock queda en su carril reservado. | El recorrido básico de T2 es operable con teclado y mejora el foco contextual. No se revisaron lector de pantalla, Escape ni retorno de foco de diálogos. Evidencia: `../../_local/capturas-antes/terapeuta__pacientes__listado__768x1024__foco__a376e62.png`, `../../../output/playwright/fase5-pacientes-matriz/terapeuta-pacientes-tablet-teclado-accion-768x1024.png`, `../../../output/playwright/fase5-pacientes-matriz/terapeuta-pacientes-tablet-teclado-pestanas-768x1024.png`. |

La comparación visual usa la línea base `../../_local/capturas-antes/terapeuta__pacientes__listado__1440x900__con-datos__a376e62.png` frente a `../../../output/e2e_screenshots/fase5-cierre/terapeuta__pacientes__listado__1440x900__con-datos__a376e62.png`, y el expediente móvil base `../../_local/capturas-antes/terapeuta__pacientes__expediente__390x844__con-datos__a376e62.png` frente a `../../../output/playwright/fase5-cierre/terapeuta-pacientes-expediente-390x844.png`. El listado pasa de tarjetas con contador de sesiones atendidas y el dock encima de la acción móvil a filas compactas ordenadas por próxima sesión, sin ese contador redundante y con reserva para el dock. El expediente conserva nombre, estado del plan y próxima sesión en una banda contextual; Resumen, Sesiones y Reportes se distinguen, y ya no hay botón duplicado «Ver sesiones».

Los fixtures antes/después no contienen exactamente los mismos nombres ni contadores: la comparación es de jerarquía y comportamiento, no de valores clínicos ni de píxeles. Los estados posteriores verificables para la lista están completos en 768×1024: datos, vacío, carga, error y foco. No se abrió un expediente vacío, en carga o error. El archivo `output/e2e_screenshots/fase5-cierre/terapeuta__pacientes__listado__1440x900__error__a376e62.png` muestra un fallo de verificación de sesión, por lo que no se usa como evidencia del error de Pacientes; la evidencia válida del HTTP 500 interceptado es `../../../output/playwright/fase5-pacientes-matriz/terapeuta-pacientes-tablet-error-768x1024.png`.

Los conteos de clics se obtienen del recorrido funcional y capturas, no de una prueba moderada. No se cronometró ni se midió éxito, error o satisfacción con participantes. El objetivo original de T2 menciona «sesiones atendidas»; el rediseño retiró el total de la cabecera por su contradicción con el historial. La terapeuta aún puede revisar sesiones y reportes individualmente, pero mostrar un total clínicamente confiable queda pendiente de una definición y validación del dato. Para una sesión fuera de las tres recientes, la ruta móvil completa llega a 5 clics; conviene precisar el alcance del límite de 4 en la revisión conjunta.
