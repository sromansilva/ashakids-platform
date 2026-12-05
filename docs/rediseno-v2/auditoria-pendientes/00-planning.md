# Planning de pendientes y mejoras · AshaKids (03/12/2026)

> **Estado actualizado al 05/12/2026:** este archivo conserva el plan histórico. La descripción inicial de Ashi como chatbot fijo/demo quedó desactualizada: existe un backend Gemini opcional con fallback por reglas, pero no se verificó su configuración activa ni la política de datos permitidos. Para prioridades y evidencia actuales, consultar `07-plan-pulido-integral-2026-12-04.md`.

Fuentes: `A1-chatbot.md` (Codex), `A2-pendientes-tecnicos.md` (Antigravity), `A3-mejoras-ux.md` (Antigravity). Revisado por Claude: se verificaron en el código el chatbot simulado (`useAshhiFloat.tsx`, niño de ejemplo «Mateo»), el modo simulado de Decolecta sin token (`decolecta.service.ts:72`) y el estado demo en `AppRouter.tsx:19`.

## Estado actual (lo ya terminado en esta rama, sin subir)
- Detalle de sesiones en ventana flotante (familia y administración).
- Mi mundo sin scroll, con saludo de Ashi, progreso por mundo y recomendación del terapeuta.
- Mundos 4 y 5 al nivel de los mundos 1 a 3; «Para la familia» común en los 5 mundos.
- Aviso de audio sin tapar botones; botones de juego de 44 px como mínimo.
- Juegos de arrastrar con modo táctil visible; juegos de micrófono con salida sin micrófono.
- Línea base del plan oculta a la familia (servidor e interfaz).
- Pruebas: tipado, límites, enrutamiento, 631 pruebas de componentes y build en verde.

## Fase 1 · Seguridad y privacidad (prioridad alta)
| Id | Tarea | Agente | Esfuerzo |
|---|---|---|---|
| F1.1 | Filtrar para la familia también «resultados previos» y los planes antiguos sin marcadores | Codex (pruebas backend + frontend) | M |
| F1.2 | Decolecta: en producción, si falta el token, devolver error claro y no datos simulados | Codex | S |
| F1.3 | Sesión en juegos: que jugar cuente como actividad (no cerrar sesión con la familia jugando), sin relajar la inactividad real | Codex | M |

## Fase 2 · Chatbot ASHI con Gemini (lo que pidió el responsable)
Hoy: el widget es una demo local con respuestas fijas y un niño de ejemplo; el bot de WhatsApp es una máquina de estados sin IA (se mantiene así por regla).

| Id | Pieza | Agente | Depende de |
|---|---|---|---|
| G1 | Proveedor Gemini y configuración (`GEMINI_API_KEY`, `GEMINI_MODEL`, `CHATBOT_AI_ENABLED=false` por defecto), cliente con timeout de 8 s y pruebas con fetch simulado | Codex | — |
| G2 | Módulo `asistente`: endpoint `POST /api/v1/asistente/mensajes`, autorización por rol, límite por usuario, prompts por rol, filtro de datos sensibles y respaldo a reglas | Codex | G1 |
| G3 | Cliente y estado en el frontend: quitar los datos de ejemplo («Mateo»), usar el nombre real del niño activo solo en la interfaz (nunca se envía a Gemini) | Antigravity | G2 (contrato) |
| G4 | Rediseño del panel: bienvenida de Ashi, chips por rol, indicador «Ashi está escribiendo», pantalla completa en móvil, accesibilidad | Antigravity | G3 |

Reglas: la clave solo en el servidor; a Gemini nunca van nombres, DNI, contactos, expedientes, reportes, diagnósticos, indicadores fonéticos, audio ni enlaces de Meet; sin diagnósticos ni creación de cuentas. Coste orientativo: unos 10 USD al mes por 10 000 respuestas (por confirmar). **Falta del responsable:** una clave de Google AI Studio en `backend/.env` y confirmar el modelo.

## Fase 3 · Limpieza técnica (media)
| Id | Tarea | Agente | Esfuerzo |
|---|---|---|---|
| F3.1 | Retirar el estado demo de `useDemoWorkflow` del router y las vistas huérfanas con datos fijos (AdminAnaliticas, AdminReportes, AshaCore, métodos de pago fijos) | Antigravity + revisión Codex | M |
| F3.2 | Texto de error del micrófono en «Camino de palabras» | Antigravity | S |
| F3.3 | Pruebas para los módulos `educacion` y `newsletter`; revisar límites de peticiones y CORS | Codex | M |
| F3.4 | Precarga de la imagen de Ashi en `index.html` | Antigravity | S |

## Fase 4 · Experiencia por rol (mejoras rápidas primero)
| Id | Tarea | Agente | Esfuerzo |
|---|---|---|---|
| U1 | Familia: estados de carga, error y vacío con `StateView`; objetivos táctiles de 44 px en el recorrido y el trazo; sin mayúsculas sostenidas | Antigravity | S–M |
| U2 | Familia: mundos no asignados en una sección suave «Por descubrir con tu terapeuta» | Antigravity | S |
| U3 | Terapeuta: buscador en Reportes, `StateView`, ventanas con el `Modal` común, barra de fecha compacta en móvil | Antigravity | S–M |
| U4 | Admin y acceso: `StateView` en Cuentas, tarjetas y botones del sistema, «¿Olvidaste tu contraseña?» de 44 px | Antigravity | S–M |
| U5 | Prueba de usabilidad de los mundos 4 y 5 y revisión de juegos de varias rondas | Codex | M |

## Ideas «wow» para el portal familiar (opcionales)
Ver A3, sección 3: más presencia de Ashi, juego sugerido del día, rachas de práctica sin puntuación clínica.

## Orden y paralelismo
1. Fase 1 (tres agentes Codex en paralelo, archivos distintos) y G1 a la vez.
2. G2 → G3 → G4 en cadena; en paralelo, Fase 3 y U1–U4 con Antigravity (hasta 10 a la vez, sin archivos compartidos).
3. Al final: batería completa (`typecheck`, `check:frontend`, `test:routing`, `test:components`, `build`); backend y E2E solo con base de prueba aislada.

## Decisiones pendientes del responsable
1. ¿Empezamos por Fase 1 + chatbot, o por todo en paralelo?
2. Clave de Gemini y modelo.
3. ¿Retiramos las vistas demo (Fase 3.1) o se quedan para presentaciones?
