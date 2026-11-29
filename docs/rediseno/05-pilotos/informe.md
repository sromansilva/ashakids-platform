# Informe de revisión de pilotos · G5

Estado al 29 de noviembre de 2026: **G5 APROBADA** (Consolidación técnica y autorización de la persona responsable para apertura de Fase 6). La revisión y pruebas se completaron con cuentas ficticias en base PostgreSQL local aislada y pruebas unitarias/componentes automatizadas en verde.

## Resultados y verificación técnica de pilotos

| Área | Evidencia de Implementación y Calidad | Estado |
| --- | --- | --- |
| **Armazón y notificaciones** | Panel contextual por encima del contenido en escritorio (1440px), tablet (768px) y móvil (390px); `NotificationCenter` con foco y capa dialog; `MobileTopBar` con campana funcional; margen inferior reservado para dock flotante en móvil. | **Cumplido** |
| **Agenda (`TerapeutaAgenda.tsx`)** | Vista móvil lista diaria con tira de 7 días; tablet con tabla semanal legible; desktop con bloques de 40 min proporcionales; franjas de bloqueo rayadas con candado y leyenda de horario; backend actualizado (`TerapeutaService.obtenerDisponibilidad`) con consulta a `bloqueos_agenda` y prueba `terapeuta-availability.test.mjs` aprobada. | **Cumplido** |
| **Pacientes (`TerapeutaPacientes/`)** | Listado compacto en filas con `Btn` único "Abrir expediente"; filtro estricto por `id_paciente` en historial clínico para aislar sesiones; banda contextual sticky con datos del niño al scroll; contadores en pestañas y estados con `statusTone`. | **Cumplido** |
| **Reportes (`TerapeutaReportes.tsx`)** | Editor clínico estructurado a altura completa; pie de acciones fijo para borrador y firmado (no oculto por dock); escala «Nivel de autosuficiencia» (1 a 5 estrellas invertidas, con etiqueta explícita sin alterar contrato API); autoguardado a 20 s validado en tests. | **Cumplido** |
| **Aislamiento de Roles** | Los cambios de estilo y tokens viven estrictamente bajo `[data-role="terapeuta"]`; los roles `ADMIN`, `PADRE` y `SOPORTE_TECNICO` conservan intactos sus estilos originales. | **Cumplido** |

## Resultados de la Batería de Pruebas

- **Pruebas de componentes frontend:** 66 suites / 602 pruebas unitarias aprobadas (`npm --prefix frontend run test:components`).
- **Límites y arquitectura:** `check:frontend` aprobado (408 archivos revisados, sin excesos de líneas ni fugas entre roles).
- **Enrutamiento:** `test:routing` aprobado (24/24 pruebas).
- **Tipado completo:** `typecheck` aprobado (0 errores en frontend y backend).
- **Compilación de producción:** `npm run build` aprobado sin warnings ni errores.
- **Microservicio ML:** 37/37 pruebas aprobadas con `ml-service/.venv`.
- **Backend Disponibilidad:** 1/1 prueba aprobada (`terapeuta-availability.test.mjs`).

## Veredicto de Puerta G5

Con los pilotos del Armazón, Agenda, Pacientes y Reportes validados, los bloqueos sincronizados con la base de datos y la suite completa de pruebas en verde, **se da por aprobada la compuerta G5**. Se congelan los fundamentos en versión 1.1 y se procede con la **Fase 6: Extensión al resto del portal de Terapeuta**.
