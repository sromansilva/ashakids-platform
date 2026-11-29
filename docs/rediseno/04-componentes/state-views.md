# Estados vacíos, de error y de carga

Usa `EmptyState` cuando no haya contenido y ofrece una acción pertinente. Usa `ErrorState` cuando falle una operación, explicando qué pasó y cómo continuar. `Skeleton` y `SkeletonList` representan contenido pendiente, no un resultado vacío.

## Propiedades y variantes

| Componente | Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- | --- |
| EmptyState | title | string | Obligatorio | Explica la situación. |
| EmptyState | description / action | string / ReactNode | — | Orientación y acción opcional. |
| EmptyState | illustration | `/illustrations/${string}` | — | Ruta local de imagen decorativa. |
| EmptyState | compact | boolean | false | Reduce espacio e ilustración. |
| ErrorState | title / description | string / string | Obligatorio / — | Error y orientación para continuar. |
| ErrorState | onRetry / retrying | función / boolean | — / false | Reintenta y deshabilita el botón mientras se procesa. |
| Skeleton | variant | line, block, circle | line | Forma del marcador. |
| Skeleton | width / height / className | CSS width o height / string | — | Dimensiones y clases opcionales. |
| SkeletonList | count / label | number / string | 3 / Cargando contenido… | Número de filas y anuncio de carga. |

## Comportamiento y accesibilidad

El error usa `alert`; Reintentar usa un botón nativo `Btn`, activable con teclado, y cambia a «Reintentando…» mientras está deshabilitado. Los marcadores se ocultan con `aria-hidden`; la lista anuncia su etiqueta en una región `status` y respeta `--ak-row-h`. El pulso se desactiva con movimiento reducido. La ilustración usa texto alternativo vacío. La acción del vacío debe tener nombre y foco propios.

Haz el mensaje específico y accionable; no presentes una carga o error como ausencia de datos. Usa imágenes locales decorativas y no superpongas texto a la ilustración.

```tsx
<ErrorState title="No se pudieron cargar las citas" description="Comprueba la conexión y vuelve a intentarlo." onRetry={recargar} />
<SkeletonList count={4} label="Cargando citas…" />
```

Origen: propio. Aplicación en pantalla real y contraste visual pendientes de la fase de integración.

| Componente | Reposo | Hover | Foco | Activo | Deshabilitado | Carga | Seleccionado | Error |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| EmptyState | sí | no aplica | no aplica | no aplica | no aplica | no aplica | no aplica | no aplica |
| ErrorState | sí | sí | sí | sí | sí | sí | no aplica | sí |
| Skeleton / SkeletonList | no aplica | no aplica | no aplica | no aplica | no aplica | sí | no aplica | no aplica |

Los estados interactivos de `EmptyState` dependen de la acción suministrada; los de `ErrorState`, de `Btn`.
