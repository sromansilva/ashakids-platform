# Auditoría de flujos · Terapeuta (TER-)

**Alcance.** Recorrido de punta a punta del rol TERAPEUTA (cuenta `t00001`) en el entorno local (`http://127.0.0.1:5184`, API `http://127.0.0.1:8010`, BD `ashakids_rediseno`). Ciclo: panel, agenda, sesión, reporte, plan, expediente, analíticas, datos de actividad, valoraciones, incidencias y configuración.

**Método.**
- Navegador real (Chromium con Playwright) a 1440×900, 1024×768 y 375×812. Scripts en `docs/rediseno-v2/_local/entorno/flujo-terapeuta.mjs` y `flujo-terapeuta-sesion.mjs`. Capturas y texto visible en `docs/rediseno-v2/_local/capturas/flujos/terapeuta/` (registro en `registro.md`).
- Lectura del código de los componentes de sesión, voz, reporte y pacientes para contrastar con AGENTS.md y con el sistema visual.
- Criterio: `impeccable` (audit y critique) y `frontend-design`; sistema visual según `docs/rediseno-v2/sistema.md`. No se repiten los hallazgos de `docs/rediseno-v2/auditoria/terapeuta.md` salvo para indicar si volvieron o quedaron a medias.
- Sin cambios en el código. Sin commits.

**Estado de los hallazgos previos (auditoría anterior).**
- TER-01 (compartir enlace de Meet): resuelto. Ahora dice «Agregar enlace de Meet» / «Cambiar enlace» y explica que la familia entra al iniciar.
- TER-03 (promesa de videollamada integrada): resuelto. Espacio profesional dice que Meet se abre en otra pestaña y que la transcripción es tentativa.
- TER-04 (reintentar conexión = grabar): resuelto. El botón es «Grabar otra muestra» y dice «Esta acción activará el micrófono».
- TER-05 (fallo del pronóstico mostrado como ausencia de modelo): resuelto. Hay un estado de error propio.
- TER-07 (descarte comunicado como avance): resuelto. Dice «Muestra descartada; no se añadió al reporte».
- TER-09 (analíticas con ceros en carga o error): no verificado en el recorrido, sin cambios en el código visto.
- TER-12 (cuenta atrás hasta el fin de la reserva): resuelto. Dice «Tiempo programado restante» y la etiqueta es explícita.
- TER-02, TER-06, TER-08, TER-10, TER-11, TER-13: siguen abiertos o sin verificar (ver sección de paso 3 y los hallazgos nuevos).

## Resultado por paso

| Paso | Estado | Nota |
| --- | --- | --- |
| 1. Panel `/terapeuta` | Recorrido | KPIs, accesos rápidos, próximas citas y sesión en curso visibles. Sin desbordes a 375 px. |
| 2. Agenda y disponibilidad | Recorrido | Día y Semana, Hoy, detalle de cita. Disponibilidad vive en Configuración. |
| 3. Sesión (modo prueba, Meet, voz, notas, finalizar) | Recorrido en navegador (1440) | El login local llegó al límite de 20 intentos por 15 min (compartido con otros agentes). Ver sección «Paso 3». |
| 4. Reporte clínico | Recorrido (lista) y revisado en código (editor) | `/terapeuta/reportes` sin desbordes. Editor revisado en código. |
| 5. Plan terapéutico y pronóstico apagado | Revisado en código | Mensaje de pronóstico correcto; plan con «Sesión N de M». |
| 6. Pacientes, expediente, analíticas, datos de actividad, valoraciones, incidencias, config | Recorrido | Sin errores de consola ni de red. |

## Hallazgos

