# Brief común de la Fase 4 · Átomos y moléculas

Lee esto completo antes de escribir código. Fundamentos aprobados en G3 (versión 1, congelados).

## Lectura obligatoria

1. `C:\Users\sergi\.claude\skills\frontend-design\SKILL.md` (completo).
2. `docs/rediseno/03-fundamentos/plan-diseno-tokens.md` y `frontend/src/shared/presentation/theme/tokens.css` (nombres exactos de los tokens).
3. `docs/rediseno/03-fundamentos/estados.md` y `densidad.md`.
4. `docs/rediseno/PLAN.md` §4 (reglas), §9 Fase 4 y Apéndice D.
5. `AGENTS.md` (reglas del proyecto).

## Decisiones de G3

Acento de Terapeuta verde hoja `#21654D` (token `--ak-accent`, solo bajo `[data-role="terapeuta"]`). Nunito sola. Densidad mixta. Estados: «Inactivo» y «Sin plan publicado» en neutro (`--ak-neutral-*`); «No asistió» y «Abandono» en atención.

## Reglas para todos los componentes

- **Solo tokens.** Ningún hex ni color de la paleta de Tailwind (`violet-700`, `orange-500`) en componentes nuevos. Usa las utilidades `ak-` (`bg-ak-accent`, `text-ak-text-2`, `border-ak-border`, `rounded-ak-control`, `shadow-ak-pop`…) o `var(--ak-*)`.
- **No romper otros roles (regla 6).** Si modificas un componente existente que usan Administración, Familia o Soporte, su aspecto actual debe quedar igual píxel a píxel. Para los estilos nuevos usa la variante de Tailwind v4 `in-data-[role=terapeuta]:` (aplica cuando un ancestro tiene `data-role="terapeuta"`). Las props públicas existentes se conservan.
- **Componentes nuevos** en `frontend/src/shared/presentation/components/common/` (archivos de menos de 400 líneas; el proyecto falla con más de 500). Tipado estricto, sin `any`.
- **Accesibilidad AA:** foco visible (`focus-visible:` con anillo de 2 px `--ak-focus` y separación de 2 px), objetivo de al menos 24×24 px (44 px en controles táctiles principales), nombres accesibles (los botones solo icono exigen `aria-label`), roles ARIA correctos, nada comunicado solo con color, iconos decorativos con `aria-hidden="true"`, `prefers-reduced-motion` respetado (las transiciones usan `--ak-dur` y `--ak-ease`). Tipografía mínima de 12 px.
- **Marcador de selección:** lo seleccionado lleva tinte `--ak-accent-soft`, barra de 3 px `--ak-select-bar` y texto con peso 700.
- **Movimiento:** solo como respuesta a una acción (abrir, cerrar, seleccionar). Sin animaciones de entrada.
- **Copy en español,** voz activa; la acción conserva su nombre en todo el flujo; los errores explican qué pasó y cómo seguir, sin disculpas.
- **Prohibido (§F.5):** rótulos en MAYÚSCULAS, flechas «→», degradados decorativos, monoespaciada para etiquetas, la misma sombra en todo.
- **Iconos:** `lucide-react` (ya instalado). Sin dependencias nuevas.

## Pruebas (las ejecuta el orquestador; tú las escribes)

- Prueba Vitest + Testing Library en `tests/frontend/<nombre>.test.tsx` (mira cómo están hechas las existentes, por ejemplo `tests/frontend/access.test.tsx`, y el alias `@/` → `frontend/src`). Cubre: render, nombre accesible, teclado, estados (deshabilitado, carga, error) y que la variante de Terapeuta aplica clases `ak-` sin cambiar las de otros roles cuando corresponda.

## Ficha de documentación (paso 4.3)

`docs/rediseno/04-componentes/<nombre>.md`: descripción y cuándo usarlo; variantes; props (nombre, tipo, valor por defecto, descripción); estados y comportamiento; accesibilidad (rol, teclado, lector de pantalla); qué hacer y qué no; ejemplo de código; origen (propio, o «patrón de referencia: 21st.dev/@autor/componente, sin copiar código»); fila para la matriz de estados (reposo, hover, foco, activo, deshabilitado, carga, seleccionado, error: «sí», «no aplica»).

## Prohibido

No conectes los componentes nuevos a pantallas todavía (eso es la Fase 5). No toques archivos fuera de los asignados. No hagas commits.
