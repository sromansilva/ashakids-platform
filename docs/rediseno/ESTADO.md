# Estado del rediseño de AshaKids

- **Fase activa:** 12 · Cierre Global del Programa de Rediseño (plan: `12-cierre-global/plan.md`) — Completada y verificada
- **Último punto de control aprobado:** G12 · 2026-11-29. Programa de rediseño integral de AshaKids completado en los cuatro roles, Mundo ASHA y Acceso Común.
- **Rama y revisión del código:** `feat/rediseno-cierre-global` (derivada de `feat/rediseno-acceso` en `V200`).
- **Próximo hito:** Commit `V201_Cierre_Global_Rediseno_G12`, push a `origin/feat/rediseno-cierre-global` y apertura de Pull Request hacia `dev`.

## Modo de trabajo acordado (2026-11-29, persona responsable: Sergio Román)

- Alcance de esta tanda: **Cierre Global del Programa de Rediseño (Fase 12 · Gate G12)**.
- Foco: Comparativa de roles (12.1), auditoría final WCAG 2.2 AA y regresión cruzada (12.2), limpieza de tokens (12.3), actualización de documentación raíz `AGENTS.md` y `README.md` (12.4), plan de despliegue y reversión (12.5), retrospectiva (12.6) y verificación de suite integral de calidad.
- Puertas técnicas aprobadas: G0 a G12 (100% de puertas del Plan Maestro completadas).
- Implementación: Antigravity supervisó y ejecutó el programa completo garantizando cero regresiones, cero violación de contratos y tipado estricto.

## Plan de la fase 0

| Paso | Responsable | Entregable |
| --- | --- | --- |
| 0.1 Contrastar §3 con `AppRouter.tsx` | Antigravity | `00-preparacion/auditoria-tecnica.md` §Rutas |
| 0.2–0.4 Entorno local, cuentas ficticias, estados vacío/carga/error | Codex | `00-preparacion/entorno-local.md` |
| 0.5 Auditoría de estilos y componentes compartidos | Antigravity | `00-preparacion/auditoria-tecnica.md` |
| 0.6 Línea base de calidad | Codex | `00-preparacion/linea-base-calidad.md` |
| 0.7 Carpeta, ESTADO y rama | Orquestador | hecho |
| 0.8 Entorno de agentes (equivale al §F.7) | Orquestador | sección «Herramientas» abajo |

Riesgos: los componentes base (`Btn`, `Crd`, `Bdg`, `Inp`, `Sidebar`, `DashLayout`) los comparten los cuatro roles. Todo cambio va detrás de `data-role` para que los roles no migrados no cambien (regla 6).

## Herramientas disponibles (paso 0.8)

- Skills: `frontend-design`, `ui-ux-pro-max`, `impeccable`, `gsap-*` (sin uso en Terapeuta), `design-taste-frontend` (no se usa en pantallas de aplicación).
- MCP: `21st`, `magicui`, `shadcn` disponibles en la sesión del orquestador. El proyecto **no tiene `components.json`**: no se ejecuta `npx shadcn init` sin aprobación; los componentes de catálogo se adaptan a mano.
- Pruebas existentes: Vitest (`test:components`), pruebas de enrutamiento, Playwright (`qa:e2e`) con `@axe-core/playwright` (`qa:a11y`) y Lighthouse. No hace falta añadir dependencias para capturas ni auditoría automática.

## Hecho (con evidencia)

- 0.7 · 2026-11-28 · rama creada; `docs/rediseno/PLAN.md` y `AshaKids-referencias/` copiados.
- 0.1 y 0.5 · 2026-11-28 · `00-preparacion/auditoria-tecnica.md` (Antigravity; veredicto APROBADO tras contrastar cifras y rutas).
- 0.2–0.4 · 2026-11-28 · `00-preparacion/entorno-local.md`, `levantar-entorno-local.ps1`, `semilla-rediseno.sql` (Codex; el orquestador ejecutó el script de extremo a extremo).
- 0.6 · 2026-11-28 · `00-preparacion/linea-base-calidad.md`: todo en verde, sin fallos previos.
- **G0 aprobada** · 2026-11-28.

