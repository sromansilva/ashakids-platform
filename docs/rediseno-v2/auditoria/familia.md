# Auditoría de producto y UX: familia

Revisión estática del alcance solicitado y de la captura `padre-welcome-375.png`. Las demás capturas y los estados interactivos no se verificaron visualmente. Los hallazgos describen lo que permite mostrar el código, no una prueba de la API o de datos reales. No se ejecutaron pruebas ni compilaciones: la tarea es de solo lectura y podrían generar archivos o modificar datos.

## Hallazgos

### FAM-01 — El permiso de voz parece obligatorio para reservar
- **Lente:** 2. **Dónde:** bienvenida, `frontend/src/modules/padre/presentation/dashboard/FamilyOnboarding.tsx:40`, `:117`, `:124`; reserva, `frontend/src/shared/presentation/components/common/BookingDialog.tsx:280`.
- **Qué se ve:** «Primero autoriza la voz de …» y el paso «Reservar cita» bloqueado; en la reserva, «Es opcional y no afecta la reserva».
- **Para qué existe:** los primeros pasos guían el alta y el diálogo permite reservar y decidir sobre la voz.
- **Problema:** se exige visualmente autorizar una prueba opcional para avanzar, aunque se puede reservar por otros accesos. Puede presionar una decisión de privacidad y hacer creer que no hay atención sin ella.
- **Propuesta:** permitir reservar tras registrar al niño, presentar la autorización como decisión opcional independiente y reconocer también una decisión negativa como paso atendido.
- **Severidad:** alta. **¿Decisión de producto?:** sí, cambia la disponibilidad de la acción en esta guía.

### FAM-02 — Un error de consulta se presenta como falta de autorización
- **Lente:** 2. **Dónde:** `frontend/src/shared/presentation/components/common/FamilyConsentManager.tsx:30`, `:90`, `:121`; bienvenida, `frontend/src/modules/padre/presentation/dashboard/FamilyOnboarding.tsx:40`.
- **Qué se ve:** «Sin Autorización» y «Autorizar uso de IA fonológica» cuando falla la consulta; en bienvenida se vuelve a pedir autorizar.
- **Para qué existe:** mostrar y modificar el consentimiento por niño.
- **Problema:** el error se convierte en `false`, indistinguible de una negativa real. Una familia que ya autorizó puede creer que su decisión no está registrada y no recibe una opción para reintentar la lectura.
- **Propuesta:** mostrar «No pudimos consultar el permiso» con reintento, conservar un estado desconocido y no ofrecer cambios hasta recuperar el estado real.
- **Severidad:** alta. **¿Decisión de producto?:** no.

### FAM-03 — Los primeros pasos pueden pedir reservar una cita ya existente
- **Lente:** 1. **Dónde:** `frontend/src/modules/padre/presentation/dashboard/FamilyOnboarding.tsx:44`, `:62`, `:94`, `:307`.
- **Qué se ve:** «Reserva la sesión introductoria» o «Te esperamos en la sesión introductoria».
- **Para qué existe:** resumir el avance inicial del niño seleccionado.
- **Problema:** solo consulta las citas cuando hay consentimiento de voz; si se rechaza o revoca, ignora una cita introductoria existente y muestra el paso bloqueado. Además, considera cualquier reserva introductoria no cancelada, incluso una ya atendida, y puede seguir diciendo «Te esperamos» después de la sesión.
- **Propuesta:** consultar la situación introductoria independientemente del consentimiento y distinguir pendiente, programada y atendida; mostrar el siguiente paso correspondiente.
- **Severidad:** alta. **¿Decisión de producto?:** no.

### FAM-04 — Reportes mezclados con un vacío referido a un solo hijo
- **Lente:** 1. **Dónde:** `frontend/src/modules/padre/presentation/reports/usePadreReportes.ts:8`; `frontend/src/modules/padre/presentation/reports/PadreReportesundefined.tsx:27`, `:39`.
- **Qué se ve:** «Sesiones totales» y «No hay sesiones registradas actualmente para este hijo».
- **Para qué existe:** consultar el historial familiar y sus reportes.
- **Problema:** la consulta no incluye ni filtra al hijo seleccionado: enumera las sesiones devueltas para la familia y rotula cada una con su nombre. El contador es del conjunto, pero el vacío afirma corresponder a un hijo; el selector superior puede generar otra expectativa.
- **Propuesta:** decidir si esta pantalla es familiar o por hijo. Si es familiar, decirlo en título, contador y vacío; si sigue al selector, filtrar por identificador y mostrar el nombre del niño.
- **Severidad:** media. **¿Decisión de producto?:** sí.

