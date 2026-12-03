# Sistema visual v2 · «Bloques de juguete»

Dirección elegida por el usuario el 01/12/2026 (opción A de `opciones.html`). Este documento manda sobre cualquier estilo anterior. Todo agente lo lee completo antes de tocar código.

## Idea

AshaKids se toca como los cubos ABC que acompañan a Ashi en sus ilustraciones: botones gruesos que **se hunden al pulsarlos** (borde inferior sólido de color más oscuro), tarjetas con **base de color sólida** en vez de sombra gris difusa y esquinas muy redondas. Los colores salen de Ashi: violeta, naranja de cubo y turquesa del corazón.

- **Portal familiar y juegos** (`data-portal="familia"`): relieve completo de 5 px, más color, ilustraciones grandes.
- **Portales profesionales** (terapeuta, admin, soporte; `data-portal="pro"`): el mismo sistema con relieve de 3 px, superficies más blancas y títulos más pequeños. Mismo lenguaje, menos volumen.

Lo memorable es el relieve. Todo lo demás es tranquilo: nada de degradados decorativos, nada de sombras grises `rgba(0,0,0,.1)`, nada de etiquetas en mayúsculas sobre los títulos.

## Colores (tokens)

Definidos en `frontend/src/shared/presentation/theme/theme.css`. Las escalas `violet`, `purple`, `orange` y `teal` de Tailwind se **redefinen** con estos valores, así que `bg-violet-600` ya es el violeta oficial.

| Escala | 50 | 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| violet (=purple) | #F5F2FF | #EDE9FE | #DDD6FE | #C4B5FD | #A68BFF | #8766FF | **#6B46FE** | #5833EA | #4A2BC9 | #351C8F |
| orange | #FFF4E8 | #FFE6CC | #FFD2A6 | #FFB570 | #FF9E45 | **#FF8A1F** | #E8730A | #B85A06 | #8F4505 | #6B3404 |
| teal | #E8FBF8 | #C9F5EF | #96EBDF | #5CDCCB | #33D0BE | **#1FC7B6** | #14A898 | #0E7F73 | #0B6B61 | #0A5750 |

Tokens semánticos (utilidades Tailwind generadas: `text-ink`, `bg-surface`, `border-line`, etc.):

| Token | Valor | Uso |
| --- | --- | --- |
| `ink` | #1C1135 | texto principal, títulos |
| `ink-2` | #615274 | texto secundario |
| `ink-3` | #6F6389 | texto terciario, metadatos (cumple 4.5:1 sobre blanco) |
| `ink-4` | #9E95B7 | solo iconos decorativos y placeholders, **nunca texto que haya que leer** |
| `canvas` | #F5F2FF | fondo de página familia |
| `canvas-pro` | #F8F7FC | fondo de página profesional |
| `surface` | #FFFFFF | tarjetas |
| `surface-2` | #F8F7FC | zonas internas, filas alternas, inputs deshabilitados |
| `line` | #E8E5F4 | bordes y divisores |
| `line-strong` | #D9D1FF | borde de botones claros, bases de tarjeta |
| `ok` / `ok-soft` / `ok-ink` | #16A34A / #DCFCE7 / #15803D | éxito |
| `warn` / `warn-soft` / `warn-ink` | #F59E0B / #FEF3C7 / #92400E | aviso |
| `danger` / `danger-soft` / `danger-ink` | #DC2626 / #FEE2E2 / #B91C1C | error, destructivo |

Colores por mundo (ya existentes en el juego; se usan como `tone`): habla = orange, lenguaje = violet, voz = teal, fluidez = verde `ok`, orofacial = rosa `#F25C8A` (soft `#FFE4EE`, edge `#D93D72`).

## Tipografía

- **Fredoka** (`font-display`, 500–700): títulos h1–h3, cifras de KPI, nombres de mundos y botones grandes. Archivo local `shared/presentation/assets/fredoka-latin.woff2`.
- **Nunito** (`font-sans`, por defecto): todo el texto. Ya existente.
- Escala: 12 · 14 · 16 (base) · 18 · 22 · 28 · 36 · 48. Familia usa hasta 48 en el saludo; profesional hasta 28.
- Peso de texto 500–700; títulos Fredoka 600. Sin mayúsculas sostenidas en etiquetas. Líneas de texto ≤ 75 caracteres (`max-w-prose`).

## Relieve (la firma del sistema)

Variables en `theme.css`:

```css
:root            { --press: 5px; }
[data-portal="pro"] { --press: 3px; }
```

- **Botón sólido**: `box-shadow: 0 var(--press) 0 <edge>`; al pulsar `translateY(calc(var(--press) - 1px))` y la sombra baja a `0 1px 0 <edge>`. Transición 80 ms. Con `prefers-reduced-motion` no hay desplazamiento, solo cambio de color.
- **Botón claro / soft** (base 21st.dev «Tactile 3D Button»): fondo blanco o violet-50, `border-2 line-strong`, borde inferior `line-strong` y luz interior `inset 0 1px 2px rgba(255,255,255,.6)`.
- **Tarjeta**: `bg-surface border-2 border-line rounded-3xl` + base sólida `0 4px 0 var(--line)` (pro: `0 2px 0`). Tarjeta clicable: al pasar el ratón sube 2 px; al pulsar se hunde.
- **Tarjeta con tono** (mundos, KPIs, destacados): fondo `<tono>-50`, base `0 var(--press) 0 <tono>-200`, texto de cifra en `<tono>-800`.
- Bordes de color de los botones (`edge`): violet → #4A2BC9 · orange → #B85A06 · teal → #0E7F73 · claro → #D9D1FF · danger → #FECACA.