| ID | Sev | Flujo / paso | Pantalla (ruta) | Archivo:línea | Problema (qué ve el usuario) | Propuesta concreta |
| --- | --- | --- | --- | --- | --- | --- |
| TER-01 | P1 | 2 Agenda | `/terapeuta/agenda` y `/terapeuta` (Espacio profesional) | `modules/terapeuta/presentation/TerapeutaAgenda.tsx:133`; `modules/terapeuta/presentation/TerapeutaEspacioProfesionalPage.tsx:164`; `shared/application/hooks/useAppointments.ts:9` | Se dice «Horario local» o «Hora local», pero las horas se calculan con Lima fijo (UTC−5) en el hook y con `America/Lima` en los formateadores. Quien use el sistema desde otra zona verá horas de Lima bajo una etiqueta que dice «local». | Elegir una zona de referencia y decirla («Horario de Lima») o mostrar la zona del navegador junto a la hora. Decisión de producto. |
| TER-02 | P1 | 2 Agenda | `/terapeuta/agenda` | `TerapeutaAgenda.tsx:199` | El bloque superior se titula «Citas pendientes del flujo anterior». Es jerga interna: el terapeuta no sabe qué es un «flujo anterior». | Titular «Solicitudes por confirmar» y decir «Las familias pidieron estas citas. Confirma o rechaza cada una.» |
| TER-03 | P1 | 3 Sesión (entrada) | `/terapeuta/agenda` (detalle de cita) | `TerapeutaAgenda.tsx:329-333` | Dos botones con la misma acción: «Ver detalle» y «Entrar» abren el mismo diálogo. «Entrar» sugiere que entra a la reunión, y en presencial además lleva icono de vídeo. | Dejar un solo botón con el nombre de la acción real («Abrir cita» o «Iniciar reunión» si ya se puede iniciar). En presencial, quitar el icono de vídeo. |
| TER-04 | P1 | 3 Sesión, 4 Reporte | Todo el recorrido clínico | `shared/presentation/components/common/SessionLaunchControls.tsx:85`; `modules/terapeuta/presentation/TerapeutaEspacioProfesionalPage.tsx:90`, `:148`; `modules/terapeuta/presentation/ActiveClinicalSessionPage.tsx:13-14` | El mismo momento se llama «Iniciar reunión» (virtual), «Iniciar sesión» (presencial), «Iniciar ahora (modo prueba)», «Sesión en curso», «Panel clínico de sesión activa» en una ruta y «Panel de sesión activa» en otra. Cita y sesión se usan como si fueran lo mismo. Se incumple el glosario de `RESUMEN.md` §5 (Cita: reserva programada / Sesión: atención registrada). | Usar «Cita» solo para la reserva y «Sesión» para la atención. Un solo título para el panel activo. Una sola acción de inicio por modalidad, con el mismo nombre en agenda, panel y paso a paso. |
| TER-05 | P1 | 3 Sesión, paso 2 de Espacio profesional (confirmado en navegador) | `/terapeuta/sesion` | `TerapeutaEspacioProfesionalPage.tsx:148` | La instrucción dice «Presiona “Iniciar reunión” en la agenda», pero en la agenda el botón está dentro del detalle de la cita y su nombre depende de la modalidad (ver TER-03 y TER-04). | Redactar el paso con la acción real: «Abre la cita en la agenda y pulsa Iniciar». Confirmado en `07-sesion-finalizada-1440.png`. |
| TER-06 | P1 | 4 Reporte | `/terapeuta/reportes` (editor) | `shared/presentation/components/common/ReportHelpLevel.tsx:10`, `:12`, `:17`, `:22`; `shared/presentation/components/common/ClinicalReportEditor.tsx:18`; `shared/presentation/components/common/reportFormGuidance.ts:4-8` | El campo se llama «Nivel de autosuficiencia», sus valores son «Ayuda total … Sin ayuda», el tooltip dice «N de 5 estrellas» y la ayuda explica «1 estrella indica bastante apoyo y 5 estrellas que lo logró por sí solo». Son cuatro nombres para el mismo campo y las estrellas invitan a leer 5 como «mejor», cuando en realidad significa «sin ayuda». AGENTS.md habla de «nivel de ayuda 1–5». En el panel activo se lee «1 estrellas» (plural mal formado). | Un solo nombre («Nivel de ayuda», como pide AGENTS.md) y una escala visible con etiqueta por cada número (1 = ayuda total … 5 = sin ayuda). Quitar «estrellas» del tooltip. Mismo nombre en `TreatmentPredictiveCard.tsx:73` («nivel de ayuda del informe»). |
| TER-07 | P2 | 3 Sesión (voz, ML apagado) | Panel de sesión activa, widget de voz | `shared/presentation/components/common/MLServiceUnavailableBanner.tsx:9-10` | El aviso de ML apagado se titula «Servicio de IA Fonológica en Pausa Temporal» y dice «motor … experimental». Usa «IA» y «experimental» en un panel que, por lo demás, habla de «transcripción fonológica para revisión». Sobre todo, no queda claro que la sesión puede seguir sin esa función. Confirmar en navegador cuando haya sesión. | Título «Transcripción no disponible ahora» y texto «Puedes seguir la sesión y redactar el reporte a mano.» |
| TER-08 | P2 | 6 Pacientes | `/terapeuta/pacientes` (lista) | `modules/terapeuta/presentation/TerapeutaPacientes/useTerapeutaPacientes.ts:20` | «Próxima sesión» muestra `4/12/2026, 8:00:00 a. m.` con segundos y formato de sistema. La agenda usa otro formato para la misma cita. | Formato único del sistema: «Viernes 4 dic · 8:00 a. m.». Sin segundos. |
| TER-09 | P2 | 6 Pacientes, expediente | `/terapeuta/pacientes` (expediente) | `modules/terapeuta/presentation/TerapeutaPacientes/PatientTreatmentStatus.tsx:102` | «Sesión 6 de 10» en la cabecera del paciente cuenta sesiones realizadas, pero se lee como «sesión número 6». No queda claro si el plan está activo o cerrado sin mirar la línea de abajo. | «6 de 10 sesiones realizadas» y el estado del plan debajo, con el mismo tamaño. |
| TER-10 | P2 | 6 Expediente | `/terapeuta/pacientes` (expediente) | `modules/terapeuta/presentation/TerapeutaPacientes/TerapeutaPacientes.tsx:85-111` | Las pestañas «Resumen» y «Reportes» renderizan el mismo componente con `reportsOnly` y el mismo título («Reportes y planes del paciente»). Dos pestañas, mismo contenido. | Quitar «Resumen» o darle contenido propio (último reporte, próxima sesión, estado del plan). |
| TER-11 | P1 | 6 Analíticas vs datos de actividad | `/terapeuta/analiticas`, `/terapeuta/datos-actividad` | `modules/terapeuta/presentation/TerapeutaAnaliticas.tsx:249`; `modules/terapeuta/presentation/TerapeutaDatosActividad.tsx:55-73`; navegación en `shared/presentation/components/common` (Sidebar) | Las dos entradas se llaman «Analíticas» y «Datos de actividad», ambas muestran evolución por fonema o por sesión, y la diferencia clínico/lúdico solo se explica dentro de la página. En la demo es fácil abrir la equivocada. | Renombrar: «Analítica clínica» (evaluaciones confirmadas) y «Práctica en juegos» (intentos en casa). Subtítulo corto en la navegación. |
| TER-12 | P2 | 6 Valoraciones | `/terapeuta/valoraciones` | `modules/terapeuta/presentation/TerapeutaFinanzas.tsx:94` | Cada opinión dice «Sesión del 23/11/2026» y, debajo, «Valoración del 3/12/2026». La segunda fecha es la de creación de la valoración, pero se lee como otra sesión. El componente de valoraciones vive en un archivo llamado `TerapeutaFinanzas.tsx`. | Etiqueta «Enviada el 3/12/2026». Mover el componente a `TerapeutaValoraciones.tsx`. |
| TER-13 | P2 | 6 Agenda | `/terapeuta/agenda` (semana) | `TerapeutaAgenda.tsx:113` (`formatMonthYear(monday)`) | La semana del 30 nov al 6 dic se titula «Noviembre 2026». La cabecera no muestra el rango. | Mostrar el rango: «30 nov – 6 dic 2026». |
| TER-14 | P2 | 2 Agenda | `/terapeuta/agenda` (semana) | `TerapeutaAgenda.tsx:277` | Los bloques de la semana muestran solo el primer nombre (`apt.child.split(" ")[0]`). Dos pacientes con el mismo nombre se confunden. | Nombre y primera letra del apellido, con el nombre completo en `title`. |
| TER-15 | P2 | 2 Agenda | `/terapeuta/agenda` | `TerapeutaAgenda.tsx:40`, `:47` | `DEMO_TODAY = new Date()` se usa como «Hoy» y se calcula al cargar el módulo. El nombre sugiere datos de demo en código de producción, y «Hoy» usa la zona del navegador mientras las citas van en Lima. Si la pestaña queda abierta a medianoche, «Hoy» queda obsoleto. | Renombrar a `hoyLima()`, calcularlo en cada render con la misma zona que las citas. |
| TER-18 | P1 | 3 Sesión → 4 Reporte | `/terapeuta/sesion` tras «Confirmar cierre» | `modules/terapeuta/presentation/TerapeutaEspacioProfesionalPage.tsx:64-66` (el panel solo aparece con sesión EN_CURSO) | Al finalizar la sesión, el panel clínico desaparece y la pantalla vuelve a «No tienes una reunión activa en este momento», sin decir que el reporte está pendiente de redactar y firmar. El terapeuta tiene que buscar el reporte por su cuenta. Es el paso más importante del flujo clínico y se pierde en la demo. | Tras cerrar, mostrar la sesión finalizada con «Sesión finalizada. Completa y firma el reporte», con botón directo al editor, y mantenerla hasta que el reporte esté firmado. |
| TER-19 | P2 | 3 Sesión | Panel de sesión activa | `modules/terapeuta/presentation/ActiveClinicalSessionPage.tsx`; bloque «Plan de trabajo» dentro de `SessionActions` | En el panel, el plan muestra «Sesiones:» sin valor visible y «Mes: 2026-11-03» con formato técnico. El panel repite el título tres veces («Sesión en curso», «Espacio profesional», «Panel clínico de sesión activa»). | Mostrar «Sesiones: 6 de 10» (o no mostrar la línea si no hay dato) y «Noviembre 2026». Quitar la repetición de títulos (ver TER-16). |
| TER-16 | P3 | Transversal | Espacio profesional, panel de sesión, notificaciones, miembros | `shared/presentation/components/common/VirtualMeeting.tsx:37`, `ActiveClinicalSessionPage.tsx:13`, `TerapeutaEspacioProfesionalPage.tsx:87` (15 ocurrencias en total de `text-xs font-bold text-violet-700`) | Etiquetas pequeñas sobre cada título («Reunión virtual», «Ashakids · sesión clínica», «Espacio profesional»). Es el patrón que `frontend-design` marca como plantilla genérica. No es mayúscula, pero repite el patrón en todo el panel. | Quitar la etiqueta cuando repite el título, o dejar una sola por pantalla con información nueva. |
| TER-17 | P3 | 3 Sesión | Panel de sesión, Meet | `VirtualMeeting.tsx:97` | «Agrega aquí el enlace de Google Meet para la cita.» repite el texto de la etiqueta que hay justo encima. | Quitar la frase o cambiarla por la ayuda que falta (de dónde sale el enlace). |