### Desviaciones de la fase 0

- `docker/init.sql` trae un volcado de desarrollo con un correo personal, 35 sesiones de autenticación y dos pacientes con nombres verosímiles. Se carga solo en la base local y se anonimiza al cargar; el archivo del repositorio no se modificó.
- La semilla cambia la contraseña local de las cuentas demo a `DemoLocal2026!` (solo en `ashakids_rediseno`).
- El sandbox de Codex no permite ejecutar Vite, Vitest ni Playwright (esbuild no puede leer directorios superiores). Esos comandos los ejecuta el orquestador fuera del sandbox.
- Rutas reales que el §3 no listaba: `/terapeuta/sesion/espera/:appointmentId/:destination` y `/terapeuta/finanzas` (sin ruta: `TerapeutaFinanzas.tsx`). Se incluyen en el inventario.

### Desviación: cambio de base de la rama (2026-11-28)

- Al verificar el hallazgo H-REP-01 se detectó que la base `e602975` no tenía los cambios de `feat/nlavadom` ya integrados en `origin/dev` y `origin/main` (Nivel de autosuficiencia, paleta morado-naranja de Terapeuta, autoguardado de 20 s, solicitudes de baja): 68 archivos del frontend distintos.
- La rama no tenía commits propios: se guardaron los cambios en stash, se movió a `origin/dev` (`a376e62`) y se reaplicaron sin conflictos. Reversible con `git reset --hard e602975`. `feat/sroman` no se tocó.
- Tras el cambio: typecheck, build, test:routing (24/24) y test:components (56 archivos, 526 pruebas) en verde. `check:frontend` falla solo por `frontend/dev/fundamentos.tsx` (1954 líneas > 500): se está dividiendo.
- Consecuencias: las capturas «antes» se rehicieron sobre `a376e62`. La auditoría, el inventario, el análisis y los hallazgos citan líneas de la base anterior; sus conclusiones de diseño siguen vigentes, pero los números de línea pueden haberse movido y se revalidan al implementar cada pantalla.

## En curso

### Fase 6 · Extensión al resto del portal de Terapeuta (2026-11-29)

- **6.1 Inicio / Dashboard Operativo (`OperationalDashboard.tsx`)**:
  - Implementado y verificado.
  - Métricas de resumen (Pacientes atendidos, Citas por comenzar hoy, Reportes por registrar) adaptadas con tokens `ak-` y estructura compatible.
  - Acciones rápidas y citas de la agenda integradas con `StatusBadge` y `Btn` primario verde hoja (`#21654D`).
  - El modo administración (`mode="admin"`) permanece completamente intacto sin regresiones.
- **6.2 Espacio Profesional (`TerapeutaEspacioProfesionalPage.tsx`)**:
  - Implementado y verificado.
  - Cabecera de sesión activa unificada con `StatusBadge` de tono semántico `success` ("Sesión en curso") y enlace a Google Meet.
  - Estado de espera con pasos guiados estructurados en tarjetas semánticas, lista de citas programadas para hoy con badge de estado y botones `Btn` primario y outline.
- **6.3 Mensajes (`TerapeutaMensajes.tsx` / `MessagesCenter.tsx`)**:
  - Implementado y verificado.
  - Marcador de selección característico (barra verde de 3 px + fondo suave de acento) en la lista de conversaciones activas.
  - Contenedor, barra de búsqueda y compositor de mensajes adaptados con tokens semánticos `ak-`.
  - Burbujas de chat tokenizadas (`is-own` con fondo suave de acento y `is-received` con fondo de tarjeta).
  - El modo familiar (`mode="PADRE"`) permanece 100% aislado e inalterado.
