# Plan maestro de rediseño visual y de experiencia de AshaKids

*Versión 1.1 · 27 de noviembre de 2026 · Primera entrega: portal de Terapeuta*

**Alcance de esta edición.** Los cuatro roles comparten un sistema visual. Terapeuta se desarrolla primero, Familia y Niño comparten cuenta y el trabajo infantil se concentra en pulir Mundo ASHA. El login queda como referencia de regresión.

**Lectura rápida.** Para decidir el aspecto de una pantalla, consultar la [galería comentada](#galeria-visual), elegir el patrón que resuelve su tarea y contrastarlo con la captura local del mismo estado. Para implementar, seguir el mapa de fases del §8. Los documentos de trabajo bajo `docs/rediseno/` son entregables futuros. Al trasladar este plan a esa carpeta, copiar también `AshaKids-referencias/` a su lado.

## 1. Propósito y cómo usar este documento

Este documento convierte la visión del rediseño de AshaKids en un plan ejecutable por fases. Está escrito para que un agente de IA con acceso al repositorio (Codex) lo implemente paso a paso y para que la persona responsable del producto pueda aprobar o corregir el avance en puntos de control claros. Las particularidades de Codex (permisos, skills, servidores MCP y AGENTS.md) están en el §7.8 y el Apéndice F.

**Reglas de uso**

- El agente lee el documento completo antes de actuar y después trabaja una sola fase a la vez, en orden. No pasa a la siguiente hasta que la persona responsable apruebe la puerta de revisión (G0, G1…) de la fase actual.
- Cada fase define pasos numerados, entregables con ubicación, criterios de aceptación verificables y una puerta de revisión.
- El estado real del trabajo vive en `docs/rediseno/ESTADO.md` (plantilla en el Apéndice B). Cada sesión empieza leyéndolo y termina actualizándolo.
- Este plan complementa `AGENTS.md` y `README.md`. Si algo choca con las reglas de `AGENTS.md` sobre seguridad, permisos, datos o reglas clínicas, prevalece `AGENTS.md` y el agente lo comunica a la persona responsable.
- Las ubicaciones de archivos que propone el plan (como `docs/rediseno/`) son sugerencias. Si el repositorio ya tiene convenciones, se usan esas y se anota en `ESTADO.md`.
- Lo que este documento no puede saber del repositorio (tecnología de estilos, herramientas de prueba, estructura de carpetas) está marcado como «por verificar» y se comprueba en la Fase 0. El agente no lo da por supuesto.

**Términos.** *Persona responsable*: quien decide sobre el producto y aprueba las puertas. *Puerta*: punto de control al final de cada fase. *Acento*: color propio de cada rol. *Token*: valor de diseño con nombre (color, espacio, radio) que los componentes consumen en lugar de valores fijos.

## 2. Resultado esperado

El resultado cubre cuatro roles autenticados y cinco experiencias de uso: Terapeuta, Administración, Soporte, Familia y Niño. La entrada común mantiene su diseño actual. Cada rol comparte tipografía, componentes y estados, y adapta su acento y densidad a las tareas de quien lo usa. La primera entrega cubre Terapeuta completo, desde los controles básicos hasta los detalles y diálogos de sus once apartados.

**Criterios de éxito (se aplican a cada rol al cerrarlo)**

1. **Cobertura.** Todas las rutas, vistas de detalle, diálogos y flujos del rol usan el sistema nuevo y no quedan estilos anteriores en conflicto.
2. **Una sola fuente.** Botones, campos, etiquetas de estado, tablas, diálogos y demás componentes salen de la biblioteca compartida, sin variantes locales.
3. **Accesibilidad.** Cumplimiento de WCAG 2.2 nivel AA (valor por defecto, ver §5.2), comprobado con herramientas automáticas y revisión manual. Ningún estado se comunica solo con color.
4. **Responsividad.** Cada pantalla es usable en escritorio, tablet y móvil.
5. **Estados completos.** Cada pantalla tiene diseñados y verificados sus estados con datos, vacío, carga y error.
6. **Sin regresiones funcionales.** Los contratos de API, los permisos y las reglas clínicas quedan intactos y las pruebas existentes siguen pasando.
7. **Mejora comprobada.** En las dos o tres tareas clave del rol, el resultado iguala o supera la línea base (pasos, tiempo, errores o valoración de quien las realiza).
8. **Patrones documentados.** Lo aprendido queda escrito para migrar el siguiente rol sin rediseñar el sistema.

## 3. Contexto de la plataforma

AshaKids es una plataforma de telerehabilitación y aprendizaje infantil. Conecta a las familias con especialistas en habla y lenguaje mediante citas presenciales o virtuales por Google Meet, expedientes clínicos y reportes de evolución. Entre sesiones, los niños practican con juegos en Mundo ASHA, acompañados por Ashi. El acceso comienza en `/login` y hay cuatro roles autenticados.

| Entorno | Rol técnico | Rutas principales | Componentes mencionados |
| --- | --- | --- | --- |
| Login | Acceso común | `/login` | `LoginPage.tsx` |
| Terapeuta | `TERAPEUTA` | `/terapeuta`, `/terapeuta/sesion`, `/terapeuta/agenda`, `/terapeuta/pacientes`, `/terapeuta/reportes`, `/terapeuta/analiticas`, `/terapeuta/datos-actividad`, `/terapeuta/mensajes`, `/terapeuta/valoraciones`, `/terapeuta/config`, `/terapeuta/incidencias` | `Sidebar.tsx`, `DashLayout.tsx`, `NotificationCenter.tsx`, `OperationalDashboard.tsx`, `TerapeutaPacientes.tsx`, `TerapeutaAgenda.tsx`, `TerapeutaReportes.tsx`, `ClinicalReportEditor.tsx`, `TerapeutaDatosActividad.tsx` |
| Administración | `ADMIN` | `/admin`, `/admin/dashboard`, `/admin/usuarios`, `/admin/cuentas`, `/admin/pacientes`, `/admin/citas`, `/admin/sesiones`, `/admin/solicitudes`, `/admin/operacion`, `/admin/contenido`, `/admin/ml`, `/admin/auditoria`, `/admin/config` | `Sidebar.tsx`, `AdminCuentas.tsx` |
| Familia (adulto) | `PADRE` | `/padre/welcome`, `/padre/camino`, `/padre/agenda`, `/padre/psicologos`, `/padre/reportes`, `/padre/config` | `FamilySidebar.tsx`, `FamilyTopNav.tsx`, `BookingDialog.tsx` |
| Niño (Mundo ASHA) | `PADRE` | `/mundo-asha`, `/mundo-asha/laberinto`, `/mundo-asha/retos`, `/mundo-asha/insignias`, `/mundo-asha/perfil` | `MundoAshaHome.tsx`, `FamilyWorlds.tsx` |
| Soporte Técnico | `SOPORTE_TECNICO` | `/soporte`, `/soporte/incidencias`, `/soporte/incidencias/:id`, `/soporte/config` | `SoporteIncidencias.tsx`, `SoporteDetalle.tsx`, `SoporteConfig.tsx` |

**Notas**

- La tabla procede de `README.md`, `AGENTS.md` y `frontend/src/core/router/AppRouter.tsx`. El agente la contrasta con el código en la Fase 0 y la corrige si hay diferencias.
- «Espacio profesional» corresponde a `/terapeuta/sesion`. La atención de una cita concreta abre `/terapeuta/sesion/:appointmentId`. Inventariar ambas y la espera previa dentro del mismo flujo.
- El rol `PADRE` reúne dos experiencias con la misma cuenta. El adulto selecciona al hijo activo, consulta su plan y su progreso en Mi camino ASHA, agenda consultas o sesiones, descarga reportes en PDF, consulta el directorio de especialistas, usa mensajería y envía incidencias. El niño entra a Mundo ASHA, con cinco mundos: habla, lenguaje, fluidez, voz y motricidad orofacial.
- Terapeuta consulta sus citas, administra turnos y bloqueos, revisa expedientes, atiende sesiones y redacta reportes con observaciones, objetivos, nivel de ayuda de 1 a 5 y próximos pasos, con generación de PDF.
- En Soporte Técnico, las notas internas son de uso exclusivo de soporte y las respuestas públicas siguen los permisos del ticket. La API de la bandeja (`/api/v1/soporte/incidencias`) y los módulos `modules/soporte` y `modules/incidencias` no se modifican.

## 4. Reglas inviolables y límites del alcance

1. **Sin cambios de contrato.** No se modifican endpoints, esquemas de petición o respuesta, módulos de backend, permisos, guardas de ruta, roles, reglas clínicas ni lógica de negocio. El rediseño es de presentación y de organización de la interfaz.
2. **Rutas estables.** No se renombran ni se eliminan rutas existentes. Una ruta nueva requiere aprobación.
3. **Ajustes de UX acotados.** Solo jerarquía, claridad de acciones y organización del contenido, clasificados por nivel (§7.4). Lo que altere flujos, pasos clínicos o terminología clínica, o que requiera cambios de API o permisos, se registra en `docs/rediseno/propuestas-fuera-de-alcance.md` y no se implementa.
4. **Solo datos ficticios y entorno local.** Capturas, pruebas y demostraciones usan cuentas y registros ficticios. Nunca se usan datos reales de niños, familias o pacientes, ni se suben capturas a servicios externos. Antes de crear, editar o borrar registros (por ejemplo, generar un reporte o un bloqueo de agenda), el agente confirma que apunta al entorno local de demostración. Si aparece un dato que parezca real, se detiene y avisa.
5. **Un rol completo por entrega.** Orden acordado: Terapeuta, Administración, Familia y Niño, Soporte Técnico y cierre transversal. G11 queda como revisión de regresión del acceso.
6. **Compatibilidad entre roles.** Los componentes compartidos (por ejemplo `Sidebar.tsx`, si lo es) se cambian de modo que los roles aún no migrados conserven su aspecto, o con una excepción aprobada y documentada. Se verifica con capturas antes y después de los roles afectados.
7. **El color nunca va solo.** Error, atención, éxito e información llevan texto o icono y conservan el mismo significado en todos los roles.
8. **Accesibilidad desde el inicio.** Se verifica en cada componente y en cada pantalla, no como pulido final.
9. **Cambios pequeños y reversibles.** Agrupar por rol y fase, con cambios revisables por pantalla. Seguir la convención de ramas y nombres de `AGENTS.md`. Cada commit requiere confirmación explícita. Las dependencias nuevas y el despliegue se acuerdan por separado.
10. **Sin secretos.** Ninguna credencial en el repositorio ni en la documentación.
11. **Evidencia antes de afirmar.** Un paso no se da por terminado sin la evidencia indicada (captura, resultado de pruebas o informe). Se distingue siempre entre lo verificado, lo supuesto y lo no verificado.

## 5. Decisiones

### 5.1 Acordadas

- Terapeuta primero. Después, Administración, Familia con pulido de Mundo ASHA y Soporte Técnico. El acceso común se verifica durante las revisiones de regresión.
- La referencia principal es el AshaKids real que corre en local (`http://127.0.0.1:5174/login`) con datos de demostración. Las capturas identifican revisión del código, ruta, tamaño de pantalla y estado. Si el entorno desplegado difiere del local, se documenta la diferencia y se decide cuál se refleja.
- El color distingue los roles de forma sutil y los tonos exactos se validan sobre pantallas reales. El boceto de colores sirve solo como referencia del tratamiento del color; la composición, la navegación y los componentes se trabajan sobre la interfaz real.
- Error, atención y éxito mantienen significados comunes en todos los roles, con texto o icono además del color.
- Headspace orienta el tono ilustrado. Las nueve referencias seleccionadas por Piero orientan componentes concretos. El Apéndice G reúne las capturas y registra qué probar en cada vista.
- Agenda, Pacientes y Reportes son los pilotos del sistema: un calendario, un listado y un editor.
- El rol completo se revisa en escritorio, tablet y móvil, con estados con datos, vacío, carga y error, uso con teclado y flujos principales con datos ficticios.

### 5.2 Pendientes, con valor por defecto

El agente procede con el valor por defecto y lo registra en `ESTADO.md`. La persona responsable puede cambiarlo en la puerta indicada.

| Decisión | Valor por defecto | Se confirma en |
| --- | --- | --- |
| Nivel de accesibilidad | WCAG 2.2 nivel AA | G0 |
| Ubicación de las capturas | En `docs/rediseno/`, comprimidas; solo las de referencia y las de cierre. El resto, fuera del repositorio | G0 |
| Boceto de colores | La persona responsable lo aporta si no está en el repositorio | G0 |
| Modo oscuro | Fuera de alcance; los tokens se definen para permitirlo después | G3 |
| Tipografía | Conservar la familia actual salvo problemas de legibilidad. Si se propone otra: licencia, peso y soporte de caracteres del español | G3 |
| Iconos | Conservar el conjunto actual si es coherente y unificar tamaño y trazo | G3 |
| Tonos exactos de acento | Se derivan de §6.2 y se validan en pantallas reales | G3 |
| Densidad | Dos modos (compacta y cómoda), con valor por defecto por pantalla | G3 |
| Despliegue | Recomendado: interruptor por rol para activar el rediseño por etapas y poder revertir | G7 |
| Pruebas con personas usuarias | Las coordina la persona responsable (terapeutas reales y familias). El agente prepara guion, tareas y formato de registro | G7 |

## 6. Sistema de color y acentos por rol

### 6.1 Principio: el acento hace lo mismo en todos los roles

Solo cambia el tono. Todo lo demás es común, y eso es lo que mantiene a los cinco entornos reconocibles como AshaKids.

| Elemento | ¿Usa el acento del rol? |
| --- | --- |
| Ítem activo de navegación | Sí |
| Selección (fila, pestaña, chip, día seleccionado) | Sí: tinte suave más un indicador no cromático (barra, marca o contorno) |
| Acción principal (botón primario, enlace de acción) | Sí |
| Anillo de foco | Sí, si alcanza 3:1 sobre la superficie; si no, usa el token de foco común |
| Tipografía, espaciado, radios, elevación y neutros | No (comunes) |
| Estados (éxito, atención, error, información) | No (comunes, siempre con icono y texto) |
| Gráficas y datos | No: usan una paleta de datos propia, distinguible sin depender solo del color |

### 6.2 Direcciones de partida (orientativas, no definitivas)

| Entorno | Acento | Punto de partida | Uso |
| --- | --- | --- | --- |
| Familia y Niño | Violeta ASHA | `#6B46FE` / lila `#EDE9FE` | Hijo y acción activos en Familia. En Mundo ASHA, acción de juego y acompañamiento de Ashi. |
| Terapeuta | Verde hoja | `#21654D` / salvia `#E5F2E9` | Día, paciente e informe seleccionados y acción clínica principal. |
| Administración | Azul petróleo | `#19596A` / niebla `#E3EFF1` | Filtros aplicados, fila activa y acciones de gestión. |
| Soporte Técnico | Cobre | `#864320` / arcilla `#F8EAE1` | Navegación y acción de atención. Prioridad tiene escala propia (§10, Fase 10). |

### 6.3 Colisiones a evitar

| Riesgo | Resolución |
| --- | --- |
| El verde clínico (Terapeuta) se confunde con el verde de éxito | La selección y la acción nunca se expresan solo con verde. Éxito siempre lleva icono de verificación y texto, y su verde se separa en matiz y luminosidad |
| El cobre (Soporte) se confunde con el ámbar de atención o con la prioridad | Prioridad y estado usan texto, icono y forma; no usan el cobre. El cobre se reserva a navegación activa, selección, foco y acción principal |
| El azul petróleo (Administración) se confunde con información | Información lleva icono «i» y texto, con un azul más claro y luminoso |
| Los enlaces dependen solo del color | Los enlaces dentro de texto se subrayan o llevan otro indicador no cromático |

### 6.4 Validación obligatoria de cada acento

- Escala de 9 a 11 pasos. Texto normal: contraste mínimo 4.5:1. Texto grande, iconos y bordes de componentes: 3:1.
- Simulación de protanopia, deuteranopia, tritanopia y escala de grises: la selección y los estados deben seguir identificándose.
- Prueba sobre pantallas reales del rol, no solo sobre muestras de color.
- Resultados documentados en `docs/rediseno/03-fundamentos/color-validacion.md`.

## 7. Protocolo de trabajo del agente

### 7.1 Inicio y cierre de cada sesión

1. Leer `AGENTS.md`, este plan y `docs/rediseno/ESTADO.md`.
2. Confirmar rama y revisión del código (`git status`, `git rev-parse --short HEAD`).
3. Redactar un plan breve de la fase (pasos, archivos que se tocarán y riesgos) y registrarlo en `ESTADO.md` antes de ejecutar. Si toca componentes compartidos entre roles, pedir confirmación antes de modificarlos.
4. Trabajar solo en la fase activa.
5. Al cerrar, actualizar `ESTADO.md` (hecho, pendiente, decisiones y bloqueos) y ejecutar lint, comprobación de tipos, pruebas y build. Si hay fallos, indicar si ya existían en la línea base.

### 7.2 Antes de tocar un componente

Buscar todos sus usos en todos los roles, anotar el impacto y definir cómo conservan su aspecto los roles aún no migrados.

### 7.3 Verificación mínima tras cada cambio

Lint, tipos, pruebas relacionadas y build. Captura de las pantallas afectadas con la ficha del Apéndice A y comparación con la línea base. Cada pull request explica qué cambia e incluye capturas antes y después, riesgos y pruebas ejecutadas.

### 7.4 Niveles de ajuste de UX

- **Nivel 1 · Visual.** Color, tipografía, espaciado, formas y estados. Se cubre con la aprobación de la puerta de la fase.
- **Nivel 2 · Jerarquía y organización.** Reordenar bloques, agrupar acciones, aclarar etiquetas de botones o cambiar qué se ve primero. Se lista en el informe de puerta y se implementa una vez aprobada la puerta anterior.
- **Nivel 3 · Flujo y alcance.** Cambia pasos, mueve funciones entre pantallas, toca terminología clínica o requiere cambios de API o permisos. Está fuera de alcance: se registra como propuesta y no se implementa.

### 7.5 Decisiones con incertidumbre

No se improvisan tonos, estructura ni textos clínicos. El agente presenta de dos a tres alternativas con ventajas y desventajas, recomienda una y espera a la puerta.

### 7.6 Herramientas

Se usan las que ya existan en el repositorio (pruebas, linters, automatización de navegador). Si falta algo necesario, como automatización de navegador o una herramienta de auditoría de accesibilidad, se propone y se espera aprobación antes de añadir dependencias. Las skills y los servidores MCP de diseño se rigen por el §7.8 y el Apéndice F.

### 7.7 Informe de puerta

Al terminar cada fase, el agente entrega el informe del Apéndice C y se detiene.

### 7.8 Skills y herramientas de diseño (Codex)

Este plan se ejecuta con Codex. Las skills y los servidores MCP de diseño son apoyos, no sustitutos del plan. El detalle, las rutas de instalación y el bloque para `AGENTS.md` están en el Apéndice F.

- **Orden de autoridad.** De mayor a menor: las reglas inviolables (§4) y las decisiones acordadas (§5.1); el sistema de diseño de AshaKids una vez aprobado; las skills de diseño; los catálogos de componentes externos. Si algo choca con lo anterior, gana lo anterior y el agente lo anota en `ESTADO.md`.
- **Cada skill tiene su papel.** Se carga solo la que corresponde a la tarea, según la tabla del §F.3; no se cargan todas para todo.
- **Plan de diseño antes de codificar.** Antes de implementar cada piloto (Fase 5) y cada pantalla (Fase 6), el agente escribe un plan de diseño de una página (§F.6), lo revisa contra el brief y los hallazgos de la Fase 1 y lo registra en `ESTADO.md`. Al terminar, hace una autocrítica con la lista de señales genéricas del §F.5 y la lista del Apéndice D.
- **Componentes externos.** El frontend utiliza React, TypeScript y Tailwind. Revisar primero las piezas del repositorio. Evaluar un catálogo si queda una necesidad concreta (§F.4).
- **Movimiento.** Como máximo un momento animado por página y solo donde aporte, sobre todo en Mundo ASHA. En Terapeuta, Administración y Soporte solo hay movimiento que responde a una acción de la persona (abrir, expandir, confirmar). Siempre se respeta la preferencia de movimiento reducido.
- **Lo que no esté disponible.** Si una skill o un servidor MCP no está disponible en la sesión, el agente lo anota en `ESTADO.md` y continúa con las demás herramientas y con las reglas del Apéndice F, sin inventar su contenido.
- **Instalaciones.** Instalar skills, servidores MCP o paquetes cambia el estado de la máquina o del proyecto: requiere aprobación (regla 9) y se registra en `ESTADO.md`.

## 8. Mapa de fases

| Fase | Nombre | Resultado principal | Puerta |
| --- | --- | --- | --- |
| 0 | Preparación y línea base técnica | Entorno reproducible, auditoría de estilos y datos de demostración verificados | G0 |
| 1 | Referencia visual de Terapeuta | Capturas, inventario de componentes, hallazgos de UX y tareas base | G1 |
| 2 | Selección de patrones | Headspace y las nueve capturas contrastadas con la línea base de Terapeuta | G2 |
| 3 | Fundamentos y tokens | Tokens, acentos validados, guía de fundamentos y prueba en extremos | G3 |
| 4 | Átomos y moléculas | Componentes compartidos con todos sus estados | G4 |
| 5 | Organismos, plantillas y pilotos | Armazón del portal y pilotos de Agenda, Pacientes y Reportes | G5 |
| 6 | Extensión de Terapeuta | Resto de pantallas, detalles, diálogos y flujo de sesión | G6 |
| 7 | Verificación y cierre de Terapeuta | Matriz completa, pruebas de tareas y patrones documentados | G7 |
| 8 | Administración | Ciclo completo con azul petróleo | G8 |
| 9 | Familia y Niño | Ciclo completo con violeta compartido | G9 |
| 10 | Soporte Técnico | Ciclo completo con cobre | G10 |
| 11 | Regresión del acceso | Comprobar login y entrada por rol | G11 |
| 12 | Cierre global | Coherencia entre los cinco entornos, limpieza y despliegue | G12 |

Las fases 0 a 7 forman la primera entrega. El plan no fija fechas: el ritmo lo marcan las puertas de revisión.

## 9. Fases del rol Terapeuta (primera entrega)

### Fase 0 · Preparación y línea base técnica

**Objetivo.** Poder reproducir el entorno, medir el punto de partida y conocer cómo está construido el estilo hoy.

**Pasos**

- **0.1** Leer `AGENTS.md`, `README.md` (apartados «Portales y Experiencia de Usuario» y rol Soporte Técnico) y `frontend/src/core/router/AppRouter.tsx`. Contrastar con el §3 y corregirlo si hay diferencias.
- **0.2** Levantar el entorno local y confirmar `http://127.0.0.1:5174/login`. Registrar comandos exactos, versiones de Node y del gestor de paquetes, y variables de entorno necesarias (sin secretos).
- **0.3** Identificar las cuentas ficticias de cada rol (Terapeuta, Administración, Familia, Soporte) y los datos de demostración existentes. Verificar que alcanzan para: agenda con turnos y bloqueos, pacientes en distintos estados de expediente, reportes en distintos estados, mensajes, valoraciones, actividad lúdica e incidencias. Documentar cómo restaurar los datos.
- **0.4** Definir cómo se producirán los estados vacío, de carga y de error sin tocar el código de producción (cuentas sin datos, intercepción de red, latencia simulada, respuestas 4xx y 5xx) y documentarlo.
- **0.5** Auditar el estilo actual: cómo se definen colores, tipografías, espaciados y componentes base (tecnología de estilos, tema, variables, biblioteca de componentes). El informe incluye cobertura de tokens (cantidad de colores, espaciados y tipografías fijos en el código), consistencia de nombres, completitud de componentes (estados, variantes y documentación) y acciones prioritarias. Listar también qué componentes se comparten entre roles y qué roles los usan, empezando por `Sidebar.tsx`, `DashLayout.tsx` y `NotificationCenter.tsx`.
- **0.6** Registrar la línea base de calidad: lint, tipos, pruebas y build, con los fallos que ya existan.
- **0.7** Crear `docs/rediseno/` y `ESTADO.md`, y la rama de trabajo del rol (propuesta: `feat/rediseno-terapeuta`).
- **0.8** Preparar el entorno de Codex según el §F.7 del Apéndice F: instrucciones (`AGENTS.md`), skills, servidores MCP, permisos y red, lectura de imágenes y uso de `/plan`. Registrar en `ESTADO.md` qué está disponible y qué no, y llevar a G0 las decisiones del §F.7.

**Entregables.** `docs/rediseno/00-preparacion/entorno-local.md`, `auditoria-tecnica.md` y `ESTADO.md`.

**Aceptación.** Otra persona puede levantar el entorno solo con `entorno-local.md`. La auditoría lista los componentes compartidos y los roles que los consumen. La línea base de calidad está registrada. El entorno de Codex está verificado según el §F.7 del Apéndice F.

**Puerta G0.** La persona responsable confirma las decisiones por defecto del §5.2 marcadas para G0 y la estrategia de pruebas.

### Fase 1 · Referencia visual completa de Terapeuta

**Objetivo.** Documentar lo que realmente existe en Terapeuta antes de proponer cambios.

**Pasos**

- **1.1** Construir la lista exhaustiva de pantallas y estados a partir de las 11 rutas de Terapeuta y de todo lo que se abre desde ellas: vistas de detalle (expediente de paciente, reporte), diálogos y confirmaciones, menús, `NotificationCenter`, vistas Día y Semana de la Agenda, flujo de sesión presencial y virtual, y la sección «Espacio profesional».
- **1.2** Capturar cada pantalla con la ficha del Apéndice A. Tamaños: escritorio 1440×900, tablet 768×1024 y móvil 390×844. Estados: con datos, vacío, carga y error, además del foco de teclado en los controles principales.
- **1.3** Inventariar los componentes que aparecen realmente (botones, campos, etiquetas de estado, listas y tablas, tarjetas, diálogos, calendario, editor y navegación) con sus variantes, estados observados y archivo de origen. Señalar duplicados e inconsistencias, como varios estilos de botón primario.
- **1.4** Si existe entorno desplegado, capturar las mismas pantallas y registrar las diferencias con el local (visuales, de contenido y de funciones). No decidir cuál prevalece: presentar la diferencia con una recomendación. Si no hay acceso, anotarlo como «no verificado».
- **1.5** Registrar hallazgos de UX por pantalla, limitados a jerarquía, claridad de acciones y organización del contenido. Cada hallazgo lleva captura, impacto (alto, medio o bajo), esfuerzo estimado y nivel de ajuste (§7.4). Priorizar con una matriz de impacto y esfuerzo.
- **1.6** Acordar con la persona responsable dos o tres tareas clave de Terapeuta (propuestas: encontrar la próxima cita de la semana; abrir un expediente y revisar su estado; redactar un reporte y descargar el PDF) y medir su línea base: pasos, clics, tiempo y errores.

**Entregables.** `docs/rediseno/01-referencia/terapeuta/` con `indice.md` (tabla de capturas), la carpeta de capturas, `inventario-componentes.md`, `hallazgos-ux.md`, `diferencias-local-desplegado.md` y `tareas-base.md`.

**Aceptación.** Cada ruta de Terapeuta tiene capturas en los tres tamaños. Cada captura tiene su ficha completa. El índice permite encontrar cualquier pantalla y estado. Ninguna captura contiene datos reales.

**Puerta G1.** La persona responsable confirma que la referencia es completa y decide qué diferencias del entorno desplegado se reflejan.

### Fase 2 · Aplicación de las referencias seleccionadas

**Objetivo.** Tomar ideas de navegación, de organización de pantallas densas y de estilo visual, sin copiar composiciones.

**Pasos**

- **2.1** Revisar las nueve láminas del Apéndice G. Para cada piloto, elegir un patrón y señalar qué tarea de la captura local mejoraría. La selección visual ya está disponible.
- **2.2** Analizar cada referencia contra los flujos de la Fase 1: qué problema concreto de una pantalla real resuelve, qué aporta en navegación, densidad y estilo, y qué no encaja (contexto clínico, niños, accesibilidad).
- **2.3** Recomendar qué adoptar, adaptar y descartar, ligando cada elemento a una pantalla o hallazgo de la Fase 1. Es inspiración, no reproducción: no se copian composiciones ni recursos gráficos de terceros.

**Entregable.** `docs/rediseno/02-referencias/analisis.md`.

**Aceptación.** Cada patrón elegido enlaza una lámina, una captura local y una tarea comprobable. Registrar también los patrones descartados y su motivo.

**Puerta G2.** Sesión conjunta de revisión en la que la persona responsable decide qué se adopta.

### Fase 3 · Fundamentos y tokens

**Objetivo.** Definir las bases visuales compartidas y la variante de acento por rol, y comprobar que resisten los casos extremos.

**Principios del sistema**

- **Consistencia sobre creatividad.** El sistema existe para no reinventar lo ya resuelto.
- **Flexibilidad dentro de restricciones.** Los componentes se componen, no son rígidos.
- **Todo documentado.** Lo que no está documentado no existe.
- **Versionar y migrar.** Los cambios que rompen compatibilidad llevan una ruta de migración.

**Pasos**

- **3.1** Diseñar la arquitectura de tokens en tres capas: primitivos (paletas y escalas), semánticos (superficie, texto, borde, acento, estado, foco) y de componente (solo si hace falta). Implementarlos con el mecanismo que ya use el proyecto; si no hay uno, con variables CSS. El acento por rol se aplica con un atributo o clase en el layout raíz de cada rol (por ejemplo `data-role`), de modo que un rol sin variante conserva su aspecto actual. Los componentes usan nombres semánticos (`accent`), nunca nombres de color (`green`).
- **3.2** Definir y documentar los fundamentos: tipografía (familia, escala, pesos, interlineado, cifras tabulares para horas e indicadores, líneas de 60 a 80 caracteres en la lectura de reportes y campos de al menos 16 px en móvil), espaciado, superficies y elevación, bordes y radios, movimiento (respetando la preferencia de movimiento reducido), contraste, foco y densidad.
- **3.3** Derivar y validar los acentos según el §6, con maquetas rápidas sobre las capturas reales de Terapeuta.
- **3.4** Definir los tokens de estado comunes (éxito, atención, error, información) y su patrón obligatorio de icono más texto.
- **3.5** Definir los tamaños de objetivo táctil: mínimo 24×24 px (AA) y 44 px recomendado en táctil. Para Mundo ASHA, proponer un valor mayor (por ejemplo 64 px) a validar con niños y familias.
- **3.6** Probar en los extremos antes de cerrar, con bocetos de bajo costo de: (a) una pantalla de Mundo ASHA, con botones grandes, ilustración, texto breve y regreso visible al espacio familiar; (b) un ticket de Soporte con respuesta pública y nota interna claramente diferenciadas; (c) un informe clínico firmado con acceso a su PDF. Si los tokens no los soportan, se ajustan ahora.
- **3.7** Crear una referencia viva de los fundamentos: Storybook si ya existe; si no, una página de desarrollo que no se incluya en producción ni afecte permisos.

**Familias de tokens**

| Familia | Contenido | ¿Varía por rol? |
| --- | --- | --- |
| Superficie | Fondo de página, tarjeta, panel elevado y superposición | No |
| Texto | Principal, secundario, atenuado, sobre acento y enlace | No (el texto sobre acento se deriva del acento) |
| Borde | Sutil, estándar y fuerte | No |
| Acento | Fondo suave, fondo suave en hover, base, hover, pulsado, texto sobre fondo suave y texto sobre acento | Sí |
| Foco | Anillo y separación | Usa el acento si cumple 3:1; si no, valor común |
| Estado | Éxito, atención, error e información, cada uno con fondo, borde, texto e icono | No |
| Escalas | Espaciado, radios, elevación, tipografía, movimiento y capas | No |
| Densidad | Alturas de fila y relleno en modo compacta y cómoda | No (depende de la pantalla, no del rol) |

**Entregables.** Código de tokens y `docs/rediseno/03-fundamentos/` con `tipografia.md`, `espaciado-superficies.md`, `color-validacion.md`, `estados.md`, `densidad.md` y `prueba-extremos.md`.

**Aceptación.** Cada par de colores usado cumple el contraste. No hay colisiones sin resolver. Los tres bocetos extremos funcionan con los mismos tokens. Cambiar de rol cambia solo el acento.

**Puerta G3.** Aprobación de tonos, tipografía, densidad y decisiones del §5.2 marcadas para G3. Los fundamentos quedan congelados como versión 1; los cambios posteriores deben justificarse y reportar su impacto.

### Fase 4 · Átomos y moléculas

**Objetivo.** Construir los componentes compartidos con todos sus estados y comprobarlos en pantallas reales.

**Pasos**

- **4.1** Átomos: botones (primario, secundario, terciario y destructivo; tamaños; solo icono con nombre accesible; carga; deshabilitado), iconos (conjunto, tamaños y trazo; los decorativos ocultos a los lectores de pantalla), campos (texto, selector, área de texto, fecha y hora, casilla, opción e interruptor), etiquetas de estado (de cita, de expediente, de reporte y semánticas), insignias y contadores, enlaces, avatares, indicadores de carga y esqueletos. Estados interactivos: reposo, hover, foco visible, activo, deshabilitado, carga, seleccionado y error.
- **4.2** Moléculas: fila de paciente, resumen de cita, barra de filtros, avisos (en línea, banner y notificación), campo con validación (etiqueta, ayuda y error asociados y anunciados a lectores de pantalla), estado vacío, estado de error con reintento, indicador (KPI), pestañas, buscador, paginación, y cabecera y pie de diálogo.
- **4.3** Documentar cada componente con: descripción y cuándo usarlo; variantes y cuándo usar cada una; propiedades (nombre, tipo, valor por defecto y descripción); estados y su comportamiento; accesibilidad (rol, teclado y lector de pantalla); qué hacer y qué no; ejemplo de código.
- **4.4** Conservar las propiedades públicas de los componentes existentes. Si hay que cambiarlas, proveer adaptadores o migrar todos los usos en el mismo cambio, y verificar con capturas los roles no migrados.
- **4.5** Un componente no se da por terminado hasta verse aplicado en una pantalla real del portal.

**Entregables.** Código de componentes, `docs/rediseno/04-componentes/` (una ficha por componente) y la matriz de estados.

**Aceptación.** Matriz de estados completa. Todo es operable con teclado (orden de tabulación lógico; Enter y Espacio activan). El foco siempre es visible y no queda tapado por otros elementos. Contraste AA verificado. Sin regresiones en roles no migrados.

**Puerta G4.** Revisión de la biblioteca de componentes.

### Fase 5 · Organismos, plantillas y pilotos

**Objetivo.** Aplicar el sistema al armazón del portal y validarlo con tres pantallas distintas.

**Pasos**

- **5.1** Armazón: `Sidebar.tsx`, `DashLayout.tsx`, cabecera, tarjeta de usuario y `NotificationCenter.tsx`. Navegación activa con el verde clínico y comportamiento definido para tablet y móvil. Si `Sidebar.tsx` es compartido con Administración, aplicar la regla 6 (tokens por rol) y comprobar Administración con capturas.
- **5.2** Piloto Agenda (`TerapeutaAgenda.tsx`): vistas Día y Semana, turnos y bloqueos, estados de cita, indicador del momento actual, legibilidad de la semana en densidad compacta, cambio de vista, estados vacío, carga y error, y navegación con teclado entre días y franjas. Referencias [R06](#r06) y [R09](#r09): el día seleccionado y la cita que se abre deben reconocerse juntos.
- **5.3** Piloto Pacientes (`TerapeutaPacientes.tsx`): listado, fila de paciente, filtros, búsqueda, etiquetas de estado de expediente y vista de detalle del expediente. Referencias [R02](#r02) y [R08](#r08): la ficha conserva el contexto de la persona seleccionada al pasar del listado al expediente.
- **5.4** Piloto Reportes (`TerapeutaReportes.tsx` y `ClinicalReportEditor.tsx`): lista y editor en densidad cómoda para leer y redactar. Campos: observaciones, objetivos, nivel de ayuda de 1 a 5 (escala comprensible, con etiquetas además de números y color), próximos pasos, validación y generación del PDF. No se cambian las reglas clínicas ni la estructura del reporte. Partir de la captura de Reportes compartida por Piero. Conservar «Sesiones por redactar» y «Reportes guardados», el contexto de la sesión seleccionada y las acciones disponibles según su estado. [R02](#r02) y [R08](#r08) orientan la jerarquía del detalle.
- **5.5** Medir las tareas de `tareas-base.md` y compararlas con la línea base.
- **5.6** Lo que falle en los pilotos se corrige en los fundamentos o componentes (Fases 3 y 4) antes de seguir, y se anota en el registro de cambios del sistema.

**Entregables.** Pantallas implementadas; capturas «después» con la misma ficha de la Fase 1; `docs/rediseno/05-pilotos/informe.md` con lo que funcionó, lo que se ajustó en el sistema y la comparación de tareas.

**Aceptación.** Las tres pantallas cumplen la matriz (3 tamaños, 4 estados y teclado). El sistema soporta calendario, listado y editor sin variantes ad hoc. Sin regresiones en otros roles.

**Puerta G5.** Revisión conjunta. El sistema se congela como versión 1.1 y se autoriza la extensión.

### Fase 6 · Extensión al resto del portal de Terapeuta

**Objetivo.** Cubrir todas las pantallas y submenús restantes con el sistema ya validado.

**Orden propuesto (por frecuencia de uso y dependencia)**

- **6.1** Inicio: `OperationalDashboard.tsx` (indicadores y próximos pasos). Aplicar [R02](#r02) y [R09](#r09) a la próxima cita y las acciones del día.
- **6.2** Espacio profesional (`/terapeuta/sesion`): acceso a la sesión en curso o a la próxima cita, con su estado y acción disponibles.
- **6.3** Mensajes.
- **6.4** Analíticas, con una paleta de datos accesible para las gráficas.
- **6.5** Valoraciones.
- **6.6** Datos de actividad: `TerapeutaDatosActividad.tsx`.
- **6.7** Detalle de sesión (`/terapeuta/sesion/:appointmentId`): espera, atención presencial o virtual y finalización según permisos, horarios y consentimiento.
- **6.8** Configuración.
- **6.9** Incidencias (vista de Terapeuta).

Cada pantalla incluye sus detalles, diálogos y menús. Completar el Apéndice D, registrar el nivel de cada ajuste y agrupar los cambios para revisión según la regla 9.

**Entregables.** Capturas «después», índice actualizado y registro de ajustes de UX.

**Aceptación.** Ninguna pantalla de Terapeuta usa estilos anteriores ni variantes locales de componentes compartidos. La lista del Apéndice D está completa en todas.

**Puerta G6.** Revisión de la cobertura completa.

### Fase 7 · Verificación integral y cierre de Terapeuta

**Pasos**

- **7.1** Matriz completa: todas las pantallas × 3 tamaños × 4 estados, con «cumple», «no cumple» o «no aplica» y su evidencia.
- **7.2** Teclado y lector de pantalla: recorrer todos los flujos solo con teclado y revisar orden de foco, trampas de foco, cierre de diálogos con Escape y retorno del foco. Probar con lector de pantalla (VoiceOver y NVDA) los flujos críticos: agenda y reporte.
- **7.3** Auditoría de accesibilidad: automática sobre todas las rutas y estados, más revisión manual del contraste en hover, foco y deshabilitado. Como la automatización detecta solo una parte de los problemas, no sustituye a los pasos 7.2 y 7.4. El informe agrupa los hallazgos por principio (perceptible, operable, comprensible y robusto), con severidad (crítica, mayor o menor), criterio WCAG y recomendación, e incluye tablas de contraste, teclado y lector de pantalla y las correcciones prioritarias. El rol no se cierra con hallazgos críticos o mayores abiertos.
- **7.4** Reflujo y zoom: ancho de 320 px, zoom al 200 % y espaciado de texto ampliado, sin pérdida de contenido ni de funciones.
- **7.5** Flujos principales con datos ficticios, de extremo a extremo (automatizados si hay herramienta): consultar la agenda semanal y abrir una cita; crear y retirar un bloqueo; abrir un expediente; iniciar una sesión presencial y una virtual; redactar un reporte con nivel de ayuda y generar el PDF; leer y responder mensajes; consultar analíticas; enviar una incidencia.
- **7.6** Regresión entre roles: capturas de Administración, Familia, Soporte y Login antes y después, para confirmar que todo cambio fue intencional.
- **7.7** Calidad y rendimiento: lint, tipos, pruebas y build; comparar el tamaño del paquete y los tiempos de carga con la línea base; sin saltos de diseño visibles.
- **7.8** Comparación de tareas: repetir las tareas base y presentar los resultados. La persona responsable organiza pruebas breves de usabilidad con terapeutas reales (de 5 a 8 personas) y el agente prepara el guion (calentamiento, contexto, tareas, reacción y cierre), las tareas y el formato de registro.
- **7.9** Limpieza: eliminar estilos anteriores y colores fijos sin uso en el rol; no dejar código muerto.
- **7.10** Documentar los patrones compartidos: guía de uso (qué hacer y qué no), cómo añadir el acento de un rol, guía de migración para el siguiente rol, componentes pendientes y registro de cambios. Proponer, sin aplicar, un texto para `AGENTS.md` y `README.md` que apunte al sistema de diseño.

**Entregables.** `docs/rediseno/07-verificacion/terapeuta/` (matriz, informes de accesibilidad y de regresión, comparación de tareas), `docs/rediseno/sistema/` (guía de patrones y registro de cambios) y la propuesta de texto para `AGENTS.md`.

**Aceptación.** Se cumplen los ocho criterios de éxito del §2 para Terapeuta.

**Puerta G7.** Cierre del rol, decisión de despliegue (§5.2) y autorización para empezar Administración.

## 10. Ciclo para los demás roles

Cada rol repite el mismo ciclo: referencia visual (como la Fase 1), hallazgos y tareas base, aplicación del sistema con pilotos, extensión a todas las pantallas, verificación integral (como la Fase 7) y documentación de lo nuevo. Los fundamentos no se rediseñan: si un rol obliga a cambiarlos, se justifica y se reporta el impacto en todos los roles. Cada rol cierra con su propia puerta.

### Fase 8 · Administración (azul petróleo)

- **Rutas.** Cubrir las rutas administrativas del §3 y el detalle de sesión cuando corresponda. En Operación, reutilizar los estados y la prioridad de [R07](#r07) dentro del ámbito administrativo. Las solicitudes de acceso conservan su flujo de aprobación.
- **Foco de diseño.** Tablas densas (orden, filtros, paginación y, si existen, selección y acciones masivas), lectura de la bitácora de auditoría (momento, actor y acción), cuentas y activación (`AdminCuentas.tsx`), solicitudes de acceso y herramientas de salud de la plataforma. Las acciones destructivas o irreversibles llevan una confirmación clara y diferenciada.
- **Pilotos sugeridos.** Cuentas (tabla, filtros y diálogos), Auditoría (tabla densa) y Solicitudes (flujo de aprobación).
- **Cuidados.** Si `Sidebar.tsx` es compartido con Terapeuta, comprobar que Terapeuta no cambie sin querer. No se tocan los permisos de gestión de cuentas ni el proceso de activación.
- **Puerta G8.** Validar filtros y acciones sobre cuentas, trazabilidad de auditoría, revisión de solicitudes y continuidad de los permisos en Operación.

### Fase 9 · Familia y Niño (violeta compartido)

- **Dos experiencias, un rol (`PADRE`).** Se tratan como dos subciclos con el violeta como base común.
- **Familia.** Rutas `/padre/welcome`, `/padre/camino`, `/padre/agenda`, `/padre/psicologos`, `/padre/reportes` y `/padre/config`, además de `/padre/mensajes`, `/padre/incidencias`, `/padre/ayuda`, `/padre/evaluacion`, `/padre/consentimiento`, `/padre/recorrido` y `/padre/seguimiento`. Componentes `FamilySidebar.tsx`, `FamilyTopNav.tsx` (selector del hijo activo y accesos a Mi mundo, Mi camino ASHA y Para mi familia) y `BookingDialog.tsx` (reserva con y sin plan previo). Violeta con moderación para facilitar la lectura de citas, reportes y progreso; el hijo activo siempre identificable; descarga de reportes en PDF clara. Aplicar [R05](#r05) y [R08](#r08) al directorio y a la revisión de una reserva, con hijo, especialista, fecha y modalidad en el mismo bloque.
- **Mundo ASHA.** `/mundo-asha`, su mapa en `MundoAshaHome.tsx` y la entrada familiar ilustrada en `FamilyWorlds.tsx`. Mayor presencia del color, prioridad a las ilustraciones, botones grandes y texto breve; progreso del niño seleccionado y mundos asignados en su plan; regreso al espacio familiar siempre visible. El avance no depende de saber leer, el movimiento es moderado y respeta la preferencia de movimiento reducido, y cualquier audio o animación automática tiene control para pausar o silenciar. No se añaden funciones ni mecánicas nuevas. Las láminas [R01](#r01), [R03](#r03) y [R04](#r04) sirven para pulir reconocimiento, acción de continuar y progreso. La dirección artística infantil sigue abierta.
- **Ilustraciones.** Usar los recursos existentes. Si se necesitan nuevos, solicitarlos a la persona responsable. Vigilar el peso de las imágenes.
- **Pruebas.** La validación con niños y familias la coordina la persona responsable, con consentimiento informado de madres, padres o tutores y un adulto presente. Se revisan los objetivos táctiles y la comprensión del regreso al espacio familiar.
- **Pilotos sugeridos.** Mi camino ASHA y Agenda con `BookingDialog.tsx` (Familia), y una pantalla de mundo (Niño).
- **Puerta G9.** Comprobar reserva y consulta del reporte del hijo activo. En Mundo ASHA, verificar que se reconocen el mundo disponible, el siguiente paso y el regreso a Familia.

### Fase 10 · Soporte Técnico (cobre)

- **Rutas.** `/soporte`, `/soporte/incidencias`, `/soporte/incidencias/:id` y `/soporte/config`.
- **Bandeja Kanban ([R07](#r07)).** Mantener búsqueda, filtros y acceso al hilo. En escritorio, cada columna muestra estado y total filtrado. En móvil, un selector de estado muestra una columna a la vez. Abrir el detalle y cambiar estado debe funcionar con teclado.

| Columna | Estado persistido | Qué encuentra el equipo |
| --- | --- | --- |
| Nuevo ticket | `RECIBIDA` | Solicitudes recibidas que esperan atención. |
| En proceso | `EN ATENCIÓN` | Incidencias que el equipo está atendiendo. |
| Resuelto | `RESUELTA` | Tickets cerrados cuyo hilo sigue disponible. |

Cada tarjeta muestra código, tipo, descripción breve, fecha y prioridad. Dentro de cada columna, Alta (3) precede a Media (2) y Baja (1). Probar etiquetas con texto y símbolo: **↑ Alta** en rojo oscuro sobre rosa, **— Media** en ocre sobre ámbar suave y **↓ Baja** en azul sobre celeste. El cobre identifica los controles del rol.

**Orden y paginación.** La API actual acepta filtros de estado y prioridad y pagina por fecha de creación descendente e identificador descendente. Para respetar el §4, consultar por estado y prioridad con la misma búsqueda, presentar los tres grupos en orden y conservar el orden de la API dentro de cada grupo. Usar los totales filtrados y cargar más resultados en el grupo correspondiente. Ordenar únicamente la página visible dejaría tickets de prioridad alta ocultos en páginas posteriores.

- **Respuestas públicas y notas internas.** Tratamientos visuales distintos e inequívocos: etiqueta con texto e icono (por ejemplo «Visible para el solicitante» y «Nota interna · solo soporte»), fondo y borde diferentes y, en el compositor, el modo activo siempre explícito antes de enviar. Es claridad visual: no cambia permisos. Las notas internas siguen siendo exclusivas de soporte y las respuestas públicas se rigen por los permisos del ticket.
- **Transiciones.** Tras confirmación del servidor, actualizar tarjeta y totales de origen y destino. Si falla, conservar el estado anterior y explicar el motivo. Respetar la ventana de reapertura de dos días. Mantener la solicitud de permisos de Soporte como acción diferenciada.
- **Intocables.** La API `/api/v1/soporte/incidencias` y los módulos `modules/soporte` y `modules/incidencias`. El alcance del rol sigue limitado a incidencias técnicas.
- **Pilotos sugeridos.** Bandeja con filtros y detalle de ticket.
- **Puerta G10.** Probar más de 30 tickets con prioridades mezcladas, búsqueda, una columna vacía, una transición rechazada y el hilo público frente a una nota interna. Verificar que un ticket de alta se muestra antes que cualquier ticket de media o baja del mismo estado.

### Fase 11 · Verificación del acceso actual

- **Alcance.** Comprobar el login existente, la recuperación y la activación de contraseña ante posibles efectos de los componentes compartidos.
- **Recorrido.** Probar credenciales de demostración para los cuatro roles, redirección, foco de teclado, errores de acceso y pérdida de conexión. Comparar con la línea base.
- **Accesibilidad de la autenticación.** Permitir pegar y el uso de gestores de contraseñas, atributos `autocomplete` adecuados y, si la pantalla ya lo ofrece, un control accesible para mostrar u ocultar la contraseña (WCAG 2.2, criterio 3.3.8).
- **Intocables.** La lógica de autenticación, la redirección por rol y el criterio de los mensajes de error. Los mensajes no deben revelar si una cuenta existe; cualquier cambio de redacción pasa por revisión de seguridad.
- **Puerta G11.** Registrar el resultado de la regresión. Una futura renovación visual del login requiere una decisión específica.

### Fase 12 · Cierre global

- **12.1** Comparar Terapeuta, Administración, Soporte, Familia y Mundo ASHA. Registrar la coherencia de marca y la legibilidad de cada rol con una captura comparativa. El acceso tiene su evidencia independiente en G11.
- **12.2** Auditoría final de accesibilidad y regresión sobre todo el producto.
- **12.3** Limpieza final de tokens y estilos obsoletos; ningún color fijo fuera de los primitivos.
- **12.4** Documentación final y, con aprobación, actualización de `AGENTS.md` y `README.md`.
- **12.5** Plan de despliegue y reversión, y comunicación a las personas usuarias si procede.
- **12.6** Retrospectiva y backlog de propuestas fuera de alcance.
- **Puerta G12.** Cierre del programa.

## 11. Riesgos y mitigaciones

| Riesgo | Mitigación |
| --- | --- |
| Un componente compartido cambia otros roles sin querer | Tokens por rol, búsqueda de usos antes de cambiar y regresión visual de los roles afectados (regla 6 y §7.2) |
| Colisión entre acentos y estados semánticos | Matriz de colisiones, icono y texto en todo estado y validación con simulación de daltonismo (§6) |
| Fundamentos demasiado ajustados a Terapeuta | Prueba en extremos (Mundo ASHA, ticket de Soporte e informe firmado) antes de cerrar la Fase 3 |
| Ampliación del alcance hacia funciones nuevas | Niveles de ajuste de UX (§7.4) y registro de propuestas fuera de alcance |
| Divergencia entre el entorno local y el desplegado | Documentarla en la Fase 1 y decidirla en G1 |
| Pérdida de eficiencia en tareas densas (agenda, reportes) | Modos de densidad, pilotos y comparación con la línea base de tareas |
| Datos de demostración insuficientes para los estados | Verificarlo en la Fase 0 y documentar cómo se producen vacío, carga y error |
| Deriva del agente entre sesiones | `ESTADO.md`, puertas de revisión e informes con evidencia |
| Regresiones de accesibilidad | Verificación por componente y por pantalla, y auditoría completa en cada cierre de rol |
| Peso de ilustraciones y tipografías en Mundo ASHA | Presupuesto de peso y revisión en la Fase 9 |
| Exposición de datos de menores en las capturas | Regla 4: solo datos ficticios y revisión de capturas en cada puerta |

## Apéndice A · Ficha de captura

Una ficha por captura, en `indice.md` o junto al archivo.

| Campo | Descripción |
| --- | --- |
| Archivo | `rol__pantalla__variante__tamaño__estado__revisión.png`. Ejemplo: `terapeuta__agenda__semana__1440x900__con-datos__a1b2c3d.png` |
| Rol y cuenta ficticia | Rol y cuenta usada para la captura |
| Ruta | Ruta de la pantalla y, si aplica, diálogo abierto |
| Pantalla y variante | Por ejemplo, Agenda en vista Semana |
| Tamaño | Ancho × alto y dispositivo emulado |
| Estado | Con datos, vacío, carga, error o foco de teclado |
| Cómo se produjo el estado | Cuenta sin datos, intercepción de red, latencia simulada u otro método |
| Revisión del código | Hash corto de la revisión y rama |
| Entorno | Local o desplegado, con la URL base |
| Fecha y navegador | Fecha de la captura y navegador con su versión |
| Diferencias con el desplegado | Las que se observen, si las hay |
| Datos reales | No (obligatorio) |

## Apéndice B · Plantilla de ESTADO.md

- **Fase activa:** número y nombre.
- **Último punto de control aprobado:** puerta y fecha.
- **Rama y revisión del código:** rama de trabajo y hash corto.
- **Plan de la fase:** pasos, archivos que se tocarán y riesgos.
- **Hecho (con evidencia):** paso, fecha y ruta de la evidencia.
- **En curso:** lo que se está haciendo ahora.
- **Pendiente:** el siguiente paso exacto.
- **Decisiones tomadas:** fecha, quién decidió y motivo.
- **Decisiones pendientes para la persona responsable:** con alternativas y recomendación.
- **Bloqueos y riesgos:** qué impide avanzar y qué podría hacerlo.
- **Propuestas fuera de alcance:** resumen y enlace a `propuestas-fuera-de-alcance.md`.

## Apéndice C · Informe de puerta

1. **Resumen** de lo realizado (máximo diez líneas).
2. **Evidencia:** rutas de capturas, informes y resultados de pruebas.
3. **Criterios de aceptación** de la fase: cumplido, parcial o no cumplido, cada uno con su evidencia.
4. **Decisiones que requiere la persona responsable**, con dos o tres alternativas y una recomendación.
5. **Desviaciones** respecto al plan y su motivo.
6. **Ajustes de UX** realizados por nivel y propuestas de nivel 3 registradas.
7. **Riesgos** nuevos o cambios en los existentes.
8. **Siguiente fase** y primer paso.

## Apéndice D · Lista de verificación por pantalla

- **Estructura y jerarquía.** Título claro; una acción principal evidente; acciones secundarias agrupadas; contenido ordenado según la tarea.
- **Color.** El acento del rol solo en navegación activa, selección, acción principal y foco. Estados con icono y texto. Sin colores fijos.
- **Tipografía y espaciado.** Escala del sistema, legible en móvil, campos de al menos 16 px en móvil.
- **Estados.** Con datos; vacío (explica y ofrece una acción); carga (esqueleto o indicador); error (mensaje claro y reintento).
- **Responsividad.** Sin desplazamiento horizontal de la página; las tablas tienen una estrategia móvil definida; objetivos táctiles suficientes.
- **Teclado y foco.** Todo operable; orden lógico; foco visible y no tapado; diálogos sin trampas de foco, con cierre por Escape y retorno del foco.
- **Lectores de pantalla.** Nombres accesibles; errores de formulario y notificaciones anunciados; regiones de la página (landmarks) y título de página correctos.
- **Medios y tiempo.** Sin audio ni video con reproducción automática sin control; sin límites de tiempo sin opción de ampliarlos.
- **Datos.** Formatos de fecha, hora y números coherentes con el idioma de la interfaz.
- **Calidad.** Lint, tipos, pruebas y build en verde; sin estilos anteriores; sin regresiones en otros roles.

## Apéndice E · Prompts para el agente

**Prompt inicial (copiar y pegar)**

> Actúa como ingeniero frontend y diseñador de producto responsable del rediseño de AshaKids. Lee, en este orden: `AGENTS.md`, `README.md` (apartados «Portales y Experiencia de Usuario» y rol Soporte Técnico), `frontend/src/core/router/AppRouter.tsx`, `docs/rediseno/PLAN.md` y `docs/rediseno/ESTADO.md` (si no existe, créalo y empieza en la Fase 0). Trabaja únicamente en la fase activa y sigue sus pasos en orden. No modifiques contratos de API, permisos, módulos de backend ni reglas clínicas. Usa solo datos ficticios y el entorno local. Para skills, servidores MCP y herramientas de diseño, aplica el §7.8 y el Apéndice F. Al terminar la fase, actualiza `ESTADO.md`, entrega el informe de puerta (Apéndice C) con la evidencia y detente hasta recibir aprobación. Si algo no está en el plan o hay ambigüedad, propón dos o tres alternativas con una recomendación en lugar de improvisar.

**Prompt para retomar en una sesión nueva**

> Retoma el rediseño de AshaKids. Lee `AGENTS.md`, `docs/rediseno/PLAN.md` y `docs/rediseno/ESTADO.md`, confirma la rama y la revisión del código, y continúa desde el siguiente paso pendiente de la fase activa. Respeta las reglas inviolables del §4 y el §7.8, y detente en la próxima puerta.

## Apéndice F · Skills, herramientas y configuración de Codex

Este apéndice adapta a Codex las instrucciones de «Diseño de UI» que se escribieron para otro entorno (skills instaladas en `~/.claude/skills`, servidores MCP propios y reparto del trabajo entre varios agentes). Aquí Codex ejecuta el plan completo, sin delegar. Las rutas, comandos y opciones de Codex se contrastaron con su documentación oficial el 27 de noviembre de 2026; si una versión posterior los cambia, prevalece esa documentación.

### F.1 Qué cambia respecto al flujo original

| Flujo original | En Codex |
| --- | --- |
| Instrucciones de «Diseño de UI» en el archivo de instrucciones personal | Bloque en `AGENTS.md` (§F.8). Codex lee `~/.codex/AGENTS.md` (personal) y los `AGENTS.md` del repositorio antes de empezar a trabajar. El límite combinado por defecto es de 32 KiB, así que el bloque es breve y remite a este plan |
| Skills en `~/.claude/skills/<nombre>/SKILL.md` | Mismo formato de skill (estándar abierto Agent Skills). Se instalan en `$HOME/.agents/skills` (personal) o en `.agents/skills` (repositorio). Una skill ya instalada para otro agente se copia o se enlaza: Codex sigue los enlaces simbólicos |
| Cargar la skill leyendo su `SKILL.md` completo por ruta | Se invoca con `$nombre` o con `/skills`, o Codex la elige por su descripción. Al elegirla, carga el `SKILL.md` completo |
| Comandos de impeccable como `/audit` | Según el README actual de impeccable, en Codex se usa como skill y no como `/prompts:`: se invoca la skill y se indica el comando (por ejemplo, audit o critique) |
| Servidores MCP `21st`, `magicui` y `shadcn` | Se configuran en `~/.codex/config.toml`, o en `.codex/config.toml` del proyecto (solo proyectos de confianza), con `codex mcp add` o a mano. `/mcp` muestra los activos |
| Reparto entre agentes (Antigravity, Codex y `worker`) | No aplica: Codex ejecuta el plan. Los subagentes solo se usan si la persona responsable los pide de forma explícita |
| El orquestador hace el plan de diseño y la búsqueda de componentes y se los pasa al agente | Codex hace ambas cosas, con las mismas reglas: plan de diseño de una página (§F.6) y búsqueda de componentes (§F.4) |
| Veredicto sobre la pieza | La persona responsable da el veredicto en cada puerta. Antes, el agente hace la autocrítica del §F.5. `/review` de Codex revisa los cambios de código, no el diseño visual |

### F.2 Orden de autoridad y conflictos previsibles

De mayor a menor autoridad:

1. Reglas inviolables (§4) y decisiones acordadas (§5.1).
2. Sistema de diseño de AshaKids (tokens y componentes aprobados en las puertas G3 y G4). Antes de G3, la referencia es la interfaz actual y las capturas de la Fase 1.
3. Skill `frontend-design` (criterio).
4. Otras skills: `ui-ux-pro-max`, `impeccable`, `design-taste-frontend` y `gsap-*`.
5. Catálogos de componentes externos (21st.dev, Magic UI y shadcn/ui).

| Conflicto previsible | Cómo se resuelve |
| --- | --- |
| `frontend-design` pide una identidad distintiva y asumir riesgo estético | El brief fija acentos sutiles sobre una interfaz clínica y educativa. La audacia se concentra en Mundo ASHA; en Terapeuta, Administración y Soporte mandan la disciplina y la legibilidad |
| `ui-ux-pro-max` propone paleta y tipografías por rubro | Sus resultados son candidatos. Los acentos siguen las direcciones del §6.2 y se validan con el §6.4 |
| `design-taste-frontend` está pensada para landings y sitios de empresa | No se usa en las pantallas de aplicación. Reservada para trabajo editorial futuro |
| Magic UI y GSAP invitan a animaciones llamativas | Solo en Mundo ASHA, con un momento animado por pantalla |
| El cobre de Soporte se parece al terracota que `frontend-design` señala como rasgo genérico | El cobre lo manda el brief y se mantiene, pero solo como acento (§6.1) y sin combinarlo con fondo crema y titulares en serifa |

### F.3 Qué skill usar y cuándo

Cada skill tiene su papel y se carga solo cuando la tarea lo pide. Con muchas skills instaladas, Codex puede omitir algunas de su lista inicial: conviene instalar solo las que se vayan a usar.

| Skill | Papel | Dónde se usa en este plan | Restricciones |
| --- | --- | --- | --- |
| `frontend-design` | Criterio visual, proceso de diseño y redacción de interfaz | Fases 2, 3, 5, 6 y 9, y en el plan de diseño de cada pantalla | Ver §F.5 para lo que se aplica tal cual y lo que se ajusta |
| `ui-ux-pro-max` | Candidatos de estilo, paleta y tipografías según el rubro, mediante su buscador local con la opción `--design-system` | Fase 3 (candidatos de tipografía y de escalas de acento) y Fase 9 (Mundo ASHA) | No sustituye al §6. Si ofrece guardar su resultado en el proyecto, se dirige a `docs/rediseno/03-fundamentos/` y no a la raíz del repositorio |
| `design-taste-frontend` | Refuerzo anti-genérico para landings y sitios de empresa | No se usa por defecto. Reservada para un encargo editorial posterior | Si choca con `frontend-design` o con el sistema de diseño, ganan estos |
| `impeccable` | Revisión y pulido de lo ya hecho: critique, audit, polish, layout, typeset y afines | Fase 1 (apoyo para redactar hallazgos), Fase 5 (tras cada piloto), Fase 6 (por pantalla) y Fase 7 (auditoría) | Sus ajustes se clasifican con el §7.4: lo que cambie flujos es de nivel 3 y no se aplica. Si propone crear archivos de contexto de diseño, se piden con aprobación y remiten a `docs/rediseno/` como fuente de verdad |
| `gsap-core` y `gsap-react` | Animación con GSAP (en React, `gsap-react`) | Solo Fase 9 (Mundo ASHA) | Dependencia nueva: requiere aprobación (regla 9). `gsap-core` cubre `gsap.matchMedia()` para respetar el movimiento reducido. No se usa en Terapeuta, Administración ni Soporte |

### F.4 Componentes externos: 21st.dev, Magic UI y shadcn/ui

El frontend de AshaKids utiliza React con Tailwind. Antes de incorporar una pieza externa, comprobar los componentes, tokens y variantes que ya resuelven la tarea en el repositorio.

- **Cuándo.** Antes de crear un componente de interfaz desde cero, se buscan y comparan opciones en las fuentes disponibles.
- **21st.dev (MCP `21st`).** Catálogo general. Requiere una clave de API: se guarda en la configuración personal de Codex o en variables de entorno, nunca en el repositorio.
- **Magic UI (MCP `magicui`).** Componentes animados pensados para landings. Uso excepcional: solo Mundo ASHA, con aprobación.
- **shadcn/ui (MCP `shadcn`).** Componentes base y catálogos compatibles. Se usan los catálogos del `components.json` del proyecto. Si no existe `components.json`, se pregunta a la persona responsable antes de ejecutar `npx shadcn@latest init`. El comando `npx shadcn@latest info` muestra la configuración del proyecto (alias, framework y versión de Tailwind).
- **Cómo.** Se toma la mejor opción como base y se adapta a los tokens, la tipografía y el estilo de AshaKids; no se pega tal cual. Antes de adoptarla se comprueba que cumple contraste, foco y teclado (un componente de catálogo puede no cumplirlos por defecto), se verifica su licencia y se registra su origen en la ficha del componente (`docs/rediseno/04-componentes/`).
- **Si un servidor MCP no está disponible** en la sesión, se dice y se continúa con los demás y con los componentes del repositorio.

### F.5 Criterio visual de frontend-design aplicado al rediseño

**Proceso en dos pasadas**

1. Escribir el plan de diseño de una página (§F.6) antes de codificar.
2. Revisarlo contra el brief y contra los hallazgos de la Fase 1. Si alguna parte es lo que se haría por defecto en cualquier pantalla parecida, se cambia y se anota qué cambió y por qué.
3. Construir con el plan revisado.
4. Hacer una autocrítica con capturas de lo construido, si el entorno permite ver imágenes (§F.7).

**Reglas que se aplican**

- Partir del contenido real de la pantalla (los datos de demostración), no de texto de relleno.
- Líneas de menos de 80 caracteres en texto corrido.
- La estructura visual es información: bordes, divisores, numeración y etiquetas solo si codifican algo. Se numera únicamente lo que es una secuencia real, como los pasos de una sesión.
- Escribir desde la perspectiva de quien usa la interfaz: verbos en activo, nombres que la persona entiende y una acción que conserva su nombre en todo el flujo (el botón «Publicar» produce el aviso «Publicado»). Los errores explican qué pasó y cómo corregirlo, sin disculpas; los estados vacíos invitan a actuar.
- Usar una ilustración donde ayude a reconocer la siguiente acción. En Mundo ASHA, partir del mapa y los personajes del producto.
- Cumplir sin anunciarlo la calidad mínima: responsive, foco visible, movimiento reducido respetado y accesibilidad visual.
- Antes de entregar, quitar lo que no sirva al brief.

**Señales de diseño genérico (se rechazan con correcciones concretas)**

- Fondo crema con titular en serifa de alto contraste y acento terracota.
- Fondo casi negro con un único acento ácido (verde o bermellón).
- Maquetación de periódico: filetes finos, esquinas rectas y columnas densas.
- Kit de tarjetas SaaS: contenido troceado en tarjetas idénticas, el mismo radio y la misma sombra gris en todo, degradados decorativos.
- Adornos de plantilla: etiquetas en mayúsculas con espaciado sobre cada título, datos unidos por puntos medios, etiquetas del tipo «PALABRA — fragmento», negros teñidos, tipografía monoespaciada para etiquetas pequeñas y flecha «→» al final de enlaces y botones.
- Resaltar una sola palabra de un titular con cursiva, negrita o color; poner etiquetas en mayúsculas por costumbre; añadir etiquetas tipográficas innecesarias sobre el contenido; usar marcadores numerados sin que haya una secuencia.
- Animaciones de entrada con desvanecido y deslizamiento en cada sección, o transiciones al pasar el cursor por cada tarjeta.

Todos estos rasgos son legítimos para algún brief, pero son valores por defecto, no decisiones. Donde el plan fija una dirección (por ejemplo, el cobre de Soporte) se sigue; donde deja libertad, no se gasta en uno de ellos.

### F.6 Plan de diseño de una página

Se escribe antes de implementar cada piloto (Fase 5) y cada pantalla (Fase 6), y se registra en `ESTADO.md`.

| Parte | Contenido |
| --- | --- |
| Pantalla y rol | Ruta, rol y tarea principal de la persona que la usa |
| Color | Tokens que usará (acento del rol, superficies y estados) y dónde |
| Tipografía | Roles (título, cuerpo, datos) con la escala del sistema |
| Referencia y evidencia | Lámina de §G, captura local de la misma tarea y decisión concreta que se probará. |
| Composición | Una frase por idea, boceto ASCII y alineación del contenido; densidad elegida |
| Estados | Cómo se ven los estados vacío, de carga y de error |
| Principios | Qué hace reconocible a la pantalla dentro del sistema y qué se mantiene común |
| Revisión contra el brief | Qué parte resultaba genérica y qué se cambió |
| Autocrítica final | Resultado de la lista de señales genéricas (§F.5) y de la lista del Apéndice D |

### F.7 Preparación de Codex (paso 0.8)

- **Superficie.** Usar Codex local (CLI, extensión de IDE o app de escritorio): el entorno `http://127.0.0.1:5174` y los datos de demostración viven en la máquina local. Si se usa Codex en la nube, el entorno debe poder levantarse dentro de su contenedor, y hay que verificarlo.
- **Instrucciones.** Pegar el bloque del §F.8 en el `AGENTS.md` del repositorio o, si es una preferencia personal, en `~/.codex/AGENTS.md`. Comprobar la carga con `codex --ask-for-approval never "Summarize the current instructions."` desde la raíz del repositorio: Codex debe citar las fuentes en orden de precedencia. Codex deja de añadir instrucciones al llegar a 32 KiB combinados (`project_doc_max_bytes`), así que el bloque se mantiene breve y el contenido largo vive en `docs/rediseno/PLAN.md`.
- **Skills.** Instalar solo las del §F.3 que se vayan a usar: con `npx skills add <repositorio de la skill>` (detecta el agente), con `$skill-installer`, o copiándolas o enlazándolas en `$HOME/.agents/skills` o `.agents/skills`. Comprobar con `/skills` que aparecen; si no, reiniciar Codex. Para que una skill no se active sola (por ejemplo `gsap-*` o `design-taste-frontend`), añadir `allow_implicit_invocation: false` bajo `policy` en su `agents/openai.yaml`: seguirá disponible con `$nombre`.
- **Servidores MCP** (solo si el §F.4 aplica). Se añaden con `codex mcp add <nombre> -- <comando>` o editando `~/.codex/config.toml`. Después se reinicia Codex y se comprueba con `/mcp`. Para 21st.dev se usa `npx @21st-dev/cli@latest init --client codex`, que requiere una clave de API de 21.dev (no debe guardarse en el repositorio). Ejemplos de configuración manual para shadcn/ui y Magic UI:

```toml
# shadcn/ui (la CLI de shadcn no actualiza este archivo por sí sola)
[mcp_servers.shadcn]
command = "npx"
args = ["shadcn@latest", "mcp"]

# Magic UI (configuración manual)
[mcp_servers.magicui]
command = "npx"
args = ["-y", "@magicuidesign/mcp@latest"]
```

- **Permisos y red.** Registrar las capacidades efectivas de la sesión. Aprovechar las autorizaciones vigentes y distinguir la revisión de diseño en cada puerta de los permisos técnicos para ejecutar herramientas.
- **Imágenes.** El agente analiza capturas: se pegan en el compositor interactivo o se adjuntan al iniciar con `codex -i captura.png "..."` (acepta PNG y JPEG; para varias, `--image` con nombres separados por comas). Si en la superficie en uso el agente no puede abrir imágenes por su cuenta, la persona responsable las adjunta en cada puerta.
- **Plan y objetivos.** Empezar cada fase con `/plan` seguido del prompt inicial del Apéndice E: Codex propone el plan de la fase antes de modificar archivos, y ese plan se registra en `ESTADO.md` (§7.1). Opcional: fijar el objetivo de la fase con `/goal` (por ejemplo, «Completar la Fase 1 y detenerse en el informe de la puerta G1»); puede requerir activar la función `goals` en la configuración.
- **Revisión de cambios.** Antes de cada commit, revisar con `/diff` y `/review`.

**Decisiones para la puerta G0.** (a) Qué skills se instalan. (b) Si se configuran los servidores MCP, solo cuando el proyecto use React con Tailwind. (c) Si se aprueban GSAP y Magic UI, que se confirmarán de nuevo en G9. (d) Qué superficie de Codex se usa: local o nube.

### F.8 Bloque para AGENTS.md

Bloque listo para pegar en `AGENTS.md`. Es provisional: se sustituye por el texto definitivo que se proponga en los pasos 7.10 y 12.4.

```markdown
## Diseño de UI (rediseño de AshaKids)

Fuente de verdad: `docs/rediseno/PLAN.md` y `docs/rediseno/ESTADO.md`. Léelos antes de tocar la interfaz y trabaja solo en la fase activa.

- Autoridad, de mayor a menor: reglas inviolables y decisiones del plan; sistema de diseño de AshaKids (tokens y componentes aprobados); skill `frontend-design`; otras skills; catálogos externos. Si hay conflicto, gana lo anterior.
- Cada skill tiene su papel; carga solo la que toca, no todas para todo:
  1. Dirección visual: `frontend-design` (criterio) y `ui-ux-pro-max` (candidatos de estilo, paleta y tipografías con su buscador `--design-system`).
  2. `design-taste-frontend`: no se usa en pantallas de aplicación.
  3. Revisión y pulido de lo ya hecho: `impeccable` (critique, audit, polish, layout, typeset). Lo que cambie flujos es de nivel 3 y no se aplica.
  4. Animación: `gsap-*` solo si la animación lo justifica (Mundo ASHA); en React, `gsap-react`. Añadir la dependencia requiere aprobación.
- Antes de codificar una pantalla, escribe un plan de diseño de una página (color con tokens, tipografía, composición con boceto ASCII, principios), revísalo contra el plan y los hallazgos de la Fase 1 y regístralo en `ESTADO.md`. Al terminar, haz una autocrítica con la lista de señales genéricas del Apéndice F del plan.
- Paleta, tipografía y composición salen del sistema de AshaKids; sin estilos genéricos.
- Si el proyecto usa React con Tailwind (verificado en la Fase 0), antes de crear un componente desde cero busca y compara opciones en 21st.dev (MCP `21st`), Magic UI (MCP `magicui`, solo Mundo ASHA) y shadcn/ui (MCP `shadcn`). Toma la mejor como base y adáptala a los tokens; no la pegues tal cual. Verifica la licencia y registra el origen. Si no existe `components.json`, pregunta antes de ejecutar `npx shadcn@latest init`.
- Como máximo un momento animado por página; el movimiento que responde a una acción de la persona es bienvenido. Respeta siempre la preferencia de movimiento reducido.
- Si una skill o un servidor MCP no está disponible en la sesión, anótalo en `ESTADO.md` y sigue con el resto y con las reglas del plan.
- No instales skills, servidores MCP ni paquetes sin aprobación. Nunca guardes claves de API en el repositorio.
```

<a id="galeria-visual"></a>

## Apéndice G · Referencias visuales y decisiones por pantalla

**Headspace marca el tono de AshaKids.** Su trabajo con personajes, iconos y variaciones para público infantil ofrece una pauta para Ashi: orientar en la bienvenida, acompañar una espera o celebrar un avance real. En un informe firmado, la jerarquía la dan los campos, la firma y la descarga. En Mundo ASHA, la ilustración puede ocupar la escena y señalar el siguiente paso. [Ver el trabajo de Karen Yoojin Hong para Headspace](https://karenyoojin.com/headspace)

Las nueve imágenes fueron seleccionadas por Piero. Los nombres siguen los títulos visibles o describen la captura. Cada propuesta se contrasta con la vista autenticada y sus datos de demostración antes de implementarse.

| Decisión de diseño | Dónde comprobarla | Láminas |
| --- | --- | --- |
| Próxima cita reconocible y fecha seleccionada visible | Terapeuta · Inicio y Agenda | [R02](#r02), [R06](#r06), [R09](#r09) |
| Contexto persistente del paciente o del registro elegido | Terapeuta · Pacientes y Reportes. Administración · Cuentas y Pacientes | [R02](#r02), [R08](#r08) |
| Selección de horario y resumen de la reserva | Familia · Directorio y Agenda | [R04](#r04), [R05](#r05), [R08](#r08), [R09](#r09) |
| Reconocer un mundo y reanudar la actividad | Mundo ASHA · Mapa y jugador actual | [R01](#r01), [R03](#r03), [R04](#r04) |
| Localizar la incidencia que requiere atención primero | Soporte · Bandeja. Administración · Operación, según permisos | [R07](#r07) |

<a id="r01"></a>

### R01 · Blockfolio

![Blockfolio. El paisaje ocupa la cabecera y las miniaturas permiten reconocer cada lugar antes de leer su nombre.](AshaKids-referencias/01-blockfolio.png)

**Mundo ASHA.** Probar el recorte del mapa propio y el contraste de los rótulos sobre cada mundo. La estética de bloques y la tipografía pixelada quedan como rasgos de la referencia.

<a id="r02"></a>

### R02 · Panel educativo de Sophia

![Panel educativo de Sophia. Una superficie marfil reúne categorías, tarjetas próximas y filas de actividad. El perfil tiene su propio espacio lateral.](AshaKids-referencias/02-panel-educativo.png)

**Terapeuta · Familia.** En Inicio, destacar la siguiente cita y mostrar el resto en filas. En Familia, usar el espacio de perfil para el hijo activo y su próximo paso.

<a id="r03"></a>

### R03 · Kiditorial

![Kiditorial. Una actividad ocupa el doble de ancho que las alternativas. Las insignias conquistadas y pendientes tienen siluetas reconocibles.](AshaKids-referencias/03-kiditorial.png)

**Mundo ASHA.** Probar una acción «Continuar» sobre la actividad disponible y una etiqueta junto al progreso existente. Tomar como hipótesis de jerarquía para el pulido infantil.

<a id="r04"></a>

### R04 · Children’s education

![Children’s education. La jirafa reaparece en dos puntos del panel. Una tira semanal y pequeñas ilustraciones permiten reconocer las actividades.](AshaKids-referencias/04-educacion-ilustrada.png)

**Familia · Mundo ASHA.** Usar Ashi en la bienvenida y en un hito del recorrido. En la agenda familiar, dar a cada fecha seleccionable un día, número y estado legibles.

<a id="r05"></a>

### R05 · Today Menu

![Today Menu. Una banda horizontal permite elegir categoría, el centro muestra las opciones y el lateral resume la selección.](AshaKids-referencias/05-categorias.png)

**Familia · Terapeuta.** En la reserva, destacar el horario seleccionado y reunir hijo, especialista, fecha y modalidad en la revisión. En móvil, situar ese resumen antes de confirmar.

<a id="r06"></a>

### R06 · Skyview

![Skyview. Una tira de días deja ver el seleccionado y el gráfico inferior explica la evolución del periodo.](AshaKids-referencias/06-skyview.png)

**Terapeuta · Administración.** Tomar la secuencia día, periodo y tendencia para Agenda y Analíticas. Usar las superficies claras de ASHA y reservar la curva para series que existan en la aplicación.

<a id="r07"></a>

### R07 · Tasklify

![Tasklify. El tablero agrupa tarjetas por estado. Cada cabecera tiene un contador y cada tarjeta lleva su propia etiqueta de prioridad.](AshaKids-referencias/07-tasklify.png)

**Soporte · Operación administrativa.** Aplicar las tres columnas de AshaKids, ordenar por prioridad dentro de cada una y abrir el hilo desde la tarjeta. El tablero operativo se limita a las incidencias que puede gestionar cada rol.

<a id="r08"></a>

### R08 · Medical App · Tablet

![Medical App · Tablet. El resumen del paciente, el calendario, la curva y la ficha del especialista se distinguen por escala y proximidad.](AshaKids-referencias/08-medical-tablet.png)

**Terapeuta · Familia.** Al abrir un expediente, agrupar el contexto del paciente antes del detalle. En el directorio familiar, mantener especialista, disponibilidad y acción de reserva en la misma tarjeta.

<a id="r09"></a>

### R09 · Med Board

![Med Board. La portada combina una bienvenida ilustrada, accesos breves, calendario y el detalle de una cita concreta.](AshaKids-referencias/09-med-board.png)

**Terapeuta · Familia.** Destacar la sesión más próxima y dejar fecha, hora y acción juntas. En pantallas estrechas, colocar la cita tras el encabezado y llevar el calendario completo a Agenda.
