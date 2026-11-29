# Campos de formulario

`Field` agrupa la etiqueta, un control y sus textos de ayuda o error. Úsalo
cuando una entrada necesite contexto o validación. Los controles se pueden usar
sin `Field` si ya reciben su nombre accesible y sus descripciones por otro medio.

## Variantes y componentes

| Componente | Cuándo usarlo |
| --- | --- |
| `Field` | Etiqueta asociada, ayuda y error de una entrada. |
| `TextInput` | Una línea de texto o una entrada HTML específica, como correo o fecha. |
| `TextArea` | Texto de varias líneas; se puede redimensionar verticalmente. |
| `Select` | Una lista de opciones con el selector nativo del navegador. |
| `Checkbox` | Una opción binaria con el comportamiento nativo de casilla. |
| `Switch` | Activar o desactivar una preferencia que surte efecto de inmediato. |

Los controles usan `--ak-border-strong`, `--ak-focus`, `--ak-danger-border` y
las superficies y el acento semánticos. El rol activo determina el valor del
acento mediante los tokens; el control no fija colores por rol.

## Props

| Componente | Prop | Tipo | Valor inicial | Descripción |
| --- | --- | --- | --- | --- |
| `Field` | `label` | `ReactNode` | Obligatoria | Texto que nombra y etiqueta el control. |
| `Field` | `id` | `string` | `useId()` | Identificador que se entrega al control y se asocia con la etiqueta. |
| `Field` | `help` | `ReactNode` | Ninguno | Instrucción asociada mediante `aria-describedby`. |
| `Field` | `error` | `ReactNode` | Ninguno | Mensaje asociado y anunciado con `role="alert"`; también marca el control como inválido. |
| `Field` | `required` | `boolean` | `false` | Muestra «(obligatorio)» junto a la etiqueta. Pasa `required` al control para comunicar el requisito de forma nativa. |
| `Field` | `children` | `(props) => ReactNode` | Obligatoria | Función que recibe `{ id, describedBy, invalid }` y renderiza el control. |
| Todos los controles | `invalid` | `boolean` | `false` | Marca el borde de error y establece `aria-invalid`; también se puede pasar `aria-invalid` nativo. |
| Todos los controles | `className` | `string` | `""` | Clases adicionales para el elemento de control. |
| Todos los controles | Props nativas y `ref` | Según el elemento HTML | Valores nativos | Se reenvían al elemento; `Select` reenvía su `ref` al `<select>`. |
| `TextInput` | `type` | `string` | `"text"` | Tipo nativo de entrada. |
| `Switch` | `checked` | `boolean` | No controlado | Estado controlado; al usarlo, actualiza el valor desde `onCheckedChange`. |
| `Switch` | `defaultChecked` | `boolean` | `false` | Estado inicial cuando no se pasa `checked`. |
| `Switch` | `onCheckedChange` | `(checked: boolean) => void` | Ninguno | Notifica el nuevo estado al activar el interruptor. |
| `Switch` | `readOnly` | `boolean` | `false` | Mantiene el estado y anuncia `aria-readonly`; impide la activación. |

`disabled` conserva el comportamiento HTML nativo en los controles. `Checkbox`
conserva el estado de casilla nativo y añade `readOnly` como extensión accesible.
`Switch` usa un botón nativo de tipo `button`, por lo que no envía el formulario.

## Estados y comportamiento

- Reposo: borde `--ak-border-strong`, superficie de tarjeta y radio de control.
- Foco de teclado: anillo de 2 px `--ak-focus`, separado 2 px de la superficie.
- Error: borde `--ak-danger-border`, `aria-invalid="true"` y el mensaje de
  `Field` con icono `CircleAlert` y texto.
- Deshabilitado: no se puede activar; usa borde punteado y cursor de bloqueo.
- Solo lectura: conserva el valor y usa borde discontinuo; `Field` no establece
  por sí mismo el estado `readOnly`.
- Altura de `TextInput` y `Select`: 44 px en móvil y 40 px desde `sm`. `TextArea`
  tiene esa altura mínima y puede crecer. El texto mide 16 px en móvil y 15 px
  desde `sm`.
- `Checkbox` mantiene la interacción nativa. `Switch` mantiene `aria-checked` en
  sincronía con el estado y notifica cada cambio una sola vez.

## Accesibilidad

`TextInput` y `TextArea` exponen el rol de entrada de texto, `Select` el rol
nativo de selección, `Checkbox` el de casilla y `Switch` `role="switch"` con
`aria-checked`. Cada control necesita nombre accesible; `Field` conecta su
etiqueta mediante `htmlFor` e `id`.

`help` y `error` se combinan en `aria-describedby`. El error se anuncia como
alerta y se distingue con icono y texto, además del borde. El icono es decorativo
para lectores de pantalla. `required` solo muestra el indicador de texto: pasa
también la prop nativa `required` al control cuando el dato sea obligatorio.

Los controles nativos conservan sus teclas del navegador. La casilla se alterna
con Espacio. El interruptor, como botón, se activa con Espacio o Enter. El foco
visible no depende del color del texto ni del borde normal.

## Qué hacer y qué evitar

- Usa una etiqueta visible; no uses el placeholder como único nombre.
- Escribe errores que expliquen qué corregir y deja que `Field` asocie el texto.
- Para un interruptor controlado, actualiza `checked` en `onCheckedChange`.
- Proporciona `aria-label` si un control se usa fuera de `Field` y no tiene otra etiqueta.
- No uses `readOnly` en `Select`, porque el elemento nativo no admite ese estado.
- No comuniques un requisito o error solo con color.

## Ejemplo

```tsx
<Field label="Nombre" help="Escribe el nombre completo" error={error} required>
  {({ id, describedBy, invalid }) => (
    <TextInput
      id={id}
      aria-describedby={describedBy}
      invalid={invalid}
      required
      autoComplete="name"
    />
  )}
</Field>
```

Origen: diseño propio con controles HTML nativos y `lucide-react`.

| Reposo | Hover | Foco | Activo | Deshabilitado | Carga | Seleccionado | Error |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Sí | No aplica | Sí | Sí | Sí | No aplica | Sí, casilla e interruptor | Sí |
