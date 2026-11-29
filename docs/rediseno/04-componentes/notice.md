# Notice

Aviso contextual con icono y texto. Usa `inline` junto al contenido afectado y `banner` para mensajes de mayor alcance. El tono comunica éxito, atención, error, información o estado neutral.

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| tone | success, warning, danger, info, neutral | Obligatorio | Define icono, tokens y prioridad del anuncio. |
| variant | inline, banner | Obligatorio | Define presentación y espacio. |
| title | string | — | Encabezado opcional. |
| children | ReactNode | Obligatorio | Mensaje legible. |
| action | ReactNode | — | Acción contextual opcional. |
| onDismiss | función | — | Muestra el botón para cerrar; el padre controla la retirada. |

`success`, `info` y `neutral` usan `status`; `warning` y `danger` usan `alert`. Iconos decorativos ocultos al lector; el botón «Cerrar aviso» es accesible mediante teclado y tiene foco visible. La acción proporcionada debe tener nombre y foco propios. No dependas solo del color ni uses un aviso de éxito para errores.

```tsx
<Notice tone="warning" variant="banner" title="Falta confirmar" onDismiss={cerrar}>
  Revisa los datos antes de continuar.
</Notice>
```

Origen: propio. Aplicación en pantalla real y contraste visual pendientes de integración.

| Reposo | Hover | Foco | Activo | Deshabilitado | Carga | Seleccionado | Error |
| --- | --- | --- | --- | --- | --- | --- | --- |
| sí | no aplica | sí | sí | no aplica | no aplica | no aplica | sí |

Foco y activación corresponden al cierre y a las acciones suministradas.
