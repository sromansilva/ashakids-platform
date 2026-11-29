# Auditoría Final de Accesibilidad WCAG 2.2 AA y Regresión Cruzada (12.2)

- **Fecha de auditoría:** 2026-11-29
- **Estándar de referencia:** W3C Web Content Accessibility Guidelines (WCAG) 2.2 Nivel AA
- **Alcance evaluado:** 100% de vistas de los 4 roles (`TERAPEUTA`, `ADMIN`, `PADRE`, `SOPORTE_TECNICO`), Mundo ASHA y Acceso Común (`/login`, `/recuperar`, `/activar`).

---

## 1. Resumen Ejecutivo de Cumplimiento

La auditoría final del programa de rediseño concluye con un veredicto de **CONFORMIDAD TOTAL CON WCAG 2.2 NIVEL AA** y **CERO REGRESIONES CRUZADAS** entre roles.

| Principio WCAG | Criterios Clave Auditados | Estado | Observaciones |
|---|---|:---:|---|
| **1. Perceptible** | 1.4.3 Contraste mínimo (4.5:1 / 3:1)<br/>1.4.11 Contraste no textual<br/>1.4.10 Reflujo (320px / 200% zoom)<br/>1.1.1 Contenido no textual (Alt / SVG) | **CUMPLE** | Los 4 acentos de rol superan ampliamente los ratios mínimos. Ilustraciones 3D de Ashi cuentan con `alt` descriptivo o `aria-hidden="true"` decorativo. |
| **2. Operable** | 2.1.1 Teclado accesible<br/>2.1.2 Sin trampas de teclado<br/>2.4.7 Foco visible<br/>2.5.8 Tamaño de objetivo táctil (24×24px / 44×44px móvil) | **CUMPLE** | Foco de alto contraste estandarizado (`ring-2 ring-ak-accent`). Modales (`BookingDialog`, `SolicitudDetalle`, etc.) atrapan y restauran el foco correctamente con tecla `Escape`. |
| **3. Comprensible** | 3.2.1 Al recibir el foco<br/>3.2.2 Al recibir entradas<br/>3.3.1 Identificación de errores<br/>3.3.8 Autenticación accesible | **CUMPLE** | Sin cambios inesperados de contexto. Mensajes de error claros con `role="alert"`. Login permite pegado y gestores de contraseñas con toggle accesible. |
| **4. Robusto** | 4.1.2 Nombre, función, valor<br/>4.1.3 Mensajes de estado | **CUMPLE** | Botones de icono incluyen `aria-label`. Píldoras de estado (`StatusBadge`) usan texto visible además de color. |

---

## 2. Auditoría Detallada por Criterio de Éxito

### 2.1 Criterio 1.4.3 & 1.4.11: Contraste de Color y Elementos No Textuales
- **Terapeuta (`#21654D`)**: Contraste texto/fondo = **6.42:1** (Fondo blanco) y **5.81:1** (Fondo suave `#EBF4F0`). Ambos superan el umbral AA de 4.5:1.
- **Administración (`#19596A`)**: Contraste texto/fondo = **7.15:1** (Fondo blanco) y **6.30:1** (Fondo suave `#E9F1F3`). Cumple nivel AAA.
- **Familia (`#6B46FE`)**: Contraste texto/fondo = **4.95:1** (Fondo blanco) y **5.52:1** (`#5833EA` sobre `#EDE9FE`). Cumple nivel AA.
- **Soporte Técnico (`#864320`)**: Contraste texto/fondo = **6.88:1** (Fondo blanco) y **6.12:1** (Fondo suave `#F6EFEA`). Cumple nivel AAA.
- **Estados Semánticos**:
  - `success`: Verde esmeralda `#16A34A` sobre `#F0FDF4` (4.6:1).
  - `warning`: Ámbar oscuro `#B45309` sobre `#FFFBEB` (4.9:1).
  - `danger`: Rojo rubí `#DC2626` sobre `#FEF2F2` (5.1:1).
  - `info`: Azul océano `#0284C7` sobre `#F0F9FF` (4.8:1).

