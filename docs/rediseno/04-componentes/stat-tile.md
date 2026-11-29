# StatTile

Indicador compacto para una cifra y su contexto. Úsalo para métricas relevantes; evita decoraciones y cifras que aparenten datos reales durante la carga.

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| label | string | Obligatorio | Nombre del indicador. |
| value | ReactNode | Obligatorio | Valor con cifras tabulares. |
| hint | string | — | Contexto adicional. |
| icon | ReactNode | — | Icono pequeño decorativo. |
| size | sm, lg | sm | Valor de 20/28 o 28/34. |
| href | string | — | Convierte la tarjeta en enlace. |
| onClick | función | — | Convierte la tarjeta en botón; excluyente con href. |

Sin interacción se presenta como contenido; con `href` o `onClick` usa un enlace o botón nativo. El nombre accesible incluye etiqueta, valor y contexto; el icono se oculta al lector. Los controles admiten teclado y foco visible. Usa enlace para navegación y botón para acciones; no incluyas controles anidados ni iconos de marca de agua o degradados.

```tsx
<StatTile label="Citas de hoy" value={3} hint="Pendientes" href="/terapeuta/agenda" />
```

Origen: propio. Aplicación en pantalla real y contraste visual pendientes de integración.

| Reposo | Hover | Foco | Activo | Deshabilitado | Carga | Seleccionado | Error |
| --- | --- | --- | --- | --- | --- | --- | --- |
| sí | sí | sí | sí | no aplica | no aplica | no aplica | no aplica |

Hover, foco y activación aplican solo a las variantes interactivas.
