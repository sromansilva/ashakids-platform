# Auditoría de producto y UX: administración

Revisión estática del área solicitada y de la captura `admin-ml-1280.png`; las capturas son registros puntuales, no una prueba de interacción ni de datos actuales. El árbol ya contenía cambios ajenos durante la revisión. No se ejecutaron pruebas ni se modificó el producto. Las referencias de línea corresponden al estado observado.

## Hallazgos

### ADM-01 — Pronóstico presentado como disponible
- **Lentes:** 1, 2 y 3. **Severidad:** alta. **¿Decisión de producto?:** no.
- **Dónde:** `/admin/ml`, `frontend/src/modules/admin/presentation/AdminML.tsx:100` y `:124`.
- **Qué se ve:** «La predicción de tratamiento solo puede orientar un plan tras una decisión expresa del terapeuta» y «Modelo clínico no disponible».
- **Para qué existe:** explicar el alcance clínico y el estado del predictor.
- **Problema:** la primera frase sugiere que la predicción puede usarse hoy; la segunda parece una avería sin explicar que permanece desactivada hasta la aprobación humana de un modelo. Salud del servicio y disponibilidad clínica no son equivalentes.
- **Propuesta:** indicar «Pronóstico desactivado: estará disponible únicamente después de la aprobación humana de un modelo»; distinguir ese estado esperado de un error de conexión, sin ofrecer activación desde esta pantalla.

### ADM-02 — Cero citas durante carga o error
- **Lentes:** 1 y 3. **Severidad:** alta. **¿Decisión de producto?:** no.
- **Dónde:** `/admin/citas`, `frontend/src/modules/admin/presentation/AdminModulosGenerales/AdminCitas.tsx:20` y `:57`.
- **Qué se ve:** contadores «Confirmadas», «Pendientes» y «Canceladas» con cero cuando aún no hay datos o falla la consulta.
- **Para qué existe:** resumir las citas cargadas para gestionar la agenda.
- **Problema:** un cero parece un dato real incluso junto al aviso de error; puede llevar a creer que no hay citas que atender.
- **Propuesta:** mostrar «—» o un esqueleto durante carga/error y recuperar los valores solo tras una respuesta exitosa, como hace Sesiones.

### ADM-03 — Historial de soporte vacío ante un fallo
- **Lentes:** 1 y 3. **Severidad:** alta. **¿Decisión de producto?:** no.
- **Dónde:** `/admin/operacion`, `frontend/src/modules/admin/presentation/AdminOperacion.tsx:90` y `:465`.
- **Qué se ve:** «Administración no ha emitido solicitudes a Soporte Técnico».
- **Para qué existe:** consultar las incidencias que administración envió a soporte.
- **Problema:** al fallar la carga se vacía la lista sin comunicar el error; el mismo mensaje representa tanto una lista realmente vacía como una consulta fallida.
- **Propuesta:** conservar un estado de error visible con «No se pudo cargar el historial» y «Reintentar»; reservar el vacío para una carga exitosa.

### ADM-04 — Cuentas y Usuarios solapan gestión
- **Lentes:** 1 y 4. **Severidad:** media. **¿Decisión de producto?:** sí.
- **Dónde:** `/admin/cuentas`, `/admin/usuarios`, `frontend/src/core/router/AppRouter.tsx:89`, `:95`; `frontend/src/modules/admin/presentation/AdminModulosGenerales/AdminUsuarios.tsx:77` y `:130`.
- **Qué se ve:** «Gestión de Cuentas» y «Gestión de Usuarios», ambas con consulta y acciones sobre cuentas; Usuarios enlaza a Cuentas para registrar familias.
- **Para qué existe:** Cuentas concentra el alta familiar y otras gestiones; Usuarios ofrece otra lista y edición/cambio de estado. Son componentes y rutas distintas; Usuarios no figura como entrada propia en el sidebar revisado.
- **Problema:** una persona que llega por enlace directo no sabe cuál es la fuente principal ni dónde completar una tarea.
- **Propuesta:** decidir una única entrada de gestión de cuentas y trasladar o enlazar claramente las funciones necesarias; mantener una redirección compatible si se retira Usuarios.