### FAM-05 — El enlace de la reunión no explica qué hacer si falta
- **Lente:** 1. **Dónde:** `frontend/src/shared/presentation/components/common/VirtualMeeting.tsx:25`, `:50`; `frontend/src/modules/padre/presentation/PadreAyuda.tsx:11`.
- **Qué se ve:** «La reunión ya comenzó, pero todavía no tiene un enlace. Tu terapeuta te lo compartirá en breve»; ayuda dice que Agenda contiene «enlaces de acceso».
- **Para qué existe:** permitir entrar una vez iniciada la sesión y orientar si aún no está disponible el enlace.
- **Problema:** la espera se actualiza automáticamente solo mientras no está en curso; al iniciarse sin enlace, el componente deja de consultar por ese mecanismo. El mensaje tampoco dice dónde aparecerá ni qué hacer. La ayuda no explica que el enlace se habilita al iniciarse la sesión.
- **Propuesta:** actualizar también mientras esté en curso sin enlace y decir «Cuando el terapeuta lo agregue aparecerá aquí; si demora, escríbele por Mensajes». Explicar la condición de inicio en ayuda.
- **Severidad:** alta. **¿Decisión de producto?:** no.

### FAM-06 — La primera consulta promete una evaluación integral y un plan
- **Lente:** 1. **Dónde:** `frontend/src/shared/presentation/components/common/FirstIntroductorySessionModal.tsx:126`, `:133`; `frontend/src/shared/presentation/components/common/BookingDialog.tsx:181`.
- **Qué se ve:** «Evaluación integral de habla, lenguaje y motricidad» y el especialista «creará su plan de trabajo».
- **Para qué existe:** orientar a quien acaba de registrar un hijo y ofrecer la reserva inicial.
- **Problema:** formula como resultados asegurados un alcance clínico completo y la creación del plan, sin explicar que el profesional valora necesidades y que el plan puede quedar pendiente; el propio flujo de reserva contempla esa espera.
- **Propuesta:** «El especialista conocerá sus necesidades y definirá los siguientes pasos. Si corresponde, preparará un plan de trabajo»; evitar prometer una evaluación integral fija.
- **Severidad:** media. **¿Decisión de producto?:** sí, el alcance real de la consulta debe confirmarlo producto y el equipo clínico.

### FAM-07 — El historial expone estados internos
- **Lente:** 3. **Dónde:** `frontend/src/modules/padre/presentation/reports/PadreReportesundefined.tsx:79`; `frontend/src/modules/padre/presentation/reports/usePadreReportes.ts:15`.
- **Qué se ve:** se imprime directamente `s.state`, por ejemplo `FINALIZADA`.
- **Para qué existe:** señalar el estado de cada sesión del historial.
- **Problema:** los códigos internos en mayúsculas y sus posibles guiones bajos son menos claros que palabras habituales y se presentan de forma distinta al resto de etiquetas.
- **Propuesta:** traducir cada estado conocido a una etiqueta legible, como «Finalizada» o «En curso», y definir una alternativa comprensible para estados desconocidos.
- **Severidad:** baja. **¿Decisión de producto?:** no.

### FAM-08 — Navegación móvil corta la tercera opción sin indicar desplazamiento
- **Lente:** 4. **Dónde:** `frontend/src/modules/padre/presentation/dashboard/FamilyTopNav.tsx:203`; `frontend/src/modules/padre/presentation/dashboard/family-top-nav.css:50`, `:54`; captura `padre-welcome-375.png`.
- **Qué se ve:** en 375 px aparece «Para mi famil…» recortado al borde; la barra se desplaza horizontalmente y oculta su indicador de desplazamiento.
- **Para qué existe:** acceder a las tres áreas principales familiares.
- **Problema:** el nombre y el acceso completo quedan parcialmente fuera de la pantalla sin una señal clara de que se puede deslizar. Esto dificulta descubrir el área familiar.
- **Propuesta:** ajustar las tres opciones al ancho disponible o hacer explícito el desplazamiento con un indicador visible, conservando áreas táctiles suficientes; verificar en móvil.
- **Severidad:** media. **¿Decisión de producto?:** no.

