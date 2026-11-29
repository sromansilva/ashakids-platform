# Informe de puertas G1, G2 y G3 · Terapeuta

Fecha: 2026-11-28 · Rama `feat/rediseno-terapeuta` sobre `a376e62` (`origin/dev`) · Orquestador: Claude Opus.

## 1. Resumen

- **Fase 1 (referencia visual):** 225 capturas de Terapeuta (11 rutas más vistas Día y Semana, expediente, reporte seleccionado y notificaciones) en 3 tamaños y 5 estados, sobre datos ficticios locales. Índice, inventario de componentes, 57 hallazgos de UX priorizados y tres tareas base medidas desde el código.
- **Fase 2 (referencias):** se adaptan R02, R06, R08 y R09 a Inicio, Agenda, Pacientes y Reportes. R01, R03, R04 y R05 quedan para Familia y Mundo ASHA, y R07 para Soporte y Operación.
- **Fase 3 (fundamentos):** `tokens.css` con primitivos, semánticos, estados, escalas, tipografía y densidad. El acento verde hoja solo se activa bajo `data-role="terapeuta"`, y los demás roles conservan su aspecto. Hay una referencia viva en `http://127.0.0.1:5174/dev/fundamentos.html` y una prueba de extremos (Mundo ASHA, ticket de Soporte, informe firmado) que funciona con los mismos tokens.
- G1 y G2 las aprueba el orquestador. **G3 requiere la decisión de la persona responsable.**

## 2. Evidencia

| Entregable | Ruta |
| --- | --- |
| Capturas completas (fuera del repo) | `docs/rediseno/_local/capturas-antes/` con `indice.md` |
| Índice, inventario, hallazgos, tareas, diferencias | `docs/rediseno/01-referencia/terapeuta/` |
| Análisis de referencias | `docs/rediseno/02-referencias/analisis.md` |
| Plan de tokens y fundamentos | `docs/rediseno/03-fundamentos/` |
| Validación de color (reproducible) | `node docs/rediseno/herramientas/validar-color.mjs` → código 0 |
| Tokens | `frontend/src/shared/presentation/theme/tokens.css` |
| Referencia viva y extremos | `frontend/dev/fundamentos.html` (solo desarrollo, fuera del build) |

Pruebas sobre `a376e62` con los cambios: `npm run typecheck`, `npm --prefix frontend run build`, `check:frontend` (393 archivos), `test:routing` (24/24) y `test:components` (56 archivos, 526 pruebas), todos en verde.

## 3. Criterios de aceptación

| Fase | Criterio | Estado |
| --- | --- | --- |
| 1 | Cada ruta con capturas en 3 tamaños | Cumple (los diálogos, la sesión activa y la espera previa no tienen captura: «sin captura» en el índice) |
| 1 | Ficha completa por captura | Cumple (`indice.md` generado por el script) |
| 1 | Sin datos reales | Cumple (semilla ficticia; volcado anonimizado al cargar) |
| 1 | Entorno desplegado comparado | No verificado (no se usa la base remota; plantilla lista) |
| 2 | Cada patrón enlaza lámina, pantalla y tarea | Cumple |
| 3 | Contraste de cada par usado | Cumple (pares obligatorios; `ink-400` y los bordes de estado solo son informativos) |
| 3 | Colisiones resueltas | Cumple por forma y texto (barra de selección y estados con icono y texto) |
| 3 | Los tres bocetos extremos con los mismos tokens | Cumple (verificado en navegador) |
| 3 | Cambiar de rol cambia solo el acento | Cumple (tras corregir la herencia de roles anidados) |

## 4. Decisiones para la persona responsable (G3)

1. **Acento de Terapeuta.** El plan pide verde hoja `#21654D`. Hoy Terapeuta usa violeta con naranja (`feat/nlavadom`, V187–V195): el rediseño sustituye ese naranja de acción por el verde. Alternativas: (A) verde hoja `#21654D` (recomendada; cumple contraste y es distinto del éxito); (B) un verde algo más claro y vivo, cerca de `#2F7F5D`, para la acción principal; (C) mantener violeta y naranja, con lo que Terapeuta no tendría acento propio, contra el §6.
2. **Tipografía.** (A) Nunito sola (recomendada); (B) Nunito para títulos y Atkinson Hyperlegible Next para cuerpo y datos; (C) Figtree.
3. **Densidad por defecto.** (A) Compacta en Agenda semanal, listados y analíticas, y cómoda en reportes, expediente y configuración (recomendada); (B) cómoda en todo.
4. **Estados dudosos.** «Inactivo» y «Sin plan publicado»: neutro (recomendado) o atención. «No asistió» y «Abandono»: atención (recomendado) o error.

## 5. Desviaciones

- Base de la rama movida de `e602975` a `origin/dev` (`a376e62`): faltaban 20 commits con cambios de Terapeuta. Las capturas se rehicieron; los números de línea de los documentos de la Fase 0 a la 2 pueden haberse movido.
- `--ak-line-500` se ajustó de `#A79FC0` a `#9389B2` por contraste.
- La semilla de demostración se rehízo dos veces para tener una agenda realista (lunes a viernes, 40 minutos, sin solapes, 4 sesiones por redactar).
- Las capturas y las pruebas con Vite y Playwright las ejecuta el orquestador, porque el sandbox de Codex no lo permite.

## 6. Ajustes de UX

Nada implementado todavía. Los hallazgos de nivel 1 y 2 quedan priorizados en `hallazgos-ux.md` §7. Las propuestas de nivel 3 están en §8 (no se implementan).

## 7. Riesgos

- Los componentes compartidos (`Btn`, `OperationalDashboard`, `ClinicalReportEditor`, `NotificationCenter`) también los usan Administración y Familia: cada cambio va detrás de `data-role` o de las variables `--ak-*` con el valor actual en `:root`.
- El dock flotante de Ashi y WhatsApp tapa acciones principales en Terapeuta (H-MAR-02). Tocarlo afecta a todos los roles: se resolverá con una excepción por rol en el armazón (Fase 5.1).

## 8. Siguiente fase

Fase 4 (átomos y moléculas), en cuanto se apruebe G3. Primer paso: `Btn`, `Bdg` (con icono obligatorio), `Inp`, `Dialog` y `Tabs` sobre los tokens `--ak-*`, aplicados primero en Terapeuta.
