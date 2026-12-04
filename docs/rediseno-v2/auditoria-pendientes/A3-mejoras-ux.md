# Auditoría UX/UI y Propuestas de Mejora por Rol (A3)

Análisis de **solo lectura** de las vistas de frontend en `frontend/src/modules/{padre,terapeuta,admin,soporte,public,auth}/presentation/**`, contrastado con `AGENTS.md` y el sistema de diseño vigente **«Bloques de juguete»** (`docs/rediseno-v2/sistema.md`).

---

## 1. Cuantificación de hallazgos del sistema visual y accesibilidad

> **Nota metodológica**: El barrido v2 («Bloques de juguete») ya eliminó prácticamente todos los colores hex fijos de interfaz, sombras grises y etiquetas en mayúsculas en los portales profesionales (`terapeuta`, `admin`, `soporte`), `public` y `auth`. Los conteos siguientes distinguen el código de interfaz general del arte/escenas de juego permitidos por `sistema.md`.

| Métrica | PADRE (258 arch.) | TERAPEUTA (21 arch.) | ADMIN (50 arch.) | SOPORTE (5 arch.) | PUBLIC (33 arch.) | AUTH (16 arch.) | Total |
| --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Hex fijos fuera de arte/juegos** | **0** *(553 en arte/escenas de juegos)* | **0** | **0** | **0** | **0** | **0** | **0** *(553 arte/juego)* |
| **Sombras grises** (`shadow-sm/md/lg`, `rgba(0,0,0,...)`) | **1** | **0** | **0** | **0** | **0** | **0** | **1** |
| **Botones a mano** (`<button>` sin `Btn`) | **425** *(incluye botones de juego)* | **27** | **47** | **2** | **27** | **9** | **537** |
| **Tarjetas a mano** (`rounded-3xl` / `[32px]` sin `Crd`/`asha-card`) | **6** | **4** | **21** | **0** | **0** | **3** | **34** |
| **Vistas con datos sin `StateView`** *(usa `StateView` / vistas sin él)* | 2 / **16** | 2 / **8** | 8 / **5** | 2 / **0** | 0 / **4** | 0 / **2** | 14 / **35** |
| **Objetivos táctiles < 44 px** (botones/inputs/enlaces) | **≥ 6** | **0** *(en JSX)* | **0** *(en JSX)* | **0** | **2** *(CSS)* | **1** *(enlace-botón)* | **≥ 9** |
| **Etiquetas en mayúsculas sostenidas** (`uppercase`) | **2** | **0** | **0** | **0** | **0** | **0** *(1 `tracking-widest` numérico)* | **2** |

### Ejemplos verificados (`archivo:línea`)

1. **Colores hex fijos**:
   - **Fuera de arte/juegos**: `0` ocurrencias en `terapeuta`, `admin`, `soporte`, `public`, `auth` y en las vistas administrativas/familiares de `padre` (`FamilyCenter.tsx`, `PadreConfig.tsx`, `PadreAgendaMiAgenda.tsx`, `AshaPay/*`).
   - **En arte/escenas de juegos y recorrido ilustrado** (permitidos por `sistema.md`, aunque conviene revisar si algún control UI superpuesto en CSS de juegos heredó hex):
     - `frontend/src/modules/padre/presentation/Sessions/CreativeWorlds/CreativeArtwork.tsx:16` (`fill="#FFE29A" stroke="#1C1135"`, 219 hexes en SVG).
     - `frontend/src/modules/padre/presentation/journey/camino/mi-camino-asha.css:64` (`linear-gradient(180deg, #ede9ff 0%, ...)`).
     - `frontend/src/modules/padre/presentation/dashboard/trace/trace-activity.css:41` (`stroke:#9b79fd`).
2. **Sombras grises**:
   - `frontend/src/modules/padre/presentation/MundoAshaTrabalenguas.tsx:88` (`hover:shadow-lg hover:-translate-y-1`).