### ADM-05 — Pacientes y cuentas familiares: relación poco explícita
- **Lentes:** 1 y 3. **Severidad:** media. **¿Decisión de producto?:** no.
- **Dónde:** `/admin/pacientes`, `frontend/src/modules/admin/presentation/AdminModulosGenerales/AdminPacientes.tsx:36` y `:45`; `frontend/src/modules/admin/presentation/AdminCuentasCrearModal.tsx:406`.
- **Qué se ve:** «Registrar paciente» y, en la creación familiar, «Paso 3: Hijos».
- **Para qué existe:** registrar un paciente con representante o añadir hijos al alta familiar.
- **Problema:** son dos momentos posibles del mismo trabajo, pero no se explica cuándo usar cada uno ni que el paciente necesita un representante registrado.
- **Propuesta:** añadir junto a «Registrar paciente»: «Para una familia ya registrada. Para crear una familia y sus hijos, ve a Gestión de Cuentas», con enlace.

### ADM-06 — Iconos idénticos para destinos distintos
- **Lentes:** 4 y 5. **Severidad:** media. **¿Decisión de producto?:** no.
- **Dónde:** sidebar admin, `frontend/src/core/layouts/Sidebar.tsx:153`–`:168`; captura `admin-ml-1280.png`.
- **Qué se ve:** dos iconos `Users` consecutivos y dos `Activity` en la barra contraída.
- **Para qué existe:** acceso rápido a Cuentas, Pacientes, Sesiones e Incidencias.
- **Problema:** con la barra contraída los pares se ven iguales aunque conducen a tareas distintas; obliga a recordar el orden o expandir.
- **Propuesta:** asignar iconos diferenciados y reconocibles a cada destino y conservar etiquetas accesibles al enfocar o pasar el puntero.

### ADM-07 — El alcance de soporte no aparece en el menú
- **Lentes:** 1 y 3. **Severidad:** media. **¿Decisión de producto?:** no.
- **Dónde:** sidebar y ruta `/admin/operacion`, `frontend/src/core/layouts/Sidebar.tsx:166`; `frontend/src/modules/admin/presentation/AdminOperacion.tsx:244`; `frontend/src/core/router/routeTitles.ts:37`.
- **Qué se ve:** «Incidencias» en navegación y título de ruta; «Incidencias y Soporte» en pantalla.
- **Para qué existe:** recibir, redirigir y gestionar incidencias y enviar solicitudes a soporte técnico; no es la gestión de citas ni sesiones.
- **Problema:** el menú no anticipa que allí también se envían incidencias al equipo de soporte y se consulta su historial.
- **Propuesta:** usar «Incidencias y soporte» de forma consistente en navegación, cabecera y ruta visible, conservando la URL compatible.

### ADM-08 — Paginación de Usuarios siempre indica 1
- **Lentes:** 1 y 3. **Severidad:** media. **¿Decisión de producto?:** no.
- **Dónde:** `/admin/usuarios`, `frontend/src/modules/admin/presentation/AdminModulosGenerales/AdminUsuarios.tsx:142`.
- **Qué se ve:** «Anterior 1 Siguiente» incluso después de avanzar.
- **Para qué existe:** navegar páginas de 20 usuarios mediante `offset`.
- **Problema:** la página fija da una posición falsa y dificulta retomar la revisión de cuentas.
- **Propuesta:** calcular el número desde `offset` y el tamaño de página; indicar también el rango mostrado.

