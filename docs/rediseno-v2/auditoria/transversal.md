# Auditoría transversal de producto y UX

Alcance: código actual de acceso, sitio público, soporte, asistente, componentes comunes y layouts indicados. Se contrastaron capturas de escritorio de mensajes de familia y terapeuta y de inicio de administración y soporte en `docs/rediseno-v2/_local/capturas/v2-b/`; son instantáneas y no prueban el comportamiento actual ni todos los estados. Los hallazgos funcionales proceden de lectura de código, sin ejecutar flujos ni modificar la aplicación. Las propuestas son recomendaciones, no cambios realizados.

## Hallazgos

### TRV-01 — Registro público sugerido (alta)
- **Lentes:** 1, 2 y 3. **Dónde:** portada, pasos; `frontend/src/modules/public/presentation/landing/useLanding.ts:50`, `Landing.tsx:46`.
- **Qué se ve:** "Crea tu cuenta" y "Regístrate en minutos y recibe tu código ASHA".
- **Para qué existe:** explica los pasos de incorporación de una familia.
- **Problema:** describe autorregistro y una inmediatez que contradicen el registro cerrado: administración crea la cuenta después de revisar la solicitud. El resto de la página sí ofrece solicitar cuenta.
- **Propuesta:** "Solicita tu cuenta" y "Escríbenos por WhatsApp. Administración revisará tu solicitud y, si la aprueba, enviará un enlace temporal para activar tu acceso".
- **¿Decisión de producto?:** no.

### TRV-02 — Meet se presenta como siempre automático (alta)
- **Lentes:** 1 y 2. **Dónde:** preguntas frecuentes de portada; `frontend/src/modules/public/presentation/landing/useLanding.ts:97`, `Landing.tsx:52`.
- **Qué se ve:** "enlace generado automáticamente".
- **Para qué existe:** explica cómo se realiza una sesión virtual.
- **Problema:** la generación depende de configuración y el terapeuta puede guardar un enlace manual. Tampoco aclara que la familia accede cuando el terapeuta inicia la sesión.
- **Propuesta:** "Las sesiones virtuales se realizan por Google Meet. El enlace estará disponible en tu cuenta cuando el terapeuta inicie la sesión".
- **¿Decisión de producto?:** no.

### TRV-03 — Aprobar y guardar un borrador de demostración (alta)
- **Lentes:** 1 y 3. **Dónde:** Ashi del terapeuta, tarjeta de borrador; `frontend/src/shared/presentation/components/assistant/AshhiFloatPanel.tsx:193`, `:204`, `:215`; `useAshhiFloat.tsx:270`, `:287`.
- **Qué se ve:** "Aprobar y guardar" y luego "Aprobado por profesional".
- **Para qué existe:** permite editar y aprobar un ejemplo de reporte u objetivos en el asistente.
- **Problema:** el botón solo cambia el estado local del panel: no guarda un informe ni lo incorpora a un expediente. Aunque el saludo indica que es una demostración, el resultado afirma una aprobación y guardado que pueden confundirse con una acción clínica real.
- **Propuesta:** retirar la aprobación simulada o cambiarla por "Marcar ejemplo como revisado" y mantener visible "No se guarda ni incorpora al informe". Una integración real requiere decisión y diseño de producto.
- **¿Decisión de producto?:** sí, si se elimina o sustituye la acción disponible.

### TRV-04 — Ashi aparenta seguir procesando sin resolver (media)
- **Lentes:** 1 y 3. **Dónde:** conversación libre de Ashi; `frontend/src/shared/presentation/components/assistant/useAshhiFloat.tsx:287`, `:312`, `:341`.
- **Qué se ve:** "Estoy procesando tu solicitud… Dame un momento más mientras analizo el contexto completo".
- **Para qué existe:** respuesta alternativa para entradas sin coincidencia en las respuestas predefinidas.
- **Problema:** después de esa respuesta no hay otro procesamiento ni una respuesta posterior; invita a esperar indefinidamente. Algunas sugerencias rápidas tampoco coinciden con las respuestas definidas.
- **Propuesta:** decir "Esta demostración solo responde algunas preguntas. Prueba una de las opciones disponibles" y limitar las sugerencias a entradas con respuesta comprobada.
- **¿Decisión de producto?:** sí, al limitar las opciones ofrecidas.

