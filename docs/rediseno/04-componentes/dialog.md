# Dialog y ConfirmDialog

`Dialog` reúne contenido que requiere atención antes de volver a la pantalla. Úsalo para formularios, vistas previas y detalles; reserva `ConfirmDialog` para confirmar una acción concreta, especialmente irreversible. Los popovers de filtros y notificaciones conservan su propio patrón: no son diálogos modales.

## Variantes y props

| Prop de Dialog | Tipo | Predeterminado | Uso |
| --- | --- | --- | --- |
| `open` | `boolean` | Obligatorio | Monta el diálogo cuando está abierto. |
| `onClose` | `() => void` | Obligatorio | Solicita el cierre; el consumidor actualiza `open`. |
| `title` | `string` | Obligatorio | Título visible y nombre accesible. |
| `description` | `string` | — | Explicación asociada al diálogo. |
| `children` | `ReactNode` | Obligatorio | Contenido desplazable. |
| `footer` | `ReactNode` | — | Acciones alineadas a la derecha. |
| `size` | `sm \| md \| lg \| sheet` | `md` | Ancho del diálogo; `sheet` ocupa la altura completa y se acopla a la derecha en escritorio y a la parte inferior en móvil. |
| `initialFocusRef` | `RefObject<HTMLElement>` | Primer control | Control inicial o contenedor de ese control. |
| `closeLabel` | `string` | `Cerrar` | Nombre accesible del botón de cierre. |
| `dismissible` | `boolean` | `true` | Permite cerrar mediante Escape y clic en el fondo; el botón de cierre permanece disponible. |
| `dataRole` | `string` | Rol del elemento activo | Sobrescribe el rol heredado en el portal. |

`ConfirmDialog` recibe `open`, `onClose`, `title`, `message`, `confirmLabel`, `onConfirm`, `cancelLabel` (por defecto «Cancelar»), `tone` (`default` o `danger`, por defecto `default`), `busy` (por defecto `false`) y `dataRole`. Durante `busy` deshabilita las acciones y el cierre por Escape o fondo; el consumidor decide cuándo finalizar y cerrar. En `danger`, el foco inicial va a Cancelar y `confirmLabel` debe nombrar la acción, por ejemplo «Eliminar cita».

## Comportamiento y accesibilidad

El portal se monta en `document.body` y copia el `data-role` más cercano al elemento activo al abrir, salvo que se indique `dataRole`. El título proporciona `aria-labelledby`, y la descripción opcional `aria-describedby`; el contenedor expone `role="dialog"` y `aria-modal="true"`. Tab y Mayús+Tab recorren circularmente los controles, Escape y el fondo solicitan el cierre cuando `dismissible` lo permite, y al cerrar se devuelve el foco al disparador si sigue conectado. El botón de icono tiene nombre accesible. El scroll del body queda bloqueado hasta cerrar el último diálogo abierto. Los diálogos anidados reciben el teclado de arriba hacia abajo; abrirlos en orden y cerrar primero el superior.

La superficie, capa, radios, sombra, foco y movimiento usan tokens `--ak-*`; el movimiento respeta la preferencia de movimiento reducido. El cuerpo permite desplazamiento en pantallas pequeñas. El diseño conserva Nunito y la jerarquía aprobada: título 20/28 y peso 800, contenido a la izquierda y acciones a la derecha.

## Migración de los ocho modales de Terapeuta

1. **Detalle de la atención** (`TerapeutaAgenda.tsx`): usar `size="sheet"`, conservar datos y acciones de cita, y abrir desde el evento seleccionado.
2. **Motivo de cancelación** (`TerapeutaAgenda.tsx`): abrir un `Dialog` sobre el detalle; conservar textarea, validación y petición. Al cerrar vuelve al control del detalle.
3. **Cerrar tratamiento** (`PatientTreatmentStatus.tsx`): usar `Dialog` para el formulario y conservar sus validaciones y estados de guardado.
4. **Nuevo reporte** (`TerapeutaReportes.tsx`): trasladar campos y acción de creación al cuerpo y pie; conservar las reglas de selección.
5. **Vista previa del reporte** (`TerapeutaReportes.tsx`): usar `size="lg"` y mantener el contenido legible y desplazable.
6. **Plan de continuidad / trabajo** (`SessionPlan.tsx`): trasladar formulario, validación y guardado sin cambiar el contrato clínico.
7. **Compartir un archivo** (`MessageThread.tsx`): trasladar selección y envío; conservar control de acceso, validaciones y estado de envío.
8. **Detalle de incidencia** (`IncidentsTable.tsx`): trasladar detalle y acciones; asignar un título que identifique la incidencia y conservar la autorización existente.

Al migrar, sustituye las capas, cierres y trampas locales por las props comunes, pero conserva el estado, las llamadas, errores y permisos de cada flujo. Comprueba también apertura desde teclado, diálogos anidados, foco restaurado, scroll, móvil y los demás roles que consumen componentes compartidos. No conectes aún estos consumidores: corresponden a la fase 5.

## Uso

```tsx
<Dialog open={abierto} onClose={() => setAbierto(false)} title="Detalle de la cita" size="sheet" footer={<Btn onClick={() => setAbierto(false)}>Listo</Btn>}>
  <DetalleCita />
</Dialog>

<ConfirmDialog open={confirmando} onClose={() => setConfirmando(false)} title="Eliminar cita" message="Esta acción no se puede deshacer." confirmLabel="Eliminar cita" tone="danger" onConfirm={eliminarCita} />
```

Haz que el título identifique la tarea, describe consecuencias y usa acciones explícitas. No uses el diálogo para mensajes breves que pueden mostrarse en línea ni sustituyas un popover por un modal. No confíes solo en el color para comunicar una acción destructiva.

## Matriz de estados

| Componente | Reposo | Hover | Foco | Activo | Deshabilitado | Carga | Seleccionado | Error |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Dialog / ConfirmDialog | Sí | Sí | Sí | Sí | Sí | Sí | No aplica | No aplica |

Hover y foco corresponden a controles; deshabilitado y carga corresponden a las acciones de `ConfirmDialog` durante `busy`. Los errores de una operación se muestran desde el contenido del consumidor.

Origen: implementación propia; patrón de referencia: `21st.dev/@ddoemonn/modal`, sin copiar código.
