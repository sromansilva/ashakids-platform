# Informe del piloto 5.1 · Armazón de Terapeuta

## Cambios implementados

- El menú activo conserva `aria-current="page"` y ahora usa el marcador verde
  de selección: barra lateral de 3 px, fondo suave y texto en peso 700. Se
  quitó el punto blanco que duplicaba esa selección.
- La cabecera de escritorio muestra el nombre exacto de la sección activa del
  menú, tomado de `routeTitles`; se retiraron los rótulos genéricos y en
  mayúsculas. La tarjeta de usuario y los controles usan los tokens `ak-`.
- La barra móvil de Terapeuta incluye Notificaciones junto al título. El panel
  queda sobre el contenido, recibe el foco al abrirse, mantiene la tabulación
  dentro y devuelve el foco al botón al cerrar con Escape.
- Se añadió «Saltar al contenido principal», visible al recibir foco, con
  destino `main` enfocable mediante `tabIndex={-1}`.
- En todos los tamaños el dock de Ashi y WhatsApp muestra iconos de 44 px sin
  etiquetas y el contenido reserva espacio inferior para que no cubra acciones.
  El dock está definido en
  `frontend/src/shared/presentation/components/assistant/AshhiFloat.tsx`; sus
  estilos del piloto se aplican desde `therapist.css` bajo `data-role`.
- El foco de teclado ya no expande el sidebar colapsado y desplaza el contenido.
  El foco usa el token de acento visible sobre la selección.

## Hallazgos atendidos

- **H-MAR-01:** capa superior de cabecera y panel de notificaciones con los
  tokens de nivel correspondientes.
- **H-MAR-02:** reserva inferior en el contenido y dock compacto en todos los
  tamaños.
- **H-MAR-03:** título de sección ligado a la ruta activa y a los nombres del
  menú.
- **H-MAR-05 y H-MOV-01:** acceso a Notificaciones desde la barra móvil.
- **H-FOC-02:** enlace de salto, foco verde visible sobre el elemento activo y
  navegación por teclado sin ensanchar el área lateral.

## Compatibilidad entre roles

Las nuevas reglas visuales se limitan a `[data-role="terapeuta"]`. El enlace
de salto, el `id` y el `tabIndex` de `main` solo se renderizan para Terapeuta.
El slot de la campana solo se entrega a Terapeuta; los demás roles conservan
el isotipo de la barra móvil. `NotificationCenter` habilita la gestión y el
retorno de foco únicamente cuando recibe `focusManaged`, que se activa para
Terapeuta. No se cambiaron rutas, permisos ni llamadas a la API.

## Verificación

- `npm.cmd --prefix frontend run typecheck`: correcto (`tsc --noEmit`). Se usa
  `npm.cmd` porque PowerShell bloquea `npm.ps1`.
- La búsqueda de pruebas por `sidebar`, `dash-layout`, `notification-center` y
  `mobile-top-bar` no encontró archivos coincidentes en `tests/frontend/`.
  Vitest queda para el orquestador, según las instrucciones del proyecto.

## Correcciones tras el rechazo del orquestador

- Se aplicaron al panel de Notificaciones los tokens de borde, superficie,
  radio y sombra. La campana también usa tokens bajo Terapeuta. Los botones
  siguen usando `Btn`; dentro del panel su variante outline y sus estados
  toman los tokens de Terapeuta. Admin y Familia conservan sus estilos.
- El dock ahora se compacta a 44 px y oculta sus rótulos en todos los tamaños.
  Los controles conservan nombres accesibles con sus `aria-label`. El área
  desplazable reserva abajo 120 px más el área segura del dispositivo, con
  espacio para los dos controles y la separación entre ellos.
- El grep localizó ambos controles, incluido WhatsApp, en
  `frontend/src/shared/presentation/components/assistant/AshhiFloat.tsx`.
  `AshhiFloat` se monta dentro del `data-role` de `DashLayout`, por lo que la
  compactación queda aislada a Terapeuta y no requiere cambiar el botón.
- El typecheck final tras estas correcciones pasó. No se modificaron los
  archivos de Pacientes, Reportes ni Agenda que otros agentes estaban editando.

## Corrección H-MAR-01: panel de notificaciones sobre el contenido

- La cabecera de escritorio de Terapeuta ahora crea un contexto de apilamiento
  `relative` con `--ak-z-drawer`; la barra móvil recibe el mismo nivel solo en
  este rol. El panel abierto usa `--ak-z-dialog`, así queda por encima de las
  tarjetas y cabeceras sticky de las páginas.
- El panel de escritorio limita su altura teniendo en cuenta la cabecera y el
  espacio inferior. En móvil permanece fijo y su altura descuenta las áreas
  seguras del dispositivo. Revisé los ancestros: las cabeceras no aplican
  `backdrop-blur`; `main` y el contenedor raíz tienen `overflow-hidden`, por
  eso el panel queda acotado al viewport y puede desplazar su contenido.
- Las reglas de apilamiento siguen bajo el rol Terapeuta; no se alteran las
  cabeceras ni los paneles de Administración o Familia.
- `npm.cmd --prefix frontend run typecheck`: correcto. La comprobación del
  navegador redirigió `/terapeuta/agenda` a `/login` por falta de sesión, así
  que no fue posible abrir el panel real en escritorio ni en móvil.
