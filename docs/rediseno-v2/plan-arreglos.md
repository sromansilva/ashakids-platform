# Plan de arreglos de la auditoría (62 hallazgos)

Origen: `docs/rediseno-v2/auditoria/` (RESUMEN.md + informes por rol). Rama `feat/rediseno-v2`, sin commits.
Implementa Codex (máx. 3 a la vez); Opus revisa cada pieza (diff + pruebas + capturas) con veredicto APROBADO/RECHAZADO, máx. 3 vueltas.

## Decisiones aplicadas (recomendaciones de Opus; el usuario puede revertir cualquiera)

| D | Decisión aplicada |
|---|---|
| D1 | Agendar no depende del permiso de voz; el permiso es opcional e independiente |
| D2 | Reportes familiares siguen al hijo seleccionado y lo nombran |
| D3 | Primera consulta = «encuentro para conocer necesidades y definir próximos pasos» (sin prometer evaluación integral ni plan) |
| D4 | Reserva inmediata de prueba solo visible en modo prueba y con texto no técnico |
| D5 | Camino de palabras: si la transcripción no coincide o falla, el adulto puede marcar «Lo dijo» y continuar |
| D6 | Se retira el porcentaje de similitud de la vista familiar; respuesta lúdica neutral |
| D7 | Términos «Participación registrada» / «Avance guardado»; XP y medallas solo donde existan, explicadas |
| D8 | Rutas antiguas y laberinto: no se anuncian como disponibles; muestran «Próximamente» con «Volver a los mundos» |
| D9 | Se quita el campo de motivo de cancelación (no se guarda) |
| D10 | «Reintentar conexión» pasa a «Grabar otra muestra» y avisa que activa el micrófono |
| D11 | La muestra desde el dispositivo familiar solo se ofrece en sesiones virtuales |
| D12 | El terapeuta inicia explícitamente dentro de la ventana (desde 5 min antes); se explica que eso habilita el acceso familiar |
| D13 | Tiempo restante = hasta el fin reservado, etiquetado así |
| D14 | Cuentas es la entrada principal; Usuarios se integra o redirige solo si no se pierde ninguna función (se decide tras la pieza B) |
| D15 | Borrador de Ashi: «Marcar ejemplo como revisado» + aviso permanente de que no se guarda en el expediente |
| D16 | Ashi: sugerencias con respuesta disponible y respuesta clara fuera de alcance; sin «Dame un momento más» falso |
| D17 | WhatsApp oculto para usuarios con sesión iniciada |
| D18 | Notificaciones: se mantienen los roles actuales |

## Reglas para todas las piezas

- Solo frontend. **No tocar `backend/`.** Si un arreglo necesita backend, no lo hagas: repórtalo.
- Respetar AGENTS.md (puerta de Meet, consentimiento, indicadores de apoyo, registro cerrado) y el sistema «Bloques de juguete» (`docs/rediseno-v2/sistema.md`): tokens, `Btn/Crd/Bdg/Inp`, nada de hex nuevos.
- Glosario (RESUMEN.md §5) para todo texto nuevo. Textos para usuarios, no para programadores.
- Estados de carga/error/vacío con el componente común de la pieza S (nunca convertir un error en 0 o en «vacío»).
- Solo los archivos de tu pieza (+ sus pruebas en `tests/frontend/` o junto al componente). Si necesitas otro archivo, repórtalo.
- Verificación obligatoria (pegar resultado): `npm run typecheck`, `npm --prefix frontend run check:frontend`, `npm --prefix frontend run test:components`, `npm --prefix frontend run test:routing`. Actualizar pruebas que fallen por cambio de texto intencionado, nunca debilitarlas.
- Sin commits.
- Codificación: UTF-8 sin BOM. Antes de terminar, buscar `\p{L}\?\p{L}` en los archivos tocados (tildes guardadas como «?») y corregir.
- Pruebas en paralelo: correr solo los archivos de prueba propios (`npx.cmd vitest run ../tests/frontend/<archivo>` desde `frontend/`); la suite completa la corre Opus. En PowerShell usar `npm.cmd`/`npx.cmd`.

## Piezas (archivos exclusivos)

### Ola 1
- **S · Estados comunes.** Crear/unificar un componente de estado (carga, error con reintentar, vacío real con acción, sin resultados por filtros) en `frontend/src/shared/presentation/components/common/` (reutilizar `RemoteFeedback`/estados existentes si los hay; archivo nuevo, p. ej. `StateView.tsx`) + prueba. No migra pantallas (eso lo hace cada pieza).
- **C · Juegos.** `frontend/src/modules/padre/presentation/Sessions/**`, `MundoAsha/**`, `MundoAshaCuentos/**`, `frontend/src/modules/mundo_asha/**`. Hallazgos JUE-01…13, D5–D8 (sin router: lo que toque rutas va a F).
- **E · Sesión clínica compartida.** En `shared/presentation/components/common/`: `VirtualMeeting.tsx`, `SessionLaunchControls*`, `SessionActions*`, `ActiveSessionOverview*`, `SessionPlan*`, `TherapistVoiceAIWidget*`, `PhoneticReviewCard*`, `PhoneticSupportIndicatorsPanel*`, `AudioDecibelMeter*`, `TreatmentPredictiveCard*`, `MLServiceUnavailableBanner*`, `ScheduledSessionLaunchGate*`. Hallazgos TER-01, TER-04, TER-05, TER-06, TER-07, TER-08, TER-11, TER-12, FAM-05, D10–D13.

### Ola 2 (tras S)
- **A · Terapeuta.** `frontend/src/modules/terapeuta/**`. TER-02 (D9), TER-03, TER-09, TER-10, TER-13 y lo que quede del rol fuera de E.
- **B · Administración.** `frontend/src/modules/admin/**`. ADM-01…05, 07…15 (ADM-06 iconos del sidebar → F). Para D14: informar si Usuarios tiene funciones que Cuentas no tiene.
- **D · Familia.** `frontend/src/modules/padre/presentation/**` excepto Sessions/MundoAsha/MundoAshaCuentos; en common: `BookingDialog*`, `Family*`, `SessionReview*`, `FirstIntroductorySessionModal*`, `IntroductionStatus*`. FAM-01…04, 06…10, D1–D4.

### Ola 3
- **F · Transversal.** `modules/public/**`, `modules/auth/**`, `modules/soporte/**`, `shared/presentation/components/assistant/**`, en common `Incident*`, `Message*`, `Notification*`, `MobileTopBar*`, `ComingSoon*`; `core/layouts/**`, `core/router/**`. TRV-01…11, ADM-06, D8 (rutas), D14 (rutas, según B), D15–D18.

### Cierre (Opus)
- Barrido de patrones (RESUMEN §4) y glosario con `grep` en todo el frontend; correcciones menores a la pieza dueña.
- Batería completa + capturas de todos los roles (`docs/rediseno-v2/_local/entorno/capturas.mjs fixes`), revisión visual.

## Uso de StateView

```tsx
import { StateView, getRemoteState } from "@/shared/presentation/components/common/StateView";
const state = getRemoteState(query, { onRetry: () => void query.refetch(),
  empty: { title: "Sin citas", description: "Agenda una cita para comenzar." },
  isEmpty: (data) => data.length === 0, filtered: filtrosActivos, onClearFilters: limpiarFiltros });
return state ? <StateView {...state} /> : <Lista citas={query.data} />;
```
`StateView` también acepta directamente `loading`, `error`, `empty` y `no-results`.
El error tiene prioridad sobre la carga y el vacío; `null` indica que hay datos.
