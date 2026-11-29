# Diferencias entre entorno local y desplegado — Terapeuta (Fase 1 · paso 1.4)

- **Estado de verificación:** **No verificado**
- **Fecha de registro:** 2026-11-28
- **Rama y revisión local de referencia:** `feat/rediseno-terapeuta` · `e602975` (`http://127.0.0.1:5174`)
- **Entorno desplegado evaluado:** Ninguno en esta sesión.

---

## 1. Motivo de «no verificado»

1. **Sin acceso al entorno desplegado en esta sesión:** Durante la Fase 1 todas las capturas ([indice.md](indice.md) y [`docs/rediseno/_local/capturas-antes/indice.md`](../../_local/capturas-antes/indice.md)) se ejecutaron únicamente contra el frontend y backend locales (`http://127.0.0.1:5174` / `127.0.0.1:8000`). Por ello, las 225 filas del índice de capturas registran explícitamente `Diferencias con el desplegado: No verificado (solo entorno local)`.
2. **Aislamiento obligatorio frente a la base remota (Regla 4):** Conforme a la regla 4 de [PLAN.md](../../PLAN.md#L65) (*«Solo datos ficticios y entorno local»*), a [ESTADO.md](../../ESTADO.md#L12) (*«Nunca contra la base remota de `backend/.env`»*) y a [entorno-local.md](../../00-preparacion/entorno-local.md#L3), no se consulta ni se conecta la sesión contra la base remota ni contra datos reales de pacientes o familias. En consecuencia, cualquier comparación con un entorno desplegado queda diferida hasta que la persona responsable disponga de un entorno de pruebas o staging aislado con cuentas ficticias autorizadas y decida ejecutar esta verificación (Puerta G1).

---

## 2. Plantilla de comparación lista para ejecutar (Puerta G1 o verificación posterior)

> **Regla previa antes de rellenar:** Confirmar que el entorno desplegado a inspeccionar utiliza **únicamente cuentas y registros ficticios** (nunca datos reales de menores o familias) y que las capturas comparativas no se suben a servicios externos ni se versionan con datos reales.

### 2.1 Datos de la ejecución comparativa

| Campo | Entorno local (línea base) | Entorno desplegado (por completar) |
| --- | --- | --- |
| **URL base** | `http://127.0.0.1:5174` | `<URL staging / desplegado>` |
| **Revisión / rama / tag** | `e602975` (`feat/rediseno-terapeuta`) | `<hash o versión desplegada>` |
| **Cuenta ficticia utilizada** | `t00001` (con datos) · `T00002` (vacío) | `<código de cuenta ficticia autorizada>` |
| **Navegador y fecha** | `chromium 156.0.8078.4` · `2026-11-29` | `<navegador y fecha>` |
| **Integraciones activas** | `MEET_ENABLED=false`, `ML_SERVICE_ENABLED=false`, `GMAIL_ENABLED=false` | `<estado de Meet / Calendar / ML / Gmail>` |
| **Responsable de verificación** | — | `<nombre>` |

### 2.2 Matriz de comparación por pantalla y ruta

Usar la columna **Categoría** según el paso 1.4 de [PLAN.md](../../PLAN.md#L244) (`Visual`, `Contenido`, `Funcional`, `Sin diferencias`, `No aplica`) y, si hay divergencia, dejar la recomendación sin decidir unilateralmente qué entorno prevalece (se resuelve en Puerta G1).

| Ruta | Pantalla / variante | Estado en esta sesión | Categoría de diferencia | Descripción observada (local vs desplegado) | Captura desplegado | Recomendación para G1 |
| --- | --- | --- | --- | --- | --- | --- |
| `/terapeuta` | Inicio (`OperationalDashboard`) | No verificado | — | — | — | — |
| `/terapeuta/sesion` | Espacio profesional (en espera y activo) | No verificado | — | — | — | — |
| `/terapeuta/sesion/:appointmentId` | Panel de sesión activa | No verificado | — | — | — | — |
| `/terapeuta/sesion/espera/:appointmentId/:destination` | Sala de espera previa | No verificado | — | — | — | — |
| `/terapeuta/agenda` | Agenda (`Semana` y `Día` + modales) | No verificado | — | — | — | — |
| `/terapeuta/pacientes` | Pacientes (`Listado`, `Expediente` y cierre) | No verificado | — | — | — | — |
| `/terapeuta/reportes` | Reportes (`Lista`, editor, vista previa, plan, PDF) | No verificado | — | — | — | — |
| `/terapeuta/mensajes` | Mensajes (bandeja, hilo y adjuntos) | No verificado | — | — | — | — |
| `/terapeuta/analiticas` | Analíticas (KPIs, barras, evolución fonológica) | No verificado | — | — | — | — |
| `/terapeuta/datos-actividad` | Datos de actividad | No verificado | — | — | — | — |
| `/terapeuta/valoraciones` | Valoraciones (`ComingSoon` vs listado) | No verificado | — | — | — | — |
| `/terapeuta/config` | Configuración (`Perfil`, `Disponibilidad`, `Notificaciones`, `Seguridad`) | No verificado | — | — | — | — |
| `/terapeuta/incidencias` | Incidencias (`Recibidas`, `Enviar`, `Historial`, modales) | No verificado | — | — | — | — |
| Global (`DashLayout`) | `Sidebar`, cabecera, `NotificationCenter`, `MobileTopBar`, `AshhiFloat` | No verificado | — | — | — | — |

### 2.3 Registro de divergencias y resolución en Puerta G1

| ID | Pantalla(s) | Tipo (`Visual` / `Contenido` / `Funcional`) | Qué muestra el entorno local | Qué muestra el entorno desplegado | Hipótesis de causa (desfase de commit, flags `MEET_ENABLED`/`ML_SERVICE_ENABLED`, datos semilla) | Recomendación del agente | Decisión de la persona responsable (G1) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `D-01` | *Por completar si aplica* | — | — | — | — | — | — |