### ADM-09 — Papelera para activar o desactivar
- **Lentes:** 1, 3 y 5. **Severidad:** media. **¿Decisión de producto?:** no.
- **Dónde:** `/admin/usuarios`, `frontend/src/modules/admin/presentation/AdminModulosGenerales/AdminUsuarios.tsx:25`, `:36`, `:133`.
- **Qué se ve:** icono de papelera con «Activar o desactivar usuario» y confirmación «¿Cambiar el estado de esta cuenta?».
- **Para qué existe:** alternar el estado; al desactivar se revocan sesiones.
- **Problema:** la papelera sugiere eliminación y la confirmación no identifica el nombre ni la acción concreta, especialmente para una cuenta inactiva.
- **Propuesta:** usar acciones «Activar» o «Desactivar» según estado, con iconos distintos y confirmación que identifique la cuenta y explique la revocación cuando corresponda.

### ADM-10 — Indicadores de incidencias con universos diferentes
- **Lentes:** 1 y 3. **Severidad:** media. **¿Decisión de producto?:** no.
- **Dónde:** `/admin/operacion`, `frontend/src/modules/admin/presentation/AdminOperacion.tsx:178` y `:317`.
- **Qué se ve:** «Recibidas (Administración)», «En atención» y «Resueltas» juntas.
- **Para qué existe:** resumir los estados de las incidencias cargadas.
- **Problema:** el primer contador restringe el área a Administración; los otros dos cuentan los estados de todos los elementos cargados. Su proximidad sugiere que son categorías del mismo universo.
- **Propuesta:** aplicar el mismo ámbito a las tres cifras o rotular explícitamente el ámbito de cada una y aclarar si responden a filtros.

### ADM-11 — Filtros y cifras no tienen relación evidente
- **Lentes:** 1 y 3. **Severidad:** media. **¿Decisión de producto?:** no.
- **Dónde:** `/admin/citas`, `frontend/src/modules/admin/presentation/AdminModulosGenerales/AdminCitas.tsx:57`, `:71`, `:104`.
- **Qué se ve:** tarjetas por estado y filtros de profesional, modalidad y fecha, seguidos de «Mostrando … de … citas».
- **Para qué existe:** resumir el conjunto cargado y acotar el listado.
- **Problema:** los contadores usan `citas`, no el listado filtrado; falta indicar que no cambian con los filtros ni el periodo que abarcan.
- **Propuesta:** rotularlos «Total de citas cargadas, sin aplicar filtros» y aclarar el periodo disponible; alternativamente hacer que respondan a los filtros si producto lo decide.

### ADM-12 — Citas y sesiones parecen dos listas equivalentes
- **Lentes:** 1 y 4. **Severidad:** media. **¿Decisión de producto?:** no.
- **Dónde:** `/admin/citas` y `/admin/sesiones`, `frontend/src/modules/admin/presentation/AdminModulosGenerales/AdminCitas.tsx:51`; `frontend/src/modules/admin/presentation/AdminModulosGenerales/AdminSesiones.tsx:30`.
- **Qué se ve:** «Calendario global de la plataforma» sobre una lista de citas y «Sesiones · ASHA Session» con otra lista y contadores.
- **Para qué existe:** la primera consulta reservas y permite abrir acciones de sesión; la segunda consulta sesiones clínicas registradas y sus detalles.
- **Problema:** no se explica la relación entre reserva y sesión, y «calendario» promete una vista temporal que aquí no se presenta como tal.
- **Propuesta:** describir Citas como «Reservas programadas y su estado» y Sesiones como «Atenciones registradas vinculadas a citas»; enlazar a la cita relacionada cuando esté disponible.

### ADM-13 — Estado vacío de pacientes sin orientación
- **Lentes:** 1 y 4. **Severidad:** media. **¿Decisión de producto?:** no.
- **Dónde:** `/admin/pacientes`, `frontend/src/modules/admin/presentation/AdminModulosGenerales/AdminPacientes.tsx:26` y `:58`.
- **Qué se ve:** tabla sin filas cuando no hay pacientes o una búsqueda no coincide.
- **Para qué existe:** encontrar pacientes y administrar su perfil.
- **Problema:** no se distingue un listado vacío de una búsqueda sin resultados ni se indica qué hacer.
- **Propuesta:** añadir «No hay pacientes registrados» con acceso a registro y «No hay resultados para esta búsqueda» con opción de limpiar.

