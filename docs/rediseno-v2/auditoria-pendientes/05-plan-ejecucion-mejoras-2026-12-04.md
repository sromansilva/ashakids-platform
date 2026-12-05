# Ejecución del plan de mejoras de AshaKids

Fecha de inicio 4 de diciembre de 2026  
Rama `feat/sroman`  
Revisión de partida `c06e4b2`

El trabajo se divide en lotes pequeños. Las tareas paralelas tienen archivos separados. Cada implementador deja los cambios sin commit ni push. Codex revisa los diffs y ejecuta las comprobaciones aplicables después de cada lote.

Estado `[ ]` pendiente · `[~]` en curso · `[x]` implementado y revisado.

## Lote 1 · Seguridad y fidelidad de datos

- [x] **T1 · Cerrar `/api/v1/usuarios` y quitar éxitos simulados**  
  Responsable Codex A. Auditar usos y mantener compatibilidad del panel de administración. Proteger las operaciones con autenticación y rol ADMIN, validar parámetros y payloads, y retirar los fallbacks ficticios del servicio.  
  Cierre con pruebas de acceso anónimo, roles no autorizados, payload inválido y errores de persistencia.

- [x] **T2 · Cerrar CSRF para sesiones por cookie**  
  Responsable Codex B. Rechazar solicitudes mutantes con cookie cuando falta `Origin` y `Referer`. Mantener el webhook de WhatsApp firmado y solicitudes explícitas con bearer token.  
  Cierre con casos de origen permitido, origen ajeno, origen ausente con cookie, bearer y webhook.

- [x] **T3 · Validar certificados TLS de PostgreSQL**  
  Responsable Antigravity A. Reemplazar `rejectUnauthorized: false` con validación de confianza y compatibilidad con la CA del despliegue. No exponer ni leer secretos.  
  Cierre con configuración explícita para CA y prueba o comprobación reproducible de certificado válido e inválido.

- [x] **T4 · Ajustar objetivo táctil del enlace de reunión**  
  Responsable Antigravity B. Llevar el enlace de `NotificationCenter` al mínimo de 44 px del sistema visual.  
  Cierre con altura de al menos 44 px y etiqueta accesible conservada.

## Lote 2 · Consistencia de rutas y accesibilidad por rol

- [x] **T5 · Unificar las guardias de ruta**  
  Responsable Codex. Eliminar la segunda decisión por `RoleRoute` en los paneles si la autorización de `RouteAccess` cubre el comportamiento.  
  Cierre con cuentas de rol único y múltiple que conservan acceso correcto y navegación interna.

- [x] **T6 · Extender accesibilidad automatizada a rutas autenticadas**  
  Responsable Codex. Crear fixtures sintéticos para pantallas representativas de PADRE, TERAPEUTA, ADMIN y SOPORTE_TECNICO.  
  Cierre con axe, teclado y foco cubiertos en escritorio y móvil para estados con datos, error y vacío.

- [x] **T7 · Reducir carga de CSS entre portales**  
  Responsable Antigravity. Separar estilos de rol de `DashLayout` donde el límite de carga lo permita.  
  Cierre con cada portal cargando sus estilos necesarios y capturas sin regresiones en resoluciones de móvil y escritorio.

## Lote 3 · Resiliencia y mantenimiento

- [x] **T8 · Habilitar tipado estricto gradualmente**  
  Responsable Codex. Medir errores al activar primero `strictNullChecks` y proponer lotes pequeños por módulo.  
  Cierre por módulo con reglas explícitas y typecheck limpio.

- [x] **T9 · Compartir límites de solicitudes entre procesos**  
  Responsable Codex. Elegir almacenamiento compatible con la infraestructura actual antes de cambiar el middleware.  
  Cierre con un límite que se mantiene entre instancias, reinicios y pruebas paralelas.

- [x] **T10 · Mejorar trazas y errores del API**  
  Responsable Antigravity. Proponer e implementar identificadores de petición y errores consistentes sin PII en logs.  
  Cierre con un fallo rastreable desde respuesta hasta logs sin registrar datos clínicos o personales.

- [x] **T11 · Decidir evolución de consultas y migraciones**  
  Responsable Codex. Documentar si se migra de `pg` a Drizzle o se retira la instancia Drizzle sin uso. Revisar migraciones durante el arranque del backend.  
  Cierre con una decisión de arquitectura y una secuencia de despliegue segura.

## Revisión final

- [x] Codex confirma que cada tarea cambió solo los archivos acordados y conserva los cambios locales previos.
- [x] Ejecutar typecheck, check:frontend, pruebas frontend y builds aplicables.
- [x] Ejecutar backend y E2E de base de datos solo si existe una base local aislada terminada en `_test` o `_e2e`.
- [x] Entregar el resumen de diffs, resultados, riesgos pendientes y estado de cada tarea.

## Evidencia y condiciones de cierre

- Frontend: `typecheck`, `check:frontend` (543 archivos), `npm run test` (648 pruebas) y `vite build` completados correctamente.
- E2E: 14 pruebas de accesibilidad pasaron en Chromium con viewport escritorio y móvil, mocks sintéticos para PADRE, TERAPEUTA, ADMIN y SOPORTE_TECNICO, además de landing y login públicas. Se adjuntaron ocho capturas PNG de página completa (los cuatro roles en ambos tamaños) en [el reporte Playwright](../../../qa/reports/playwright/index.html).
- Backend: compilación TypeScript correcta; 29 pruebas focales pasaron. Los casos de persistencia corrieron en PGlite. No se ejecutó la suite completa ni E2E contra PostgreSQL porque no se verificó una base aislada `_test`/`_e2e`.
- TLS: el pool conserva `rejectUnauthorized: true`; pruebas validan CA PEM válida, bundle válido y entradas inválidas con `X509Certificate`/`createSecureContext`. No se comprobó handshake con un certificado de despliegue.
- Rate limit: requiere que `api_rate_limit_buckets` exista antes de habilitar rutas en despliegues que omitan bootstrap o cuyo usuario API no tenga permisos DDL. Si falta, el middleware falla cerrado con 503; aplicar la migración como paso único previo al despliegue.
- Accesibilidad: axe bloquea violaciones críticas; todos los resultados se adjuntan al reporte Playwright para revisión de niveles inferiores.
- Se conservaron el cambio local previo en `CreativeInteractions.tsx` y los documentos de auditoría anteriores. No se hicieron commits ni push.

