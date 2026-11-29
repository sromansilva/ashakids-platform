# Línea base de calidad — 28 de noviembre de 2026

Windows, Node v24.21.0 y npm 11.19.0. En PowerShell se usó `npm.cmd` porque la política de ejecución bloquea `npm.ps1`. Los resultados del orquestador son mediciones comunicadas por él, no repetidas fuera del sandbox por este agente.

| Comando | Resultado | Evidencia |
| --- | --- | --- |
| `npm.cmd run typecheck` | Pasó | Ejecutado aquí: frontend y backend. |
| `npm.cmd run build` | Backend compiló; frontend bloqueado aquí | Esbuild no pudo leer un directorio antecesor: acceso denegado. No se atribuye a un fallo del código. |
| `npm.cmd --prefix frontend run build` | Pasó fuera del sandbox | Orquestador: 7,43 s. No equivale a verificar el comando completo en otro entorno. |
| `npm.cmd --prefix frontend run test:routing` | Pasó | Ejecutado aquí: 29/29 pruebas. |
| `npm.cmd --prefix frontend run test:components` | Pasó fuera del sandbox | Orquestador: 52 archivos, 515 pruebas. En este sandbox Vitest no pudo leer el directorio antecesor. |
| `npm.cmd --prefix frontend run check:frontend` | Pasó | Ejecutado aquí: 382 archivos. |
| `npm.cmd --prefix backend run test` | Pendiente; la corre el orquestador | `ashakids_suite_test` ya existía y tenía 42 tablas; no se borró ni se escribieron fixtures porque no se verificó que fuera desechable. Ver comando aislado abajo. |

El orquestador midió `frontend/dist/assets`: **2,1 MB en 145 archivos**, fuera del sandbox. Es una cifra comunicada, sin precisión de bytes ni aclaración de si es tamaño comprimido. No se pudo generar un bundle nuevo en este sandbox.

## Pruebas de backend pendientes

Solo después de que el responsable confirme que `ashakids_suite_test` es desechable o la prepare vacía, cargar el esquema y anonimizarlo en una sola transacción. La creación siguiente falla si ya existe; no la borra:

```powershell
$env:ASHAKIDS_ENV_FILE='NUL'; $env:DB_HOST='127.0.0.1'; $env:DB_PORT='5432'
$env:DB_USER='postgres'; $env:DB_PASSWORD='1234'; $env:PGPASSWORD='1234'
$env:DB_NAME='ashakids_suite_test'; $env:DB_SSL_ENABLED='false'; $env:ENVIRONMENT='test'
$env:MEET_ENABLED='false'; $env:GOOGLE_CALENDAR_ENABLED='false'; $env:GMAIL_ENABLED='false'
$env:WHATSAPP_ENABLED='false'; $env:ML_SERVICE_ENABLED='false'; $env:DECOLECTA_TOKEN=''
$env:DEVELOPMENT_SKIP_BOOTSTRAP='true'; $env:ASHAKIDS_RUN_DB_E2E='1'
$psql='C:\Program Files\PostgreSQL\18\bin\psql.exe'
& $psql -X -h 127.0.0.1 -p 5432 -U postgres -d postgres -v ON_ERROR_STOP=1 -c 'CREATE DATABASE ashakids_suite_test'
if ($LASTEXITCODE -ne 0) { throw 'La base ya existe o no se pudo crear; no continuar.' }
$anon="DELETE FROM public.suscripciones_boletin; DELETE FROM public.sesiones_autenticacion; UPDATE public.pacientes SET nombres_paciente=CASE id_paciente WHEN 2 THEN 'Nico' WHEN 3 THEN 'Lia' END, apellidos_paciente=CASE id_paciente WHEN 2 THEN 'Prueba' WHEN 3 THEN 'Demo' END WHERE id_paciente IN (2,3);"
& $psql -X -h 127.0.0.1 -p 5432 -U postgres -d ashakids_suite_test -v ON_ERROR_STOP=1 --single-transaction -f docker/init.sql -c $anon
if ($LASTEXITCODE -ne 0) { throw 'Falló la carga o anonimización; no ejecutar pruebas.' }
npm.cmd --prefix backend run test
```

La suite puede escribir fixtures y alterar la base: no apuntar a `ashakids_rediseno` ni a datos que deban conservarse. No se ejecutó E2E de PostgreSQL ni pruebas ML como parte de esta línea base.

## Verificación del orquestador (2026-11-28, fuera del sandbox, revisión e602975)

| Comando | Resultado |
| --- | --- |
| `npm run typecheck` | Pasa (backend y frontend) |
| `npm --prefix frontend run test:routing` | Pasa: 29 de 29 |
| `npm --prefix frontend run check:frontend` | Pasa: 382 archivos |
| `npm --prefix frontend run test:components` | Pasa: 52 archivos, 515 pruebas |
| `npm --prefix frontend run build` | Pasa en 7,43 s; `dist/assets` 2,1 MB en 145 archivos; `index` 383,6 kB (116,9 kB gzip) |
| `npm --prefix backend run test` contra `ashakids_suite_test` local (`DB_HOST=127.0.0.1`, `ENVIRONMENT=test`, `ASHAKIDS_ENV_FILE=NUL`) | Pasa: 151 pruebas, 150 aprobadas, 0 fallos (1 omitida) |
| `levantar-entorno-local.ps1` de extremo a extremo | Pasa: `/login` responde 200, login de `t00001` correcto y el backend solo conecta a `127.0.0.1:5432` |

No hay fallos previos en la línea base.
