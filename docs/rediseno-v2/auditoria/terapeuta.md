# Auditoría UX · Terapeuta

Revisión estática del código del alcance solicitado y de las capturas de sesión móvil y analíticas de escritorio. Las capturas muestran estados concretos; no se ha probado una sesión real. Se contrastaron las reglas de AGENTS.md. Abreviaturas: `common/` es `frontend/src/shared/presentation/components/common/`; `terapeuta/` es `frontend/src/modules/terapeuta/presentation/`.

## Hallazgos

### TER-01 · Compartir un enlace que solo se guarda
- **Lentes:** 1, 2 y 3. **Dónde:** cita virtual, `common/VirtualMeeting.tsx:56`, `:78`, `:87`, `:101` y `:105`.
- **Qué se ve:** «Compartir enlace de Google Meet» incluso con reunión automática; «no está configurado en este entorno».
- **Para qué existe:** guardar o cambiar el enlace de la cita; la familia puede entrar cuando se inicia la sesión.
- **Problema:** «Compartir» sugiere un envío inmediato. Parece necesario actuar aunque ya haya enlace y se expone lenguaje técnico.
- **Propuesta:** «Agregar enlace de Google Meet» si falta, «Cambiar enlace» si existe; explicar que la familia podrá entrar al iniciar la sesión y sustituir el aviso técnico por una instrucción para agregar un enlace.
- **Severidad:** alta. **¿Decisión de producto?:** no, conservando la edición existente.

### TER-02 · Motivo de cancelación obligatorio que se descarta
- **Lentes:** 1 y 3. **Dónde:** agenda, `terapeuta/TerapeutaAgenda.tsx:69`, `:70` y `:411`–`:434`.
- **Qué se ve:** «Describe el motivo» y «La API guarda la cancelación, pero todavía no almacena este motivo».
- **Para qué existe:** cancelar la reserva; la petición solo envía identificador y estado.
- **Problema:** se exige escribir información que se pierde y se recurre a lenguaje de API.
- **Propuesta:** retirar el campo obligatorio mientras no se almacene; si se requiere registrar o comunicar el motivo, definir primero su persistencia y destinatarios.
- **Severidad:** alta. **¿Decisión de producto?:** sí, si se registra o comunica el motivo.

### TER-03 · Promesa de videollamada integrada y evaluación automática
- **Lentes:** 1 y 2. **Dónde:** espacio profesional en espera, `terapeuta/TerapeutaEspacioProfesionalPage.tsx:134`; captura `terapeuta-sesion-375.png`.
- **Qué se ve:** «aquí verás la videollamada, el evaluador de fonemas con apoyo de IA y la redacción del reporte en paralelo».
- **Para qué existe:** orientar al profesional antes de iniciar. Meet se abre aparte; el panel ofrece una transcripción tentativa revisable, no una valoración automática de pronunciación.
- **Problema:** sugiere videollamada integrada y un evaluador clínico automático.
- **Propuesta:** «Google Meet se abrirá en otra pestaña. En el panel podrás registrar el reporte y, con consentimiento, obtener una transcripción tentativa de una muestra para revisarla».
- **Severidad:** alta. **¿Decisión de producto?:** no.

### TER-04 · Reintentar conexión inicia una grabación
- **Lentes:** 1 y 2. **Dónde:** `common/MLServiceUnavailableBanner.tsx:58`–`:60` y `common/TherapistVoiceAIWidget.tsx:240`–`:257`, `:367`–`:370`.
- **Qué se ve:** «Reintentar conexión».
- **Para qué existe:** recuperarse de la indisponibilidad; el botón llama a `startRecording`, que comprueba condiciones y solicita el micrófono para iniciar captura.
- **Problema:** anuncia una comprobación, pero desencadena una nueva muestra.
- **Propuesta:** separar una comprobación de disponibilidad, o nombrar la acción «Volver a grabar una muestra» y explicar que activa el micrófono.
- **Severidad:** alta. **¿Decisión de producto?:** sí, si se crea una comprobación independiente.

