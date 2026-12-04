# Resumen de auditoría de producto

## 1. En una frase

La plataforma necesita corregir información y acciones que pueden inducir a error, estados que no reflejan lo sucedido y recorridos inconsistentes, además de mejorar su apariencia y lenguaje.

## 2. Lo que hay que arreglar sí o sí

- Si falla la consulta del permiso de voz, mostrar que no se pudo consultar, sin decir que la familia no autorizó; permitir reintentar. **FAM-02**
- Mostrar correctamente si la primera cita está pendiente, programada o ya atendida, independientemente del permiso de voz. **FAM-03**
- Si la sesión empezó sin enlace, seguir consultándolo y explicar a la familia dónde aparecerá y cómo contactar al terapeuta. **FAM-05**
- Informar antes de jugar que algunas actividades usan micrófono y envían audio para transcripción, con sus condiciones y alternativas. **JUE-01**
- Explicar que guardar un enlace de Meet no lo envía inmediatamente, y que la familia accede al iniciar la sesión. **TER-01, TRV-02**
- Explicar que Meet se abre aparte y que la transcripción es tentativa y requiere revisión profesional. **TER-03**
- No mostrar cero citas o actividad cuando la información aún carga o falló; tampoco presentar un fallo como historial de soporte vacío. **TER-09, ADM-02, ADM-03**
- Aclarar que el pronóstico permanece desactivado hasta la aprobación humana de un modelo; distinguirlo de la salud del servicio. **ADM-01**
- Corregir la portada: la familia solicita acceso y administración decide la creación de la cuenta; no hay registro inmediato. **TRV-01**

## 3. Decisiones que necesito de ti

Las recomendaciones respetan las reglas actuales de consentimiento, acceso y revisión clínica. Los cambios de alcance clínico deben acordarse también con el equipo clínico.