3. **Botones hechos a mano (`<button>` sin `Btn`)**:
   - `frontend/src/modules/padre/presentation/dashboard/FamilyWorlds.tsx:71` (`<button type="button" className="mw-back-button" ...>`) y `:172` (`<button type="button" className="mw-play-button ...">`).
   - `frontend/src/modules/terapeuta/presentation/TerapeutaAgenda.tsx:178,191,198,204` (selector Día/Semana y navegación Anterior/Hoy/Siguiente).
   - `frontend/src/modules/terapeuta/presentation/TerapeutaReportes.tsx:101` (lista de sesiones por redactar).
   - `frontend/src/modules/admin/presentation/AdminCuentas.tsx:327,340` (botones de cierre de banners) y `AdminCuentasCrearModal.tsx:246`.
   - `frontend/src/modules/soporte/presentation/SoporteDetallePanel.tsx:81` (botón cerrar detalle) y `SoporteIncidencias.tsx:89` (fila de incidencia).
   - `frontend/src/modules/public/presentation/landing/LandingConsejosDeTerapia.tsx:12` (`<button className="asha-btn" type="submit">`).
   - `frontend/src/modules/auth/presentation/LoginPage.tsx:210,238` (botón volver en 2FA y botón «¿Olvidaste tu contraseña?»).
4. **Tarjetas hechas a mano (`rounded-3xl` / `rounded-[32px]` sin `Crd` ni `asha-card`)**:
   - `frontend/src/modules/padre/presentation/GamesShared.tsx:72` (`bg-surface border-2 border-line rounded-3xl shadow-[0_4px_0_var(--color-line)]`).
   - `frontend/src/modules/padre/presentation/Padre/PadreAgendaMiAgenda.tsx:254` (`rounded-3xl border-2 border-line bg-surface`).
   - `frontend/src/modules/terapeuta/presentation/TerapeutaReportes.tsx:87` (`rounded-3xl border-2 border-orange-200 bg-orange-50 p-4 shadow-[0_var(--press)_0_var(--color-orange-200)]` — equivalente directo a `<Crd tone="orange">`).
   - `frontend/src/modules/admin/presentation/AdminCuentasCrearModal.tsx:225,299,305,327,338,340`.
   - `frontend/src/modules/auth/presentation/LoginPage.tsx:119` (`rounded-3xl bg-violet-50 border-2 border-violet-100`).
5. **Vistas sin `StateView` para carga, error o vacío**:
   - **PADRE**: `FamilyCenter.tsx:105,125` (usa `RemoteFeedback` y `<Crd>` manual para estado vacío en lugar de `StateView`), `PadreWelcome.tsx:70` (`RemoteFeedback`), `FamilyWorlds.tsx:76` (`RemoteFeedback`), `PadreAgendaMiAgenda.tsx`, `PadreAyuda.tsx`.
   - **TERAPEUTA**: `TerapeutaAgenda.tsx:158` (`RemoteFeedback`), `TerapeutaPacientes.tsx:29,44-48` (`RemoteFeedback` + `<Crd>` vacío manual), `TerapeutaReportes.tsx:79,125-129` (`RemoteFeedback` + `<p>` vacío manual), `TerapeutaDatosActividad.tsx`, `TerapeutaConfig.tsx`.
   - **ADMIN**: `AdminCuentas.tsx:47,87-90` (usa `errorBanner` y estado `loading` propio sin `StateView`), `AdminCuentasTable.tsx`, `AdminCuentasDetalleModal.tsx`, `AdminCuentasHijosModal.tsx`.
   - **SOPORTE**: `SoporteIncidencias.tsx` y `SoporteDetallePanel.tsx` **sí** usan `StateView` correctamente para `loading`, `error`, `empty` y `no-results`.
   - **PUBLIC / AUTH**: `LandingWorlds.tsx`, `LoginPage.tsx`, `AccountSettings.tsx` (manejan estados de carga/error con banners propios).