### Paso 3 (sesión en modo prueba)

**Estado.** Recorrido en navegador a 1440 px (voz también a 375 px). El login local tuvo que esperar el límite de 20 intentos por 15 min, compartido con otros agentes.

Recorrido:
- Solana (10:00, virtual) ya tenía sesión finalizada: no ofrece modo prueba (correcto).
- Teodoro (11:20, presencial): «Iniciar ahora (modo prueba)» visible; al pulsarlo redirige a `/terapeuta/sesion` con «Sesión #234 · En curso · Asistencia pendiente», «Finalizar sesión» y el aviso «El tiempo programado terminó; la sesión sigue abierta hasta que la cierres».
- Voz: el bloque «Evaluación fonológica opcional» muestra «El consentimiento de voz está ausente o fue revocado…» y desactiva «Grabar en este dispositivo». Sin consentimiento no se puede grabar. No se ha visto el aviso de ML apagado porque no se grabó.
- Finalizar: «Finalizar sesión» → «Confirmar cierre». Al cerrar, el panel vuelve al estado «No tienes una reunión activa» y no pide el reporte (ver TER-18).
- Capturas: `07-finalizar-confirmacion-1440.png`, `07-sesion-finalizada-1440.png`, `06-voz-widget-1440.png`, `06-voz-widget-375.png`, `05-sesion-activa-1440.png`.

