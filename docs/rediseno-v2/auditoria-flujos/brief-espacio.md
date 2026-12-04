# Brief para las piezas de la ola 2 (espacio y estructura)

## Lee completo antes de escribir código
1. `AGENTS.md` (reglas: la familia nunca recibe indicadores fonéticos ni el enlace de Meet antes de EN_CURSO; registro cerrado; pronóstico apagado).
2. `docs/rediseno-v2/sistema.md` (sistema «Bloques de juguete»).
3. `docs/rediseno-v2/auditoria-flujos/plan-espacio.md` (tesis espacial: reglas 1–10).
4. `C:\Users\sergi\.claude\skills\frontend-design\SKILL.md` y `C:\Users\sergi\.claude\skills\impeccable\reference\layout.md`.
5. Los componentes base nuevos en `frontend/src/shared/presentation/components/common/`: `PageShell.tsx`, `PageHeader.tsx`, `SplitView.tsx` (léelos y úsalos), además de `Btn`, `Crd`, `Bdg`, `Inp`, `StateView`.
6. La captura «antes» de tus rutas en `docs/rediseno-v2/_local/capturas/espacio-antes-1920/<rol>/` y `espacio-antes/<rol>/` (abre las imágenes), y su fila en `medicion.md`.

## Cómo trabajar
- Solo los archivos de tu pieza. Si necesitas otro, no lo toques: repórtalo al final.
- Cada página: `PageShell` como contenedor, `PageHeader` como encabezado (título + descripción + acciones en la misma fila), sin segundo encabezado que repita el título, sin botón solo en su fila, KPIs en una franja (o como chip en el encabezado si es uno solo).
- Listas: filas densas (56–64 px en escritorio, la info en una línea). Lista + detalle: `SplitView`.
- Paneles largos: dos columnas a partir de `xl` (1280 px); lo secundario, plegable.
- Elimina `max-w-*` del contenedor de página (deja límites solo en párrafos largos, ~75ch).
- Móvil 360–640 px: se apila sin desbordar; táctil ≥ 44 px.
- No cambies lógica, rutas, contratos de API, props públicas ni `data-testid`. Si cambias un texto que una prueba de `tests/frontend/` busca, actualiza esa prueba y dilo.
- Tokens y componentes del sistema; nada de hex nuevos, sombras grises ni degradados; títulos `font-display`; español con tildes, UTF-8 sin BOM; archivos de menos de 500 líneas (si crece, divide en subcomponentes dentro de tu zona).
- Sin commits.

## Informe final
Archivos tocados, qué cambió por página, pruebas que actualizaste y archivos que necesitarías de otra pieza.