6. **Objetivos táctiles menores de 44 px**:
   - `frontend/src/modules/padre/presentation/dashboard/trace/trace-activity.css:60` (`.mw-draw-palette button { width: 30px; height: 30px; }`).
   - `frontend/src/modules/padre/presentation/journey/camino/mi-camino-asha.css:149` (`.asha-journey-dialog-close { width: 40px; ... }`) y `:399` (`.asha-journey-chapters button { width: 28px; height: 28px; }`).
   - `frontend/src/modules/padre/presentation/MundoAsha/VozAventuraGameVozAventura.tsx:46` (`min-w-9 min-h-9` = 36 px).
   - `frontend/src/modules/public/presentation/landing/landing-continuity.css:14` (`.landing-newsletter-consent input { width: 18px; height: 18px; }`) y `:92` (`.asha-landing > footer button { min-height: 38px; }`).
   - `frontend/src/modules/auth/presentation/LoginPage.tsx:238-243` (`¿Olvidaste tu contraseña?` sin `min-h-11`).
7. **Etiquetas en mayúsculas sostenidas**:
   - `frontend/src/modules/padre/presentation/Sessions/FluencyGames/round-game-screen.css:29` (`.round-game-dialog-name { text-transform: uppercase; letter-spacing: ... }`).
   - `frontend/src/modules/padre/presentation/settings/PadreConfig.tsx:122` (`<p className="text-base font-extrabold text-ink uppercase">{codigo}</p>`).
   - *(Nota: `LoginPage.tsx:194` usa `tracking-widest` sobre un `<input>` numérico de 6 dígitos para 2FA, no es etiqueta de texto en mayúsculas).*

---

## 2. Opciones de mejora por rol

### A. Rol PADRE (Centro Familiar y Mundo ASHA)

1. **Unificar carga, error y vacío con `StateView` ilustrado**
   - **Beneficio**: Reemplaza `RemoteFeedback` y tarjetas vacías manuales por mensajes consistentes con Ashi, botón de reintento (`variant="outline"`) y CTA claro para registrar hijos o explorar mundos.
   - **Esfuerzo**: M
   - **Archivos implicados**: `frontend/src/modules/padre/presentation/dashboard/PadreWelcome.tsx:70`, `frontend/src/modules/padre/presentation/dashboard/FamilyCenter.tsx:105,125-138`, `frontend/src/modules/padre/presentation/dashboard/FamilyWorlds.tsx:76,98-106`, `frontend/src/modules/padre/presentation/Padre/PadreAgendaMiAgenda.tsx`.
   - **Quick win**: No (requiere revisar varios flujos).

2. **Ampliar objetivos táctiles ≥ 44 px en juegos y controles del recorrido**
   - **Beneficio**: Mejora drásticamente la usabilidad infantil en tablet y móvil (dedos pequeños) y cumple `sistema.md` (`min-h-11` / 44 px).
   - **Esfuerzo**: S
   - **Archivos implicados**: `frontend/src/modules/padre/presentation/dashboard/trace/trace-activity.css:60` (paleta de 30 px → 44 px), `frontend/src/modules/padre/presentation/journey/camino/mi-camino-asha.css:149,399` (cerrar 40 px y capítulos 28 px → 44 px), `frontend/src/modules/padre/presentation/MundoAsha/VozAventuraGameVozAventura.tsx:46` (`min-w-9 min-h-9` → `min-w-11 min-h-11`).
   - **Quick win**: Sí.

3. **Suavizar el estado de mundos no asignados en `FamilyWorlds`**
   - **Beneficio**: Actualmente los mundos no asignados repiten tres veces el bloqueo («Próximamente», «Pendiente de asignación» y botón deshabilitado). Agrupar los mundos asignados arriba y mostrar los demás en una sección colapsable/suave («Mundos por descubrir con tu terapeuta») evita frustración infantil.
   - **Esfuerzo**: S
   - **Archivos implicados**: `frontend/src/modules/padre/presentation/dashboard/FamilyWorlds.tsx:81-96,144-183`.
   - **Quick win**: Sí.