Verificaciones de código de apoyo: El login local aplicó el límite de 20 intentos cada 15 min por IP (`backend/src/modules/auth/routes/auth.routes.ts:7`), compartido con los otros agentes. Hasta liberarlo no se ha podido iniciar la sesión en el navegador. No se ha iniciado ninguna cita ni se ha modificado la base de datos local. Se revisó en código: `SessionLaunchControls.tsx`, `ActiveSessionOverview.tsx`, `TherapistVoiceAIWidget.tsx`, `PhoneticReviewCard.tsx`, `SessionActions.tsx`, `VirtualMeeting.tsx`, `MLServiceUnavailableBanner.tsx`.


- Consentimiento: si falta, el widget muestra «El consentimiento de voz está ausente o fue revocado. El tutor puede otorgarlo desde el portal familiar antes de grabar.» y desactiva «Grabar en este dispositivo». Correcto y explicado.
- Aviso de ML apagado (`MLServiceUnavailableBanner.tsx`): título «Servicio de IA Fonológica en Pausa Temporal» y texto sobre «motor … experimental». Mezcla «IA» con el resto del panel («Transcripción fonológica para revisión»). Se propone: «Transcripción no disponible en este momento. Puedes seguir la sesión y registrar el reporte a mano.» (P2).
- Indicador de apoyo: la etiqueta exacta «Indicador de apoyo · sin validación clínica» está definida en `PhoneticSupportIndicatorsPanel.tsx:3` y el resultado se muestra como tentativo. Cumple AGENTS.md. Revisar en navegador si aparece sin ML.
- Meet manual: `VirtualMeeting.tsx:82` dice «La familia verá el botón para entrar cuando inicies la sesión», que cumple la puerta de AGENTS.md. El texto de «Abrir reunión (Google Meet)» y «Cambiar enlace» es correcto.
- Finalizar sesión: `SessionActions.tsx` pide confirmación («¿Finalizar la sesión y registrar asistencia?») con «Confirmar cierre» y «Continuar sesión». Correcto.
- Cierre con botón «Registrar inasistencia» deshabilitado hasta la hora de fin: correcto.

