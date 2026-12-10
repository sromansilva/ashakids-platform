# Ashakids | Desglose de Tareas de Implementación

> **Nota de vigencia (obligatoria)**: Este documento es histórico. **`AGENTS.md` (Regla 1) manda** sobre cualquier especificación aquí descrita.
> - **Wav2Vec 2.0** solo entrega transcripción tentativa y metadatos.
> - Los indicadores permitidos (`similitud_texto_porcentaje`, `tipo_error_sugerido`, `hipotesis_sugerida`) son heurísticos calculados en el servidor sobre texto; **no miden acústica, no detectan distorsiones, no puntúan pronunciación ni emiten diagnósticos**.
> - Se muestran siempre con la etiqueta exacta **`Indicador de apoyo · sin validación clínica`**.
> - El terapeuta revisa y confirma o descarta cada resultado antes de incorporarlo al reporte; **solo evaluaciones confirmadas pueden pegarse al informe**, **`hipotesis_sugerida` nunca se pega** y **nada de estos indicadores llega al rol `PADRE`**.
> - **Predictor tabular**: permanece **cerrado** (HTTP 503 / `disponible: false`) hasta contar con artefacto aprobado con manifiesto/hashes e informe de validación, cohorte desidentificada autorizada, evaluación independiente/calibración y aprobación clínica. No generar datos sintéticos ni establecer un valor fijo de `12`.

## Plan de Automatización, Evaluación Fonológica con IA y Pronóstico Terapéutico Predictivo

> **Backlog Técnico de Ejecución por Fases e Hitos**  
> *Versión 1.0 • 2 de noviembre de 2026*  
> *Alineado con las directrices de `AGENTS.md` (Reglas 1 a 4)*

---

## Estructura General del Plan de Trabajo

```mermaid
flowchart TD
    F1["Fase 1: Sincronización Google Meet y Sesión Activa"] --> F2["Fase 2: Evaluación Fonológica en Vivo (Wav2Vec 2.0)"]
    F2 --> F3["Fase 3: Reporte Clínico y Nivel de Ayuda (1-5)"]
    F3 --> F4["Fase 4: Modelo Predictivo de Sesiones (Random Forest)"]
    F4 --> F5["Fase 5: Vinculación del Plan con los 5 Mundos"]
    F5 --> F6["Fase 6: Dashboard de Progreso y Consentimiento"]
```

---

## Fase 1: Panel de Sesión en Vivo y Sincronización con Google Meet
*Objetivo: Lograr que la atención virtual corra fluida con Google Meet en paralelo al panel clínico de Ashakids.*

### Tarea 1.1: Cronograma Temporal y Estados de Cita
- **Descripción**: Implementar la lógica temporal en frontend y backend: alerta al terapeuta a $T-10\text{ min}$, habilitación del botón *"Iniciar reunión"* a $T-5\text{ min}$ y apertura a $T=0$.
- **Archivos a modificar**:
  - `frontend/src/shared/presentation/components/common/OperationalDashboard.tsx`
  - `frontend/src/shared/presentation/components/common/VirtualMeeting.tsx`
  - `backend/src/modules/citas/citas.service.ts`
- **Criterio de Aceptación**: El botón se activa únicamente en la ventana permitida y no permite acceso fuera de horario sin cita confirmada.

### Tarea 1.2: Apertura Dual Sincronizada
- **Descripción**: Al hacer clic en *"Iniciar reunión"*, el sistema debe:
  1. Abrir la sala de Google Meet en una pestaña (`meet_url`).
  2. Abrir o transicionar al **Panel de Sesión Activa** en Ashakids con los datos del paciente.
- **Archivos a modificar**:
  - `frontend/src/modules/terapeuta/presentation/TerapeutaAgenda.tsx`
  - `frontend/src/shared/presentation/components/common/SessionActions.tsx`
- **Criterio de Aceptación**: Ambos accesos se despliegan limpiamente sin bloqueos de pop-up en el navegador.

### Tarea 1.3: Cierre Confirmado por el Terapeuta
- **Descripción**: La sesión solo cambia a estado `REALIZADA` cuando el terapeuta pulsa explícitamente *"Finalizar sesión"*, evitando desconexiones involuntarias si se extiende unos minutos de los 40 min estándar.
- **Archivos a modificar**:
  - `backend/src/modules/sesiones/sesiones.service.ts`
  - `frontend/src/shared/presentation/components/common/SessionActions.tsx`
