# Prueba en extremos — Fundamentos v1 (Fase 3, paso 3.6)

Plantilla de verificación del paso 3.6 (`PLAN.md`), vinculada a los tres bocetos vivos implementados en `frontend/dev/fundamentos.html` (`frontend/dev/fundamentos.tsx`, sección `#extremos`).

El objetivo es comprobar que un único sistema de tokens soporta los tres casos más alejados entre sí de la plataforma sin crear familias ni estilos paralelos.

## 1. Bocetos y tokens empleados

### 1.1 Boceto 1 · Mundo ASHA (forzado con `data-role="padre"`)

- **Qué se comprueba:**
  - Cambio aislado de acento al aplicar `data-role="padre"` (violeta `#6B46FE` / `#EDE9FE`) sin alterar neutros, tipografía ni espaciados.
  - Botones infantiles principales de tamaño grande (`min-height: 64px` en `.ak-mundo-btn-primary` y `.ak-mundo-btn-secondary`), texto breve y contraste ≥ 4.5:1.
  - Presencia de ilustración oficial de Ashi (`/illustrations/ashi-hero-v1.png`) con texto alternativo y maquetación estable en escritorio y móvil (2 columnas → 1 columna en `< 768 px`).
  - Acción de regreso al espacio familiar siempre visible («Volver al espacio familiar») y anuncio accesible (`aria-live="polite"`).
- **Tokens usados (de `tokens.css`):** `--ak-surface-page`, `--ak-surface-card`, `--ak-border`, `--ak-radius-panel`, `--ak-radius-card`, `--ak-space-2` a `--ak-space-6`, `--ak-accent`, `--ak-accent-hover`, `--ak-accent-soft`, `--ak-accent-soft-hover`, `--ak-accent-text`, `--ak-on-accent`, `--ak-text`, `--ak-text-2`, `--ak-focus`, `--ak-dur-fast`, `--ak-ease`. *(Nota: la altura de `64 px` está aplicada como regla de clase del boceto y propuesta para Fase 9; no tiene token `--ak-hit-*` propio aún — pendiente de G3 / Fase 9).*

### 1.2 Boceto 2 · Ticket de Soporte (respuesta pública frente a nota interna)

- **Qué se comprueba:**
  - Diferenciación inequívoca por **forma, borde, icono y texto** entre mensajes visibles para el solicitante (`.ak-msg-public`: borde sólido, fondo blanco `--ak-surface-card`, icono `Eye` + «Visible para el solicitante») y notas internas exclusivas de soporte (`.ak-msg-internal`: borde discontinuo `#F1CF7A`, fondo ámbar suave `#FEF4DC`, icono `Lock` + «Nota interna · solo soporte»).
  - Cambio explícito de modo en el compositor (`Respuesta pública` / `Nota interna`) con indicador activo legible antes de enviar, textarea ≥ `16 px`, cifras tabulares en identificador y horas, y estado del ticket con icono `Info` + texto («En atención»).
  - Separación frente a colisión de color: la nota interna usa tokens de Atención (nunca cobre de Soporte); la identidad de estado nunca depende solo del borde.
- **Tokens usados (de `tokens.css`):** `--ak-surface-page`, `--ak-surface-card`, `--ak-surface-sunken`, `--ak-border`, `--ak-border-strong`, `--ak-radius-panel`, `--ak-radius-card`, `--ak-radius-control`, `--ak-radius-pill`, `--ak-space-1` a `--ak-space-5`, `--ak-text`, `--ak-text-2`, `--ak-accent`, `--ak-accent-hover`, `--ak-accent-soft-hover`, `--ak-accent-text`, `--ak-on-accent`, `--ak-hit`, `--ak-focus`, `--ak-dur-fast`, `--ak-ease`, además de los colores de estado Atención (`#FEF4DC`, `#F1CF7A`, `#7A4A00`) e Información (`#E8F1FC`, `#B3CFF2`, `#1C5BA6`). *(Nota: el acento cobre `#864320` de Soporte se definirá en la Fase 10; en este boceto hereda `--ak-accent` del selector activo).*

### 1.3 Boceto 3 · Informe clínico firmado con acceso a PDF