## Cumplimiento de AGENTS.md (lo revisado)

- Puerta de Meet: la familia no recibe el enlace antes de `EN_CURSO` (`VirtualMeeting.tsx:82`). Cumple.
- Indicadores de apoyo: etiqueta exacta y sin uso del indicador como diagnóstico. Cumple en código.
- Evaluación confirmada: solo lo confirmado por el terapeuta se añade al informe (`ClinicalReportEditor.tsx`, `appendArticulationResultToObservations` en `onConfirmResult`). Cumple.
- Pronóstico apagado: el mensaje «El pronóstico se activará cuando el equipo apruebe un modelo. Puedes definir las sesiones manualmente.» (`TreatmentPredictiveCard.tsx`) es correcto y distingue el error de la ausencia de modelo. Cumple.
- Registro cerrado y alta por administración: sin enlaces de registro en el portal terapeuta. Cumple.
- Sistema visual: sin colores hexadecimales en `modules/terapeuta` ni en los componentes comunes usados por el terapeuta, salvo 7 en `common/` (no revisados uno a uno). Relieve de 3 px en el portal profesional (`theme.css:47`). Cumple.
- Responsive: sin desbordes horizontales en 1440, 1024 y 375 en las pantallas recorridas.

## Positivos

- Panel: KPIs con cifras claras, accesos rápidos y bloque de «Sesión en curso» con estado vacío que explica qué aparecerá.
- Reporte: firma bloqueada con lista visible de lo que falta («Qué falta para firmar») y confirmación irreversible.
- Mensajes de estado: «Reporte guardado en el servidor», «Cambios sin guardar. Se guardarán automáticamente tras 20 segundos».
- Analíticas: el texto aclara que no incluye juegos y que la práctica lúdica no es progreso clínico.
- Datos de actividad: el texto separa «Decisiones clínicas» de «Práctica en juegos» y dice «no equivalen a logro clínico».

## Capturas

Ruta base: `docs/rediseno-v2/_local/capturas/flujos/terapeuta/`

- `01-panel-{1440,1024,375}.png`
- `02-agenda-{1440,1024,375}.png`, `03-agenda-dia-hoy-1440.png`
- `04-reportes-{1440,1024,375}.png`
- `06-pacientes-*`, `06-analiticas-*`, `06-datos-actividad-*`, `06-valoraciones-*`, `06-incidencias-*`, `06-config-*`
- `registro.md` (registro de cada visita con errores)

## Top 5 para la presentación

Conteo: P0 0 · P1 8 · P2 9 · P3 2 (19 hallazgos). Ninguno rompe el flujo técnico, pero TER-18 deja al terapeuta sin camino al reporte tras cerrar la sesión.

1. TER-18: al finalizar la sesión, el panel desaparece y no hay paso al reporte.
2. TER-06: nivel de ayuda con cuatro nombres y escala de estrellas invertida.
3. TER-04: cita, sesión, reunión y panel con nombres distintos.
4. TER-11: «Analíticas» y «Datos de actividad» se confunden.
5. TER-03: «Ver detalle» y «Entrar» hacen lo mismo.

Nota: la voz con consentimiento vigente y el aviso de ML apagado no se han visto en navegador (la cita de Teodoro no tiene consentimiento). Antes de la presentación, repetir con un paciente con consentimiento para confirmar TER-07.