- **Criterio de Aceptación**: El estado en la tabla `reservas` pasa a `REALIZADA` y redirige al terapeuta directamente a la redacción del reporte.

---

## Fase 2: Evaluación Fonológica de Apoyo en Tiempo Real (Wav2Vec 2.0)
*Objetivo: Permitir al terapeuta capturar muestras breves de voz en vivo y revisar una transcripción tentativa con indicadores heurísticos de apoyo.*

### Tarea 2.1: Microservicio ML y Endpoint de Inferencia
- **Descripción**: Asegurar el endpoint `/predict/phonetics` en `ml-service` (FastAPI) y su ruta proxy en backend Express `/api/v1/sesiones/:id/evaluacion-fonema`.
- **Archivos a modificar**:
  - `ml-service/app.py`
  - `backend/src/modules/sesiones/sesiones.routes.ts`
  - `backend/src/modules/sesiones/sesiones.service.ts`
- **Criterio de Aceptación**: Procesa muestras WAV de 2 a 3 segundos (meta pendiente de latencia `<1.5 s` sin evidencia medida) y devuelve únicamente transcripción tentativa/metadatos desde Wav2Vec; el servidor calcula `similitud_texto_porcentaje`, `tipo_error_sugerido` e `hipotesis_sugerida` como heurísticos sobre texto bajo la etiqueta `Indicador de apoyo · sin validación clínica` (sin medir acústica, detectar distorsiones ni emitir diagnóstico).

### Tarea 2.2: Widget UI de Captura Rápida en el Panel de Sesión
- **Descripción**: Componente con selector de fonemas (/r/, /rr/, /s/, /pl/, /tr/) y palabras objetivo (*carro*, *ratón*, *plato*), botón de grabación con animación de onda y visualización inmediata del resultado.
- **Archivos a modificar**:
  - `frontend/src/shared/presentation/components/common/TherapistVoiceAIWidget.tsx`
  - `frontend/src/shared/application/audio/audioRecorderToWav.ts`
- **Criterio de Aceptación**: Graba con el micrófono local enviando paquetes cada 250ms, maneja estados de carga sin congelar la interfaz y muestra feedback visual amigable.

### Tarea 2.3: Persistencia de Evaluaciones Fonológicas de la Sesión
- **Descripción**: Crear la tabla `evaluaciones_fonologicas_sesion` en PostgreSQL para registrar cada intento confirmado/revisado; el audio se procesa temporalmente y no se persiste. La retención de 30 días purga los campos de transcripción tentativa/revisada en evaluaciones clínicas luego de 30 días, conservando el registro de evaluación, indicadores, observaciones y reportes; para juegos educativos (mundo `VOZ`), se elimina el contenido de respuestas/transcripción conservando progreso, puntaje y estrellas.
- **Campos**: `id_evaluacion`, `id_reserva`, `id_paciente`, `fonema_evaluado`, `palabra_objetivo`, `transcripcion_obtenida`, `porcentaje_similitud`, `es_correcto`, `fecha_registro`.
- **Archivos a modificar**:
  - `backend/src/modules/sesiones/` (migración SQL y servicio)
  - `docker/init.sql`
- **Criterio de Aceptación**: Cada prueba revisada y confirmada por el terapeuta queda indexada para ser consumida por el reporte (sin exponer indicadores de apoyo al rol `PADRE`).

---

## Fase 3: Integración del Reporte Clínico y Nivel de Ayuda (1 al 5)
*Objetivo: Automatizar el llenado del informe clínico eliminando la reescritura manual de resultados.*

### Tarea 3.1: Traspaso de Fonemas Evaluados al Reporte ("Pegar en el informe")
- **Descripción**: El editor clínico recupera las evaluaciones fonológicas confirmadas por el terapeuta en la sesión activa y permite insertarlas en el campo de *Observaciones*. `hipotesis_sugerida` nunca se pega al informe.
- **Archivos a modificar**:
  - `frontend/src/shared/presentation/components/common/ClinicalReportEditor.tsx`
  - `frontend/src/modules/terapeuta/presentation/TerapeutaReportes.tsx`
- **Criterio de Aceptación**: Solo evaluaciones confirmadas pueden pegarse al informe con 1 clic en *"Pegar en el informe"*; la hipótesis sugerida nunca se inserta.