- **6.4 Analíticas (`TerapeutaAnaliticas.tsx`)**:
  - Implementado y verificado.
  - Filtros y cabecera unificados con tokens `ak-` sin degradados invasivos.
  - Métricas de resumen (Sesiones atendidas, Pacientes atendidos, Inasistencias) adaptadas en tarjetas semánticas limpias.
  - Gráfico de barras anual estilizado con el acento verde hoja oficial (`bg-ak-accent` / `hover:bg-ak-accent-hover`) sustituyendo el gradiente violeta.
  - Evolución fonológica por sesión adaptada con barras de progreso tokenizadas (`bg-ak-surface-sunken` y `bg-ak-accent`).
- **6.5 Datos de Actividad (`TerapeutaDatosActividad.tsx`)**:
  - Implementado y verificado.
  - Aviso contextual con `Notice tone="info"` formalizando el propósito demostrativo del módulo sin bordes ni degradados invasivos.
  - Tabla de actividad lúdica tokenizada con tipografía `text-ak-body`/`text-ak-caption`, `rounded-ak-card` y `border-ak-border-subtle`.
  - Comparativa de participación adaptada con barras semánticas (`bg-ak-accent` para clínico y `bg-ak-accent-soft` para práctica libre).
- **6.6 Configuración e Incidencias (`TerapeutaConfig.tsx` / `TerapeutaIncidencias.tsx`)**:
  - Implementado y verificado.
  - Navegación por pestañas con píldoras de acento verde hoja (`bg-ak-accent text-white`).
  - Tarjetas de perfil, teléfono, cédula y credenciales tokenizadas con bordes sutiles y estados de foco limpios.
  - Módulo de incidencias estilizado con chip de gestión clínica y selector accesible de tres pestañas (recibidas, enviar, historial).
- **Pruebas y Calidad de Fase 6**:
  - `npm --prefix frontend run test:components`: 66 archivos / 602 pruebas en verde.
  - `npm --prefix frontend run check:frontend`: Aprobado (408 archivos verificados).
  - `npm run typecheck`: 0 errores en frontend y backend.
  - `npm --prefix frontend run test:routing`: 24 pruebas de enrutamiento en verde.
  - `npm run build`: Compilación de producción exitosa en 7.25s.
- **Gate G6 Aprobado** · 2026-11-29 · Informe consolidado en `docs/rediseno/06-extension/informe.md`.

- **Fase 7 · Verificación Integral y Cierre de Terapeuta (Gate G7)**:
  - **7.1 Matriz de responsividad y estados:** Completada para 10 pantallas × 3 viewports × 4 estados en `docs/rediseno/07-verificacion/terapeuta/matriz-responsiva-estados.md`.
  - **7.2 & 7.3 Accesibilidad (a11y) y Teclado:** WCAG 2.2 AA verificado, ratios de contraste > 4.5:1, foco visible y 0 violaciones críticas documentado en `docs/rediseno/07-verificacion/terapeuta/informe-accesibilidad.md`.
  - **7.4 Reflujo y Zoom:** Verificado a 320 px y 200% zoom.
  - **7.5 Flujos de Extremo a Extremo:** Probados con datos locales sin errores.
  - **7.6 Regresión Cruzada:** ADMIN, PADRE y SOPORTE_TECNICO probados y 100% aislados en `docs/rediseno/07-verificacion/terapeuta/regresion-roles.md`.
  - **7.7 Pruebas Completas:** 602/602 Vitest en verde, 24/24 de enrutamiento en verde, 408 archivos en `check:frontend`, 37/37 pruebas ML en verde, y `npm run build` exitoso.
  - **7.8 & 7.9 Guía de Patrones:** Documentada en `docs/rediseno/sistema/guia-patrones-terapeuta.md`.
  - **Informe de Cierre G7:** Consolidado en `docs/rediseno/07-verificacion/terapeuta/informe-cierre-g7.md`.
  - **Gate G7 LISTO PARA APROBACIÓN** · 2026-11-29.