4. **Migrar botones y tarjetas manuales restantes a `Btn` y `Crd`**
   - **Beneficio**: Garantiza el relieve oficial de 5 px («Bloques de juguete»), elimina la última sombra gris difusa (`hover:shadow-lg`) y unifica estados de foco (`focus-visible:ring-4`).
   - **Esfuerzo**: S
   - **Archivos implicados**: `frontend/src/modules/padre/presentation/MundoAshaTrabalenguas.tsx:88`, `frontend/src/modules/padre/presentation/GamesShared.tsx:72`, `frontend/src/modules/padre/presentation/dashboard/FamilyWorlds.tsx:71,172`, `frontend/src/modules/padre/presentation/Padre/PadreAgendaMiAgenda.tsx:254`.
   - **Quick win**: Sí.

5. **Equilibrar la tarjeta «Mi camino» en `PadreWelcome` y añadir subtítulo guía**
   - **Beneficio**: En `PadreWelcome.tsx:101-121`, «Mi mundo» tiene subtítulo dinámico pero «Mi camino» carece de descripción corta para niños/familias («Mira tus cuentos y logros»). Además, usar `Btn` `teal` o `secondary` en lugar de `outline` da mayor jerarquía lúdica.
   - **Esfuerzo**: S
   - **Archivos implicados**: `frontend/src/modules/padre/presentation/dashboard/PadreWelcome.tsx:101-121`.
   - **Quick win**: Sí.

6. **Eliminar mayúsculas sostenidas en diálogos de juego y configuración**
   - **Beneficio**: Mejora la legibilidad para primeros lectores y alinea las vistas con la regla tipográfica de `sistema.md`.
   - **Esfuerzo**: S
   - **Archivos implicados**: `frontend/src/modules/padre/presentation/Sessions/FluencyGames/round-game-screen.css:29`, `frontend/src/modules/padre/presentation/settings/PadreConfig.tsx:122`.
   - **Quick win**: Sí.

---

### B. Rol TERAPEUTA

1. **Reemplazar `RemoteFeedback` y vacíos manuales por `StateView`**
   - **Beneficio**: Unifica carga, error con botón «Reintentar» y estados vacíos/sin resultados en agenda, pacientes y reportes.
   - **Esfuerzo**: M
   - **Archivos implicados**: `frontend/src/modules/terapeuta/presentation/TerapeutaAgenda.tsx:158`, `frontend/src/modules/terapeuta/presentation/TerapeutaPacientes/TerapeutaPacientes.tsx:29,44-48`, `frontend/src/modules/terapeuta/presentation/TerapeutaReportes.tsx:79,125-129`, `frontend/src/modules/terapeuta/presentation/TerapeutaDatosActividad.tsx`.
   - **Quick win**: No.

2. **Acciones rápidas desde la tarjeta de cita en `TerapeutaAgenda`**
   - **Beneficio**: Hoy el terapeuta debe abrir el modal de detalle para ver acciones de la cita. Añadir un acceso directo contextual («Abrir expediente» o «Ir a sesión» cuando esté en ventana horaria) reduce clics entre consultas seguidas.
   - **Esfuerzo**: M
   - **Archivos implicados**: `frontend/src/modules/terapeuta/presentation/TerapeutaAgenda.tsx:226-260,370-430`.
   - **Quick win**: No.

3. **Filtro rápido por paciente y estado en `TerapeutaReportes`**
   - **Beneficio**: `TerapeutaReportes` carga todas las sesiones con `readAllPages` (`TerapeutaReportes.tsx:25-26`) sin buscador ni filtro por paciente; añadir un `Inp` de búsqueda por nombre/ID acelera localizar informes previos.
   - **Esfuerzo**: S
   - **Archivos implicados**: `frontend/src/modules/terapeuta/presentation/TerapeutaReportes.tsx:25-51,81-145`.
   - **Quick win**: Sí.

