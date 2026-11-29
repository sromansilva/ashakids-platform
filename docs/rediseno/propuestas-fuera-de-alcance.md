# Registro de Propuestas Fuera de Alcance y Backlog Futuro (12.6)

Este documento centraliza todas las iniciativas, solicitudes de cambio de nivel 3 y propuestas de diseño que fueron identificadas a lo largo de las Fases 0 a 12 pero que se mantuvieron deliberadamente **fuera del alcance** del programa de rediseño para proteger los contratos de API, la integridad clínica y los plazos de entrega.

---

## 1. Iniciativas Registradas

### P-01: Modo Oscuro Completo (Dark Theme)
- **Descripción**: Implementación de una variante de tema oscuro (`[data-theme="dark"]`) para sesiones nocturnas o terapeutas en entornos con baja luminosidad.
- **Motivo de exclusión**: El alcance acordado en Gate G0 fijó el rediseño exclusivamente en modo claro sobre fondos limpios (`#F7F6FB` / `#FFFFFF`), para no multiplicar matrices de contraste en gráficos ni retrasar la certificación WCAG AA.
- **Recomendación futura**: Abordar como épica independiente una vez estabilizado el uso de tokens semánticos actuales.

### P-02: Renderizado 3D Inmersivo en Tiempo Real para Mundo ASHA (Three.js / WebGL)
- **Descripción**: Sustituir las ilustraciones 2.5D de los mundos por mapas poligonales 3D navegables en el navegador.
- **Motivo de exclusión**: Impacto severo en el rendimiento de dispositivos móviles y tablets familiares de gama media o baja; incremento desmedido en el peso del bundle JS inicial.
- **Recomendación futura**: Conservar la estrategia actual de ilustraciones PNG optimizadas con microanimaciones CSS/SVG ligeras.

### P-03: Notificaciones Web Push Nativas (Service Workers)
- **Descripción**: Envío de alertas push al navegador o sistema operativo para recordar citas a familias y terapeutas.
- **Motivo de exclusión**: Requiere cambios de backend en la gestión de suscripciones Web Push, tablas adicionales en PostgreSQL y permisos específicos de navegador.
- **Recomendación futura**: Evaluar en una fase de optimización de la capa de comunicación y mensajería.

### P-04: Cliente de Videollamada WebRTC Embebido
- **Descripción**: Sustituir la integración de Google Meet por una sala de videoconferencia incrustada directamente en el panel clínico.
- **Motivo de exclusión**: Regla 1 de `AGENTS.md` (Integridad de Contratos de API). La plataforma está contractualmente ligada a Google Calendar y Google Meet, priorizando la confiabilidad y calidad de la infraestructura de Google.
- **Recomendación futura**: Mantener la integración actual con Google Meet en paralelo al widget clínico.
