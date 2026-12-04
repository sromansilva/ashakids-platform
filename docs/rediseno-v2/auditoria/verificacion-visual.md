# Verificación visual de fixes

Fecha: 1 de diciembre de 2026. Rama: `feat/rediseno-v2`. Se ejecutó `node docs/rediseno-v2/_local/entorno/capturas.mjs fixes` con los servidores existentes. El índice recoge 79 rutas por rol, cada una a 1280 y 375 px (158 capturas); no incluye rutas dinámicas con parámetros. Las capturas reflejan el estado y los datos disponibles durante la ejecución, no todos los estados interactivos. Los enlaces siguientes apuntan a la evidencia generada.

## Hallazgos NO OK

- **Texto técnico visible: NO OK.** En [Admin ML, 1280](../_local/capturas/fixes/admin/admin-ml-1280.png) aparece «widget de fonología» en la indicación inferior. Esto incumple el criterio de evitar lenguaje técnico visible. En las capturas revisadas no se detectó un ejemplo de las cadenas específicas `endpoint`, `API`, `null` o `EN_CURSO`; eso no demuestra su ausencia en todos los estados.
- **Contenido cortado en móvil: NO OK.** En [Usuarios y accesos, 375](../_local/capturas/fixes/admin/admin-usuarios-375.png), la tabla deja cortadas por el borde derecho las etiquetas del rol; además, la ruta de navegación superior queda truncada detrás de la tarjeta del usuario. En [Admin ML, 375](../_local/capturas/fixes/admin/admin-ml-375.png) también queda truncada la ruta superior. El índice mide el desbordamiento del documento, por lo que su «No» no descarta recortes dentro de un contenedor.

## Rutas fallidas y desbordamiento

- **Rutas fallidas:** ninguna según la ejecución y el [índice](../_local/capturas/fixes/indice.md). «OK» significa que el script pudo navegar y capturar, no que haya validado la funcionalidad. Algunas rutas redirigen; el destino real figura en el índice.
- **Desbordamiento horizontal:** ninguna ruta marcada «Sí» en la columna del índice, a ambos anchos. La comprobación compara el ancho del documento con la ventana; no detecta necesariamente tablas con desplazamiento interno ni contenido recortado.

## Comprobaciones solicitadas

| Punto | Resultado y evidencia |
| --- | --- |
| Portada: solicitar cuenta | **OK en las capturas revisadas.** Se leen «Solicitar cuenta» y «Solicita tu cuenta», y el acceso flotante dice «Solicitar acceso»: [1280](../_local/capturas/fixes/publico/inicio-1280.png), [375](../_local/capturas/fixes/publico/inicio-375.png). |
| WhatsApp en sesiones iniciadas | **OK en los estados iniciales revisados.** No se ve botón de WhatsApp en [familia](../_local/capturas/fixes/padre/padre-welcome-1280.png), [terapeuta](../_local/capturas/fixes/terapeuta/terapeuta-1280.png), [admin](../_local/capturas/fixes/admin/admin-1280.png) ni [soporte](../_local/capturas/fixes/soporte/soporte-1280.png). No se verificaron todos los estados interactivos. |
| Sidebar de admin | **Parcial, pendiente de comprobar etiquetas.** Los iconos visibles son diferentes en [admin, 1280](../_local/capturas/fixes/admin/admin-1280.png), pero el menú está contraído y la imagen no demuestra los nombres «Incidencias y soporte» y «Usuarios y accesos» en el sidebar. La segunda denominación sí aparece como título de [su página](../_local/capturas/fixes/admin/admin-usuarios-375.png), lo que no prueba la etiqueta del menú. |
| Primeros pasos y permiso de voz | **OK.** La tarjeta marca «Opcional» y explica que no es necesario para agendar: [familia, 1280](../_local/capturas/fixes/padre/padre-welcome-1280.png). |
| Navegación familiar móvil | **OK en los estados capturados.** Las tres opciones caben y la pastilla seleccionada de «Mi Camino ASHA» se ve completa: [375](../_local/capturas/fixes/padre/padre-camino-375.png). |
| Laberinto y retos | **OK.** Ambos muestran «Próximamente» y «Volver a los mundos»: [laberinto, 375](../_local/capturas/fixes/padre/mundo-asha-laberinto-375.png), [retos, 375](../_local/capturas/fixes/padre/mundo-asha-retos-375.png) y [retos, 1280](../_local/capturas/fixes/padre/mundo-asha-retos-1280.png). |
| Pronóstico en Admin ML | **OK en la vista capturada.** Se indica que está «desactivado a propósito» en una tarjeta informativa tranquila, sin tratarlo como error: [1280](../_local/capturas/fixes/admin/admin-ml-1280.png). No se abrió la pestaña «Estado del servicio». |
| Tildes rotas | **Pendiente de verificación exhaustiva.** No observé palabras con `?` entre letras en las capturas examinadas; no se puede garantizar la ausencia en las 158 capturas y estados no abiertos. Ejemplos legibles: [familia](../_local/capturas/fixes/padre/padre-welcome-1280.png) y [soporte](../_local/capturas/fixes/soporte/soporte-1280.png). |
| Texto técnico | **NO OK.** «widget de fonología» permanece visible en [Admin ML](../_local/capturas/fixes/admin/admin-ml-1280.png). La revisión no cubre todos los textos ni estados. |
| Desbordamiento horizontal | **OK según el índice**, con la limitación de contenido recortado dentro de la tabla indicada arriba: [índice completo](../_local/capturas/fixes/indice.md). |

La inspección visual se centró en las capturas enlazadas y no constituye una revisión exhaustiva de cada página completa, cada interacción ni de todos los arreglos del plan. No se modificó código ni se ejecutaron pruebas de software en esta tarea de auditoría visual.
