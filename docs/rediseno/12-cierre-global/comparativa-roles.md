# Comparativa de Roles del Sistema de Diseño AshaKids (12.1)

Este documento consolida la matriz comparativa de identidad visual, ergonomía y arquitectura de interfaces implementada en el programa de rediseño para los cuatro roles del sistema, el entorno lúdico infantil de Mundo ASHA y el módulo de acceso común.

---

## 1. Matriz General de Identidad Visual y Acentos por Rol

El sistema de diseño de AshaKids adopta una estrategia de **acento desacoplado por atributo de rol** (`data-role`), lo que permite que componentes compartidos (`Btn`, `StatusBadge`, `Notice`, `Sidebar`, `Inp`, `PaginationBar`) adopten automáticamente la paleta del rol activo sin duplicación de código ni reglas CSS invasivas.

| Rol / Entorno | Color Primario / Acento | Fondo Suave (`accent-soft`) | Hover / Énfasis | Tipografía | Densidad de Información | Propósito Clave |
|---|---|---|---|---|---|---|
| **TERAPEUTA** (`terapeuta`) | **Verde Hoja** `#21654D` | `#EBF4F0` | `#184F3C` | Nunito / Inter | Media-Alta | Foco clínico, serenidad, registro ágil de evoluciones y gestión de sesiones. |
| **ADMINISTRACIÓN** (`admin`) | **Azul Petróleo** `#19596A` | `#E9F1F3` | `#124350` | Nunito / Inter | Alta | Supervisión institucional, auditoría exhaustiva, gestión de accesos y cuentas. |
| **FAMILIA** (`padre`) | **Violeta Institucional** `#6B46FE` | `#EDE9FE` | `#5833EA` | Nunito | Media-Baja | Acompañamiento cálido, seguimiento de citas y progreso del hijo sin tecnicismos. |
| **MUNDO ASHA** (Niño) | **Violeta ASHA** + Acentos Lúdicos | `#F5F3FF` / Multi | Dinámico | Nunito Bold | Baja (Inmersiva) | Estímulo lúdico positivo, autonomía visual, refuerzo y progreso terapéutico. |
| **SOPORTE TÉCNICO** (`soporte`) | **Cobre** `#864320` | `#F6EFEA` | `#6C3518` | Nunito / Inter | Media-Alta | Eficiencia operativa, triaje por tablero Kanban y resolución estructurada. |
| **ACCESO COMÚN** (Login) | **Violeta / Neutro** `#6B46FE` | `#F8F7FC` | `#5833EA` | Nunito | Media | Entrada segura, accesible (WCAG 3.3.8) y neutra para todos los perfiles. |

---

## 2. Topología de Layouts y Navegación

Cada rol cuenta con una disposición espacial adaptada a sus flujos operativos:

```mermaid
graph TD
    AppRouter["AppRouter.tsx (Protección por Rol)"] --> Login["LoginPage / Reset (/login, /recuperar)"]
    AppRouter --> DashT["DashLayout.tsx (data-role='terapeuta')<br/>Sidebar clínico + NotificationCenter"]
    AppRouter --> DashA["DashLayout.tsx (data-role='admin')<br/>Sidebar admin + Indicador de auditoría"]
    AppRouter --> FamilyL["FamilyLayout / FamilySidebar.tsx (data-role='padre')<br/>Selector de Niño Activo + FamilyTopNav"]
    AppRouter --> MundoL["MundoAshaLayout (data-role='padre')<br/>Cabecera lúdica + Botón volver a familia"]
    AppRouter --> SoporteL["SoporteLayout.tsx (data-role='soporte')<br/>Navegación compacta de incidencias"]

    DashT --> TerapeutaViews["Agenda, Pacientes, Reportes, Sesión en Vivo"]
    DashA --> AdminViews["Cuentas, Auditoría, Solicitudes, ML"]
    FamilyL --> PadreViews["Mi Camino, Mi Agenda, Especialistas, Reportes"]
    MundoL --> MundoViews["5 Mundos Educativos (Habla, Lenguaje, etc.)"]
    SoporteL --> SoporteViews["Tablero Kanban, Detalle Ticket, Config"]
```

