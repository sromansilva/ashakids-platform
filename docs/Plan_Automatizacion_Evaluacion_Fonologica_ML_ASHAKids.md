# Ashakids | Propuesta Funcional y Técnica Actualizada

> **Nota de vigencia (obligatoria)**: Este documento es histórico. **`AGENTS.md` (Regla 1) manda** sobre cualquier especificación aquí descrita.
> - **Wav2Vec 2.0** solo entrega transcripción tentativa y metadatos.
> - Los indicadores permitidos (`similitud_texto_porcentaje`, `tipo_error_sugerido`, `hipotesis_sugerida`) son heurísticos calculados en el servidor sobre texto; **no miden acústica, no detectan distorsiones, no puntúan pronunciación ni emiten diagnósticos**.
> - Se muestran siempre con la etiqueta exacta **`Indicador de apoyo · sin validación clínica`**.
> - El terapeuta revisa y confirma o descarta cada resultado antes de incorporarlo al reporte; **solo evaluaciones confirmadas pueden pegarse al informe**, **`hipotesis_sugerida` nunca se pega** y **nada de estos indicadores llega al rol `PADRE`**.
> - **Predictor tabular**: permanece **cerrado** (HTTP 503 / `disponible: false`) hasta contar con artefacto aprobado con manifiesto/hashes e informe de validación, cohorte desidentificada autorizada, evaluación independiente/calibración y aprobación clínica. No generar datos sintéticos ni establecer un valor fijo de `12`.
> - **PDF raíz (`Plan_Automatizacion_Evaluacion_Fonologica_ML_ASHAKids.pdf`)**: conserva una propuesta histórica y **no representa la capacidad actual** del sistema.

## Plan Integral de Automatización, Evaluación Fonológica con IA y Pronóstico Terapéutico Predictivo

> **Documento de Arquitectura y Flujo Funcional**  
> *Versión 2.0 • 2 de noviembre de 2026*  
> *Plataforma de Telerehabilitación y Estimulación de Habla y Lenguaje Infantil*

---

## Resumen Ejecutivo

Este documento define el flujo operativo y técnico de **Ashakids**, integrando la atención clínica especializada con dos ramas complementarias de Inteligencia Artificial:
1. **Transcripción tentativa de apoyo (Wav2Vec 2.0)**: Captura de muestras de audio breves durante la sesión para obtener una transcripción tentativa y metadatos, sobre los cuales el servidor calcula indicadores heurísticos de apoyo sobre texto (`Indicador de apoyo · sin validación clínica`).
2. **Machine Learning Predictivo Supervisado (Random Forest / Scikit-Learn — Cerrado / Aspiración No Aprobada)**: Estimación analítica del número de sesiones requeridas y riesgo de deserción en la consulta introductoria, sin valor estático fijo (`12`), que permanece cerrada hasta contar con artefacto aprobado con manifiesto/hashes, cohorte desidentificada autorizada, evaluación independiente/calibración y aprobación clínica.

El ciclo terapéutico se completa con la derivación automática de objetivos clínicos hacia las actividades educativas interactivas de los **Cinco Mundos de Ashakids** y el seguimiento objetivo de la evolución del paciente.

---

## Contenido