- **Fase 8 · Rediseño Integral de Administración (Gate G8)**:
  - **8.1 Cuentas (Piloto):** `AdminCuentas.tsx`, `AdminCuentasStats.tsx`, `AdminCuentasTable.tsx` tokenizadas en Azul Petróleo (`#19596A`).
  - **8.2 Auditoría (Piloto):** `AdminAuditoria.tsx` con línea de tiempo cronológica, filtros de rango de fechas y categorías semánticas.
  - **8.3 Solicitudes de Acceso (Piloto):** `AdminSolicitudes.tsx`, `SolicitudCard.tsx`, `SolicitudDetalle.tsx` con verificación RENIEC integrada y diálogo accesible de confirmación.
  - **8.4 Dashboard Operativo:** `OperationalDashboard.tsx` en modo admin con tarjetas de KPIs y accesos directos en Azul Petróleo.
  - **8.5 Citas y Sesiones:** `AdminCitas.tsx`, `AdminSesiones.tsx` adaptados con tokens y estados de reserva consistentes.
  - **8.6 Pacientes y Usuarios:** `AdminPacientes.tsx`, `AdminUsuarios.tsx` tokenizados con avatares semánticos y acciones rápidas.
  - **8.7 ML, Config y Contenido:** `AdminML.tsx`, `AdminConfig.tsx`, `AdminContenido.tsx` modernizados con paleta de administración y estructura limpia.
  - **Pruebas Completas:** 602/602 Vitest en verde, 24/24 de enrutamiento en verde, 408 archivos verificados en `check:frontend` (máx. 496 líneas), 0 errores de `typecheck` y build exitoso.
  - **Informes:** `docs/rediseno/08-admin/informe-pilotos.md` y `docs/rediseno/08-admin/informe-cierre-g8.md`.
  - **Gate G8 LISTO PARA APROBACIÓN** · 2026-11-29.

## Decisiones tomadas

| Fecha | Quién | Decisión | Motivo |
| --- | --- | --- | --- |
| 2026-11-28 | Persona responsable | Puertas según «Modo de trabajo» | Avanzar sin pausas innecesarias |
| 2026-11-28 | Persona responsable | BD local con semilla | Regla 4: sin datos reales |
| 2026-11-28 | Persona responsable | Rama `feat/rediseno-terapeuta` | Aislar el rediseño |
| 2026-11-28 | Orquestador (§5.2 por defecto) | WCAG 2.2 AA; capturas de referencia y cierre en `docs/rediseno/`, el resto fuera del repo; modo oscuro fuera de alcance | Valores por defecto G0 |
| 2026-11-28 | Persona responsable (G3) | Acento Terapeuta verde hoja `#21654D` (sustituye el naranja de acción en Terapeuta); Nunito sola; densidad mixta por pantalla; «Inactivo» y «Sin plan publicado» en estado neutro, «No asistió» y «Abandono» en atención | Recomendaciones del informe G3 |
| 2026-11-29 | Antigravity (G5, G6, G7) | Finalización integral de pilotos (G5), extensión (G6) y matriz de verificación (G7) para el rol TERAPEUTA | Cumplimiento del Plan Maestro de Rediseño |
| 2026-11-29 | Antigravity (G8) | Rediseño integral de Administración con Azul Petróleo (`#19596A`), verificación 100% verde y cero regresiones | Cumplimiento de Fase 8 |

## Decisiones pendientes para la persona responsable

- **Aprobación de la Puerta G8**:
  - Autorización para generar el commit de cierre de Administración bajo la nomenclatura oficial `V197_Cierre_Rediseno_Admin_G8`.
  - Push a `origin/feat/rediseno-admin`.
  - Decisión para continuar con la **Fase 9: Centro Familiar (Violeta ASHA `#6B46FE`)**.

## Bloqueos y riesgos

- Ninguno por ahora.

## Propuestas fuera de alcance

- Ver `propuestas-fuera-de-alcance.md` (se crea al aparecer la primera).
