# Tabs

Agrupa vistas alternativas de un mismo contexto y muestra un panel por vez. Usa `underline` para secciones de contenido y `segmented` para vistas breves como Día y Semana. No lo uses para filtros independientes ni enlaces entre páginas.

## Props

| Prop | Tipo | Valor inicial | Uso |
| --- | --- | --- | --- |
| `items` | `{ value: string; label: string; icon?: ReactNode; count?: number; disabled?: boolean; countLabel?: string }[]` | Obligatorio | Valores únicos y estables; `countLabel` permite describir el contador según su contexto. |
| `ariaLabel` | `string` | Obligatorio | Nombre de la lista de pestañas. |
| `value` | `string` | — | Selección controlada por el consumidor. |
| `defaultValue` | `string` | Primera habilitada | Selección inicial no controlada. |
| `onValueChange` | `(value: string) => void` | — | Comunica la selección; en modo controlado actualiza `value` en el consumidor. |
| `variant` | `"underline" \| "segmented"` | `"underline"` | Tratamiento visual. |
| `size` | `"sm" \| "md"` | `"md"` | Densidad del texto y espaciado; ambos mantienen el objetivo táctil. |
| `fullWidth` | `boolean` | `false` | Distribuye las pestañas por el ancho disponible. |
| `orientation` | `"horizontal" \| "vertical"` | `"horizontal"` | Disposición y teclas de desplazamiento. |
| `className` | `string` | `""` | Clases del contenedor. |
| `children` | `ReactNode` | — | Paneles `TabPanel` asociados. |

`TabPanel` recibe `value` obligatorio, `children` y `className` opcionales. Debe estar dentro de `Tabs` y existir un panel por cada valor. El panel inactivo queda oculto y su contenido se desmonta; conserva fuera del panel cualquier estado que deba sobrevivir al cambio. Los valores deben ser únicos; proporciona una selección habilitada en modo controlado.

## Comportamiento y accesibilidad

La lista tiene nombre y `role="tablist"`; cada botón es `tab` y se vincula por identificadores generados con `useId` a su `tabpanel`. La selección usa `aria-selected` y solo una pestaña habilitada tiene `tabIndex=0`. Las flechas izquierda/derecha en horizontal o arriba/abajo en vertical mueven el foco y seleccionan, saltando las deshabilitadas y volviendo al extremo opuesto. Inicio y Fin van a los extremos; Enter y Espacio activan. El foco es visible. Los iconos son decorativos. El contador visible tiene cifras tabulares; el lector recibe, por defecto, «3 pendientes» o «1 pendiente». Usa `countLabel` si el conteo representa otra cosa. La lista desplaza horizontalmente su propio contenido cuando no cabe. Cada pestaña mide 40 px de alto y 44 px en móvil.

| Reposo | Hover | Foco | Activo | Deshabilitado | Carga | Seleccionado | Error |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Sí | Sí | Sí | Sí | Sí | No aplica | Sí | No aplica |

Haz que las etiquetas describan el contenido y mantén todos los paneles asociados. No uses el color como único indicador ni emplees pestañas para ejecutar acciones. Evita cambiar entre controlado y no controlado durante la vida del componente.

```tsx
<Tabs ariaLabel="Expediente" items={[
  { value: "resumen", label: "Resumen" },
  { value: "reportes", label: "Reportes", count: 3, countLabel: "3 reportes" },
]} defaultValue="resumen">
  <TabPanel value="resumen">Resumen del expediente</TabPanel>
  <TabPanel value="reportes">Reportes del paciente</TabPanel>
</Tabs>
```

## Sustitución en Fase 5

- **Agenda:** sustituir el selector Día/Semana de `TerapeutaAgenda.tsx` por `segmented` controlado con `agView` y `setAgView`; asociar cada vista a su panel, conservando la selección de día desde la semana.
- **Pacientes:** sustituir la navegación del expediente en `TerapeutaPacientes/TerapeutaPacientes.tsx` por `underline` controlado con `expTab`; envolver resumen, sesiones y reportes en sus paneles.
- **Configuración:** sustituir la navegación de `TerapeutaConfig.tsx` por pestañas controladas con `tab`; trasladar sus iconos a `icon` y asociar cada sección a su panel.
- **Incidencias:** sustituir las tres pestañas de `TerapeutaIncidencias.tsx` por `segmented` controlado; pasar los conteos y etiquetas descriptivas correspondientes, y conservar los tres paneles. Los filtros de `IncidentsTable` se evalúan aparte: son filtros, no necesariamente pestañas.

En cada migración, adaptar el tipo del valor en el controlador, mantener el estado que deba persistir fuera de paneles y verificar teclado, lector de pantalla y anchuras móviles. Esta fase no conecta las pantallas.

Origen: patrón de referencia `21st.dev/@dhxwhy/stretch-tabs`, sin copiar código ni animación.
