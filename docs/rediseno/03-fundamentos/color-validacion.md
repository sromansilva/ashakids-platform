# Validación de color — AshaKids

Fecha: 2026-11-28. Alcance: fundamentos de color de la Fase 3, paso 3.3 y §6.4 del plan.

## Resultado y método

Los pares obligatorios cumplen salvo `--ak-line-500` sobre blanco y paper. La tabla conserva el resultado original y muestra un candidato común calculado: `#9389B2`, con contraste 3.25:1 sobre blanco y 3.02:1 sobre paper. Es una propuesta para revisión, no un cambio de token. Los bordes de estado son informativos y ninguno alcanza 3:1 sobre blanco; no deben ser el único indicador visual de un límite de control que deba distinguirse.

El contraste usa luminancia relativa sRGB de WCAG 2.x y compara valores sin redondear: 4.5:1 para texto normal y 3:1 para iconos, bordes y gráficos. Las cifras se muestran con dos decimales. Las simulaciones aplican las matrices de Machado 2009 de severidad 1.0 a RGB lineal, con recorte al gamut sRGB; grises usa luminancia lineal. Se convierte a CIELAB D65 y se calcula CIEDE2000 con factores 1. El símbolo ⚠ indica ΔE < 10 sin redondear: es una alerta heurística, no un criterio WCAG ni garantía de percepción individual. La tabla de datos muestra una matriz triangular con los 15 pares únicos.

Para el borde se busca el menor cambio absoluto de luminosidad HSL, con matiz y saturación constantes antes de cuantizar a sRGB de 8 bits; se exploran 100 001 valores de luminosidad y se comprueba el contraste cuantizado. Paper es el caso limitante; por eso el candidato común sirve también sobre blanco. El redondeo de canales puede alterar ligeramente matiz y saturación. La búsqueda es discreta y no demuestra un mínimo matemático continuo.

## Contraste WCAG 2.x