1. **D1 — Primeros pasos:** ¿permitimos agendar sin autorizar voz, o mantenemos el bloqueo de la guía? **Recomiendo** permitir agendar y tratar el permiso como decisión opcional independiente. **FAM-01**
2. **D2 — Reportes familiares:** ¿mostramos los reportes del hijo seleccionado o los de toda la familia? **Recomiendo** seguir al hijo seleccionado y nombrarlo claramente. **FAM-04**
3. **D3 — Primera consulta:** ¿la describimos como encuentro para conocer necesidades y definir próximos pasos, o garantizamos una evaluación integral y un plan? **Recomiendo** la primera opción, sujeta a confirmación clínica. **FAM-06**
4. **D4 — Reserva de prueba:** ¿la opción de reserva inmediata de prueba será solo para usuarios de prueba autorizados o para todas las familias cuando se active el modo? **Recomiendo** limitarla a usuarios autorizados. **FAM-10**
5. **D5 — Camino de palabras:** ¿permitimos avanzar tocando o con confirmación del adulto sin grabar, o exigimos reconocimiento exacto? **Recomiendo** la alternativa sin grabación y permitir continuar tras un fallo de transcripción. **JUE-02**
6. **D6 — Similitud en juegos:** ¿retiramos el porcentaje de similitud textual de la vista familiar o lo mantenemos? **Recomiendo** retirarlo y usar una respuesta lúdica neutral, conforme a las reglas actuales. **JUE-03**
7. **D7 — Progreso y recompensas:** ¿usamos «participación» y «avance guardado» según lo que realmente se registra, o conservamos términos como XP y medallas con explicación? **Recomiendo** los dos términos claros y explicar cada recompensa solo donde exista. **JUE-07**
8. **D8 — Rutas de juegos antiguas y laberinto:** ¿redirigimos cada ruta a una actividad disponible, la dejamos como próxima con regreso, o habilitamos el destino cuando esté listo? **Recomiendo** decidir por destino y, mientras tanto, ofrecer regreso a los mundos sin anunciarlo como disponible. **JUE-10, TRV-11**
9. **D9 — Cancelación:** ¿se guarda el motivo y se comunica a la familia, se guarda sin comunicarlo, o se quita el campo? **Recomiendo** quitarlo mientras no exista un acuerdo sobre conservación y destinatarios. **TER-02**
10. **D10 — Reintento de voz:** ¿el botón vuelve a grabar con aviso explícito o añadimos una comprobación de disponibilidad separada? **Recomiendo** renombrar la grabación y explicar que activa el micrófono; añadir la comprobación solo si se necesita. **TER-04**
11. **D11 — Muestra familiar:** ¿la solicitud desde el dispositivo familiar se ofrece solo en sesiones virtuales o también en presenciales? **Recomiendo** limitarla a virtuales y priorizar la captura local en presenciales. **TER-06**
12. **D12 — Inicio de sesión:** ¿mantenemos el inicio automático a la hora o dejamos que el terapeuta inicie explícitamente desde cinco minutos antes? **Recomiendo** el inicio explícito dentro de la ventana permitida, explicando que habilita el acceso familiar. **TER-08**
13. **D13 — Tiempo restante:** ¿contamos hasta el fin reservado o desde el inicio real durante la duración prevista? **Recomiendo** mostrar el tiempo hasta el fin reservado y etiquetarlo. **TER-12**
14. **D14 — Gestión administrativa:** ¿centralizamos la gestión en Cuentas o mantenemos también Usuarios como entrada separada? **Recomiendo** una entrada principal en Cuentas y redirección compatible, conservando las funciones necesarias. **ADM-04**
15. **D15 — Borrador de Ashi:** ¿quitamos la aprobación simulada o la cambiamos a «Marcar ejemplo como revisado»? **Recomiendo** la segunda con aviso permanente de que no se guarda en el expediente. **TRV-03**
16. **D16 — Conversación de Ashi:** ¿limitamos las sugerencias a preguntas con respuesta disponible o mantenemos la entrada libre con un aviso de sus límites? **Recomiendo** opciones comprobadas y una respuesta clara para preguntas fuera del alcance. **TRV-04**
17. **D17 — WhatsApp y ayuda:** ¿el botón para usuarios con sesión se oculta, se dirige a un canal de ayuda confirmado o se mantiene como solicitud de acceso? **Recomiendo** ocultarlo para usuarios autenticados hasta confirmar un canal real de ayuda y recuperación. **TRV-05**
18. **D18 — Notificaciones:** ¿administración y soporte necesitan notificaciones además de familia y terapeuta, o conservamos los roles actuales? **Recomiendo** conservar los roles actuales hasta definir qué avisos necesita cada uno. **TRV-07**

## 4. Patrones repetidos en toda la plataforma