### Tarea 3.2: Registro Estandarizado de la Escala de Ayuda (1 a 5)
- **Descripción**: Mantener el selector visual del nivel de asistencia que necesitó el menor (Nivel 1: Autónomo $\rightarrow$ Nivel 5: Ayuda física / verbal continua) y persistirlo en el reporte.
- **Archivos a modificar**:
  - `frontend/src/shared/presentation/components/common/ReportHelpLevel.tsx`
  - `backend/src/modules/sesiones/sesiones.service.ts`
- **Criterio de Aceptación**: El valor de ayuda queda registrado como dato estructurado para alimentar el modelo predictivo de la Fase 4.

### Tarea 3.3: Firma y Emisión del PDF Clínico
- **Descripción**: Guardado en borrador, validación profesional con firma del especialista y generación del reporte descargable para los padres.
- **Archivos a modificar**:
  - `frontend/src/shared/presentation/components/common/ReportDownload.tsx`
- **Criterio de Aceptación**: Genera el PDF con membrete oficial ASHA, datos del paciente y diagnóstico firmado.

---

## Fase 4: Modelo Predictivo de Sesiones y Riesgo de Deserción (ML Tabular — Cerrado / Aspiración No Aprobada)
*Estado: **CERRADO** según `AGENTS.md` (HTTP 503 / `disponible: false`). No generar datos sintéticos para entrenarlo ni reabrirlo, ni establecer un valor fijo de `12`. Permanece apagado hasta contar con artefacto aprobado con manifiesto/hashes e informe de validación, cohorte desidentificada autorizada, evaluación independiente/calibración y aprobación clínica.*

### Tarea 4.1: Modelo Supervisado de Random Forest en Python (Solo bajo aprobación clínica)
- **Descripción**: Crear el script de entrenamiento y serialización (`predictive_model.joblib`) en `ml-service/` únicamente cuando exista cohorte desidentificada autorizada, informe de validación, evaluación independiente/calibración y aprobación clínica explícita.
- **Features de Entrada**:
  - `edad_meses`: Edad del niño.
  - `codigo_diagnostico`: Asignado por el terapeuta (Dislalia, Retraso del habla, TEL, Deglución atípica).
  - `cantidad_fonemas_afectados`: Entero revisado/confirmado por el terapeuta a partir de las pruebas de la Fase 2.
  - `nivel_colaboracion`: Entero 1 a 5 (inverso al nivel de ayuda de la Fase 3).
  - `frecuencia_semanal`: 1 o 2 sesiones/semana.
- **Targets Predichos (aspiración sujeta a aprobación)**:
  - `sesiones_estimadas`: Regresión continua.
  - `riesgo_desercion`: Clasificación (`BAJO`, `MEDIO`, `ALTO`) con porcentaje de confianza.
- **Archivos a crear**:
  - `ml-service/train_predictive_model.py`
  - `ml-service/models/treatment_predictor.joblib` (con manifiesto y hashes aprobados)

### Tarea 4.2: Endpoint FastAPI `/predict/treatment-plan`
- **Descripción**: Exponer la inferencia tabular en el microservicio FastAPI en el puerto 8001 (actualmente responde HTTP 503 hasta aprobación de artefacto).
- **Archivos a modificar**:
  - `ml-service/app.py`
  - `ml-service/test_api.py`
- **Criterio de Aceptación**: Meta pendiente de latencia `<10 ms` sin evidencia medida; mientras no exista artefacto aprobado con manifiesto/hashes, mantiene estado cerrado (`503`).

### Tarea 4.3: Conexión con Backend y Pantalla del Plan Asistido (`SessionPlan.tsx`)
- **Descripción**: En la Consulta Introductoria, si el pronóstico está disponible y aprobado, la pantalla del plan consulta el modelo predictivo y despliega la tarjeta de sugerencia sujeta a confirmación humana explícita o modificación manual.
- **Archivos a modificar**:
  - `backend/src/modules/clinica/services/`
  - `frontend/src/shared/presentation/components/common/SessionPlan.tsx`
- **Criterio de Aceptación**: No se establece un valor fijo de `12`; toda recomendación requiere confirmación humana explícita del terapeuta.

---

## Fase 5: Integración del Plan Terapéutico con los Cinco Mundos
*Objetivo: Trasladar los fonemas y objetivos del plan aprobado a las actividades lúdicas del menor.*

### Tarea 5.1: Matriz de Asignación Fonema $\leftrightarrow$ Actividad
- **Descripción**: Crear el catálogo que mapea cada fonema objetivo con juegos específicos:
  - Fonemas vibrantes `/r/`, `/rr/` $\rightarrow$ Niveles del *Laberinto de Palabras* y *Isla Mágica*.
  - Fonemas fricativos `/s/`, `/z/` $\rightarrow$ *Canciones y Rimas*.
  - Sinfones `/pl/`, `/bl/`, `/tr/` $\rightarrow$ *Adivinanzas* y *Cuentos Interactivos*.
