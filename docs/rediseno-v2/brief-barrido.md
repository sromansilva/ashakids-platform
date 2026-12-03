# Brief común del barrido v2

Proyecto: C:\Users\sergi\OneDrive\Escritorio\ashakids-platform (rama `feat/rediseno-v2`). React 18 + Tailwind CSS 4.1.

## Antes de escribir código, lee completos

1. `C:\Users\sergi\.claude\skills\frontend-design\SKILL.md`, y síguelo.
2. `docs/rediseno-v2/sistema.md`, el sistema «Bloques de juguete». Manda sobre todo, en especial «Reglas del barrido» y «Tabla de equivalencias».
3. `docs/rediseno-v2/opciones.html`, sección A, como referencia visual.
4. La base ya implementada, que es la que debes usar: `frontend/src/shared/presentation/theme/theme.css` (tokens `ink`, `ink-2`, `ink-3`, `ink-4`, `line`, `line-strong`, `surface`, `surface-2`, `canvas`, `ok*`, `warn*`, `danger*`, `pink-world*`; escalas `violet`, `orange` y `teal` redefinidas; utilidades `asha-press`, `asha-press-violet|orange|teal|light|danger`, `asha-card`, `asha-card-interactive`; `font-display`) y los componentes `Btn` (variantes primary, cta, teal, secondary, outline, ghost, danger), `Crd` (prop `tone`), `Bdg` e `Inp` en `frontend/src/shared/presentation/components/common/`.

## Qué hacer en cada archivo de tu lista

- Sustituye los colores fijos de interfaz por tokens según la tabla. Esto incluye `#hex`, `bg-[#...]`, `text-[#...]`, `style={{ color: "#..." }}` y clases `slate`, `gray`, `emerald`, `amber`, `red`, `indigo`, `sky` y `cyan` usadas como interfaz.
- Los botones y las tarjetas hechos a mano pasan a `Btn`, `Crd` o a las clases `asha-*`. Quita las sombras grises difusas (`shadow-sm`, `shadow-md`, `shadow-violet-*`, `rgba(0,0,0,...)`).
- Los títulos de página y de sección van con `font-display`. En el portal familiar, los saludos y los nombres de mundos se hacen más grandes y alegres. En los portales profesionales, sobrios.
- Jerarquía de radios: chips `rounded-full`, botones e inputs `rounded-2xl`, tarjetas `rounded-3xl`, héroes y mundos `rounded-[32px]`.
- Responsive sin desbordes a 360 px. Objetivos táctiles de al menos 44 px.

## Prohibido

- Cambiar textos visibles, lógica, props, rutas, `data-testid`, `aria-*`, `role`, nombres de exportaciones o el orden de los elementos que leen las pruebas.
- Tocar colores de arte: SVG ilustrativos, escenas de juegos, `canvas`, degradados de ilustraciones y paletas de datos de gráficos.
- Editar archivos que no estén en tu lista, pruebas, `theme.css`, `Btn`, `Crd`, `Bdg`, `Inp` o layouts. Si necesitas un token que no existe, dilo en el resumen y no lo inventes.
- Añadir animaciones decorativas (fade o slide en las entradas, elementos flotando). Usar `any`. Hacer commits.

## Al terminar, responde con

1. Los archivos cambiados.
2. Los hex fijos antes y después en tu pieza. Debe bajar al menos un 85 %. Lista los que quedan y por qué (arte, gráfico, etc.).
3. Las decisiones visuales que tomaste y cualquier duda.

El orquestador corre typecheck, build y pruebas, y revisa capturas. Si algo falla, te devolverá correcciones concretas.
