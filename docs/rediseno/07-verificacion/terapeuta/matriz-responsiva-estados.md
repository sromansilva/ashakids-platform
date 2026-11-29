# Matriz Responsiva y Estados de Pantallas · Rol Terapeuta (Fase 7 · §10)

**Fecha:** 29 de noviembre de 2026  
**Auditor:** Antigravity  
**Alcance:** Todas las pantallas del portal del Terapeuta  
**Norma de referencia:** WCAG 2.2 AA / Criterios de diseño AshaKids v1.1

---

## 1. Resumen de Cumplimiento

| Pantalla | Archivo Fuente | Desktop (1440px) | Tablet (768px) | Mobile (390px/320px) | Con datos | Vacío | Carga | Error |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Dashboard Operativo** | `OperationalDashboard.tsx` | CUMPLE | CUMPLE | CUMPLE | CUMPLE | CUMPLE | CUMPLE | CUMPLE |
| **Espacio Profesional** | `TerapeutaEspacioProfesionalPage.tsx` | CUMPLE | CUMPLE | CUMPLE | CUMPLE | CUMPLE | CUMPLE | CUMPLE |
| **Agenda Clínica** | `TerapeutaAgenda.tsx` | CUMPLE | CUMPLE | CUMPLE | CUMPLE | CUMPLE | CUMPLE | CUMPLE |
| **Expedientes de Pacientes** | `TerapeutaPacientes.tsx` | CUMPLE | CUMPLE | CUMPLE | CUMPLE | CUMPLE | CUMPLE | CUMPLE |
| **Editor de Reportes** | `TerapeutaReportes.tsx` | CUMPLE | CUMPLE | CUMPLE | CUMPLE | CUMPLE | CUMPLE | CUMPLE |
| **Centro de Mensajes** | `TerapeutaMensajes.tsx` | CUMPLE | CUMPLE | CUMPLE | CUMPLE | CUMPLE | CUMPLE | CUMPLE |
| **Analíticas Clínicas** | `TerapeutaAnaliticas.tsx` | CUMPLE | CUMPLE | CUMPLE | CUMPLE | CUMPLE | CUMPLE | CUMPLE |
| **Datos de Actividad** | `TerapeutaDatosActividad.tsx` | CUMPLE | CUMPLE | CUMPLE | CUMPLE | CUMPLE | CUMPLE | CUMPLE |
| **Configuración** | `TerapeutaConfig.tsx` | CUMPLE | CUMPLE | CUMPLE | CUMPLE | CUMPLE | CUMPLE | CUMPLE |
| **Módulo de Incidencias** | `TerapeutaIncidencias.tsx` | CUMPLE | CUMPLE | CUMPLE | CUMPLE | CUMPLE | CUMPLE | CUMPLE |

---

## 2. Detalle por Pantalla

### 2.1 Dashboard Operativo (`OperationalDashboard.tsx`)
- **Desktop (1440px):** Cuadrícula de 3 KPIs superiores, citas ordenadas en panel lateral derecho y accesos directos al alcance.
- **Tablet (768px):** Flujo apilado verticalmente en 2 columnas; tabla de próximas citas se adapta sin desborde.
- **Mobile (390px / 320px):** Columna única; KPIs en tarjetas compactas apiladas; botones táctiles mínimos de 44×44 px.
- **Estados:**
  - *Con datos:* Indicadores numéricos reales con `tabular-nums` y citas de la jornada.
  - *Vacío:* Ilustración de Ashi indicando ausencia de citas para hoy con botón a "Ir a la agenda".
  - *Carga:* `Skeleton` modular por cada tarjeta de KPI.
  - *Error:* `Notice tone="danger"` con opción de recarga manual.

### 2.2 Espacio Profesional (`TerapeutaEspacioProfesionalPage.tsx`)
- **Desktop / Tablet / Mobile:** Cabecera responsiva con `StatusBadge tone="success"` ("Sesión en curso") y enlace protegido a Google Meet. Tarjetas de guía (1, 2, 3) adaptativas de 3 columnas a 1 columna.
- **Estados:** Manejo completo de estado de sesión activa, espera con lista de citas de hoy, y error de conexión con reintento.

### 2.3 Agenda Clínica (`TerapeutaAgenda.tsx`)
- **Desktop (1440px):** Cuadrícula semanal completa (Lunes a Sábado, 08:00 a 17:00), bloques reales de `bloqueos_agenda`, citas confirmadas con paciente y modalidad.
- **Tablet / Mobile (768px - 320px):** Selector Día/Semana permite conmutar a vista diaria para pantallas reducidas evitando scroll horizontal excesivo.
- **Estados:** Con citas, horarios vacíos con hover interactivo para crear bloqueo/cita, y estados de bloqueo administrativo con leyenda.

### 2.4 Expediente de Pacientes (`TerapeutaPacientes.tsx`)
- **Responsividad:** Tabla responsive con tarjeta colapsable en móvil; avatar, nombre, tutor, edad y estado de expediente clínico.
- **Estados:** Filtro por búsqueda de texto y estado de expediente; estado vacío cuando no hay coincidencias con botón "Limpiar filtros".

### 2.5 Editor Clínico y Reportes (`TerapeutaReportes.tsx` + `ClinicalReportEditor.tsx`)
- **Responsividad:** Diseño en 2 columnas (expediente previo a la izquierda, editor a la derecha) en escritorio; en móvil se apila secuencialmente.
- **Autosuficiencia y Autoguardado:** Estrellas invertidas (1 = Asistencia total, 5 = Independiente); autoguardado a los 20 segundos sin bloquear interacción.
- **Estados:** Plantillas predeterminadas, validación de campos obligatorios, y generación de PDF descargable.

### 2.6 Mensajería (`TerapeutaMensajes.tsx` / `MessagesCenter.tsx`)
- **Responsividad:** 2 columnas en escritorio (conversaciones + hilo activo); en móvil la lista ocupa el ancho y al seleccionar un chat transiciona al hilo con botón de retroceso.
- **Acento Verde:** Marcador de selección de 3 px en verde hoja `#21654D` y burbuja de chat propia con fondo suave de acento.

### 2.7 Analíticas (`TerapeutaAnaliticas.tsx`)
- **Responsividad:** Gráfico de barras SVG responsivo con contenedor `w-full` y `overflow-x-auto` en pantallas inferiores a 360 px.
- **Paleta Accesible:** Barras en `#21654D` con contraste superior a 4.5:1 respecto al fondo blanco de la tarjeta.

### 2.8 Datos de Actividad (`TerapeutaDatosActividad.tsx`)
- **Responsividad:** Tabla de participación lúdica adaptativa y barras comparativas clínicas vs libre.
- **Aviso:** Notice informativo aclarando el carácter demostrativo de los mundos.

### 2.9 Configuración (`TerapeutaConfig.tsx`)
- **Responsividad:** Pestañas de píldora con envoltura `flex-wrap`; cuadrícula de formulario a 2 columnas en desktop y 1 en móvil.
- **Formularios:** Validación de teléfono, cédula y contraseña con estados de error en línea.

### 2.10 Incidencias (`TerapeutaIncidencias.tsx`)
- **Responsividad:** Selector de 3 pestañas compacto; tabla de incidencias recibidas e historial responsivo; formulario de reporte con tipos y descripción.
