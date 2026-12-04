# Auditoría de producto y UX — Mundo ASHA y juegos

Revisión estática de la rama `feat/rediseno-v2` y del estado local existente. Se revisaron las rutas, mapa, jugador, mundos y componentes de juegos indicados. Se contrastaron las capturas de «Uno, dos… ¡a escuchar!» en móvil y del laberinto en escritorio; son una referencia de un momento anterior, no una prueba del estado actual. No se ejecutaron partidas, pruebas automatizadas ni se verificó el backend en vivo. Las conclusiones sobre consentimiento describen lo que hace el frontend, no una validación integral del servidor.

## Hallazgos

### JUE-01 — La información a la familia niega el uso real del micrófono
- **Lente:** 1 y 2. **Severidad:** alta. **¿Decisión de producto?:** no.
- **Dónde:** Fluidez, información familiar: `frontend/src/modules/padre/presentation/Sessions/FluencyGames/FluencyWorld.tsx:134`; juegos activos en `FluencyWorld.tsx:107`, `:109`, `:115` y `:117`; `FluencyGames/BeatGameScreen.tsx:21`, `RoundGameScreen.tsx:23` y `WordpathGameScreen.tsx:34`.
- **Qué se ve:** «no usan el micrófono».
- **Para qué existe:** explicar al adulto cómo se juega y qué ocurre con la participación. Esos juegos usan el grabador compartido; este consulta el consentimiento antes de solicitar el dispositivo y envía audio a transcripción (`WordGames/useWordRecorder.ts:91`, `:102`, `:106`, `:160`).
- **Problema:** el adulto recibe una afirmación falsa antes de encontrar controles de grabación; no puede anticipar el tratamiento de la voz. La comprobación previa del consentimiento en el frontend no corrige esa explicación.
- **Propuesta:** indicar antes de entrar qué juegos ofrecen o requieren micrófono, que comprueban el consentimiento vigente, que el audio se envía para transcripción y cuál es la alternativa disponible. Revisar también el texto junto a cada activación.

### JUE-02 — Un camino depende de una transcripción exacta y no ofrece salida equivalente
- **Lente:** 1 y 2. **Severidad:** alta. **¿Decisión de producto?:** sí.
- **Dónde:** `frontend/src/modules/padre/presentation/Sessions/FluencyGames/WordpathGameScreen.tsx:35`, `:40`, `:46`, `:95` y `:104`.
- **Qué se ve:** «Toca la piedra y di la palabra a tu ritmo» y, ante error, «Pide ayuda a un adulto y vuelve a tocar la piedra».
- **Para qué existe:** recorrer una oración piedra por piedra. La siguiente solo se habilita cuando la transcripción normalizada coincide exactamente; al tocar la piedra activa se inicia el grabador.
- **Problema:** sin consentimiento, permiso, servicio o reconocimiento exacto no se puede completar el recorrido; una transcripción tentativa puede fallar aunque el niño haya participado. El mensaje de lectura alternativa en el mismo componente no proporciona una acción para avanzar.
- **Propuesta:** ofrecer desde el inicio «Seguir tocando» o confirmación del adulto sin grabar, y permitir continuar tras un reconocimiento fallido sin presentar ese fallo como desempeño del niño.

### JUE-03 — Se muestra a la familia un porcentaje de similitud textual
- **Lente:** 2 y 3. **Severidad:** alta. **¿Decisión de producto?:** sí.
- **Dónde:** «Nombra el dibujo», `frontend/src/modules/padre/presentation/Sessions/WordGames/NamingIslandRound.tsx:8`, `:22` y `:38`.
- **Qué se ve:** «Similitud textual con la palabra» y un porcentaje grande, junto a «Comparamos textos; no evaluamos tu pronunciación».
- **Para qué existe:** comparar localmente la transcripción con la palabra objetivo y mostrar una cifra.
- **Problema:** aunque se aclara que compara texto, el porcentaje en una actividad de voz puede interpretarse como puntuación de pronunciación. Además, AGENTS.md reserva los indicadores de apoyo de similitud textual al terapeuta y establece que no deben llegar a la familia. Este cálculo es local, por lo que no se afirma que sea el campo del servidor; sí presenta la misma clase de indicador a la familia.
- **Propuesta:** retirar porcentaje y comparación de la vista familiar; usar una respuesta lúdica neutral y dejar cualquier indicador clínico exclusivamente en el flujo del terapeuta sujeto a sus reglas.

