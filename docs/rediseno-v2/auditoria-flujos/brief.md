# Brief · Auditoría de flujos y pulido final (03/12/2026)

Objetivo: dejar AshaKids impecable para una **presentación pública**. Público: niños (juegos), padres (portal familiar) y profesionales (terapeuta, admin, soporte). Buscamos inconsistencias de flujo, fricción, textos confusos y detalles visuales que no estén a la altura.

## Lee antes de empezar (completo)
1. `AGENTS.md` (reglas críticas: puerta de Meet, indicadores de apoyo, registro cerrado, pronóstico apagado). Estas reglas **mandan** sobre el PDF del flujo.
2. `docs/rediseno-v2/sistema.md` (sistema visual «Bloques de juguete»).
3. `C:\Users\sergi\.claude\skills\impeccable\reference\audit.md` y `critique.md` (criterio de auditoría) y `C:\Users\sergi\.claude\skills\frontend-design\SKILL.md`.
4. Glosario: `docs/rediseno-v2/auditoria/RESUMEN.md` §5. La auditoría anterior (62 hallazgos, ya arreglados) está en `docs/rediseno-v2/auditoria/`: no repitas lo resuelto; sí reporta si volvió o quedó a medias.

## Flujo maestro de referencia (PDF del producto, adaptado a AGENTS.md)
Consulta introductoria → prueba fonológica en sesión (Wav2Vec, indicador de apoyo) → reporte clínico (prellenado, «Pegar en el informe» solo evaluaciones confirmadas, nivel de ayuda 1–5, firma y PDF) → plan terapéutico (pronóstico apagado: el terapeuta fija sesiones manualmente) → práctica en los 5 mundos en casa → seguimiento (analítica clínica separada de la lúdica) → alta.
- Alta familiar: la crea Administración (o aprueba una solicitud de WhatsApp); la familia activa contraseña por enlace. No hay auto-registro.
- Sesión virtual: terapeuta inicia (ventana −5 min); la familia recibe el enlace de Meet solo con la sesión EN_CURSO. En paralelo se abre el panel de sesión activa.

## Entorno local (ya levantado, NO lo reinicies ni lo detengas)
- Frontend http://127.0.0.1:5184 · API http://127.0.0.1:8010 · BD local `ashakids_rediseno` (datos demo, se pueden modificar).
- `SESSION_TEST_MODE_ENABLED=true`: existe «Iniciar ahora (modo prueba)».
- Login por código: admin `a00001`, familia `p00001`, terapeuta `t00001`, soporte `S00001`; contraseña de demo local (ver `docs/rediseno-v2/_local/entorno/`, no versionado). Mira cómo inicia sesión `docs/rediseno-v2/_local/entorno/capturas.mjs`.
- Nunca uses `backend/.env` ni la base remota.

## Formato del informe (tu archivo en `docs/rediseno-v2/auditoria-flujos/`)
Encabezado con alcance y método. Luego una tabla por hallazgo:

| ID | Sev | Flujo / paso | Pantalla (ruta) | Archivo:línea | Problema (qué ve el usuario) | Propuesta concreta |

- Severidad: **P0** rompe el flujo o una regla de AGENTS.md · **P1** confunde o se ve mal en la demo · **P2** pulido notable · **P3** detalle.
- Prefijo de ID según tu archivo (FAM-, TER-, ADM-, JUE-, TXT-, EST-...).
- Termina con «Top 5 para la presentación» y la lista de capturas (rutas en `docs/rediseno-v2/_local/capturas/flujos/`).
- Escribe para personas, no para programadores; español neutro con tildes (UTF-8 sin BOM).

## Límites
- **Solo lectura del código.** No modifiques archivos fuera de tu informe y tus capturas. Sin commits.
- Si escribes scripts de Playwright, guárdalos en `docs/rediseno-v2/_local/entorno/` (no en el repo versionado).