1. **Carga, error y vacío se confunden.** Familia, analíticas, pronóstico, administración y soporte: **FAM-02, FAM-09, TER-05, TER-09, TER-13, ADM-02, ADM-03, ADM-13, TRV-09**. Regla: un componente común de estado con variantes de carga, error con reintento, vacío real y sin resultados por filtros; nunca convertir error en cero.
2. **La acción promete algo distinto de lo que ocurre.** Meet, voz, cancelación y demostraciones: **TER-01, TER-02, TER-04, TRV-03, TRV-04, ADM-15**. Regla: nombrar el efecto real antes de actuar y distinguir guardar, enviar, simular y grabar.
3. **Expectativas mayores que la capacidad o la regla real.** Primera consulta, registro, Meet, pronóstico y asistente: **FAM-06, TER-03, ADM-01, TRV-01, TRV-02, TRV-06**. Regla: explicar alcance y límites antes de crear expectativas, sin prometer resultados clínicos ni automatismos no garantizados.
4. **Permiso y audio explicados de formas diferentes.** Bienvenida, juegos y sesión: **FAM-01, FAM-02, JUE-01, JUE-02, JUE-06, JUE-11, TER-11**. Regla: separar escuchar de grabar, explicar finalidad y consentimiento al adulto antes de usar el micrófono y distinguir permiso desconocido, concedido y revocado.
5. **La sesión y Meet tienen instrucciones fragmentadas.** Familia, terapeuta y portada: **FAM-05, TER-01, TER-03, TER-08, TER-12, TRV-02**. Regla: un mismo relato para inicio, acceso familiar, pestaña de Meet y cierre, respetando la ventana y las decisiones D12–D13.
6. **Cifras y alcances poco claros.** Reportes familiares, progreso, analíticas e indicadores administrativos: **FAM-04, JUE-07, JUE-08, TER-09, TER-10, ADM-10, ADM-11**. Regla: indicar persona o conjunto, periodo, filtros y qué se ha completado; separar participación de avance guardado.
7. **Lenguaje técnico y nombres cambiantes.** Estados, reserva, audio, navegación e incidencias: **FAM-07, FAM-10, JUE-05, JUE-06, TER-01, TER-11, ADM-12, ADM-14, TRV-08**. Regla: aplicar el glosario siguiente y traducir códigos a palabras comprensibles sin cambiar permisos.
8. **Navegación y estructura varían entre roles y listados.** **FAM-08, ADM-04, ADM-05, ADM-06, ADM-07, ADM-12, ADM-13, TRV-07, TRV-08**. Regla: cabecera y navegación coherentes por función, buscador y estados comunes, con variaciones por rol y dispositivo; mantener el selector familiar.
9. **Iconos, emojis e ilustraciones mezclan estilos.** **JUE-12, ADM-06, TRV-10**. Regla: mismo icono para el mismo destino, iconos coherentes para acciones y una familia de ilustraciones adaptada a los mundos.
10. **Juegos cambian el recorrido de inicio y cierre.** **JUE-04, JUE-05, JUE-06, JUE-08, JUE-09, JUE-13**. Regla: cabecera, regreso, tutorial opcional, controles de audio, avance por actividades completadas y celebración con siguiente paso consistentes; añadir apoyos visuales y sonoros.
11. **Destinos futuros y rutas anteriores no orientan.** **JUE-10, TRV-11**. Regla: identificar lo no disponible antes de entrar y ofrecer regreso; resolver cada destino según D8.
12. **Acciones y estados sensibles carecen de contexto suficiente.** **TER-07, ADM-09, TRV-03**. Regla: confirmar identidad y consecuencia, y diferenciar borrador, confirmación, descarte y activación sin sugerir acciones inexistentes.

## 5. Glosario propuesto

| Variantes actuales | Término único propuesto |
|---|---|
| Agendar, reservar, programar cita | Agendar cita |
| Compartir enlace cuando solo se guarda | Agregar enlace / Cambiar enlace |
| Crea tu cuenta / regístrate | Solicitar acceso |
| Sin autorización tras un error | No pudimos consultar el permiso |
| FINALIZADA / EN_CURSO | Finalizada / En curso |
| Volver al mapa / volver a Mi Mundo, para el mismo destino | Volver a los mundos; usar «mapa del taller», «juegos» o «niveles» para esos destinos concretos |
| Silenciar / sonido activado / escuchar | Sonido activado o desactivado / Escuchar instrucción |
| XP, jugado, progreso | Participación registrada / Avance guardado, según corresponda |
| Incidencias / ayuda / soporte | Reportar un problema / Mis incidencias / Incidencias técnicas / Centro de ayuda, según destino |
| Reintentar conexión cuando inicia captura | Volver a grabar una muestra |
| Cita / sesión como si fueran equivalentes | Cita: reserva programada / Sesión: atención registrada |

## 6. Plan de arreglo por fases

Cada bloque es una asignación exclusiva de archivos, no solo de rol. Un responsable integra primero los componentes compartidos y publica la lista exacta de archivos; los demás trabajan en sus módulos sin editar esos archivos. Si una tarea necesita un archivo ajeno, se entrega como solicitud al responsable; no se editan en paralelo. Verificar el estado actual antes de empezar porque hay trabajo simultáneo.

**Fase 1 — Correcciones sin decisiones.** En paralelo, con estos límites:

- **Familia:** `modules/padre/presentation/dashboard/FamilyOnboarding.tsx`, `reports/` y `PadreAyuda.tsx`: estado de primera cita, explicación de reportes y navegación familiar. Coordinar el mismo archivo de primeros pasos con D1 en fase posterior.
- **Juegos:** `modules/padre/presentation/Sessions/` (incluidos sus estilos): explicación real del micrófono, inicio, audio, celebración y avances. Reservar los archivos comunes de ruta al responsable transversal.
- **Terapeuta:** `modules/terapeuta/presentation/`: analíticas, estados y textos de sesión. Los cambios en componentes compartidos se solicitan al responsable de compartidos.
- **Administración:** `modules/admin/presentation/`: pronóstico, cifras, historial de soporte, listados y etiquetas. Mantener las funciones existentes.
- **Transversal y compartidos:** `shared/presentation/components/common/`, `core/layouts/`, `modules/public/presentation/` y `modules/soporte/presentation/`: consentimiento, Meet, estados comunes, acceso público y soporte. Este responsable coordina cualquier archivo compartido que afecte a otros bloques.

**Fase 2 — Decisiones de familia y juegos.** Familia aplica D1–D4 en sus archivos y solicita al responsable de compartidos los cambios de reserva o consentimiento. Juegos aplica D5–D8 en `Sessions/`; el responsable transversal implementa cualquier cambio de `PageFrame.tsx`, router o capacidades requerido por D8.

**Fase 3 — Decisiones de atención y administración.** Terapeuta aplica D9 en su agenda; el responsable de compartidos aplica D10–D13 en los componentes comunes de voz y sesión, coordinando cualquier contrato con backend antes de modificarlo. Administración aplica D14 en sus archivos y solicita al responsable transversal cualquier cambio de router.

**Fase 4 — Decisiones transversales e integración.** El responsable transversal aplica D15–D18 en asistente, acceso y layouts; coordina con los responsables de cada rol. Después, revisar los recorridos completos por rol y dispositivo, contrastar reglas de negocio y ejecutar las comprobaciones aplicables en un entorno seguro. Las decisiones que impliquen guardar o comunicar datos requieren acordar y verificar el contrato del servidor antes de implementarlas.

## 7. Tabla completa de hallazgos

La tabla conserva la severidad y el alcance de los informes originales; no implica que se haya probado cada flujo en ejecución.