### JUE-04 — El inicio y el tutorial no siguen un recorrido previsible
- **Lente:** 4. **Severidad:** media. **¿Decisión de producto?:** no.
- **Dónde:** `Sessions/SoundGames/SoundTutorial.tsx:198`, `:201`; `Sessions/WordGames/WordIslandTutorialShell.tsx:7`; `Sessions/FluencyGames/BeatTutorial.tsx:48`, `:57`; `Sessions/CreativeWorlds/CreativeWorld.tsx:51`, `:66` y `:67`.
- **Qué se ve:** «Así se juega» y «¡Vamos a jugar!» en sonidos, palabras y ejemplos de fluidez; en creativo la tarjeta «¡Jugar!» abre directamente la primera ronda.
- **Para qué existe:** presentar cada actividad y permitir que el niño comience.
- **Problema:** al cambiar de mundo, el niño no sabe si verá una demostración o si ya debe responder. En creativo tampoco hay una pausa común para explicar los controles antes de la primera pregunta.
- **Propuesta:** aplicar una pantalla breve y opcional de «Así se juega», con demostración visual, escuchar y «¡Vamos a jugar!», adaptada a cada actividad.

### JUE-05 — Las salidas usan nombres diferentes para destinos parecidos
- **Lente:** 3 y 4. **Severidad:** media. **¿Decisión de producto?:** no.
- **Dónde:** `Sessions/SoundGames/SoundWorld.tsx:201`; `Sessions/WordGames/WordIslandMenu.tsx:13`; `Sessions/WordGames/WordIslandTutorialShell.tsx:7`; `Sessions/FluencyGames/FluencyMenu.tsx:18`; `Sessions/DemoWorldPlayer.tsx:44`, `:52`, `:90`.
- **Qué se ve:** «Volver al mapa», «Volver a mundos», «Volver a Mi Mundo», «Volver a los juegos», «Volver a niveles» y «Regresar al listado de niveles».
- **Para qué existe:** volver al nivel anterior de navegación: mundos, zona, juegos o niveles básicos.
- **Problema:** el mismo mapa recibe nombres distintos y «Mi Mundo» también es una zona del portal familiar; el niño no puede anticipar el destino solo por el texto.
- **Propuesta:** reservar «Volver a los mundos», «Volver al mapa del taller», «Volver a los juegos» y «Volver a los niveles» para sus destinos respectivos; mantener la ubicación y el icono de regreso constantes.

### JUE-06 — Los controles de audio cambian de significado y disponibilidad
- **Lente:** 4. **Severidad:** media. **¿Decisión de producto?:** no.
- **Dónde:** `Sessions/SoundGames/SoundWorld.tsx:202`; `Sessions/SoundGames/SoundTutorial.tsx:147`; `Sessions/WordGames/WordIslandTutorialShell.tsx:7`; `Sessions/FluencyGames/FluencyMenu.tsx:18`; `Sessions/CreativeWorlds/CreativeWorld.tsx:64`.
- **Qué se ve:** «Silenciar», «Sonido: Activado», volumen en porcentaje, «Escuchar a ASHA» y «Escuchar».
- **Para qué existe:** silenciar, ajustar volumen o volver a reproducir una consigna, según la pantalla.
- **Problema:** el botón con altavoz a veces controla el sonido general y otras reproduce una frase; creativo y fluidez no presentan el mismo control general que palabras. En la captura móvil del tutorial de sonidos el control ocupa espacio junto al regreso sin una etiqueta visible completa.
- **Propuesta:** distinguir siempre «Sonido activado/desactivado» de «Escuchar instrucción» y mantener sus posiciones y controles de volumen en los mundos; identificar qué fuentes controla cada uno.

### JUE-07 — El progreso y el guardado se explican con excepciones difíciles de seguir
- **Lente:** 1 y 3. **Severidad:** media. **¿Decisión de producto?:** sí.
- **Dónde:** `Sessions/MundoAshaHome.tsx:49`; `Sessions/SoundGames/SoundWorld.tsx:155`; `Sessions/WordGames/WordWorld.tsx:63`.
- **Qué se ve:** «práctica de esta visita, sin XP ni medallas»; palabras añade que «Nombra el dibujo» con palabras del plan puede guardar intentos y otorgar XP.
- **Para qué existe:** distinguir visita, participación registrada y progreso de actividades básicas o asignadas.
- **Problema:** el aviso general simplifica una excepción de palabras, y las diferencias entre «jugado», participación, progreso, XP y medallas quedan escondidas en párrafos familiares extensos. El adulto puede creer que nada se guarda o que todas las estrellas son persistentes.
- **Propuesta:** comunicar en cada juego, antes de empezar y al terminar, «Se guarda la participación» o «Se guarda tu avance», según corresponda; explicar la excepción del plan sin contradecir el resumen del mapa. Acordar en producto un vocabulario único para recompensas.