4. **Consolidar modales manuales en el componente compartido `Modal`**
   - **Beneficio**: Reduce código duplicado de Escape, foco y backdrop en `TerapeutaAgenda` y `PatientTreatmentStatus`, asegurando comportamiento accesible y responsive uniforme.
   - **Esfuerzo**: S
   - **Archivos implicados**: `frontend/src/modules/terapeuta/presentation/TerapeutaAgenda.tsx:377,436`, `frontend/src/modules/terapeuta/presentation/TerapeutaPacientes/PatientTreatmentStatus.tsx:39`.
   - **Quick win**: Sí.

5. **Sustituir contenedor manual naranja y controles de vista por `Crd` y `Btn`**
   - **Beneficio**: Mantiene el relieve profesional de 3 px (`data-portal="pro"`) sin duplicar clases de borde/sombra manuales en `TerapeutaReportes` y en la barra de navegación temporal de `TerapeutaAgenda`.
   - **Esfuerzo**: S
   - **Archivos implicados**: `frontend/src/modules/terapeuta/presentation/TerapeutaReportes.tsx:87`, `frontend/src/modules/terapeuta/presentation/TerapeutaAgenda.tsx:178-211`.
   - **Quick win**: Sí.

6. **Indicador de progreso al cambiar de día/semana en móvil en `TerapeutaAgenda`**
   - **Beneficio**: En pantallas < 640 px, la cabecera de `PageHeader` apila título, metadatos (`Hora de Lima`, contador de citas) y 3 grupos de botones; agrupar la navegación de fecha en una barra compacta evita saltos de línea incómodos.
   - **Esfuerzo**: S
   - **Archivos implicados**: `frontend/src/modules/terapeuta/presentation/TerapeutaAgenda.tsx:159-218`.
   - **Quick win**: Sí.

---

### C. Rol ADMIN

1. **Adoptar `StateView` en `AdminCuentas` y sus modales de detalle/hijos**
   - **Beneficio**: Sustituye `loading` booleano y `errorBanner` manuales por `StateView` (`loading`, `error`, `empty`, `no-results` con botón «Limpiar filtros» cuando el buscador no arroja cuentas).
   - **Esfuerzo**: M
   - **Archivos implicados**: `frontend/src/modules/admin/presentation/AdminCuentas.tsx:44-48,81-94`, `frontend/src/modules/admin/presentation/AdminCuentasTable.tsx`, `frontend/src/modules/admin/presentation/AdminCuentasDetalleModal.tsx`, `frontend/src/modules/admin/presentation/AdminCuentasHijosModal.tsx`.
   - **Quick win**: No.

2. **Reducir tarjetas anidadas manuales en `AdminCuentasCrearModal`**
   - **Beneficio**: El modal de creación concentra 6+ bloques `rounded-3xl` hechos a mano (`225,299,305,327,338,340`); usar `Crd` (o `surface-2` plano para subsecciones internas) aclara la jerarquía visual en móvil y escritorio.
   - **Esfuerzo**: M
   - **Archivos implicados**: `frontend/src/modules/admin/presentation/AdminCuentasCrearModal.tsx:225-350`.
   - **Quick win**: No.

3. **Barra de filtros unificada y limpiable en `AdminOperacion` y `AdminAuditoria`**
   - **Beneficio**: Añadir un botón explícito «Limpiar filtros» cuando haya filtros activos (estado, rol, área, fechas, búsqueda) y mostrar un contador de resultados visibles agiliza la gestión de incidencias y auditoría.
   - **Esfuerzo**: S
   - **Archivos implicados**: `frontend/src/modules/admin/presentation/AdminOperacion.tsx:42-48,260-370`, `frontend/src/modules/admin/presentation/AdminAuditoria.tsx:131-185`.
   - **Quick win**: Sí.