### ADM-14 — Configuración mezcla ajustes con inventario técnico
- **Lentes:** 1 y 3. **Severidad:** media. **¿Decisión de producto?:** no.
- **Dónde:** `/admin/config`, `frontend/src/modules/admin/presentation/AdminConfig.tsx:69`, `:80`, `:111`, `:142`.
- **Qué se ve:** «Mi cuenta», «Interfaz», «API y datos» e «Integraciones y desarrollo», con tecnologías de desarrollo.
- **Para qué existe:** ofrecer ajustes de cuenta y describir herramientas de la plataforma.
- **Problema:** el inventario técnico ocupa la pantalla de configuración sin explicar qué puede configurar la administradora ni darle controles relacionados.
- **Propuesta:** priorizar los ajustes reales y mover el inventario a documentación o a una sección claramente informativa de sistema.

### ADM-15 — Catálogo de ejemplo junto a un flujo de publicación
- **Lentes:** 1 y 3. **Severidad:** media. **¿Decisión de producto?:** no.
- **Dónde:** `/admin/contenido`, `frontend/src/modules/admin/presentation/AdminContenido.tsx:78`, `:86`, `:248`–`:292`.
- **Qué se ve:** «Organiza cuentos, canciones y recursos educativos», «Catálogo de ejemplo, solo lectura» y pasos «Crear contenido», «Revisar recurso», «Publicar para las familias».
- **Para qué existe:** mostrar un catálogo local de demostración con vista previa, no una herramienta de publicación.
- **Problema:** aunque la insignia sí identifica el ejemplo, el encabezado y los pasos parecen un flujo operativo que no se puede realizar aquí.
- **Propuesta:** titular «Ejemplo de catálogo educativo», explicar que no administra publicaciones reales y presentar los pasos como propuesta futura o retirarlos de esta vista.

## Patrones repetidos

- **Navegación y alcance:** Cuentas/Usuarios, Pacientes y Citas/Sesiones necesitan descripciones de una frase que separen entidad, tarea y punto de entrada. `/admin` y `/admin/dashboard` montan el mismo `AdminDashboardPage` (`AppRouter.tsx:87`, `:94`): son dos rutas para la misma pantalla, no dos dashboards distintos. Incidencias es otra función, no una tercera agenda.
- **Listados y estados:** Cuentas y Pacientes usan tablas; Citas usa tarjetas y Sesiones una lista con panel de detalle. Unificar búsqueda, filtros, recuento, carga, error y vacío para cada tipo de listado; escoger tabla o tarjetas según el contenido y dispositivo, sin imponer la misma estructura a todo.
- **Métricas:** mostrar ámbito, periodo y relación con filtros junto a cada grupo; no representar error o carga como cero. En Auditoría ya se distingue «En el sistema» de «En los eventos cargados» y se aclara el límite de 100 (`AdminAuditoria.tsx:81`–`:84`, `:223`–`:225`); conservar esa distinción.
- **Acciones sensibles:** usar nombres específicos y confirmaciones con identidad y consecuencias. La eliminación permanente de Cuentas ya informa irreversibilidad y posibles bloqueos por historial (`AdminCuentasDetalleModal.tsx:330`); aplicar claridad equivalente al cambio de estado en Usuarios.
- **Fuentes y prototipos:** Contenido se marca como ejemplo. Los componentes `AdminAnaliticas`, `AdminModeracion` y `AdminReportes` incluyen datos fijos y acciones de demostración, pero no aparecen como rutas admin en `AppRouter.tsx`; no se cuentan como pantallas accesibles verificadas. Si se incorporan en el futuro, deben identificarse como demostración o conectarse a datos y acciones reales.
- **Alcance de reglas:** la confirmación de solicitud sí explica que aprobar crea la cuenta familiar y envía activación (`solicitudes/SolicitudDetalle.tsx:138`–`:150`). La auditoría no comprobó servicios reales, entrega de correo, permisos de soporte ni comportamiento de Meet; las observaciones de negocio se limitan a lo visible y al código inspeccionado.