### JUE-08 — El porcentaje de avance creativo parece completo antes de terminar
- **Lente:** 1 y 4. **Severidad:** media. **¿Decisión de producto?:** no.
- **Dónde:** `Sessions/CreativeWorlds/CreativeWorld.tsx:67`.
- **Qué se ve:** «Ronda 1 de 3», barra de progreso y estrellas.
- **Para qué existe:** indicar la ronda actual y las rondas completadas.
- **Problema:** la barra usa `(round + 1) / total`, mientras las estrellas llenas usan `round`: en la última pregunta la barra ya está al 100 % antes de responder, aunque falta completar la ronda.
- **Propuesta:** llenar la barra con rondas efectivamente terminadas y conservar el texto de ronda actual, o etiquetar explícitamente la barra como posición en el recorrido.

### JUE-09 — Respuestas de texto sin apoyo visual en creativo
- **Lente:** 3 y 5. **Severidad:** media. **¿Decisión de producto?:** no.
- **Dónde:** `Sessions/CreativeWorlds/CreativeWorld.tsx:17`, `:30` y `:67`.
- **Qué se ve:** preguntas con emoji y botones como «¡Hola, amiga!», «Buenas noches, cama» y «Adiós, zapato»; «Escuchar de nuevo» reproduce la pregunta.
- **Para qué existe:** elegir una respuesta contextual; el código ofrece feedback y permite continuar tras acertar.
- **Problema:** un niño que aún no lee depende de que el adulto lea las tres opciones; el botón de escucha no identifica cada respuesta. Las opciones incorrectas se vuelven a intentar, pero carecen de una pista visual que ayude a elegir.
- **Propuesta:** añadir una ilustración reconocible y audio por opción, y una pista amable tras un intento incorrecto; conservar la posibilidad de repetir sin penalización.

### JUE-10 — Las rutas antiguas prometen destinos que ya no se muestran
- **Lente:** 1 y 4. **Severidad:** media. **¿Decisión de producto?:** sí.
- **Dónde:** `frontend/src/core/router/AppRouter.tsx:64`–`:74`; `frontend/src/core/layouts/PageFrame.tsx:19`; `frontend/src/core/router/routeCapabilities.ts:21`; `frontend/src/modules/mundo_asha/application/learningWorlds.ts:14`.
- **Qué se ve:** enlaces identificados como «Cuentos», «Canciones» o «Juegos de voz»; captura de laberinto: «Próximamente» sin acción para jugar.
- **Para qué existe:** el manifiesto conserva rutas y componentes de actividades anteriores. PageFrame sustituye las rutas hijas clasificadas como próximas por ComingSoon, excepto perfil e insignias; también hay redirecciones declaradas en el router cuyo resultado puede quedar interceptado por ese marco.
- **Problema:** una URL o enlace concreto puede acabar en una pantalla genérica en lugar de la actividad esperada, sin una salida clara hacia juegos disponibles. Las capturas antiguas no demuestran que esos componentes de cuentos y voz sigan accesibles.
- **Propuesta:** decidir por ruta si se retira, redirige a una actividad equivalente o se mantiene como próxima; en este último caso añadir «Ir a los mundos» y no ofrecerla como juego disponible. Verificar las rutas en navegador tras decidir el comportamiento.

