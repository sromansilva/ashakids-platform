# Brief de auditoría de producto y UX (solo lectura)

Proyecto: `C:\Users\sergi\OneDrive\Escritorio\ashakids-platform` (rama `feat/rediseno-v2`). **No modifiques ningún archivo del proyecto.** El único archivo que escribes es tu informe.

## Qué se busca

No es una revisión técnica («funciona o no»). Revisa como lo haría una diseñadora de producto que se sienta con cada usuario: para cada pantalla y cada elemento visible (botón, texto, aviso, campo, tarjeta, gráfico, ilustración), pregúntate **para qué está ahí, para quién y si tiene sentido en ese momento**.

Antes de empezar, lee `AGENTS.md` (sobre todo la Regla 1: puerta de Meet, horario estricto, consentimiento, indicadores de apoyo sin validación clínica, alta de familias y registro cerrado). Son las reglas del negocio: si la interfaz las contradice o las explica mal, es un hallazgo.

## Las cinco lentes

1. **Propósito.** ¿Por qué existe este elemento? Busca en el código cuándo aparece y qué hace. Señala lo que confunde, sobra, se repite, promete algo que no hace (por ejemplo, un botón «Compartir» que solo guarda), aparece cuando no aplica, o deja al usuario sin saber qué hacer.
2. **Reglas del negocio.** ¿La interfaz contradice o explica mal AGENTS.md? Por ejemplo: decirle a la familia que recibirá el enlace por correo, mostrar indicadores clínicos a la familia o sugerir que se puede registrar sola.
3. **Lenguaje.** Términos técnicos o de desarrollo visibles («entorno», «configurado», «endpoint», «null», códigos de estado, inglés). La misma acción con nombres distintos («Agendar», «Reservar», «Programar cita»). Botones que no dicen lo que pasa. Mensajes de error o vacíos que no orientan.
4. **Composición.** Pantallas del mismo tipo (inicio de rol, listado, detalle, formulario, modal, estado vacío, carga, error) que se arman distinto sin motivo: cabeceras, posición de las acciones principales, filtros, tablas frente a tarjetas, estados vacíos con o sin ilustración, botones de cerrar.
5. **Gráficos e ilustraciones.** Iconos de familias o estilos mezclados, emojis junto a iconos lucide, ilustraciones 3D de Ashi frente a dibujos planos o SVG distintos, gráficos con estilos diferentes (colores, leyendas, ejes, tipo de gráfico para el mismo dato), avatares de varias formas, el mismo concepto representado con iconos distintos.

## Fuentes

- El código de tu parte (los archivos `.tsx`, `.ts` y `.css` que se indican).
- Las capturas de `docs/rediseno-v2/_local/capturas/v2-b/<rol>/` (y `juegos-final/juegos/` para los juegos). Si puedes ver imágenes, úsalas para las lentes 4 y 5. Si no, trabaja desde el código y dilo.

## Formato del informe (Markdown)

Escribe en `docs/rediseno-v2/auditoria/<tu-parte>.md`. Una tabla o lista por hallazgo con:

- **ID** (por ejemplo `TER-07`) y **lente** (1–5)
- **Dónde**: pantalla o ruta y `archivo:línea`
- **Qué se ve**: cita textual del texto o elemento
- **Para qué existe**: lo que hace según el código y las reglas
- **Problema**: por qué confunde o es incoherente, desde el punto de vista del usuario
- **Propuesta**: concreta (texto nuevo, ocultar en tal condición, mover, unificar con X)
- **Severidad**: alta (induce a error o contradice una regla), media (confunde o es incoherente) o baja (pulido)
- **¿Decisión de producto?**: sí o no. Es «sí» si arreglarlo cambia qué puede hacer un usuario y no solo cómo se ve o se dice.

Al final, añade un apartado **«Patrones repetidos»** con los problemas que se repiten en varias pantallas y una propuesta para unificarlos (por ejemplo: «los estados vacíos usan cinco estructuras distintas, se propone una sola…»).

Sé concreto y honesto. No rellenes: es mejor dar 15 hallazgos reales que 40 triviales. No incluyas lo que ya está bien.