### FAM-09 — El vacío de reportes no dice cuál es el siguiente paso
- **Lente:** 1. **Dónde:** `frontend/src/modules/padre/presentation/reports/PadreReportesundefined.tsx:15`, `:37`; `frontend/src/modules/padre/presentation/journey/camino/JourneyBookCard.tsx:203`.
- **Qué se ve:** «No hay sesiones registradas actualmente para este hijo» y, en la lista, «Sin reporte guardado».
- **Para qué existe:** indicar que aún no hay sesiones o que un reporte no está disponible.
- **Problema:** la pantalla no aclara cuándo aparecerá un informe ni ofrece una acción si todavía no hay sesión; en Mi Camino sí se explica que debe estar firmado y autorizado para compartir.
- **Propuesta:** explicar que aparecerá cuando el profesional lo firme y autorice, y ofrecer «Ir a agenda» cuando corresponda; usar la misma explicación en ambos lugares.
- **Severidad:** media. **¿Decisión de producto?:** no.

### FAM-10 — Términos de desarrollo en una opción familiar de prueba
- **Lente:** 3. **Dónde:** `frontend/src/shared/presentation/components/common/BookingDialog.tsx:225`, `:253`.
- **Qué se ve:** «Modo prueba / Debug» y «evaluar IA de inmediato».
- **Para qué existe:** opción de reserva inmediata condicionada al modo de pruebas disponible en esa configuración.
- **Problema:** si el modo está habilitado para una familia, «Debug» y la promesa de evaluar IA no explican una acción familiar ni sus condiciones de consentimiento y revisión. No se afirma que aparezca en producción.
- **Propuesta:** limitar esta opción a usuarios de prueba autorizados y nombrarla «Reservar ahora (prueba)», con explicación clara de que la evaluación de voz requiere consentimiento y revisión profesional.
- **Severidad:** media. **¿Decisión de producto?:** sí, definir quién puede verla.

## Rutas y alcance comprobados

- `/padre/camino`, `/padre/mi-camino`, `/padre/hijos`, `/padre/pacientes` y `/padre/progreso` redirigen a `/padre?section=journey`; no son cinco pantallas independientes. `/padre/dashboard` redirige a `/padre/welcome`; `/padre/perfil` y `/padre/config` montan la misma configuración. `/padre/recorrido` y `/padre/seguimiento` montan `MiCaminoAsha`, también usado por la sección de recorrido. Evidencia: `frontend/src/core/router/AppRouter.tsx:12`, `:46`, `:101`, `frontend/src/modules/padre/presentation/journey/PadreRecorrido.tsx:4`, `PadreSeguimiento.tsx:4`.
- Los accesos familiares fuera de juegos de `FamilySidebar.tsx:27` apuntan a rutas disponibles; `isUpcomingModule` solo sustituye determinadas rutas de Mundo ASHA (`frontend/src/core/router/routeCapabilities.ts:20`). La valoración de una sesión sí puede mostrar «Próximamente» cuando la consulta indica que está pendiente (`SessionReview.tsx:13`); no es una pantalla enlazada desde el menú.
- Los archivos de datos ficticios de AshaPay y compras no tienen referencias de importación encontradas en `frontend/src`; no se afirma que sus montos o transacciones se muestren en el portal. No se encontró una pantalla de pagos enlazada desde ese menú.
- La captura revisada es una instantánea y puede no reflejar el estado actual o todos los tamaños; el resto de observaciones visuales y de interacción se infieren del código.

## Patrones repetidos

- **Permisos y primeros pasos:** usar una misma explicación de voz opcional en bienvenida, reserva, privacidad y sesión; distinguir consulta fallida, decisión pendiente, concedida y revocada.
- **Estado y siguiente acción:** distinguir carga, error y vacío real; explicar qué ocurre después y ofrecer una acción pertinente en reportes y citas.
- **Lenguaje y expectativas:** sustituir códigos y términos internos por palabras familiares; explicar cuándo se habilita Meet y evitar prometer resultados clínicos o plazos no garantizados.
- **Niño seleccionado frente a familia:** nombrar explícitamente el alcance de cada contador e historial y mantenerlo coherente con el selector superior.