| ID | Rol | Severidad | Hallazgo |
|---|---|---|---|
| FAM-01 | Familia | alta | El permiso de voz parece obligatorio para reservar |
| FAM-02 | Familia | alta | Un error de consulta se presenta como falta de autorización |
| FAM-03 | Familia | alta | Los primeros pasos pueden pedir reservar una cita ya existente |
| FAM-04 | Familia | media | Reportes mezclados con un vacío referido a un solo hijo |
| FAM-05 | Familia | alta | El enlace de la reunión no explica qué hacer si falta |
| FAM-06 | Familia | media | La primera consulta promete una evaluación integral y un plan |
| FAM-07 | Familia | baja | El historial expone estados internos |
| FAM-08 | Familia | media | Navegación móvil corta la tercera opción sin indicar desplazamiento |
| FAM-09 | Familia | media | El vacío de reportes no dice cuál es el siguiente paso |
| FAM-10 | Familia | media | Términos de desarrollo en una opción familiar de prueba |
| JUE-01 | Juegos | alta | La información a la familia niega el uso real del micrófono |
| JUE-02 | Juegos | alta | Un camino depende de una transcripción exacta y no ofrece salida equivalente |
| JUE-03 | Juegos | alta | Se muestra a la familia un porcentaje de similitud textual |
| JUE-04 | Juegos | media | El inicio y el tutorial no siguen un recorrido previsible |
| JUE-05 | Juegos | media | Las salidas usan nombres diferentes para destinos parecidos |
| JUE-06 | Juegos | media | Los controles de audio cambian de significado y disponibilidad |
| JUE-07 | Juegos | media | El progreso y el guardado se explican con excepciones difíciles de seguir |
| JUE-08 | Juegos | media | El porcentaje de avance creativo parece completo antes de terminar |
| JUE-09 | Juegos | media | Respuestas de texto sin apoyo visual en creativo |
| JUE-10 | Juegos | media | Las rutas antiguas prometen destinos que ya no se muestran |
| JUE-11 | Juegos | media | La familia no recibe la misma explicación previa del micrófono en todos los juegos |
| JUE-12 | Juegos | baja | La ilustración cambia de lenguaje entre mundos |
| JUE-13 | Juegos | media | La celebración no comunica igual el siguiente paso |
| TER-01 | Terapeuta | alta | Compartir un enlace que solo se guarda |
| TER-02 | Terapeuta | alta | Motivo de cancelación obligatorio que se descarta |
| TER-03 | Terapeuta | alta | Promesa de videollamada integrada y evaluación automática |
| TER-04 | Terapeuta | alta | Reintentar conexión inicia una grabación |
| TER-05 | Terapeuta | media | El fallo de consulta parece ausencia de modelo aprobado |
| TER-06 | Terapeuta | media | Muestra familiar ofrecida sin distinguir modalidad |
| TER-07 | Terapeuta | media | Descarte comunicado como avance hacia el reporte |
| TER-08 | Terapeuta | alta | El panel espera hasta la hora pese a la ventana anticipada |
| TER-09 | Terapeuta | alta | Carga o fallo de analíticas mostrados como cero |
| TER-10 | Terapeuta | media | Cifras del gráfico lejos de sus barras |
| TER-11 | Terapeuta | media | Lenguaje técnico y falta de orientación ante consentimiento |
| TER-12 | Terapeuta | media | Tiempo restante anticipado no coincide con el fin de la cita |
| TER-13 | Terapeuta | media | Evolución vacía durante carga y sin paciente |
| ADM-01 | Administracion | alta | Pronóstico presentado como disponible |
| ADM-02 | Administracion | alta | Cero citas durante carga o error |
| ADM-03 | Administracion | alta | Historial de soporte vacío ante un fallo |
| ADM-04 | Administracion | media | Cuentas y Usuarios solapan gestión |
| ADM-05 | Administracion | media | Pacientes y cuentas familiares: relación poco explícita |
| ADM-06 | Administracion | media | Iconos idénticos para destinos distintos |
| ADM-07 | Administracion | media | El alcance de soporte no aparece en el menú |
| ADM-08 | Administracion | media | Paginación de Usuarios siempre indica 1 |
| ADM-09 | Administracion | media | Papelera para activar o desactivar |
| ADM-10 | Administracion | media | Indicadores de incidencias con universos diferentes |
| ADM-11 | Administracion | media | Filtros y cifras no tienen relación evidente |
| ADM-12 | Administracion | media | Citas y sesiones parecen dos listas equivalentes |
| ADM-13 | Administracion | media | Estado vacío de pacientes sin orientación |
| ADM-14 | Administracion | media | Configuración mezcla ajustes con inventario técnico |
| ADM-15 | Administracion | media | Catálogo de ejemplo junto a un flujo de publicación |
| TRV-01 | Transversal | alta | Registro público sugerido |
| TRV-02 | Transversal | alta | Meet se presenta como siempre automático |
| TRV-03 | Transversal | alta | Aprobar y guardar un borrador de demostración |
| TRV-04 | Transversal | media | Ashi aparenta seguir procesando sin resolver |
| TRV-05 | Transversal | media | WhatsApp de solicitud de acceso se ofrece como ayuda general |
| TRV-06 | Transversal | media | Ashi se anuncia como IA sin explicar su alcance en la portada |
| TRV-07 | Transversal | media | Cabeceras y notificaciones varían por rol |
| TRV-08 | Transversal | media | Incidencias, ayuda y soporte compiten como nombres |
| TRV-09 | Transversal | baja | Pantalla vacía de soporte presupone filtros activos |
| TRV-10 | Transversal | baja | Iconos diferentes para mensajes y mezcla de estilos |
| TRV-11 | Transversal | media | Próximamente interrumpe un acceso desde el juego |