### JUE-11 — La familia no recibe la misma explicación previa del micrófono en todos los juegos
- **Lente:** 1 y 2. **Severidad:** media. **¿Decisión de producto?:** no.
- **Dónde:** `Sessions/WordGames/WordWorld.tsx:63`; `Sessions/WordGames/NamingIslandRound.tsx:37` y `:44`; `Sessions/FluencyGames/TurnsGameScreen.tsx:79` y `:83`; `Sessions/WordGames/useWordRecorder.ts:91`–`:106`.
- **Qué se ve:** «Pulsa el micrófono y di la palabra»; en turnos «El micrófono es opcional»; privacidad y límites aparecen en lugares diferentes.
- **Para qué existe:** grabar una muestra y mostrar la transcripción; el hook comprueba perfil y consentimiento antes de acceder al dispositivo y detiene la operación si no puede verificarlos.
- **Problema:** en el juego la invitación al niño puede aparecer antes de que el adulto entienda finalidad, transcripción y alternativa; el detalle de consentimiento se presenta sobre todo como estado o error. No se ha verificado aquí la aplicación de la regla en el servidor.
- **Propuesta:** colocar una explicación breve para el adulto junto al primer uso de micrófono y una acción clara para continuar sin voz cuando el diseño lo permita; conservar la comprobación previa existente.

### JUE-12 — La ilustración cambia de lenguaje entre mundos
- **Lente:** 5. **Severidad:** baja. **¿Decisión de producto?:** no.
- **Dónde:** `Sessions/CreativeWorlds/CreativeWorld.tsx:13`–`:37`, `:66`–`:67`; `Sessions/SoundGames/SoundWorld.tsx:203`; `Sessions/WordGames/WordIslandTutorialShell.tsx:7`; `Sessions/FluencyGames/FluencyMenu.tsx:23`.
- **Qué se ve:** creativo utiliza emojis como arte principal y estrellas; sonidos, palabras y fluidez usan ilustraciones propias y personajes. La captura móvil de sonidos muestra personajes y un escenario volumétrico.
- **Para qué existe:** representar actividades, preguntas y celebraciones.
- **Problema:** el cambio brusco de emojis dependientes del dispositivo a ilustraciones de personajes hace que creativo parezca pertenecer a otro producto y reduce la consistencia de las pistas visuales.
- **Propuesta:** definir una familia común de ilustraciones ASHA para tarjetas, rondas y celebración, conservando los colores propios de cada mundo y usando iconos funcionales coherentes.

### JUE-13 — La celebración no comunica igual el siguiente paso
- **Lente:** 4. **Severidad:** media. **¿Decisión de producto?:** no.
- **Dónde:** `Sessions/CreativeWorlds/CreativeWorld.tsx:67`; `Sessions/FluencyGames/FluencyCelebration.tsx:30` y `:37`; `Sessions/DemoWorldPlayer.tsx:52`.
- **Qué se ve:** «Jugar otra vez» / «Más juegos» en creativo, «Volver a jugar» / «Volver a los juegos» en fluidez y «Regresar al listado de niveles» en actividades básicas.
- **Para qué existe:** celebrar, repetir o regresar después de completar.
- **Problema:** las acciones y su posición cambian según la experiencia; en el jugador básico la salida aparece como continuación del formulario y no como una celebración equivalente.
- **Propuesta:** una pantalla final común con felicitación, estado real de guardado, «Jugar otra vez» y «Volver a los juegos» o «Volver a los niveles» según destino.

## Patrones repetidos

- **Recorrido común:** acordar cabecera, regreso, tutorial breve, comienzo, progreso basado en actividades terminadas y celebración; adaptar el contenido sin alterar el orden que aprende el niño.
- **Audio y consentimiento:** separar claramente escuchar de grabar, explicar al adulto el uso de voz antes de activarla y ofrecer un camino sin micrófono cuando sea posible. Mantener la verificación de consentimiento y validar también el servidor.
- **Progreso y lenguaje:** distinguir participación registrada, avance guardado y resultados de la visita con frases cortas y consistentes; evitar XP, porcentajes o términos técnicos sin contexto.
- **Ilustración y respuesta:** usar una familia visual compartida, opciones escuchables y pistas amables; mantener los mensajes de error y sus alternativas comprensibles para el adulto.
- **Rutas anteriores:** revisar enlaces y estados «Próximamente» por destino con una navegación de regreso visible. Los componentes antiguos de cuentos y Voz Aventura se revisaron como código, pero sus rutas están interceptadas o redirigidas y no se presentan aquí como juegos activos.

## Alcance de verificación

Se usaron lectura de código y dos capturas existentes; no se recorrieron todas las pantallas visualmente ni se confirmó accesibilidad, responsividad o integraciones en ejecución. Las pruebas de AGENTS.md no se ejecutaron: esta entrega es una auditoría estática de solo lectura; algunas escriben fixtures o generan artefactos. No se modificó código ni se realizó commit o push.
