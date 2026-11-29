# StatusBadge

Etiqueta informativa para comunicar el estado de una cita, sesión, asistencia, paciente, tratamiento o reporte. Combina texto visible e icono semántico; no es un control interactivo. Origen: componente propio.

## Variantes y propiedades

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `tone` | `success \| warning \| danger \| info \| neutral` | Obligatorio | Selecciona los tokens de fondo, borde y texto. |
| `children` | `string` | Obligatorio | Texto visible que explica el estado. Debe ser no vacío. |
| `icon` | Icono Lucide, componente compatible o elemento React | Icono del tono | Icono decorativo de 14 px. |
| `size` | `sm \| md` | `md` | Compacto o estándar; ambos usan texto micro 12/16 y peso 700. |
| `className` | `string` | Vacío | Clases adicionales. |

Los tonos éxito, atención, error, información y neutro usan respectivamente `CircleCheck`, `TriangleAlert`, `CircleAlert`, `Info` y `CircleDashed`. El radio es `--ak-radius-pill`. El tamaño estándar usa 4 px de relleno vertical y 12 px horizontal; el compacto usa 2 px y 8 px.

## Correspondencia de estados

| Dominio | Valor | Texto | Tono | Icono |
| --- | --- | --- | --- | --- |
| Reserva | `PENDIENTE` | Por confirmar | `warning` | TriangleAlert |
| Reserva | `CONFIRMADA` | Confirmada | `info` | Info |
| Reserva | `COMPLETADA` | Completada | `success` | CircleCheck |
| Reserva | `CANCELADA` | Cancelada | `danger` | CircleAlert |
| Sesión | `PROGRAMADA` | Programada | `info` | Info |
| Sesión | `EN_CURSO` | En curso | `info` | Info |
| Sesión | `FINALIZADA` | Finalizada | `success` | CircleCheck |
| Asistencia | `ASISTIO` | Asistió | `success` | CircleCheck |
| Asistencia | `NO_ASISTIO` | No asistió | `warning` | TriangleAlert |
| Tratamiento | `ACTIVO` | Plan activo | `info` | Info |
| Tratamiento | `ALTA` | Alta terapéutica | `success` | CircleCheck |
| Tratamiento | `ABANDONO` | Abandono | `warning` | TriangleAlert |
| Tratamiento | `null` o ausencia | Sin plan publicado | `neutral` | CircleDashed |
| Paciente | `true` / `ACTIVO` | Activo | `success` | CircleCheck |
| Paciente | `false` / `INACTIVO` | Inactivo | `neutral` | CircleDashed |
| Reporte | Sin reporte / `null` | Sin reporte | `warning` | TriangleAlert |
| Reporte | `BORRADOR` | Borrador | `warning` | TriangleAlert |
| Reporte | `FIRMADO` | Firmado | `success` | CircleCheck |
| Cualquiera | Texto desconocido | Texto recibido sin cambios | `neutral` | CircleDashed |

En reserva, sesión, asistencia y paciente, un valor ausente sin significado definido devuelve texto vacío y tono neutro: el consumidor debe proporcionar una etiqueta visible antes de renderizar. La opción `reporteDisponible: false` indica «Sin reporte».

## Accesibilidad y comportamiento

Es un `span` informativo sin rol interactivo, sin tabulación ni acciones de teclado. El lector de pantalla recibe el texto; el icono es decorativo y lleva `aria-hidden`. No anuncia cambios automáticamente: el contexto que requiera avisos dinámicos debe proporcionar su propia región adecuada. No tiene animación.

Usa una etiqueta concreta y un tono acorde al significado. No uses solo color, no ocultes el texto y no conviertas la pastilla en botón sin un control apropiado.

```tsx
const estado = reservationStatusTone('PENDIENTE');
<StatusBadge tone={estado.tone}>{estado.label}</StatusBadge>
```

## Matriz de estados

| Reposo | Hover | Foco | Activo | Deshabilitado | Carga | Seleccionado | Error |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Sí | No aplica | No aplica | No aplica | No aplica | No aplica | No aplica | Sí, como tono informativo `danger` |

La comprobación en una pantalla real queda pendiente de la integración en la fase 5.
