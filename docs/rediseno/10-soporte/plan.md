# Plan de la Fase 10: Portal de Soporte Técnico (Gate G10)

## 1. Visión y Objetivos

La **Fase 10: Soporte Técnico** rediseña y moderniza el portal del equipo de soporte bajo la identidad oficial **Cobre (`#864320`)** y acento suave arcilla (`#F8EAE1`).

### Contexto del Rol:
- **Rol Técnico:** `SOPORTE_TECNICO` (panel aislado para incidencias técnicas, sin acceso clínico ni administrativo).
- **Rutas Principales:**
  - `/soporte`: Redirección y panel de incidencias técnicas.
  - `/soporte/incidencias`: Bandeja Kanban de tickets con estados `RECIBIDA` (Nuevo), `EN ATENCIÓN` (En proceso) y `RESUELTA` (Resuelto).
  - `/soporte/incidencias/:id`: Detalle del ticket, hilo de respuestas públicas («Visible para el solicitante») y notas internas («Nota interna · solo soporte»).
  - `/soporte/config`: Configuración de cuenta y seguridad del técnico de soporte.
- **Paleta Oficial:**
  - **Acento Cobre:** `--ak-accent: var(--ak-copper-600)` (`#864320`)
  - **Acento Suave:** `--ak-accent-soft: var(--ak-copper-100)` (`#F8EAE1`)
  - **Acento Hover:** `--ak-accent-hover: var(--ak-copper-700)` (`#6B3418`)
  - **Foco:** `--ak-focus: var(--ak-copper-600)`
- **Escala de Prioridades (Independiente del color de acento):**
  - **↑ Alta (3):** Rojo oscuro sobre fondo rosa suave (`text-rose-700 bg-rose-50 border-rose-200`).
  - **— Media (2):** Ocre sobre ámbar suave (`text-amber-800 bg-amber-50 border-amber-200`).
  - **↓ Baja (1):** Azul sobre celeste suave (`text-sky-700 bg-sky-50 border-sky-200`).
  - *Regla inviolable:* La prioridad y el estado nunca dependen exclusivamente del color; siempre llevan icono, forma y texto explícito.

---

## 2. Pilotos Troncales (Fase 10 Pilotos)

| Piloto | Vistas / Componentes | Foco de Modernización |
| :--- | :--- | :--- |
| **10.1 Bandeja Kanban** | `SoporteIncidencias.tsx`, `SoporteKanban.tsx` | Columnas `RECIBIDA`, `EN ATENCIÓN`, `RESUELTA`. En escritorio, columnas simultáneas con conteos; en móvil, selector de pestaña por columna. Ordenamiento estricto por prioridad (Alta precede a Media y Baja). Búsqueda y filtros rápidos accesibles por teclado. |
| **10.2 Detalle de Ticket y Notas** | `SoporteDetalle.tsx`, `SoporteCompositor.tsx` | Tratamiento visual nítido y diferenciado entre respuestas públicas («Visible para el solicitante») y notas internas («Nota interna · solo soporte»). Selector de modo de mensaje inequívoco antes del envío. Transiciones de estado con confirmación. |

---

## 3. Extensión y Cobertura (Fase 10 Extensión)

- **10.3 Perfil y Configuración:** `SoporteConfig.tsx` (datos de usuario de soporte, cambio de contraseña individual, validación de seguridad).
- **10.4 Shell y Layout:** `DashLayout.tsx` (avatar, encabezado y navegación de soporte vinculados al acento cobre).

---

## 4. Reglas Inviolables y Restricciones Específicas

1. **Intocabilidad de API:** La API `/api/v1/soporte/incidencias` y los módulos backend `modules/soporte` e `modules/incidencias` permanecen intactos.
2. **Aislamiento de Privacidad:** Las notas internas nunca deben exponerse al solicitante (rol `PADRE` o `TERAPEUTA`).
3. **Presupuesto de Líneas:** Todo archivo nuevo o modificado debe mantenerse `<= 500 líneas` (`check:frontend`).
4. **Cero Regresiones:** Ningún cambio debe afectar los portales previamente cerrados: `TERAPEUTA` (`#21654D`), `ADMIN` (`#19596A`) y `PADRE` (`#6B46FE`).

---

## 5. Criterios de Aceptación (Gate G10)

1. `npm --prefix frontend run check:frontend` aprueba con 0 infracciones de límite de líneas e imports.
2. `npm run typecheck` aprueba con 0 errores en frontend y backend.
3. `npm --prefix frontend run test:routing` aprueba el 100% de rutas.
4. `npm --prefix frontend run test:components` aprueba las 66 suites y más de 600 tests.
5. `npm --prefix backend run test:soporte` y `test:auth-soporte` aprueban cleanly.
6. `npm run build` genera compilación limpia en modo producción.
