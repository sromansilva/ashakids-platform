# Btn

Botón para ejecutar una acción. Usa una etiqueta breve que indique el resultado; reserva `iconOnly` para acciones cuyo icono sea reconocible y proporciona siempre `aria-label`.

## Variantes

- `primary`: acción principal; `cta` usa el mismo acento en Terapeuta y conserva el naranja en los demás roles.
- `secondary`: acción secundaria sobre fondo suave.
- `outline`: acción alternativa con borde.
- `ghost`: acción de menor énfasis.
- `danger`: acción destructiva; explica sus consecuencias cuando corresponda.

## Props

| Prop | Tipo | Por defecto | Descripción |
| --- | --- | --- | --- |
| `children` | `React.ReactNode` | — | Texto o contenido del botón. |
| `variant` | `primary \| secondary \| ghost \| outline \| cta \| danger` | `primary` | Jerarquía visual. |
| `size` | `sm \| md \| lg` | `md` | Tamaño; en Terapeuta altura mínima de 32, 40 o 48 px. |
| `onClick` | `React.MouseEventHandler<HTMLButtonElement>` | — | Acción al activar. |
| `className` | `string` | `""` | Clases adicionales. |
| `disabled` | `boolean` | `false` | Deshabilita la acción. |
| `type` | `button \| submit` | `button` | Tipo nativo. |
| `title` | `string` | — | Título opcional. |
| `aria-label` | `string` | — | Nombre accesible; obligatorio para `iconOnly`. |
| `loading` | `boolean` | `false` | Muestra el indicador, conserva el texto y deshabilita el botón. |
| `leadingIcon`, `trailingIcon` | `React.ReactNode` | — | Iconos decorativos al inicio o final. |
| `iconOnly` | `boolean` | `false` | Hace el control cuadrado; avisa en desarrollo si falta `aria-label`. |

## Estados y accesibilidad

El elemento nativo tiene rol botón y se activa con Enter o espacio. El foco visible de Terapeuta usa un anillo de 2 px con separación de 2 px. En carga expone `aria-busy`, impide activaciones y mantiene la etiqueta y el ancho; el indicador no gira si se prefiere movimiento reducido. Los iconos proporcionados se ocultan al lector de pantalla. El estado deshabilitado de Terapeuta usa texto y superficie específicos, además de impedir la interacción.

Haz: usa una acción principal clara y `loading` mientras se procesa. No hagas: usar solo color para explicar una consecuencia, ni omitir el nombre de un botón de icono. En acciones táctiles principales prefiere `lg` para alcanzar 44 px.

```tsx
<Btn variant="primary" loading={guardando} leadingIcon={<Save size={16} />}>
  Guardar cambios
</Btn>
```

Origen: componente propio de AshaKids, ampliado con los tokens aprobados en G3.

| Reposo | Hover | Foco | Activo | Deshabilitado | Carga | Seleccionado | Error |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Sí | Sí | Sí | Sí | Sí | Sí | No aplica | No aplica |