4. **Migrar botones de cierre de banners y submit manuales a `Btn`**
   - **Beneficio**: Homogeneiza accesibilidad, estados `disabled` y relieve de 3 px en `AdminCuentas` y `AdminModulosGenerales`.
   - **Esfuerzo**: S
   - **Archivos implicados**: `frontend/src/modules/admin/presentation/AdminCuentas.tsx:327,340`, `frontend/src/modules/admin/presentation/AdminModulosGenerales/PatientEditor.tsx:35`, `frontend/src/modules/admin/presentation/AdminModulosGenerales/UserEditor.tsx:26`.
   - **Quick win**: Sí.

5. **Revisión responsive de tablas en 360 px (`AdminCuentasTable`, `AdminOperacionTable`)**
   - **Beneficio**: Garantiza que en móvil las columnas secundarias (correo, teléfono, fechas) no compriman los botones de acción ni provoquen desbordamiento horizontal.
   - **Esfuerzo**: M
   - **Archivos implicados**: `frontend/src/modules/admin/presentation/AdminCuentasTable.tsx`, `frontend/src/modules/admin/presentation/AdminOperacionTable.tsx`.
   - **Quick win**: No.

---

### D. Rol SOPORTE_TECNICO

> **Referencia positiva**: `SoporteIncidencias` y `SoporteDetallePanel` ya implementan `StateView` completo (`loading`, `error`, `empty`, `no-results`), tokens semánticos y 0 hexes fijos.

1. **Paginación visible y resumen de rango en `SoporteIncidencias`**
   - **Beneficio**: `SoporteIncidencias.tsx:22,36` mantiene `offset` y `total` con `limit: 30`, pero conviene asegurar controles claros «Anterior / Siguiente» con estado deshabilitado y rango (`Mostrando 1–30 de N`) para bandejas con más de 30 tickets.
   - **Esfuerzo**: S
   - **Archivos implicados**: `frontend/src/modules/soporte/presentation/SoporteIncidencias.tsx:22-36,120-252`.
   - **Quick win**: Sí.

2. **Migrar el botón de cierre de detalle a `Btn variant="outline"`**
   - **Beneficio**: Reemplaza el `<button>` manual en `SoporteDetallePanel.tsx:81` para mantener consistencia con `Btn` y anillos de foco del sistema.
   - **Esfuerzo**: S
   - **Archivos implicados**: `frontend/src/modules/soporte/presentation/SoporteDetallePanel.tsx:81-88`.
   - **Quick win**: Sí.

3. **Confirmación visual no intrusiva tras cambiar estado o responder**
   - **Beneficio**: Mostrar un aviso breve `role="status"` («Estado actualizado a En atención» / «Respuesta enviada») en `SoporteDetallePanel` confirma la acción sin obligar al técnico a releer la cabecera.
   - **Esfuerzo**: S
   - **Archivos implicados**: `frontend/src/modules/soporte/presentation/SoporteDetallePanel.tsx:105-152`.
   - **Quick win**: Sí.

4. **Atajo de teclado (`Escape`) para cerrar el panel lateral en `SplitView`**
   - **Beneficio**: Mejora la eficiencia de escritorio cuando el técnico revisa varios tickets seguidos desde `SoporteIncidencias`.
   - **Esfuerzo**: S
   - **Archivos implicados**: `frontend/src/modules/soporte/presentation/SoporteIncidencias.tsx:29,89-96`, `frontend/src/modules/soporte/presentation/SoporteDetallePanel.tsx:10-15`.
   - **Quick win**: Sí.

5. **Sincronización optimista de la fila al actualizar estado desde `SoporteDetallePanel`**
   - **Beneficio**: Garantiza que al cambiar el `<select>` de estado en el detalle, el badge de estado de la lista izquierda refleje el cambio al instante sin parpadeo ni pérdida de selección.
   - **Esfuerzo**: S
   - **Archivos implicados**: `frontend/src/modules/soporte/presentation/SoporteDetallePanel.tsx:112-120`, `frontend/src/modules/soporte/presentation/SoporteIncidencias.tsx:85-103`.
   - **Quick win**: Sí.

---

### E. Público y Auth (`public` / `auth`)