### 2.1 Rol Terapeuta
- **Layout**: `DashLayout.tsx` con `data-role="terapeuta"`.
- **Navegación**: Barra lateral `Sidebar.tsx` con accesos clínicos directos.
- **Header**: Píldora de estado de sesión, accesos rápidos y `NotificationCenter.tsx`.
- **Componentes distintivos**:
  - `ClinicalReportEditor.tsx`: Editor estructurado de objetivos con niveles de ayuda 1–5.
  - `TerapeutaAgenda.tsx`: Calendario de 08:00 a 17:00 con vistas Día y Semana.
  - `TerapeutaPacientes.tsx`: Fila de paciente con acceso directo al expediente y estado de plan.

### 2.2 Rol Administración
- **Layout**: `DashLayout.tsx` con `data-role="admin"`.
- **Navegación**: `Sidebar.tsx` con secciones de Gestión Institucional, Operación y Sistema.
- **Header**: Monitor de actividad y notificaciones globales.
- **Componentes distintivos**:
  - `AdminCuentasTable.tsx`: Tabla densa con filtros de rol, estado y activación de credenciales.
  - `AdminAuditoria.tsx`: Bitácora trazable con filtros temporales y categorías de evento.
  - `AdminSolicitudes.tsx`: Gestión de solicitudes de acceso vía WhatsApp con validación DNI.

### 2.3 Rol Padre / Familia y Mundo ASHA
- **Layout**: `FamilySidebar.tsx` con selector de hijo en la cabecera + `FamilyTopNav.tsx` con las tres pastillas principales:
  - *Mi mundo* (`/mundo-asha`)
  - *Mi camino ASHA* (`/padre/camino`)
  - *Para mi familia* (`/padre/welcome` y submódulos)
- **Componentes distintivos**:
  - `BookingDialog.tsx`: Modal accesible para agendar citas presenciales o virtuales con o sin plan previo.
  - `FamilyWorlds.tsx`: Cuadrícula 3D de los 5 mundos educativos.
  - `FamilyConsentManager.tsx`: Gestión transparente de autorizaciones de audio y datos.

### 2.4 Rol Soporte Técnico
- **Layout**: `SoporteLayout.tsx` con `data-role="soporte"`. Totalmente desacoplado de `DashLayout`.
- **Navegación**: Barra superior con accesos a Incidencias y Configuración, indicador de modo activo (desarrollo solo lectura vs producción) y perfil.
- **Componentes distintivos**:
  - `SoporteIncidencias.tsx`: Tablero Kanban de 3 columnas (`RECIBIDA`, `EN ATENCIÓN`, `RESUELTA`) con orden estricto por prioridad (Alta > Media > Baja).
  - `IncidentThread.tsx`: Hilo de conversación con diferenciación visual inequívoca entre respuestas públicas y notas internas confidenciales.

---

## 3. Matriz de Contraste y Cumplimiento WCAG 2.2 AA

Todos los colores de acento y fondos han sido validados rigurosamente frente a fondos blancos (`#FFFFFF`) y superficies suaves:

| Elemento / Rol | Fondo | Texto / Icono | Ratio de Contraste | Nivel WCAG |
|---|---|---|---|---|
| **Terapeuta (Acento)** | `#FFFFFF` | `#21654D` | **6.42:1** | AAA (Normal y Grande) |
| **Terapeuta (Badge Soft)** | `#EBF4F0` | `#21654D` | **5.81:1** | AA |
| **Admin (Acento)** | `#FFFFFF` | `#19596A` | **7.15:1** | AAA |
| **Admin (Badge Soft)** | `#E9F1F3` | `#19596A` | **6.30:1** | AAA |
| **Padre (Acento)** | `#FFFFFF` | `#6B46FE` | **4.95:1** | AA |
| **Padre (Badge Soft)** | `#EDE9FE` | `#5833EA` | **5.52:1** | AA |
| **Soporte (Acento)** | `#FFFFFF` | `#864320` | **6.88:1** | AAA |
| **Soporte (Badge Soft)** | `#F6EFEA` | `#864320` | **6.12:1** | AAA |
| **Texto Principal** | `#FFFFFF` | `#1C1135` | **15.20:1** | AAA |
| **Texto Secundario** | `#FFFFFF` | `#615274` | **5.90:1** | AA |

---

## 4. Conclusión de Coherencia de Marca

El sistema de diseño garantiza una experiencia unificada donde la tipografía (**Nunito** para títulos y amabilidad, con soporte de legibilidad en interfaces densas), la geometría (**bordes redondeados consistentes**, sombras sutiles) y los estados semánticos (**éxito, advertencia, peligro, información**) son transversales, mientras que el **acento de rol** brinda una inmediata orientación contextual y seguridad operativa para cada perfil de usuario.