### TRV-05 — WhatsApp de solicitud de acceso se ofrece como ayuda general (media)
- **Lentes:** 1 y 2. **Dónde:** flotante público, familia y terapeuta; `frontend/src/shared/presentation/components/assistant/AshhiFloat.tsx:42`, `frontend/src/core/layouts/DashLayout.tsx:227`; recuperación y verificación, `frontend/src/modules/auth/presentation/Auth/AccountAccessInfo.tsx:15`.
- **Qué se ve:** "WhatsApp", "necesito ayuda" y, en recuperación, "Contacta … para recuperar el acceso".
- **Para qué existe:** abre WhatsApp con un mensaje predefinido; también aparece junto a Ashi con sesión iniciada. El canal automatizado descrito en las reglas recoge solicitudes de acceso pendientes, no ofrece por sí mismo soporte general ni recuperación.
- **Problema:** una familia o terapeuta con cuenta puede esperar asistencia o recuperación por el mismo canal sin que se explique qué atención recibe. No se demuestra que exista atención humana alternativa para esos mensajes.
- **Propuesta:** identificarlo como "Solicitar acceso por WhatsApp" en público y definir con producto qué canal real usar para ayuda y recuperación; ocultar o sustituir el acceso en roles autenticados si solo atiende solicitudes de acceso.
- **¿Decisión de producto?:** sí.

### TRV-06 — Ashi se anuncia como IA sin explicar su alcance en la portada (media)
- **Lentes:** 1 y 3. **Dónde:** héroe de portada, `frontend/src/modules/public/presentation/landing/LandingElApoyoQue.tsx:21`; panel, `frontend/src/shared/presentation/components/assistant/useAshhiFloat.tsx:270`, `:287`.
- **Qué se ve:** "Tu asistente de IA".
- **Para qué existe:** presenta el acceso al asistente; dentro se identifica como demostración y utiliza respuestas y ejemplos predefinidos.
- **Problema:** antes de abrirlo se promete una capacidad general de IA que el comportamiento revisado no demuestra. La advertencia aparece después de entrar.
- **Propuesta:** "Conoce la demostración de Ashi" y describir que responde ejemplos de orientación; mantener la advertencia dentro del panel.
- **¿Decisión de producto?:** no.

### TRV-07 — Cabeceras y notificaciones varían por rol (media)
- **Lentes:** 3 y 4. **Dónde:** `frontend/src/core/layouts/DashLayout.tsx:120`, `:163`, `:186`, `:214`; `frontend/src/modules/padre/presentation/dashboard/FamilyTopNav.tsx:125`, `:238`; `frontend/src/modules/soporte/presentation/SoporteLayout.tsx:10`.
- **Qué se ve:** familia tiene navegación de secciones, niño activo y notificaciones; terapeuta, contexto y título con notificaciones; admin, "Inicio" y ruta; soporte, marca y navegación horizontal, sin centro de notificaciones en ese layout.
- **Para qué existe:** orienta y da acceso a acciones de cuenta y avisos según rol.
- **Problema:** la estructura y ubicación cambian considerablemente, y admin y soporte no tienen el mismo acceso visible a notificaciones. Las capturas de escritorio confirman las cuatro composiciones; la ausencia no prueba que esos roles deban recibir avisos.
- **Propuesta:** acordar una estructura común para identidad, ubicación, salida y avisos, conservando el selector familiar; decidir explícitamente qué roles necesitan notificaciones y explicar su ausencia cuando corresponda.
- **¿Decisión de producto?:** sí, para habilitar notificaciones a otros roles.

### TRV-08 — Incidencias, ayuda y soporte compiten como nombres (media)
- **Lentes:** 1, 3 y 4. **Dónde:** `frontend/src/core/layouts/FamilySidebar.tsx:33`, `frontend/src/core/layouts/Sidebar.tsx:83`, `frontend/src/modules/soporte/presentation/SoporteLayout.tsx:17`, `frontend/src/modules/public/presentation/Public/PublicAyuda.tsx:49`, `frontend/src/shared/presentation/components/common/IncidentForm.tsx:369`.
- **Qué se ve:** "Incidencias", "Incidencias técnicas", "Centro de Ayuda", "Soporte" y destinos Administración, Terapeuta o Soporte Técnico.
- **Para qué existe:** los usuarios envían y consultan incidencias; soporte recibe solo las técnicas; ayuda pública explica el servicio.
- **Problema:** términos cercanos pueden hacer pensar que toda incidencia llega a soporte o que la ayuda pública permite gestionar un caso. No son bandejas equivalentes y no deben unificarse sus permisos.
- **Propuesta:** usar "Reportar un problema" para crear, "Mis incidencias" para seguimiento, "Incidencias técnicas" para la bandeja de soporte y "Centro de ayuda" para información; explicar el destinatario antes de enviar.
- **¿Decisión de producto?:** no.

