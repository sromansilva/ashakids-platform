# Plan de Extensión de Terapeuta (Fase 6 · §9)

**Responsable:** Antigravity  
**Fecha:** 29 de noviembre de 2026  
**Base:** Tokens v1.1 (G3/G5), componentes comunes (`Btn`, `StatusBadge`, `Field`, `FormControls`, `Dialog`, `Tabs`, `StateViews`, `StatTile`), armazón del portal validado y diseño bajo `[data-role="terapeuta"]`.

---

## 1. Alcance y Orden de Implementación

Siguiendo el orden de prioridad por frecuencia de uso y dependencias definido en `PLAN.md`:

| Pantalla | Archivo principal | Componentes clave a aplicar | Prioridad |
| :--- | :--- | :--- | :--- |
| **6.1 Dashboard Operativo** | `OperationalDashboard.tsx` | `StatTile`, `StatusBadge`, `Btn`, `Skeleton`, `EmptyState`, marcador de selección | Inmediata |
| **6.2 Espacio Profesional** | `TerapeutaEspacioProfesionalPage.tsx`, `ActiveSessionOverview.tsx` | Controles de sesión, enlaces Meet protegidos, `StatusBadge`, `Notice`, `Btn` primario verde hoja | Inmediata |
| **6.3 Mensajes** | `TerapeutaMensajes.tsx` | Lista de conversaciones con marcador de selección, compositor accesible | Media |
| **6.4 Analíticas** | `TerapeutaAnaliticas.tsx` | `StatTile` jerárquicos, gráficas con paleta contrastada | Media |
| **6.5 Datos de Actividad** | `TerapeutaDatosActividad.tsx` | Tabla estructurada con `tabular-nums`, barras accesibles sin degradados | Media |
| **6.6 Configuración e Incidencias** | `TerapeutaConfig.tsx`, `TerapeutaIncidencias.tsx` | `Tabs`, `Field`, `FormControls`, `StatusBadge` | Final |

---

## 2. Reglas de Implementación en Fase 6

1. **Aislamiento de Rol:** Todo cambio de estilo vive bajo `[data-role="terapeuta"]` o clases con prefijos de tokens `ak-`. Los roles `ADMIN`, `PADRE` y `SOPORTE_TECNICO` no reciben impacto.
2. **Cero colores hex o clases de paleta directa no tokenizadas:** Usar exclusivamente tokens del sistema (`--ak-accent`, `--ak-surface-card`, `--ak-text-primary`, `--ak-border-subtle`, etc.).
3. **Estados completos obligatorios:** Toda vista debe manejar:
   - Datos reales / poblados.
   - Estado vacío (`EmptyState` con acción de salida).
   - Estado de carga (`Skeleton`).
   - Estado de error (`ErrorState` con opción de reintentar).
4. **Respeto a Reglas Clínicas e Integridad:**
   - No alterar contratos de API ni endpoints.
   - Mantener intactas las etiquetas obligatorias de ML: *«Indicador de apoyo · sin validación clínica»*.
   - Mantener la puerta de Google Meet y los tiempos de ventana horaria vigentes.
5. **Verificación Continua:**
   - En cada pantalla completada: `npm run typecheck`, `npm --prefix frontend run check:frontend` y tests específicos.