| Grupo | Par | Color | Fondo | Mínimo | Contraste | Resultado | Propuesta si falla (color ajustado) |
| --- | --- | --- | --- | ---: | ---: | --- | --- |
| Tintas | ink-900 / blanco | #1C1135 | #FFFFFF | 4.5:1 | 17.78:1 | Cumple | — |
| Tintas | ink-900 / paper | #1C1135 | #F7F6FB | 4.5:1 | 16.54:1 | Cumple | — |
| Tintas | ink-900 / mist | #1C1135 | #F1EFF8 | 4.5:1 | 15.62:1 | Cumple | — |
| Tintas | ink-700 / blanco | #4B4264 | #FFFFFF | 4.5:1 | 9.28:1 | Cumple | — |
| Tintas | ink-700 / paper | #4B4264 | #F7F6FB | 4.5:1 | 8.63:1 | Cumple | — |
| Tintas | ink-700 / mist | #4B4264 | #F1EFF8 | 4.5:1 | 8.15:1 | Cumple | — |
| Tintas | ink-600 / blanco | #615274 | #FFFFFF | 4.5:1 | 7.08:1 | Cumple | — |
| Tintas | ink-600 / paper | #615274 | #F7F6FB | 4.5:1 | 6.58:1 | Cumple | — |
| Tintas | ink-600 / mist | #615274 | #F1EFF8 | 4.5:1 | 6.21:1 | Cumple | — |
| Tintas | ink-500 / blanco | #6E6386 | #FFFFFF | 4.5:1 | 5.54:1 | Cumple | — |
| Tintas | ink-500 / paper | #6E6386 | #F7F6FB | 4.5:1 | 5.15:1 | Cumple | — |
| Tintas | ink-500 / mist | #6E6386 | #F1EFF8 | 4.5:1 | 4.86:1 | Cumple | — |
| Tintas | ink-400 / blanco | #9E95B7 | #FFFFFF | 4.5:1 | 2.82:1 | No cumple (informativo) | — |
| Tintas | ink-400 / paper | #9E95B7 | #F7F6FB | 4.5:1 | 2.63:1 | No cumple (informativo) | — |
| Tintas | ink-400 / mist | #9E95B7 | #F1EFF8 | 4.5:1 | 2.48:1 | No cumple (informativo) | — |
| Bordes | line-500 / blanco | #A79FC0 | #FFFFFF | 3.0:1 | 2.51:1 | No cumple | #9389B2 (3.25:1; ajuste comun) |
| Bordes | line-500 / paper | #A79FC0 | #F7F6FB | 3.0:1 | 2.34:1 | No cumple | #9389B2 (3.02:1; ajuste comun) |
| Terapeuta | blanco / #21654D | #FFFFFF | #21654D | 4.5:1 | 6.92:1 | Cumple | — |
| Terapeuta | blanco / #1A5240 | #FFFFFF | #1A5240 | 4.5:1 | 9.03:1 | Cumple | — |
| Terapeuta | blanco / #143F31 | #FFFFFF | #143F31 | 4.5:1 | 11.76:1 | Cumple | — |
| Terapeuta | texto / #E5F2E9 | #1A5240 | #E5F2E9 | 4.5:1 | 7.83:1 | Cumple | — |
| Terapeuta | texto / #C6E2CF | #1A5240 | #C6E2CF | 4.5:1 | 6.53:1 | Cumple | — |
| Terapeuta | foco / #FFFFFF | #21654D | #FFFFFF | 3.0:1 | 6.92:1 | Cumple | — |
| Terapeuta | foco / #F7F6FB | #21654D | #F7F6FB | 3.0:1 | 6.44:1 | Cumple | — |
| Terapeuta | foco / #E5F2E9 | #21654D | #E5F2E9 | 3.0:1 | 6.00:1 | Cumple | — |
| Violeta (referencia) | #FFFFFF / #6B46FE | #FFFFFF | #6B46FE | 4.5:1 | 5.34:1 | Cumple (informativo) | — |
| Violeta (referencia) | #FFFFFF / #5833EA | #FFFFFF | #5833EA | 4.5:1 | 6.83:1 | Cumple (informativo) | — |
| Violeta (referencia) | #5B21B6 / #EDE9FE | #5B21B6 | #EDE9FE | 4.5:1 | 7.57:1 | Cumple (informativo) | — |
| Estados | Éxito fg / fondo | #3A6B12 | #EEF6E3 | 4.5:1 | 5.75:1 | Cumple | — |
| Estados | Éxito fg / blanco | #3A6B12 | #FFFFFF | 4.5:1 | 6.38:1 | Cumple | — |
| Estados | Éxito borde / blanco | #B9D99A | #FFFFFF | 3.0:1 | 1.56:1 | No cumple (informativo) | — |
| Estados | Atención fg / fondo | #7A4A00 | #FEF4DC | 4.5:1 | 6.84:1 | Cumple | — |
| Estados | Atención fg / blanco | #7A4A00 | #FFFFFF | 4.5:1 | 7.48:1 | Cumple | — |
| Estados | Atención borde / blanco | #F1CF7A | #FFFFFF | 3.0:1 | 1.51:1 | No cumple (informativo) | — |
| Estados | Error fg / fondo | #B3261E | #FDECEC | 4.5:1 | 5.72:1 | Cumple | — |
| Estados | Error fg / blanco | #B3261E | #FFFFFF | 4.5:1 | 6.54:1 | Cumple | — |
| Estados | Error borde / blanco | #F2B8B5 | #FFFFFF | 3.0:1 | 1.71:1 | No cumple (informativo) | — |
| Estados | Información fg / fondo | #1C5BA6 | #E8F1FC | 4.5:1 | 5.95:1 | Cumple | — |
| Estados | Información fg / blanco | #1C5BA6 | #FFFFFF | 4.5:1 | 6.78:1 | Cumple | — |
| Estados | Información borde / blanco | #B3CFF2 | #FFFFFF | 3.0:1 | 1.60:1 | No cumple (informativo) | — |
| Datos | Dato 1 / blanco | #21654D | #FFFFFF | 3.0:1 | 6.92:1 | Cumple | — |
| Datos | Dato 2 / blanco | #6B46FE | #FFFFFF | 3.0:1 | 5.34:1 | Cumple | — |
| Datos | Dato 3 / blanco | #C2620A | #FFFFFF | 3.0:1 | 4.16:1 | Cumple | — |
| Datos | Dato 4 / blanco | #1C5BA6 | #FFFFFF | 3.0:1 | 6.78:1 | Cumple | — |
| Datos | Dato 5 / blanco | #B0306A | #FFFFFF | 3.0:1 | 6.04:1 | Cumple | — |
| Datos | Dato 6 / blanco | #5E7A0E | #FFFFFF | 3.0:1 | 4.92:1 | Cumple | — |

## Distinguibilidad CIEDE2000