### TRV-09 — Pantalla vacía de soporte presupone filtros activos (baja)
- **Lentes:** 3 y 4. **Dónde:** `/soporte/incidencias`, `frontend/src/modules/soporte/presentation/SoporteIncidencias.tsx:40`, `:47`.
- **Qué se ve:** "No hay incidencias que coincidan con los filtros", incluso con búsqueda vacía y "Todos/Todas".
- **Para qué existe:** comunica que la bandeja no tiene resultados.
- **Problema:** cuando no se ha filtrado, sugiere que existen filtros que el usuario debería cambiar.
- **Propuesta:** distinguir "Aún no hay incidencias técnicas" de "No hay resultados para estos filtros" y ofrecer limpiar filtros solo en el segundo caso.
- **¿Decisión de producto?:** no.

### TRV-10 — Iconos diferentes para mensajes y mezcla de estilos (baja)
- **Lentes:** 4 y 5. **Dónde:** `frontend/src/core/layouts/FamilySidebar.tsx:29`, `frontend/src/core/layouts/Sidebar.tsx:63`; `frontend/src/modules/auth/presentation/Auth/AuthShell.tsx:23`, `frontend/src/shared/presentation/components/assistant/AshhiFloatPanel.tsx:45`.
- **Qué se ve:** Mensajes usa `MessageSquare` en familia y `MessageCircle` en terapeuta; en acceso y Ashi aparecen emojis como una diana, un globo terráqueo y un candado junto a iconos Lucide.
- **Para qué existe:** representa acciones y conceptos visualmente.
- **Problema:** el mismo destino cambia de símbolo y los emojis dependen de la plataforma, con peso visual distinto del resto de iconos.
- **Propuesta:** elegir un icono Lucide para Mensajes en todos los roles y una familia coherente para acciones y categorías; reservar ilustraciones de Ashi para acompañamiento.
- **¿Decisión de producto?:** no.

### TRV-11 — Próximamente interrumpe un acceso desde el juego (media)
- **Lentes:** 1 y 3. **Dónde:** `/mundo-asha/laberinto`; `frontend/src/modules/padre/presentation/Sessions/MundoAshaHome.tsx:41`, `frontend/src/core/layouts/PageFrame.tsx:19`, `frontend/src/core/router/routeCapabilities.ts:20`, `frontend/src/shared/presentation/components/common/ComingSoon.tsx:3`.
- **Qué se ve:** "Próximamente" al entrar a una ruta bajo `/mundo-asha/` salvo insignias y perfil.
- **Para qué existe:** sustituye el contenido de rutas aún marcadas como futuras. El jugador enlaza directamente al laberinto.
- **Problema:** el acceso conduce a una pantalla genérica en lugar del destino esperado, sin precisar qué sucederá o cuándo estará disponible.
- **Propuesta:** señalar "Próximamente" antes de activar el acceso y ofrecer volver a los mundos; verificar con producto si debe habilitarse la pantalla real.
- **¿Decisión de producto?:** sí.

## Inventario de "Próximamente"

La condición de `PageFrame` cubre todas las rutas `/mundo-asha/*` excepto `/mundo-asha/insignias` y `/mundo-asha/perfil`. El enlace interno directo identificado es **Laberinto** (`/mundo-asha/laberinto`, desde `MundoAshaHome.tsx:41`). También cae en la condición `/mundo-asha/retos`, pero no se identificó un enlace de menú directo en el código revisado. Las rutas antiguas cuentos, canciones, trabalenguas, adivinanzas, juegos, isla y academia tienen redirecciones declaradas en `AppRouter.tsx:64`; como `PageFrame` sustituye el `Outlet`, su comportamiento efectivo depende de pasar por ese layout y no se verificó en navegador. No se afirma que todas estén enlazadas actualmente.

## Patrones repetidos

- **Expectativa frente a capacidad:** portada, WhatsApp y Ashi prometen acciones más amplias que las demostradas. Nombrar solicitud, demo y guardado según el resultado real y mostrar límites antes de actuar.
- **Orientación por rol:** cabeceras, avisos e incidencias cambian de estructura y denominación. Acordar un patrón común con variaciones explícitas por permisos y necesidades, sin compartir datos o permisos entre roles.
- **Iconografía:** normalizar Lucide para navegación y acciones equivalentes; usar Ashi de forma consistente en estados de acompañamiento.

## Límites

No se realizaron pruebas de navegador, API, bases de datos ni suites automatizadas: esta entrega es una auditoría de lectura y no modifica código. Se revisaron capturas seleccionadas, no todas las imágenes, y no se verificaron visualmente móvil, modales, errores ni estados autenticados adicionales. Las capturas pueden no corresponder exactamente al estado actual del código. El inventario de rutas se basa en las referencias estáticas localizadas; un enlace construido dinámicamente puede no aparecer en esa búsqueda.