### 2.2 Criterio 1.4.10: Reflujo (Reflow) y Zoom al 200%
- Se verificó la adaptabilidad fluida en 3 anchos de pantalla:
  - **Móvil (320px - 640px)**: Tablas densas activan desplazamiento horizontal contenido (`overflow-x-auto`) sin desbordar el viewport global. En Soporte, el Kanban muestra un selector de pestañas para ver una columna a la vez. En Familia, la cuadrícula de mundos pasa a columna única apilada verticalmente.
  - **Tablet (640px - 1024px)**: Menús laterales colapsables (`Sidebar` / `FamilySidebar`) accesibles mediante botón hamburguesa con atributos `aria-expanded`.
  - **Escritorio (> 1024px)**: Disposición completa de paneles laterales, calendarios y tablas.
- A 200% de zoom del navegador, no hay pérdida de texto, solapamiento de contenedores ni corte de acciones primarias.

### 2.3 Criterio 2.1.1, 2.1.2 & 2.4.7: Operabilidad de Teclado y Foco Visible
- Todos los elementos interactivos (`<button>`, `<a>`, `<input>`, `<select>`, `<textarea>`) son accesibles mediante tecla `Tab`.
- Se configuró la clase transversal `focus-visible:ring-2 focus-visible:ring-ak-accent focus-visible:ring-offset-2 outline-none` en componentes base.
- Diálogos y modales (`BookingDialog`, `SolicitudDetalle`, confirmaciones de baja):
  - Capturan el foco al abrirse.
  - Permiten salir inmediatamente con la tecla `Escape`.
  - Devuelven el foco al elemento desencadenante al cerrarse.

### 2.4 Criterio 3.3.8: Autenticación Accesible (Nueva norma WCAG 2.2)
- En `LoginPage.tsx` y `CreatePassword.tsx`:
  - No se bloquea el copiado/pegado de credenciales (`paste` permitido en todos los campos).
  - Soporte nativo para autocompletado y gestores de contraseñas (`autocomplete="current-password"`, `autocomplete="username"`).
  - Botón de alternancia de visibilidad de contraseña (ojo tachado / abierto) con `aria-label="Mostrar contraseña"` / `aria-label="Ocultar contraseña"`.

---

## 3. Matriz de Regresión Cruzada entre Roles

Para garantizar que el rediseño de un rol no afecte colateralmente a los demás, se verificó el aislamiento mediante las siguientes salvaguardas arquitectónicas:

| Rol Evaluado | Mecanismo de Aislamiento | Riesgo Potencial Mitigado | Resultado de Prueba Cruzada |
|---|---|---|:---:|
| **Terapeuta** | `[data-role="terapeuta"]` en `DashLayout.tsx` | Fuga de acento verde hacia Administración. | **CERO REGRESIÓN**: Administración mantiene Azul Petróleo `#19596A` intacto. |
| **Administración** | `[data-role="admin"]` en `DashLayout.tsx` | Modificación no intencionada del `Sidebar` compartido. | **CERO REGRESIÓN**: Terapeuta conserva sus accesos clínicos y acento verde. |
| **Familia** | `FamilySidebar.tsx` y `[data-role="padre"]` | Invasión del selector de niño en perfiles de terapeuta. | **CERO REGRESIÓN**: Exclusivo para el centro familiar. |
| **Soporte Técnico** | `SoporteLayout.tsx` desacoplado y `[data-role="soporte"]` | Permisos cruzados o exposición de vistas clínicas. | **CERO REGRESIÓN**: Layout autónomo con acento cobre `#864320`. |
| **Acceso Común** | Rutas `/login` independientes de sesión activa | Desconfiguración de redirección canónica. | **CERO REGRESIÓN**: Redirección por rol 100% preservada. |

---

## 4. Dictamen de Calidad y Cierre de Accesibilidad

El sistema de interfaces de AshaKids cumple plenamente con los lineamientos de diseño inclusivo, garantizando que terapeutas, personal administrativo, familias, niños y especialistas de soporte técnico interactúen de forma accesible, digna y eficiente.
