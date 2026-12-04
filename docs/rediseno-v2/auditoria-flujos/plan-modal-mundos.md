# Plan: detalle en modal, Mi mundo en una pantalla y mundos 4–5 (03/12/2026)

## Objetivos y cómo se comprueban
1. **Contenido largo en ventana flotante.** El detalle de una sesión (plan, reporte, valoración) ya no va en panel lateral ni desplegado bajo la fila: se abre en `Modal` (`shared/presentation/components/common/Modal.tsx`). Aplica a reportes familiares y a Citas/Sesiones de administración. Comprobación: al pulsar una fila se abre un `role="dialog"` con título; Escape, la X («Cerrar») y el fondo lo cierran; el foco vuelve a la fila; en 375 px ocupa toda la pantalla; pruebas de componentes verdes.
2. **Mi mundo sin scroll.** Los 5 mundos visibles completos (con su botón «Jugar») a 1440×900 y 1920×950, manteniendo la cuadrícula 3 + 2 centrada (AGENTS.md). Comprobación: `scrollHeight <= clientHeight` del área de contenido en ambas resoluciones; en móvil se apila.
3. **Voz y Orofacial al nivel de los 3 primeros.** Misma experiencia que Ritmo de las Palabras: pantalla inmersiva (sin cabecera familiar), escena ilustrada de fondo, encabezado del mundo con título, menú de juegos con ilustración por juego, tutorial «Antes de empezar / Así se juega» con personaje y pasos numerados, pantalla de juego con encabezado (ícono + título + «Ronda X de N» + estrellas) y escenario animado, celebración común. No se cambia el diseño del sistema ni de los mundos 1–3. Comprobación: capturas de menú, tutorial, juego y celebración de cada juego de los mundos 4 y 5; los 8 juegos se pueden completar; `prefers-reduced-motion` respetado.
4. **Prueba de usabilidad.** Un agente juega los 5 mundos en el navegador (entorno local) y reporta fallos con pasos y capturas.

## Piezas (archivos exclusivos)
| Pieza | Agente | Archivos |
|---|---|---|
| M0 base `Modal` | Opus | `common/Modal.tsx` (hecho) |
| R1 reportes familiares | agy | `modules/padre/presentation/reports/**` |
| R2 admin Citas + Sesiones | agy | `admin/presentation/AdminModulosGenerales/AdminCitas*.tsx`, `AdminSesiones*.tsx`, `tests/frontend/admin-appointments.test.tsx` |
| W1 Mi mundo | agy | `padre/presentation/dashboard/FamilyCenter.tsx` (solo la cabecera de Mi mundo), `FamilyWorlds.tsx`, `mi-mundo.css`, `family-center.css` |
| G1 marco de los mundos 4–5 | Codex | `Sessions/CreativeWorlds/CreativeWorld.tsx`, `creative-world.css`, `creativeContent.ts`, archivos nuevos `CreativeMenu*`, `CreativeTutorial*`, `CreativeGameFrame*` |
| G2 escenarios de juego 4–5 | Codex | `Sessions/CreativeWorlds/CreativeInteractions.tsx`, `CreativeArtwork.tsx`, `creative-interactions.css`, `creative-scenes.css`, archivos nuevos `Creative*Stage*` |
| Q1 usabilidad | Codex | solo lectura; informe en `docs/rediseno-v2/_local/usabilidad/` |

## Reglas comunes
`AGENTS.md`, `docs/rediseno-v2/sistema.md`, `frontend-design` SKILL. Tokens y `Btn/Crd/Bdg`; nada de sombras grises ni degradados nuevos (el arte de juego puede llevar hex propios); español con tildes; archivos < 500 líneas; sin cambiar contratos, rutas ni `data-testid`; sin commits. La familia nunca ve indicadores fonéticos.

## Verificación final
`npm run typecheck`, `npm --prefix frontend run check:frontend`, `test:routing`, `test:components`, `npm run build`; capturas a 1440, 1920 y 375; medición de Mi mundo.