### TER-05 · El fallo de consulta parece ausencia de modelo aprobado
- **Lentes:** 1 y 3. **Dónde:** plan, `common/TreatmentPredictiveCard.tsx:45`–`:63`.
- **Qué se ve:** «Pronóstico no disponible: aún no hay un modelo aprobado. Define las sesiones según tu criterio».
- **Para qué existe:** comunicar el estado esperado de pronóstico apagado y permitir planificación manual.
- **Problema:** también se muestra si falla la consulta, pues cualquier valor distinto de disponible entra en la misma rama; no se conoce la causa en ese caso.
- **Propuesta:** conservar el mensaje neutral para la respuesta `disponible: false`; ante fallo mostrar «No pudimos consultar la disponibilidad. Puedes definir las sesiones manualmente» y reintentar.
- **Severidad:** media. **¿Decisión de producto?:** no.

### TER-06 · Muestra familiar ofrecida sin distinguir modalidad
- **Lentes:** 1 y 2. **Dónde:** `common/ClinicalReportEditor.tsx:186`–`:200` y `common/TherapistVoiceAIWidget.tsx:407`–`:422`.
- **Qué se ve:** «Solicitar muestra en dispositivo familiar» junto a «Grabar en este dispositivo».
- **Para qué existe:** solicitar una muestra que el adulto inicia explícitamente en su dispositivo durante una sesión virtual.
- **Problema:** el widget no recibe ni comprueba la modalidad antes de mostrar la opción, también disponible desde el editor de una consulta presencial.
- **Propuesta:** para consultas virtuales explicar el paso que hace la familia; en presencial priorizar la captura local con el niño junto al terapeuta. Confirmar con producto si debe restringirse la opción.
- **Severidad:** media. **¿Decisión de producto?:** sí.

### TER-07 · Descarte comunicado como avance hacia el reporte
- **Lentes:** 1 y 3. **Dónde:** `common/PhoneticReviewCard.tsx:39`–`:60`, `:74`, `:116`–`:121`; `common/TherapistVoiceAIWidget.tsx:429`–`:443`.
- **Qué se ve:** después de «Descartar transcripción», «Revisión guardada; el reporte puede guardarse ahora».
- **Para qué existe:** guardar la decisión del profesional; solo la confirmación incorpora el resultado al borrador.
- **Problema:** el mismo mensaje para confirmar y descartar sugiere que el descarte agregó información al informe.
- **Propuesta:** distinguir «Muestra descartada; no se añadió al reporte» de «Revisión añadida al borrador. Guarda el reporte para conservarla».
- **Severidad:** media. **¿Decisión de producto?:** no.

### TER-08 · El panel espera hasta la hora pese a la ventana anticipada
- **Lentes:** 1 y 2. **Dónde:** `common/SessionActions.tsx:73`–`:78`, `:163`–`:178`; `common/SessionLaunchControls.tsx:12`–`:26`.
- **Qué se ve:** «La sesión se activará automáticamente a la hora de inicio» y «Esperando hora de inicio» deshabilitado.
- **Para qué existe:** iniciar automáticamente una sesión programada en este panel; el control general permite iniciar cinco minutos antes.
- **Problema:** según el punto de entrada, la espera difiere de la ventana permitida. Además, no explica que el inicio habilita el acceso familiar a Meet.
- **Propuesta:** unificar la explicación de la ventana y ofrecer inicio explícito cuando corresponda; si se mantiene el inicio automático, explicar cuándo ocurre y que habilita el acceso familiar.
- **Severidad:** alta. **¿Decisión de producto?:** sí, sobre el inicio automático.

### TER-09 · Carga o fallo de analíticas mostrados como cero
- **Lentes:** 1 y 4. **Dónde:** `terapeuta/TerapeutaAnaliticas.tsx:23`–`:35`, `:130`–`:137`, `:180`–`:216`.
- **Qué se ve:** tarjetas de sesiones, pacientes e inasistencias y gráfico anual junto al aviso de carga o error.
- **Para qué existe:** resumir actividad de las sesiones consultadas.
- **Problema:** en carga o error se calculan métricas desde una lista vacía y aparecen ceros aunque los datos aún no se conocen.
- **Propuesta:** mostrar marcadores durante la carga y un estado con reintento ante error; dibujar métricas solo tras respuesta exitosa.
- **Severidad:** alta. **¿Decisión de producto?:** no.