## Radios y espaciado

- Chips y badges: `rounded-full`. Botones e inputs: `rounded-2xl`. Tarjetas: `rounded-3xl`. Tarjetas héroe y mundos: `rounded-[32px]`. La jerarquía se nota en el radio: no todo lleva el mismo.
- Objetivo táctil mínimo 44 px (botón md = `min-h-11`). En familia, botones principales `lg` (`min-h-12`).
- Espaciado base 4 px; secciones separadas 32 px (móvil 24 px).

## Componentes base (API sin cambios)

`Btn`, `Crd`, `Bdg`, `Inp` mantienen sus props y nombres actuales: las vistas no se reescriben para usarlos, solo se benefician. Se añaden props opcionales:

- `Crd`: `tone?: "plain" | "violet" | "orange" | "teal" | "pink" | "green"` (por defecto `plain`).
- `Btn`: la variante `primary` es violeta, `cta` naranja, `secondary` violet-100, `outline` claro con relieve, `ghost` sin relieve, `danger` rojo suave con relieve. Nueva variante opcional `teal`.

## Movimiento

Un solo momento animado por página (por ejemplo, Ashi saludando en el inicio familiar o el confeti al terminar un juego). El relieve de los botones responde al usuario y no cuenta como animación decorativa. Prohibido: entradas con fade y desplazamiento en cada sección y tarjetas que flotan sin interacción.

## Reglas del barrido (para cada agente)

1. Sustituye los **colores de interfaz** fijos (texto, fondos, bordes, botones, chips) por tokens según la tabla de equivalencias de abajo. **No toques** colores de arte: rellenos de SVG ilustrativos, escenas de los juegos, `canvas`, degradados de ilustraciones, colores de gráficos que ya vienen de una paleta de datos.
2. Botones hechos a mano (`<button className="bg-[#6B46FE] ...">`): pásalos a `Btn` si el cambio es directo y no altera comportamiento, props ni texto. Si no, aplica las clases de relieve (`asha-press asha-press-violet`, etc.).
3. Tarjetas a mano (`bg-white rounded-3xl shadow-sm ...`): usa `Crd` o la clase `asha-card`. Quita las sombras grises difusas.
4. Títulos de página y de sección: `font-display`. Saludos y nombres de mundo en familia, más grandes.
5. No cambies textos, lógica, props, rutas, atributos `data-testid`, `aria-*` ni `role`. No borres elementos. Si una prueba busca un texto, ese texto sigue igual.
6. No edites archivos fuera de tu lista. No toques pruebas, `theme.css`, `Btn/Crd/Bdg/Inp` ni layouts (los hace la pieza base).
7. Responsive: revisa que nada se desborde en 360 px.

## Tabla de equivalencias (hex fijo → token)

| Hex antiguo | Sustituto |
| --- | --- |
| #1C1135, #1E1340, #2D1B69, #28104E, #30105C, #32124E, #351064 | `ink` (en fondos oscuros decorativos, `violet-900`) |
| #615274, #6B5E8A, #4B4264, #4B4869, #594071 | `ink-2` |
| #7C6F9A, #8C82A8 | `ink-3` |
| #9E95B7 | `ink-3` si es texto legible; `ink-4` si es icono o placeholder |
| #E8E5F4, #F0EEF8 | `line` |
| #DDD6FE, #C4B5FD | `violet-200` / `violet-300` |
| #F8F7FC, #FAF9FD, #F8F7FD, #FBFAFF, #F8F6FF, #FAFAF9 | `surface-2` (o `canvas-pro` si es fondo de página) |
| #F5F3FF, #F7F4FF, #F3EFFE, #F2EDFF, #F6EFFF, #F8EFFF, #FFFAFF, #F3E8FF | `violet-50` |
| #EDE9FE | `violet-100` |
| #6B46FE, #7C3AED, #6D28D9, #6B35D7, #8B5CF6, #7600C3 | `violet-600` |
| #5833EA, #5B21B6, #4C1D95, #50117B | `violet-700` (hover) / `violet-800` (texto sobre violet-100) |
| #A78BFA | `violet-400` |
| #F97316, #FF8A00 | `orange-500` |
| #F5C58A, #FFF4E5 | `orange-200` / `orange-50` |
| #0D9488, #00A389, #0F766E | `teal-700` (texto) / `teal-600` (relleno) |
| #CCFBF1, #E6FFFA | `teal-100` / `teal-50` |
| #059669, #16A34A | `ok` (relleno) / `ok-ink` (texto) |
| #D1FAE5, #DCFCE7 | `ok-soft` |
| #DC2626 | `danger` / `danger-ink` |
| #FEE2E2 | `danger-soft` |
| #D97706, #B45309, #92400E | `warn-ink` |
| #FEF3C7, #FFFBEB, #FDE68A | `warn-soft` |
| #EC4899, #F9A8D4 | rosa del mundo orofacial (`#F25C8A` / `#FFE4EE`) |
| #FFFFFF, #FFFEFD | `white` / `surface` |

Clases de Tailwind de otras escalas usadas como interfaz: `slate-*`/`gray-*` → `ink-*`/`line`/`surface-2`; `emerald-*`/`green-*` → `ok*`; `amber-*` → `warn*`; `red-*` → `danger*`; `indigo-*` → `violet-*`; `sky-*`/`cyan-*` → `teal-*`.

## Verificación

- Conteo de hex fijos en los archivos de la pieza: debe bajar al menos un 85 % (los que queden deben ser colores de arte, justificados en el resumen).
- `npm run typecheck` y `npm --prefix frontend run build` sin errores (los corre el orquestador).
- Capturas a 1280 px y 375 px de las pantallas de la pieza.