1. **Corregir asociación `<label htmlFor>` y tamaño táctil en `LoginPage`**
   - **Beneficio**: En `LoginPage.tsx:234-254`, la etiqueta «Contraseña» es un `<span>` no vinculado al `<input>` de `Inp`, y el botón «¿Olvidaste tu contraseña?» (`238-243`) mide menos de 44 px de alto. Vincular `label` y añadir `min-h-11` mejora accesibilidad (lectores de pantalla) y uso en móvil.
   - **Esfuerzo**: S
   - **Archivos implicados**: `frontend/src/modules/auth/presentation/LoginPage.tsx:234-254`.
   - **Quick win**: Sí.

2. **Ampliar objetivos táctiles en consentimiento y pie de la landing**
   - **Beneficio**: En `landing-continuity.css:14`, el checkbox del boletín mide `18px x 18px` (sin área táctil ampliada en el `<label>`) y en `:92` los botones del `<footer>` tienen `min-height: 38px`. Subir a `min-height: 44px` cumple `sistema.md`.
   - **Esfuerzo**: S
   - **Archivos implicados**: `frontend/src/modules/public/presentation/landing/landing-continuity.css:14,92`, `frontend/src/modules/public/presentation/landing/LandingConsejosDeTerapia.tsx:12`.
   - **Quick win**: Sí.

3. **Unificar estado de error/carga en `AccountSettings` y `CreatePassword` con `StateView`**
   - **Beneficio**: Estandariza la recuperación ante fallos de red o enlaces expirados en activación/configuración de cuenta.
   - **Esfuerzo**: S
   - **Archivos implicados**: `frontend/src/modules/auth/presentation/AccountSettings.tsx`, `frontend/src/modules/auth/presentation/Auth/CreatePassword.tsx:123`.
   - **Quick win**: Sí.

4. **Usar `Btn` y `Crd` en `PublicAyuda`, `PublicRecursos` y `AccountAccessInfo`**
   - **Beneficio**: Reemplaza tarjetas informativas manuales (`rounded-2xl`/`rounded-3xl`) y el botón `.asha-btn` del boletín por los componentes base con relieve oficial.
   - **Esfuerzo**: S
   - **Archivos implicados**: `frontend/src/modules/public/presentation/Public/PublicAyuda.tsx:109`, `frontend/src/modules/public/presentation/Public/PublicRecursos.tsx:153`, `frontend/src/modules/public/presentation/landing/LandingConsejosDeTerapia.tsx:12`, `frontend/src/modules/auth/presentation/Auth/AccountAccessInfo.tsx:22,30`.
   - **Quick win**: Sí.

5. **Indicador visual de paso en flujos de recuperación/activación (`CreatePassword`, `ForgotPassword`)**
   - **Beneficio**: Mostrar claramente «Paso 1 de 2» o requisitos de contraseña con checklist en vivo reduce errores de validación al activar cuentas familiares nuevas.
   - **Esfuerzo**: M
   - **Archivos implicados**: `frontend/src/modules/auth/presentation/Auth/CreatePassword.tsx`, `frontend/src/modules/auth/presentation/Auth/ForgotPassword.tsx`.
   - **Quick win**: No.

---

## 3. Ideas «Wow» para el Portal Familiar (`PADRE`)

Todas las propuestas respetan estrictamente `AGENTS.md`: **no** muestran puntuaciones clínicas, porcentajes de similitud fonética, indicadores ni hipótesis diagnósticas a la familia, ni exponen `meet_url` antes de que el terapeuta inicie la sesión (`EN_CURSO`).

1. **Ashi como compañero de «Aventura sugerida del día» en `PadreWelcome`**
   - En lugar de mostrar dos tarjetas estáticas iguales cada día, Ashi presenta un bloque destacado («Hoy Ashi te invita a jugar en…») basado únicamente en `recomendado_esta_semana` y los mundos ya asignados (`asignado: true`), con un botón `cta` naranja grande para entrar directo al juego sin tener que buscarlo.
   - *Alineación*: Sin métricas clínicas; usa datos ya disponibles en `learningGames.progress`.

