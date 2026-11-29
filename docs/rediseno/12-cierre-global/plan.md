# Plan de la Fase 12 · Cierre Global del Programa de Rediseño (Gate G12)

- **Fase:** 12 · Cierre Global
- **Puerta técnica:** G12 (Aprobación final del rediseño integral de AshaKids)
- **Rama:** `feat/rediseno-cierre-global` (derivada de `feat/rediseno-acceso`)
- **Persona responsable:** Sergio Román
- **Orquestador / Asistente:** Antigravity

---

## 1. Contexto y Objetivos

Habiendo completado satisfactoriamente los hitos de:
1. **Fase 0–7:** Fundamentos, tokens, átomos, moléculas, organismos, pilotos y extensión integral del rol **TERAPEUTA** (`#21654D`, verde hoja), verificado en Gate G7.
2. **Fase 8:** Rediseño integral de **ADMINISTRACIÓN** (`#19596A`, azul petróleo) con tablas densas de cuentas y auditoría trazable, verificado en Gate G8.
3. **Fase 9:** Rediseño integral de **PADRE / FAMILIA y MUNDO ASHA** (`#6B46FE`, violeta institucional) con reserva contextual y mundos educativos infantiles, verificado en Gate G9.
4. **Fase 10:** Rediseño integral de **SOPORTE TÉCNICO** (`#864320`, cobre) con tablero Kanban estructurado y notas internas privadas, verificado en Gate G10.
5. **Fase 11:** Verificación de **ACCESO COMÚN Y LOGIN** con accesibilidad de autenticación (WCAG 2.2 criterio 3.3.8) y redirección canónica, verificado en Gate G11.

La **Fase 12** constituye el hito de consolidación global, garantizando que todo el monorepo funcione de manera armónica, sin código muerto, con documentación actualizada, accesibilidad total certificada y una hoja de ruta clara para la promoción y despliegue a producción.

---

## 2. Entregables de la Fase 12

| Paso | Entregable | Archivo |
|---|---|---|
| **12.1** | Comparativa de los 4 roles + Mundo ASHA + Login | `docs/rediseno/12-cierre-global/comparativa-roles.md` |
| **12.2** | Auditoría final de accesibilidad WCAG 2.2 AA y regresión | `docs/rediseno/12-cierre-global/auditoria-accesibilidad-final.md` |
| **12.3** | Limpieza final de tokens, estilos obsoletos y CSS | `frontend/src/shared/presentation/theme/tokens.css` y archivos asociados |
| **12.4** | Actualización de documentación de desarrollo raíz | `AGENTS.md` y `README.md` |
| **12.5** | Plan de despliegue, release, promoción y reversión | `docs/rediseno/12-cierre-global/plan-despliegue-reversion.md` |
| **12.6** | Retrospectiva y backlog de propuestas fuera de alcance | `docs/rediseno/propuestas-fuera-de-alcance.md` |
| **Gate G12** | Informe de cierre global del programa y actualización de estado | `docs/rediseno/12-cierre-global/informe-cierre-g12.md` y `docs/rediseno/ESTADO.md` |

---

## 3. Matriz de Riesgos y Mitigaciones

| Riesgo identificado | Severidad | Mitigación |
|---|---|---|
| Regresión en estilos compartidos al limpiar tokens | Alta | Ejecutar `test:components` (66 suites / 602 tests) y `build` tras cada refactorización en `tokens.css`. |
| Conflictos al preparar la promoción hacia `dev` | Media | Mantener un árbol lineal claro con commits convencionales oficiales `V<Número>_...` y documentar el flujo de PRs en GitHub. |
| Violación del límite de 500 líneas en archivos modificados | Alta | Ejecutar `npm --prefix frontend run check:frontend` permanentemente para auditar los 408 archivos frontend. |
| Inconsistencias en `AGENTS.md` o reglas de monorepo | Media | Preservar intactas las reglas críticas (Google Meet, Wav2Vec, roles y permisos, commits) y solo actualizar la Regla 2 con la matriz de roles y tokens oficiales del rediseño. |

---

## 4. Criterios de Aceptación Gate G12

1. **Unicidad y Coherencia de Marca**: La paleta cuádruple (`#21654D`, `#19596A`, `#6B46FE`, `#864320`) opera de forma completamente desacoplada mediante `data-role` sin fuga de estilos cruzados.
2. **Cero regresiones**: 100% de suites de tests pasando en verde (Vitest, router, typecheck y build).
3. **Calidad de Código**: 408 archivos del frontend conformes con el límite de 500 líneas.
4. **Documentación viva**: `AGENTS.md`, `README.md` y `ESTADO.md` reflejan con exactitud el estado final del sistema de diseño.