| Par | Color 1 | Color 2 | Normal | Protanopia | Deuteranopia | Tritanopia | Grises |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| Terapeuta / éxito | #21654D | #3A6B12 | 15.77 | 16.00 | 16.66 | 5.74 ⚠ | 1.92 ⚠ |
| Salvia / éxito fondo | #E5F2E9 | #EEF6E3 | 4.30 ⚠ | 4.22 ⚠ | 4.63 ⚠ | 4.05 ⚠ | 0.90 ⚠ |
| Salvia / blanco | #E5F2E9 | #FFFFFF | 8.39 ⚠ | 4.67 ⚠ | 4.16 ⚠ | 7.44 ⚠ | 3.33 ⚠ |
| Información / Administración | #1C5BA6 | #19596A | 15.56 | 13.61 | 12.05 | 7.08 ⚠ | 3.29 ⚠ |
| Soporte / atención | #864320 | #7A4A00 | 10.76 | 4.70 ⚠ | 3.49 ⚠ | 3.63 ⚠ | 0.24 ⚠ |
| Dato 1 / dato 2 | #21654D | #6B46FE | 43.42 | 42.65 | 37.59 | 19.53 | 6.33 ⚠ |
| Dato 1 / dato 3 | #21654D | #C2620A | 45.48 | 18.27 | 28.17 | 54.86 | 13.24 |
| Dato 1 / dato 4 | #21654D | #1C5BA6 | 34.47 | 33.47 | 29.79 | 8.74 ⚠ | 0.48 ⚠ |
| Dato 1 / dato 5 | #21654D | #B0306A | 59.23 | 22.09 | 7.87 ⚠ | 56.54 | 3.24 ⚠ |
| Dato 1 / dato 6 | #21654D | #5E7A0E | 21.39 | 18.87 | 21.04 | 15.50 | 8.48 ⚠ |
| Dato 2 / dato 3 | #6B46FE | #C2620A | 54.45 | 62.57 | 66.43 | 52.78 | 6.88 ⚠ |
| Dato 2 / dato 4 | #6B46FE | #1C5BA6 | 18.36 | 10.84 | 11.63 | 10.98 | 5.85 ⚠ |
| Dato 2 / dato 5 | #6B46FE | #B0306A | 28.14 | 22.04 | 33.27 | 54.80 | 3.10 ⚠ |
| Dato 2 / dato 6 | #6B46FE | #5E7A0E | 78.59 | 62.79 | 61.80 | 21.91 | 2.16 ⚠ |
| Dato 3 / dato 4 | #C2620A | #1C5BA6 | 49.35 | 52.03 | 58.38 | 58.75 | 12.77 |
| Dato 3 / dato 5 | #C2620A | #B0306A | 37.96 | 39.57 | 25.61 | 10.71 | 10.01 |
| Dato 3 / dato 6 | #C2620A | #5E7A0E | 37.75 | 1.07 ⚠ | 8.96 ⚠ | 39.29 | 4.69 ⚠ |
| Dato 4 / dato 5 | #1C5BA6 | #B0306A | 36.24 | 12.74 | 27.98 | 58.48 | 2.76 ⚠ |
| Dato 4 / dato 6 | #1C5BA6 | #5E7A0E | 57.29 | 52.36 | 52.97 | 16.39 | 8.01 ⚠ |
| Dato 5 / dato 6 | #B0306A | #5E7A0E | 63.53 | 40.04 | 20.78 | 41.32 | 5.26 ⚠ |

## Colisiones y resolución de diseño (§6.3)

- **Terapeuta y éxito:** el par cae a 5.74 en tritanopia y 1.92 en grises. El éxito debe llevar siempre icono de verificación y texto; selección y acción no dependen solo del verde. La separación cromática por sí sola no resuelve esta colisión.
- **Salvia, éxito y blanco:** los fondos quedan por debajo de 10 incluso en visión normal. La selección debe incluir una barra identificable por su forma y posición, además del color; el estado lleva icono y texto. La barra verde alcanza 3:1 sobre salvia, blanco y paper, pero el relleno salvia solo no identifica la selección.
- **Información y Administración:** hay alerta en tritanopia y grises. La información lleva icono «i» y texto; no se identifica únicamente por el azul.
- **Soporte y atención:** hay alerta en las tres simulaciones y grises. El cobre se reserva a navegación, selección, foco y acción; la atención y la prioridad llevan texto, icono y forma.
- **Enlaces y gráficas:** subrayar enlaces en texto o añadir otro indicador no cromático. Las series requieren formas o etiquetas directas: varios pares de la matriz se confunden bajo simulación o en grises.

Estas medidas son resoluciones de diseño propuestas, no una comprobación de las pantallas reales. Sigue pendiente comprobar selección, estados y gráficas sobre capturas o interfaces reales del rol, en los tamaños y contextos de uso, como exige el §6.4.

## Reproducción

```bash
node docs/rediseno/herramientas/validar-color.mjs
```

El proceso devuelve código 1 mientras exista cualquier fallo obligatorio en los valores originales; los pares informativos y las alertas ΔE no cambian el código de salida. La columna de propuesta vuelve a calcular el contraste con el candidato, sin ocultar el fallo original.

## Decisión del orquestador (2026-11-28)

- Se adopta el ajuste propuesto para `--ak-line-500`: `#A79FC0` pasa a `#9389B2` (3.25:1 sobre blanco y 3.02:1 sobre paper). Aplicado en `tokens.css`, `plan-diseno-tokens.md` y en este script. Con el cambio, `node docs/rediseno/herramientas/validar-color.mjs` sale con código 0: todos los pares obligatorios cumplen.
- Fallos informativos que se aceptan por diseño: `--ak-ink-400` solo se usa en deshabilitado e iconos decorativos; los bordes de estado nunca son el único indicador, porque todo estado lleva icono y texto.
- Colisiones por simulación (acento frente a éxito en tritanopia y grises, cobre frente a atención, información frente a petróleo): resueltas por la regla de forma y texto del §6.3. La selección siempre lleva barra de 3 px y peso 700; los estados siempre llevan icono y texto; el cobre y el petróleo no se usan para estados. La comprobación sobre pantallas reales queda para los pilotos (Fase 5).