1. [Registro y acceso del padre de familia](#1-registro-y-acceso-del-padre-de-familia)
2. [Selección de terapeuta y programación de sesiones](#2-selección-de-terapeuta-y-programación-de-sesiones)
3. [Inicio de sesiones mediante Google Meet](#3-inicio-de-sesiones-mediante-google-meet)
4. [Panel de sesión y pruebas fonológicas en tiempo real (Wav2Vec 2.0)](#4-panel-de-sesión-y-pruebas-fonológicas-en-tiempo-real)
5. [Almacenamiento automático y estructurado de resultados](#5-almacenamiento-automático-de-los-resultados)
6. [Finalización de la sesión y generación del reporte clínico](#6-finalización-de-la-sesión-y-generación-del-reporte-clínico)
7. [Generación del plan terapéutico asistido por Machine Learning Predictivo](#7-generación-del-plan-terapéutico-asistido-por-machine-learning-predictivo)
8. [Integración del plan terapéutico con los cinco mundos de Ashakids](#8-integración-del-plan-terapéutico-con-los-cinco-mundos-de-ashakids)
9. [Seguimiento del progreso terapéutico y adherencia](#9-seguimiento-del-progreso-terapéutico)
10. [Privacidad, consentimiento informado y seguridad](#10-privacidad-autorización-y-seguridad)
11. [Arquitectura funcional y tecnológica de la solución](#11-arquitectura-funcional-de-la-solución)
12. [Flujo maestro y objetivo final](#12-objetivo-final)

---

## 1. Registro y acceso del padre de familia

El proceso comienza cuando el tutor o padre de familia visita la landing page de **Ashakids**, conoce las especialidades clínicas (habla, lenguaje, fluidez, voz y motricidad orofacial) y solicita atención o información inicial.

- **Alta y Verificación**: El personal de administración o el flujo asistido registra al padre en la plataforma con validación fiscal y de identidad (DNI en RENIEC vía Decolecta).
- **Activación Segura**: La plataforma emite automáticamente un correo de invitación con un enlace cifrado para crear una contraseña personal e ingresar al Centro Familiar.
- **Perfiles Infantiles Independientes**: Tras iniciar sesión, el padre puede dar de alta a uno o varios hijos. Cada menor cuenta con un expediente clínico, un selector activo en la barra superior, histórico de sesiones, reportes descargables y su progreso en el *Mundo ASHA*.

---

## 2. Selección de terapeuta y programación de sesiones

Cada paciente nuevo debe iniciar obligatoriamente con una **Consulta Introductoria de Evaluación** antes de dar paso a su tratamiento regular.

- **Disponibilidad Clínica Dinámica**: Los terapeutas gestionan sus bloques horarios hábiles semanales desde su agenda (`TerapeutaAgenda.tsx`).
- **Reserva Inteligente**: La familia visualiza el perfil del especialista colegiado, revisa su disponibilidad y reserva la fecha y hora deseada (`BookingDialog.tsx`).
- **Asignación Integral**: El sistema bloquea el horario en la base de datos PostgreSQL, genera el evento y notifica por correo tanto al tutor como al terapeuta, vinculando al paciente, al padre y al especialista responsable.

---

## 3. Inicio de sesiones mediante Google Meet

Ashakids utiliza **Google Meet** como motor oficial de videoconferencia en tiempo real, garantizando máxima fidelidad de audio y compatibilidad multiplataforma sin requerir descargas pesadas.

- **Duración Estándar**: Sesiones programadas de 40 minutos vinculadas al registro de la reserva.
- **Secuencia Temporal Automatizada**:
  - `T - 10 min`: Notificación anticipada en pantalla al terapeuta sobre la cita entrante.
  - `T - 5 min`: Se habilita el botón interactivo **"Iniciar reunión"**.
  - `T = 0 min (Inicio)`: Al pulsar el botón ocurren dos eventos en paralelo:
    1. Se abre la sala de **Google Meet** para la comunicación interpersonal.
    2. Se abre el **"Panel de Sesión y Pruebas Clínicas"** en Ashakids para la gestión terapéutica activa.
  - La finalización real de la sesión la confirma el terapeuta; el sistema no asume cierres arbitrarios por simple cumplimiento del reloj.

```
Cronograma de Sesión Terapéutica (Ejemplo: Cita 3:00 p. m.)
[2:50 p. m.] ── Notificación anticipada al terapeuta
[2:55 p. m.] ── Botón habilitado · Notificación al padre con enlace Meet
[3:00 p. m.] ── Inicio de videoconsulta + Apertura del Panel de Sesión
[3:00-3:40]  ── Intervención clínica y evaluación fonológica interactiva
[3:40 p. m.] ── Cierre confirmado por el terapeuta y pase a reporte clínico
```

---

## 4. Panel de sesión y pruebas fonológicas en tiempo real

Este módulo opera en paralelo a la videollamada de Google Meet y constituye el primer punto de aplicación de Inteligencia Artificial.

### A. Información en Vivo
El terapeuta visualiza:
- Nombre y edad del menor.
- Número de sesión dentro del tratamiento.
- Cronómetro de tiempo restante y estado de conexión.
- Enlace directo de respaldo a Google Meet.

### B. Evaluación Fonológica de Apoyo Asistida por IA (Wav2Vec 2.0)
El terapeuta dispone del componente interactivo de evaluación fonológica:
- **Selección de Fonema Objetivo**: El especialista elige el fonema en conflicto (ej. vibrante múltiple `/rr/`, lateral `/l/`, fricativa `/s/`, sinfones `/pl/`, `/tr/`) y la palabra asociada (*"carro"*, *"ratón"*, *"plato"*, *"zapato"*).
- **Captura Breve y Limpia**: El terapeuta solicita al niño repetir la palabra. El sistema graba una ventana sonora controlada de 2 a 3 segundos del micrófono local.
- **Inferencia Local (Transcripción Tentativa)**: La muestra se procesa en el microservicio `ml-service` (FastAPI + PyTorch) mediante **Wav2Vec 2.0**, que entrega únicamente una **transcripción tentativa y metadatos**.
- **Indicadores Entregados al Profesional** (calculados en el servidor como heurísticos sobre texto, nunca aceptados desde el cliente):
  - Transcripción tentativa detectada (ej. *"calo"* frente a objetivo *"carro"*).
  - `similitud_texto_porcentaje` (comparación heurística de texto, no similitud acústica ni espectral).
  - `tipo_error_sugerido` (sugerencia heurística sobre texto; no detecta distorsiones ni califica pronunciación).
  - `hipotesis_sugerida` (sugerencia textual de apoyo; no constituye diagnóstico y nunca se pega al informe).

> **Límite Clínico y Etiqueta Obligatoria**: Todos estos indicadores se muestran con la etiqueta exacta **`Indicador de apoyo · sin validación clínica`**. No miden acústica, no detectan distorsiones, no puntúan pronunciación ni emiten diagnósticos. El terapeuta debe revisar y confirmar o descartar el resultado antes de incorporarlo al reporte; nada de esto llega al rol `PADRE`.

---

## 5. Almacenamiento automático de los resultados

Cada prueba completada se indexa de inmediato sin requerir reescritura manual:
- Identificador de la sesión y paciente.
- Fonema y palabra evaluada.
- Porcentaje de similitud textual (`similitud_texto_porcentaje`) y transcripción tentativa registrada.
- Número de intentos realizados por el menor.
- Notas rápidas de observación ingresadas durante la interacción.

Las muestras de audio se analizan en memoria volátil (audio efímero) sin almacenarse en disco. En los juegos educativos de voz (mundo `VOZ`), la transcripción del intento se conserva como máximo 30 días y luego se purga automáticamente manteniendo el progreso, puntaje y estrellas; esta purga de 30 días aplica únicamente a juegos y no a los reportes o evaluaciones clínicas.

---

## 6. Finalización de la sesión y generación del reporte clínico

Al pulsar **"Finalizar sesión"**, el sistema abre de manera automática el módulo de confección del informe clínico (`ClinicalReportEditor.tsx`):
- **Datos Administrativos Prellenados**: Nombre del niño, terapeuta, fecha, hora, modalidad y número de sesión.
- **Inserción de Pruebas Confirmadas con 1 Clic**: El botón *"Pegar en el informe"* traslada únicamente evaluaciones previamente confirmadas por el terapeuta al cuerpo del reporte. `hipotesis_sugerida` nunca se pega al informe.
- **Escala de Ayuda Terapéutica**: Registro estandarizado del nivel de asistencia requerido por el niño (Nivel 1: Autónomo $\rightarrow$ Nivel 5: Ayuda física / verbal continua).
- **Objetivos y Recomendaciones**: Redacción de metas inmediatas y tareas para el hogar.
- **Firma y Emisión**: Guardado como borrador, validación profesional con firma digital y descarga inmediata en formato PDF para la familia.

---

## 7. Generación del plan terapéutico asistido por Machine Learning Predictivo (Propuesta histórica aspiracional · No es función actual)

> **Estado Actual (Cerrado)**: Según `AGENTS.md`, el predictor tabular permanece **cerrado** (HTTP 503 / `disponible: false`) hasta contar con un artefacto aprobado con manifiesto/hashes e informe de validación, cohorte desidentificada autorizada, evaluación independiente/calibración y aprobación clínica. No generar datos sintéticos para entrenarlo ni reabrirlo, ni establecer un valor fijo de `12`. Toda recomendación requiere confirmación humana explícita. Esta sección describe una propuesta histórica aspiracional, no una función actual.

### A. Variables de Entrada (Features del Modelo)
El modelo tabular extrae automáticamente los datos recopilados en la sesión inicial:
1. **Edad cronológica del menor** (meses y años cumplidos).
2. **Diagnóstico clínico preliminar** (ej. Dislalia funcional simple, Trastorno Fonológico, TEL, Retraso simple del habla).
3. **Cantidad de fonemas afectados (propuesta histórica)**: Actualmente Wav2Vec 2.0 solo ofrece transcripción tentativa y los indicadores posteriores son heurísticos sobre texto; no existe medición acústica ni conteo automático de fonemas.
4. **Nivel de colaboración y atención**: Extraído del valor estandarizado de ayuda y conducta registrado por el terapeuta (escala 1 a 5).
5. **Frecuencia semanal sugerida**: 1 o 2 sesiones por semana.

### B. Salidas Predictivas del Modelo (Targets)
- **Target 1 (Regresión Supervisada)**: Número estimado de sesiones necesarias para alcanzar los objetivos de alta terapéutica (ej. $14.2 \pm 2$ sesiones).
- **Target 2 (Clasificación de Adherencia)**: Índice de riesgo de deserción o abandono temprano del tratamiento (*Bajo*, *Medio*, *Alto*), permitiendo a la clínica implementar estrategias de acompañamiento familiar preventivo.
- **Índice de Confianza Estadística**: Nivel de certidumbre del modelo basado en la dispersión de casos similares evaluados (ej. *88% de confianza*).

```
[EJEMPLO HISTÓRICO FICTICIO / NO DISPONIBLE — PREDICTOR CERRADO HASTA COHORTE AUTORIZADA, VALIDACIÓN INDEPENDIENTE/CALIBRACIÓN Y APROBACIÓN CLÍNICA]

   VARIABLES DE ENTRADA (FEATURES)                 MODELO PREDICTIVO ASHAKIDS
┌──────────────────────────────────────┐       ┌─────────────────────────────────┐
│ • Edad: 4 años, 2 meses (ficticio)   │       │  Algoritmo Random Forest        │
│ • Diagnóstico: Dislalia funcional    │──────>│  Regresión + Clasificación      │
│ • Fonemas alterados: 3 (ej. ficticio)│       │  (Propuesta histórica cerrada)  │
│ • Colaboración en sesión: Nivel 4/5  │       └────────────────┬────────────────┘
│ • Frecuencia: 2 veces/semana         │                        │
└──────────────────────────────────────┘                        ▼
                                               PRONÓSTICO CLÍNICO (EJEMPLO FICTICIO)
                                              ┌─────────────────────────────────┐
                                              │ Pronóstico: 14 sesiones (fict.) │
                                              │ Intervalo: 13 a 16 (ficticio)   │
                                              │ Riesgo de Deserción: BAJO (fict)│
                                              │ Nivel de Confianza: 88% (fict.) │
                                              └─────────────────────────────────┘
```

### C. Supervisión y Aprobación Profesional
Cuando el predictor esté aprobado y habilitado, el terapeuta visualizará la tarjeta predictiva en su pantalla de formulación del plan (`SessionPlan.tsx`). Toda recomendación requiere confirmación humana explícita:
- Confirmar la sugerencia o ajustarla manualmente según el criterio clínico.
- Asignar la periodicidad y habilitar el plan para la familia.

---

## 8. Integración del plan terapéutico con los cinco mundos de Ashakids

El plan aprobado no queda como un PDF inerte; se conecta dinámicamente con los **Cinco Mundos Educativos de Mundo ASHA**:

1. **Mundo 1: Isla Mágica (Conciencia Fonológica)**: Discriminación auditiva de contrastes de fonemas.
2. **Mundo 2: Laberinto de Palabras (Articulación y Nombramiento)**: Juegos de repetición y fijación del fonema asignado.
3. **Mundo 3: Canciones y Rimas (Prosodia y Fluidez)**: Ritmo, entonación y coordinación respiratoria.
4. **Mundo 4: Cuentos Interactivos (Comprensión y Morfosintaxis)**: Estructuración de frases y oraciones.
5. **Mundo 5: Adivinanzas (Semántica y Vocabulario)**: Definición, categorización y velocidad de procesamiento.

### Mecanismo de Asignación Personalizada
Si el plan del niño prioriza el fonema `/r/` y la discriminación auditiva:
- El sistema marca con una insignia dorada y desbloquea prioritariamente los niveles de la *Isla Mágica* y el *Laberinto* orientados a vibrantes.
- En el panel del padre se destaca la sección: *"Juegos recomendados por tu terapeuta para esta semana"*.
- Las métricas de participación (tiempo de juego, aciertos e intentos) quedan registradas en el expediente del niño sin interferir con las notas clínicas formales.

---

## 9. Seguimiento del progreso terapéutico

El módulo de evolución clínica (`TerapeutaAnaliticas.tsx` y `FamilyTrackingPanel.tsx`) consolida dos fuentes de datos rigurosamente delimitadas:

1. **Fuente Clínica Primaria (Validada)**:
   - Evolución clínica registrada y confirmada por el especialista (sin presentar indicadores heurísticos de apoyo ni porcentajes de acierto no validados como medición acústica).
   - Cantidad de sesiones ejecutadas frente a la meta del plan confirmado por el terapeuta.
   - Objetivos del plan cumplidos y aprobados por el especialista.
2. **Fuente Lúdica Complementaria**:
   - Frecuencia de práctica en el hogar y niveles completados en los cinco mundos.

> **Regla de Oro Analítica**: La plataforma nunca promedia puntajes de juegos con porcentajes clínicos de pronunciación; ambos se presentan en gráficos diferenciados para no distorsionar la evaluación médica.

---

## 10. Privacidad, autorización y seguridad

Dado que Ashakids atiende a pacientes pediátricos, la plataforma se rige por la **Ley 29733 (Protección de Datos Personales en el Perú)** y estándares internacionales:

- **Consentimiento Informado Digital**: Registro explícito de autorización del tutor legal previo al uso de herramientas asistidas por IA.
- **Inferencia Efímera de Voz**: Las muestras cortas de audio enviadas a Wav2Vec 2.0 se destruyen de la memoria RAM del servidor inmediatamente después de calcular la transcripción tentativa. No se almacenan audios ni archivos multimedia permanentes del menor; en los juegos educativos de voz (mundo `VOZ`), la transcripción guardada en el intento se conserva hasta 30 días y se elimina automáticamente sin borrar el progreso ni las estrellas (las evaluaciones y reportes clínicos mantienen su propia retención).
- **Meet Desacoplado**: Google Meet se emplea como túnel seguro de comunicación visual; la plataforma no graba la videollamada completa ni interviene el flujo de video ajeno.
- **Control de Acceso Basado en Roles (RBAC)**: Los expedientes, diagnósticos y reportes están estrictamente segregados mediante cookies `HttpOnly` y middleware de autenticación (`ADMIN`, `TERAPEUTA`, `PADRE`).

---

## 11. Arquitectura funcional y tecnológica de la solución (Propuesta histórica aspiracional · No es función actual)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                      CAPA CLIENTE (FRONTEND SPA)                            │
│  React 18 + TypeScript + Vite + Tailwind CSS                                │
│  • Panel Terapeuta: Google Meet + Evaluador Fonológico + Plan Asistido      │
│  • Centro Familiar: Selector de hijos, agenda, tracking y 5 Mundos ASHA     │
└──────────────────────────────────────┬──────────────────────────────────────┘
                                       │ HTTP / REST / JSON (Cookies HttpOnly)
┌──────────────────────────────────────▼──────────────────────────────────────┐
│                    CAPA SERVICIOS BACKEND (EXPRESS TS)                      │
│  Node.js + Express + Drizzle ORM / PostgreSQL                               │
│  • Módulos: auth, agenda, clinica, sesiones, identidad (Decolecta), correo │
│  • Orquestación: Persistencia de reportes, planes, citas y citas Meet       │
└───────────────────┬─────────────────────────────────────┬───────────────────┘
                    │                                     │
┌───────────────────▼──────────────────────┐ ┌────────────▼──────────────────┐
│   MICROSERVICIO MACHINE LEARNING (8001)   │ │      SERVICIOS EXTERNOS       │
│   FastAPI + PyTorch + Scikit-Learn       │ │ • Google Meet / Calendar       │
│   ┌────────────────────────────────────┐ │ │ • Gmail OAuth2 Mailer          │
│   │ IA 1: Wav2Vec 2.0 (Deep Learning)  │ │ │ • Decolecta (RENIEC / SUNAT)   │
│   │ Transcripción tentativa local      │ │ └────────────────────────────────┘
│   ├────────────────────────────────────┤ │
│   │ IA 2: Random Forest / XGBoost      │ │
│   │ Cerrado (propuesta histórica)      │ │
│   └────────────────────────────────────┘ │
└──────────────────────────────────────────┘
```

---

## 12. Flujo maestro y objetivo final

El propósito de Ashakids es unificar la experiencia del especialista, la familia y el niño en un **bucle clínico y educativo continuo**:

$$\boxed{\text{Consulta Introductoria}} \longrightarrow \boxed{\text{Prueba Fonológica (Wav2Vec)}} \longrightarrow \boxed{\text{Reporte Clínico}}$$
$$\downarrow$$
$$\boxed{\text{Seguimiento y Alta}} \longleftarrow \boxed{\text{Práctica en 5 Mundos}} \longleftarrow \boxed{\text{Plan Asistido con ML Predictivo}}$$

1. **Sesión Inicial**: Evaluación clínica del especialista con apoyo de transcripción tentativa (Wav2Vec 2.0) e indicadores heurísticos revisados por el terapeuta.
2. **Plan Terapéutico**: Definido y confirmado por el terapeuta (predictor tabular cerrado hasta aprobación clínica).
3. **Tratamiento Lúdico**: Ejercitación en casa conectada directamente a los fonemas en tratamiento a través de los cinco mundos.
4. **Validación y Alta**: Medición continua de avances hasta lograr la correcta articulación y comunicación del niño.

---
*Fin del documento oficial de especificación funcional y técnica.*

---

## Addendum · 06/12/2026 (Decisión vigente de retención de transcripción clínica)

> **Nota de integridad:** La especificación original anterior y el archivo PDF original (`Plan_Automatizacion_Evaluacion_Fonologica_ML_ASHAKids.pdf`) se conservan intactos y sin modificaciones.

- **Decisión aprobada por el usuario (06/12/2026):** La transcripción clínica de voz se conserva por un plazo máximo de **30 días** desde `fecha_registro`.
- **Alcance de la purga clínica (diferenciada de la educativa):**
  - En registros con `origen_evaluacion = 'CLINICO'`, transcurridos 30 días desde `fecha_registro` se purgan **únicamente** los campos `transcripcion_detectada` y `transcripcion_revisada`.
  - Se preservan intactos la fila del registro, las observaciones, los indicadores de apoyo, el resultado y los reportes clínicos.
- **Diferencia frente a la retención educativa:** En los juegos educativos de voz (mundo `VOZ`), la purga de 30 días continúa aplicando al campo JSONB `respuestas` de los intentos, sin borrar progreso, puntaje ni estrellas.
- **Retención de solicitudes de acceso:** Las solicitudes `APROBADAS` mantienen su purga a los 30 días desde la revisión; las solicitudes en estado `PENDIENTE` o `PROCESANDO` se conservan hasta su revisión.