- **Archivos a modificar**:
  - `backend/src/modules/mundo_asha/services/`
  - `frontend/src/shared/domain/`

### Tarea 5.2: Señalización Visual en el Portal del Padre
- **Descripción**: Mostrar en el Centro Familiar (`FamilyWorlds.tsx`) una insignia de *"Recomendado por tu terapeuta"* en los mundos priorizados por el plan activo del niño.
- **Archivos a modificar**:
  - `frontend/src/modules/padre/presentation/dashboard/FamilyWorlds.tsx`
  - `frontend/src/modules/padre/presentation/dashboard/FamilyCenter.tsx`
- **Criterio de Aceptación**: La familia visualiza claramente qué juegos debe reforzar esta semana según la indicación del especialista.

### Tarea 5.3: Registro de Métricas de Participación en Casa
- **Descripción**: Registrar tiempo de juego, intentos y aciertos en la tabla `actividad_ludica_paciente`.
- **Archivos a modificar**:
  - `backend/src/modules/mundo_asha/`
- **Criterio de Aceptación**: Guarda la constancia de juego sin mezclar puntajes lúdicos con evaluaciones clínicas formales.

---

## Fase 6: Dashboard de Progreso Diferenciado, Seguridad y Cierre
*Objetivo: Presentar la evolución clínica comparando el pronóstico vs. sesiones reales y garantizar la privacidad de los menores.*

### Tarea 6.1: Analíticas Clínicas vs. Analíticas Lúdicas
- **Descripción**: En `TerapeutaAnaliticas.tsx` y `FamilyTrackingPanel.tsx`:
  - **Gráfico 1 (Clínico)**: Curva de superación fonológica por sesión y barra de avance de sesiones realizadas vs. proyectadas por el modelo (ej. *Sesión 4 de 14*).
  - **Gráfico 2 (Lúdico)**: Frecuencia de práctica en el hogar en los 5 mundos.
- **Archivos a modificar**:
  - `frontend/src/modules/terapeuta/presentation/TerapeutaAnaliticas.tsx`
  - `frontend/src/shared/presentation/components/common/FamilyTrackingPanel.tsx`

### Tarea 6.2: Consentimiento Informado Digital de Menores
- **Descripción**: Modal y registro de aceptación de los términos de protección de datos (Ley 29733) y uso de IA de apoyo (audio efímero sin almacenamiento, y retención de hasta 30 días para la transcripción en juegos de voz manteniendo progreso/estrellas) antes de la primera sesión introductoria.
- **Archivos a modificar**:
  - `frontend/src/modules/padre/presentation/`
  - `backend/src/modules/pacientes/`

### Tarea 6.3: Batería de Pruebas Automatizadas y CI/CD
- **Descripción**: Ejecutar y garantizar el 100% de éxito en:
  1. `npm --prefix backend run test` (pruebas de integración).
  2. `npm --prefix frontend run test:routing` (guardias de rol y rutas).
  3. `npm --prefix frontend run test:components` (435 pruebas unitarias).
  4. `npm --prefix frontend run check:frontend` (límite 500 líneas y HTTP client).
  5. `npm --prefix frontend run build` (compilación limpia Vite).
- **Commit y PR**: Según convención oficial de `AGENTS.md`.

---

## Resumen del Cronograma de Implementación

| Fase | Hito Clave | Complejidad | Dependencias |
| :---: | :--- | :---: | :--- |
| **Fase 1** | Panel de Sesión Meet + Temporizadores | Media | Ninguna (base existente) |
| **Fase 2** | Pruebas Fonológicas en Vivo (Wav2Vec 2.0) | Media-Alta | Fase 1 |
| **Fase 3** | Reporte Clínico Estructurado + Ayuda (1-5) | Media | Fase 2 |
| **Fase 4** | **Modelo Predictivo de Sesiones (Random Forest)** | **Media** | **Fases 2 y 3 (usa sus datos)** |
| **Fase 5** | Conexión del Plan con los 5 Mundos | Media | Fase 4 |
| **Fase 6** | Dashboard de Progreso + Consentimiento + CI | Media | Fase 5 |

---
*Documento de trabajo técnico listo para ejecución.*