2. **Racha de días explorando y álbum de estampas/medallas de Ashi (sin notas ni puntajes)**
   - Recompensar la **constancia** («3 días seguidos jugando con Ashi», «Primera aventura completada en Voz») con estampas ilustradas coleccionables en *Mi camino*, celebrando el hábito y el esfuerzo sin calificar pronunciación ni mostrar porcentajes clínicos.

3. **Tarjeta de «Prepara tu rincón tranquilo» antes de la sesión virtual (sin exponer `meet_url`)**
   - Cuando hay una cita próxima en `FamilyLiveSessions` que aún **no** ha pasado a `EN_CURSO`, Ashi guía al niño y al adulto con 3 pasos visuales amigables («Busca un lugar tranquilo», «Ten agua cerca», «Espera a que tu terapeuta abra la sala»), manteniendo `meet_url` oculto en el servidor hasta que la sesión inicie.

4. **Celebración multisensorial suave al terminar un nivel**
   - Un único momento animado al completar un nivel (confeti ligero + Ashi aplaudiendo, respetando `prefers-reduced-motion`) y un botón claro para elegir entre «Jugar otra vez» o «Volver a Mi mundo», evitando pantallas de cierre planas.

---

## 4. Tabla priorizada

| Prioridad | Mejora | Rol | Esfuerzo | Quick win |
| :---: | --- | --- | :---: | :---: |
| **P1** | Ampliar objetivos táctiles ≥ 44 px en juegos y recorrido infantil | PADRE | S | Sí |
| **P1** | Corregir `<label htmlFor>` de contraseña y `min-h-11` en «¿Olvidaste tu contraseña?» | PUBLIC/AUTH | S | Sí |
| **P1** | Ampliar checkbox/botones del footer a ≥ 44 px en landing | PUBLIC/AUTH | S | Sí |
| **P1** | Suavizar mundos no asignados en `FamilyWorlds` (sin triple bloqueo) | PADRE | S | Sí |
| **P1** | Filtro rápido por paciente/ID en `TerapeutaReportes` | TERAPEUTA | S | Sí |
| **P1** | Migrar botones/tarjetas manuales y sombra gris (`MundoAshaTrabalenguas`) a `Btn`/`Crd` | PADRE | S | Sí |
| **P2** | Unificar carga/error/vacío con `StateView` ilustrado en portal familiar | PADRE | M | No |
| **P2** | Reemplazar `RemoteFeedback` y vacíos manuales por `StateView` | TERAPEUTA | M | No |
| **P2** | Adoptar `StateView` en `AdminCuentas` y sus modales | ADMIN | M | No |
| **P2** | Consolidar modales manuales en `Modal` compartido | TERAPEUTA | S | Sí |
| **P2** | Acciones rápidas desde la tarjeta de cita en `TerapeutaAgenda` | TERAPEUTA | M | No |
| **P2** | Botón «Limpiar filtros» y contador visible en `AdminOperacion` y `AdminAuditoria` | ADMIN | S | Sí |
| **P2** | Eliminar mayúsculas sostenidas en `round-game-screen.css` y `PadreConfig` | PADRE | S | Sí |
| **P2** | Paginación visible (`Anterior/Siguiente`) y confirmación de estado en Soporte | SOPORTE_TECNICO | S | Sí |
| **P3** | Idea «Wow»: Aventura sugerida del día con Ashi en `PadreWelcome` | PADRE | M | No |
| **P3** | Idea «Wow»: Racha de constancia y álbum de estampas (sin notas clínicas) | PADRE | M | No |
| **P3** | Idea «Wow»: Guía «Prepara tu rincón» previa a sesión virtual (sin `meet_url`) | PADRE | S | Sí |
| **P3** | Reducir tarjetas anidadas en `AdminCuentasCrearModal` y revisar tablas en 360 px | ADMIN | M | No |
| **P3** | Checklist de requisitos en vivo para `CreatePassword` | PUBLIC/AUTH | M | No |