- **Qué se comprueba:**
  - Columna de lectura clínica limitada a **≤ 72 caracteres** (`max-width: 72ch`, rol `body-read` 16/27 px, alineación a la izquierda).
  - Estado `Firmado` visible con icono `CircleCheck` + texto («Firmado», `#EEF6E3` / `#B9D99A` / `#3A6B12`) sin colisionar con el verde hoja de Terapeuta.
  - Botón primario «Descargar PDF» con icono `Download`, altura táctil `--ak-hit` (`44 px`) y confirmación accesible (`aria-live="polite"`).
  - Escala de autosuficiencia/ayuda de **1 a 5** legible sin depender solo del color ni de iconos: iconos de apoyo más texto completo («Nivel 4 de 5: Independiente con apoyo verbal mínimo») y cifras tabulares en fechas y metadatos.
- **Tokens usados (de `tokens.css`):** `--ak-surface-page`, `--ak-surface-card`, `--ak-border`, `--ak-border-subtle`, `--ak-border-strong`, `--ak-radius-panel`, `--ak-radius-card`, `--ak-radius-pill`, `--ak-space-1` a `--ak-space-6`, `--ak-text`, `--ak-text-2`, `--ak-accent`, `--ak-accent-hover`, `--ak-on-accent`, `--ak-hit`, `--ak-focus`, más los colores de estado Éxito (`#EEF6E3`, `#B9D99A`, `#3A6B12`).

## 2. Resultado de la verificación

| Comprobación | Resultado | Evidencia |
| --- | --- | --- |
| Carga completa de `frontend/dev/fundamentos.html` sin errores de consola ni recursos faltantes (fuente Nunito, ilustración Ashi) | Cumple: 0 errores de consola, ilustración y Nunito cargan | capturas del orquestador 2026-11-28 (Playwright, Chromium, 1440×900 y 390×844) |
| Conmutador de rol (`terapeuta` / `padre`) cambia solo los tokens `--ak-accent*`, `--ak-focus` y `--ak-select-bar` manteniendo neutros y estructura | Cumple tras corregir tokens.css: el acento de un rol anidado heredaba el del padre; se añadieron padre, admin y soporte explícitos. «Jugar ahora» = #6B46FE dentro del contenedor terapeuta | capturas del orquestador 2026-11-28 (Playwright, Chromium, 1440×900 y 390×844) |
| Conmutador de densidad (`comfortable` 52 px / `compact` 40 px) actualiza altura de filas y padding de tabla sin saltos ni desbordamiento | Parcial: la tabla responde a data-density; no se midió el salto al conmutar | capturas del orquestador 2026-11-28 (Playwright, Chromium, 1440×900 y 390×844) |
| Boceto 1 (Mundo ASHA): botones ≥ 64 px, texto breve, ilustración visible, botón «Volver al espacio familiar» accesible y reflujo correcto en móvil (390×844) | Cumple: botones grandes, Ashi visible, regreso visible; sin desplazamiento horizontal a 390 px | capturas del orquestador 2026-11-28 (Playwright, Chromium, 1440×900 y 390×844) |
| Boceto 2 (Ticket de Soporte): distinción clara entre respuesta pública (`Eye`, borde sólido) y nota interna (`Lock`, borde discontinuo y fondo ámbar), compositor funcional y textarea ≥ 16 px en móvil | Cumple: respuesta pública y nota interna inequívocas por icono, texto, fondo y borde; modo activo explícito. Observación: hereda el acento de terapeuta porque no fuerza data-role="soporte" (el cobre llega en la Fase 10) | capturas del orquestador 2026-11-28 (Playwright, Chromium, 1440×900 y 390×844) |
| Boceto 3 (Informe firmado): columna de lectura ≤ 72 ch, pastilla «Firmado» con `CircleCheck`, botón «Descargar PDF» accesible y escala 1–5 comprensible sin color | Cumple: lectura ≤ 72 caracteres, «Firmado» con icono, nivel 4 de 5 con texto | capturas del orquestador 2026-11-28 (Playwright, Chromium, 1440×900 y 390×844) |
| Navegación completa con teclado (`Tab`, flechas en listbox, `Enter`/`Espacio`), foco visible de 2 px no tapado por la cabecera sticky y comportamiento con `prefers-reduced-motion: reduce` | No verificado aún: se comprueba en la Fase 4 con los componentes reales | — |
