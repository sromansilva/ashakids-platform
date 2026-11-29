# Plan de Rediseño de Administración · Fase 8 (Puerta G8)

**Responsable:** Antigravity  
**Fecha de inicio:** 29 de noviembre de 2026  
**Rama activa:** `feat/rediseno-admin`  
**Color institucional del rol:** Azul Petróleo (`#19596A` / `--ak-accent` bajo `[data-role="admin"]`)  
**Tinte suave:** Niebla (`#E3EFF1` / `--ak-accent-soft`)

---

## 1. Objetivos del Rol ADMIN

El rol de **Administración** coordina la operación institucional, financiera, técnica y de soporte de AshaKids.
A diferencia del rol Terapeuta (centrado en la atención clínica) y Familia (centrado en el acompañamiento lúdico), el portal de Administración requiere:

1. **Alta Densidad de Información:** Visualización rápida y filtrado eficiente de grandes volúmenes de datos (cuentas, citas, eventos de auditoría, solicitudes).
2. **Jerarquía Visual y Control:** Filtros claros, búsqueda instantánea, paginación consistente y estados con tipografía tabular (`tabular-nums`).
3. **Acciones Críticas Seguras:** Acciones irreversibles o destructivas (baja de usuarios, rechazo de solicitudes, revocación de accesos) con diálogos modales de confirmación explícita mediante `Dialog.tsx`.
4. **Cero Regresiones en Roles Hermanos:**
   - Mantener el aislamiento estricto de Terapeuta (verde hoja `#21654D`), Familia (violeta `#6B46FE`) y Soporte (cobre `#864320`).
   - `OperationalDashboard.tsx` en `mode === "admin"` se estiliza con azul petróleo sin alterar el modo terapeuta.

---

## 2. Mapa de Pantallas y Rutas de Administración

| Pantalla | Archivo | Tipo de Vista | Prioridad |
| :--- | :--- | :--- | :---: |
| **8.1 Cuentas** | `AdminCuentas.tsx` | Gestión de tutores y especialistas, activación, filtros | **Piloto 1** |
| **8.2 Auditoría** | `AdminAuditoria.tsx` | Bitácora densa de eventos (actor, acción, fecha, IP) | **Piloto 2** |
| **8.3 Solicitudes** | `AdminSolicitudes.tsx` | Flujo de revisión y aprobación de solicitudes de acceso | **Piloto 3** |
| **8.4 Inicio / Dashboard** | `OperationalDashboard.tsx` (`mode="admin"`) | Métricas globales de la plataforma, accesos rápidos | Extensión |
| **8.5 Citas y Sesiones** | `AdminCitas.tsx`, `AdminSesiones.tsx` | Monitoreo operativo y supervisión de sesiones | Extensión |
| **8.6 Pacientes y Usuarios** | `AdminPacientes.tsx`, `AdminUsuarios.tsx` | Directorio integral con búsqueda y filtros | Extensión |
| **8.7 Contenido y ML** | `AdminContenido.tsx`, `AdminML.tsx`, `AdminConfig.tsx` | Recursos, gestión de modelos y ajustes globales | Extensión |

---

## 3. Estrategia de Implementación por Fases de la Puerta G8

### Etapa 1: Pilotos Centrales (8.1, 8.2, 8.3)
1. **Piloto 8.1 Cuentas (`AdminCuentas.tsx`):**
   - Tabla densa con avatares, roles, estado activo/inactivo con `StatusBadge`.
   - Modales de creación de terapeuta y activación familiar con tokens `ak-`.
   - Búsqueda en vivo y pestañas de filtrado (Todos, Terapeutas, Tutores).
2. **Piloto 8.2 Auditoría (`AdminAuditoria.tsx`):**
   - Tabla estructurada de eventos con fecha/hora en `tabular-nums`.
   - Badges de severidad/acción (LOGIN, UPDATE, CREATE, DELETE).
   - Paginador accesible y selector de rango de fechas.
3. **Piloto 8.3 Solicitudes (`AdminSolicitudes.tsx`):**
   - Bandeja de solicitudes de acceso procedentes del chatbot de WhatsApp / formulario público.
   - Acciones diferenciadas: Aprobar (crea cuenta padre) vs. Rechazar (con motivo).

### Etapa 2: Extensión al Resto del Portal (8.4 - 8.7)
- Unificación del dashboard operativo en modo admin.
- Tablas de citas, sesiones, pacientes y supervisión del microservicio ML.

### Etapa 3: Verificación Integral (Puerta G8)
- Suite de pruebas de componentes y enrutamiento en verde.
- Comprobación de que `OperationalDashboard.tsx` y `Sidebar.tsx` mantienen su comportamiento perfecto en `TERAPEUTA`.
- Auditoría de accesibilidad WCAG 2.2 AA (contraste de azul petróleo `#19596A` > 4.5:1).