### TER-10 · Cifras del gráfico lejos de sus barras
- **Lentes:** 4 y 5. **Dónde:** `terapeuta/TerapeutaAnaliticas.tsx:189`–`:219`; captura `terapeuta-analiticas-1280.png`.
- **Qué se ve:** los valores 20 y 4 aparecen alineados arriba aunque sus barras tienen alturas distintas.
- **Para qué existe:** comparar sesiones atendidas por mes.
- **Problema:** las etiquetas no quedan junto al extremo de cada barra y dificultan asociar valor y magnitud.
- **Propuesta:** situar cada valor encima de su barra, conservar eje y acceso a las cifras, y comprobar el ancho móvil.
- **Severidad:** media. **¿Decisión de producto?:** no.

### TER-11 · Lenguaje técnico y falta de orientación ante consentimiento
- **Lentes:** 1 y 3. **Dónde:** `common/TherapistVoiceAIWidget.tsx:328`, `:357`–`:377`, `:402`–`:426`.
- **Qué se ve:** «paquetes PCM de 250 ms», error de «audio PCM a 16 kHz» y aviso de consentimiento bloqueado.
- **Para qué existe:** explicar la muestra breve local y sus requisitos.
- **Problema:** los parámetros técnicos no ayudan a realizar la tarea y el bloqueo no indica cómo continuar.
- **Propuesta:** «Graba una muestra de 2 a 3 segundos con el niño cerca de este dispositivo»; ante fallo orientar sobre permisos y conexión, y explicar que el tutor debe otorgar consentimiento en el portal familiar.
- **Severidad:** media. **¿Decisión de producto?:** no.

### TER-12 · Tiempo restante anticipado no coincide con el fin de la cita
- **Lentes:** 1 y 2. **Dónde:** `common/ActiveSessionOverview.tsx:17`–`:27`, `:49`–`:57`.
- **Qué se ve:** «Tiempo programado restante» y «El tiempo programado terminó; la sesión sigue abierta hasta que la cierres».
- **Para qué existe:** mostrar cuenta regresiva; si se empieza antes, suma la duración programada al inicio real.
- **Problema:** si se inicia cinco minutos antes, el aviso llega cinco minutos antes del fin reservado sin explicar esta diferencia.
- **Propuesta:** decidir si se cuenta hasta el fin de la reserva o desde el inicio real y rotularlo explícitamente; mostrar ambos si son necesarios.
- **Severidad:** media. **¿Decisión de producto?:** sí.

### TER-13 · Evolución vacía durante carga y sin paciente
- **Lentes:** 1 y 4. **Dónde:** `terapeuta/TerapeutaAnaliticas.tsx:55`–`:66`, `:239`–`:257`.
- **Qué se ve:** «Aún no hay evaluaciones fonológicas confirmadas para este paciente».
- **Para qué existe:** mostrar evolución a partir de evaluaciones confirmadas.
- **Problema:** también aparece durante la consulta o sin paciente disponible, antes de comprobar la ausencia y hasta sin paciente al que referirse.
- **Propuesta:** separar «Cargando evolución…», «Aún no hay pacientes atendidos para consultar» y el vacío real tras respuesta exitosa.
- **Severidad:** media. **¿Decisión de producto?:** no.

## Patrones repetidos

- **Acción y consecuencia:** «Compartir» guarda, «Reintentar conexión» graba y el motivo obligatorio se descarta. Nombrar acciones por su efecto y anticipar la activación del micrófono.
- **Carga, error y ausencia:** separar estos estados en analíticas y pronóstico; no mostrar ceros ni atribuir causas no verificadas y ofrecer reintento cuando proceda.
- **Recorrido de sesión:** explicar de forma coherente la ventana de inicio, el acceso familiar a Meet, la pestaña separada, el consentimiento, la elección del dispositivo, la revisión y el guardado. Recordar que los indicadores derivados del texto no tienen validación clínica ni diagnostican.
- **Lenguaje de implementación:** sustituir API, entorno y formatos de audio por instrucciones para el profesional.
- **Estado clínico:** distinguir confirmaciones, borradores y descartes; evitar que porcentajes se interpreten como diagnóstico o medición acústica.
