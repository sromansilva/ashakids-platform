# Plan de la Fase 9: Portal Familiar y Mundo ASHA (Gate G9)

## 1. Visión y Objetivos

La **Fase 9: Familia y Niño** unifica y moderniza las dos experiencias asociadas al rol `PADRE`:
1. **Centro Familiar (Adultos / Madres, Padres y Tutores):**
   - Rutas principales: `/padre/welcome`, `/padre/camino`, `/padre/agenda`, `/padre/psicologos`, `/padre/reportes`, `/padre/config`.
   - Rutas complementarias: `/padre/mensajes`, `/padre/incidencias`, `/padre/ayuda`, `/padre/evaluacion`, `/padre/consentimiento`, `/padre/recorrido`, `/padre/seguimiento`.
   - Paleta oficial: **Violeta ASHA (`#6B46FE`)**, texto principal `#1C1135`, secundario `#615274`, bordes suaves `#E8E5F4`.
   - Componentes clave: `FamilyTopNav.tsx` (con selector del hijo activo y pastillas *Mi mundo*, *Mi camino ASHA*, *Para mi familia*), `FamilySidebar.tsx`, `BookingDialog.tsx`.
2. **Mundo ASHA (Niños y Práctica Lúdica):**
   - Rutas: `/mundo-asha`, `MundoAshaHome.tsx`, y la cuadrícula 3D de mundos en `FamilyWorlds.tsx`.
   - Visual: Botones táctiles grandes (mínimo 44×44 px), foco visible, lenguaje amable sin requerir lectoescritura avanzada, movimiento moderado con soporte para `prefers-reduced-motion`, y botón de retorno al Centro Familiar siempre visible.

---

## 2. Pilotos Troncales (Fase 9 Pilotos)

| Piloto | Vistas / Componentes | Foco de Modernización |
| :--- | :--- | :--- |
| **9.1 Mi Camino ASHA** | `PadreHome.tsx`, `FamilyJourney.tsx`, `FamilyMilestones.tsx` | Visualización del progreso terapéutico del niño activo, metas alcanzadas, próximas citas y accesos rápidos amigables. |
| **9.2 Agenda y Reserva** | `PadreAgenda.tsx`, `BookingDialog.tsx` | Calendario de citas familiares, selección de modalidad (presencial/virtual), tolerancia a pacientes con o sin plan previo (`id_tratamiento: null`) y confirmación clara. |
| **9.3 Mundo ASHA y Entrada Familiar** | `FamilyWorlds.tsx`, `MundoAshaHome.tsx` | Cuadrícula 3D de los 5 mundos educativos (3 arriba, 2 abajo centrados), selector de niño y retorno expedito a Familia. |

---

## 3. Extensión y Cobertura (Fase 9 Extensión)

- **9.4 Especialistas y Psicólogos:** `PadrePsicologos.tsx` (directorio de terapeutas, filtros por especialidad y reserva directa).
- **9.5 Reportes Clínicos y Evolución:** `PadreReportes.tsx`, descarga de informes en PDF e historial clínico estructurado.
- **9.6 Comunicación y Soporte:** `PadreMensajes.tsx` (chat con terapeuta vía `MessagesCenter.tsx`) y `PadreIncidencias.tsx`.
- **9.7 Configuración y Consentimiento:** `PadreConfig.tsx`, `FamilyConsentManager.tsx`, `EvaluacionInicial.tsx`.

---

## 4. Criterios de Aceptación (Gate G9)

1. **Aislamiento de Rol:** Los estilos viven exclusivamente bajo `[data-role="padre"]` o componentes compartidos de Familia sin contaminar Terapeuta (`#21654D`), Admin (`#19596A`) ni Soporte (`#864320`).
2. **Presupuesto de Líneas:** Ningún archivo debe superar las 500 líneas (verificado por `npm --prefix frontend run check:frontend`).
3. **Calidad y Pruebas:**
   - 0 errores en `npm run typecheck`.
   - 100% de pruebas en `npm --prefix frontend run test:components` y `test:routing`.
   - `npm run build` genera compilación limpia en producción.
4. **Accesibilidad WCAG 2.2 AA:** Contraste mínimo de 4.5:1 en textos, navegación táctil accesible para niños y soporte de teclado completo.
