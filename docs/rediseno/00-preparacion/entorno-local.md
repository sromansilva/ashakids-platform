# Entorno local de rediseño

Este entorno es exclusivamente ficticio. La preparación elimina y recrea `ashakids_rediseno` en PostgreSQL local; se pierden sus cambios. El volcado original contiene datos que no deben usarse en demostraciones: el script carga y anonimiza en la misma transacción y no modifica `docker/init.sql`. No conectes este entorno a la base remota ni reutilices sus contraseñas fuera de esta base local.

## Requisitos y arranque

- Windows y PowerShell; Node v24.21.0 y npm 11.19.0 fueron las versiones usadas. Dependencias del repositorio ya instaladas (`npm ci` en `backend` y `frontend` si faltan, con acceso a los registros de paquetes).
- PostgreSQL 18.6 accesible en `127.0.0.1:5432`, usuario `postgres`, contraseña local `1234`; `psql.exe` en `C:\Program Files\PostgreSQL\18\bin\psql.exe`. El usuario debe poder crear bases y aplicar el esquema. Los puertos 8000 y 5174 deben estar libres.
- Ejecutar desde la raíz del repositorio:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\docs\rediseno\00-preparacion\levantar-entorno-local.ps1
```

Si existe `DB_HOST` en la sesión, debe ser `localhost` o `127.0.0.1`; cualquier otro valor hace que el script se niegue a ejecutarse. El script fija `127.0.0.1`, compila el backend, recrea la base, carga y anonimiza el volcado, ejecuta las migraciones del backend sin arrancar servicios ni recordatorios, aplica `semilla-rediseno.sql` y lanza backend y frontend. Los procesos quedan activos y se muestran sus PID; para detenerlos, ejecutar `taskkill /PID <pid> /T /F` para cada PID indicado.

La configuración de los procesos es `DB_HOST=127.0.0.1`, `DB_PORT=5432`, `DB_USER=postgres`, `DB_PASSWORD=1234`, `DB_NAME=ashakids_rediseno`, `DB_SSL_ENABLED=false`, `ENVIRONMENT=development`, `HOST=127.0.0.1`, `PORT=8000` y `ASHAKIDS_ENV_FILE=NUL` (evita cargar archivos `.env`). `DEVELOPMENT_SKIP_BOOTSTRAP=true` evita migraciones automáticas y el planificador de recordatorios al iniciar; las migraciones se ejecutan antes de la semilla. Se desactivan `MEET_ENABLED`, `GOOGLE_CALENDAR_ENABLED`, `GMAIL_ENABLED`, `WHATSAPP_ENABLED` y `ML_SERVICE_ENABLED`; `DECOLECTA_TOKEN` se vacía. Vite utiliza `VITE_DEV_API_TARGET=http://127.0.0.1:8000` y `PUBLIC_ORIGIN` local. No se modifica ningún `.env`.

Abrir `http://127.0.0.1:5174/login`. Para comprobar el servidor sin navegador: `curl.exe -i http://127.0.0.1:5174/login`. El arranque integrado del script y esa URL están **pendientes de verificación fuera del sandbox**: aquí Vite/esbuild informó acceso denegado a un directorio antecesor. El backend compilado sí arrancó y se verificaron las cinco cuentas por HTTP contra `127.0.0.1:8000`; después se detuvo. No se verificaron las pantallas autenticadas.

## Cuentas ficticias

Todas usan la contraseña local **`DemoLocal2026!`**. Se generó un nuevo hash Argon2id y la semilla lo aplica en la copia local, también a las tres cuentas incluidas en el volcado. Los códigos sirven como usuario:

| Rol | Código | Correo | Uso |
| --- | --- | --- | --- |
| ADMIN | `a00001` | `admin.local@ashakids.test` | Administración |
| TERAPEUTA | `t00001` | `terapeuta.local@ashakids.test` | Datos de demostración |
| PADRE | `p00001` | `padre.local@ashakids.test` | Familia de demostración |
| SOPORTE_TECNICO | `S00001` | `soporte.demo@ashakids.test` | Soporte ficticio |
| TERAPEUTA | `T00002` | `vacio.demo@ashakids.test` | Terapeuta sin datos asociados |

Ejemplo de comprobación del login, con el backend activo:

```powershell
$body = @{ codigo_usuario='t00001'; password='DemoLocal2026!' } | ConvertTo-Json -Compress
Invoke-RestMethod http://127.0.0.1:8000/api/v1/auth/login -Method Post -ContentType 'application/json' -Body $body
```

## Inventario y restauración

La semilla genera 5 usuarios, 8 pacientes de 3 a 9 años, 7 expedientes y 7 tratamientos (5 activos, 1 alta y 1 abandono). Sustituye las dos reservas antiguas del volcado por **55 citas ficticias**, de lunes a viernes, con franjas de 40 minutos entre las 08:00 y las 16:40, repartidas entre la semana pasada, esta y la próxima. Hay de 3 a 5 citas por día ocupado y el viernes de la próxima semana está libre. Dos bloqueos de esta semana ocupan el lunes de 08:00 a 12:00 y el martes de 10:40 a 11:20, sin citas en esas franjas. Un paciente no tiene expediente ni plan y cuenta con una cita introductoria; las citas de terapia apuntan a planes activos.

Las citas pasadas generan sesiones finalizadas, incluida una ausencia, y se incluye una reserva cancelada. Cuatro sesiones asistidas recientes quedan sin informe, las dos anteriores tienen borradores y las demás cuentan con informes firmados de texto ficticio variado. También hay 1 conversación, 2 mensajes, 2 valoraciones, 2 resultados de nivel y 2 incidencias. El número de sesiones y la distribución entre completadas, confirmadas y pendientes cambian según la fecha y la hora de carga. La validación del sábado 28 de noviembre de 2026 produjo 37 completadas, 16 confirmadas, 1 pendiente y 1 cancelada; 37 sesiones, 4 asistidas sin informe, 2 borradores y 30 firmados.

Los fines de semana no se generan citas «hoy». En días laborables, las franjas de hoy anteriores a la hora de ejecución se marcan completadas y las futuras confirmadas o pendientes; antes de la primera franja no habrá una ya completada, y después de la última no habrá una próxima. Por esa razón no es posible garantizar simultáneamente citas pasadas y futuras de hoy a cualquier hora sin alterar el horario o simular el reloj. Los resultados de juego son datos insertados, no una validación completa de todas las pantallas lúdicas.

El volcado y su anonimización quitaron una suscripción y 35 sesiones de autenticación antiguas. Los inicios de sesión posteriores generan sesiones locales nuevas; al restaurar se borran otra vez. La semilla se ejecuta sobre una base recién creada y no es idempotente. Para restaurar todo, detén los servicios y vuelve a ejecutar el comando de arranque. Para verificar cantidades:

```powershell
$env:PGPASSWORD='1234'
& 'C:\Program Files\PostgreSQL\18\bin\psql.exe' -X -h 127.0.0.1 -p 5432 -U postgres -d ashakids_rediseno -c "SELECT 'pacientes' tabla,count(*) FROM pacientes UNION ALL SELECT 'expedientes',count(*) FROM expedientes UNION ALL SELECT 'tratamientos',count(*) FROM tratamientos UNION ALL SELECT 'reservas',count(*) FROM reservas UNION ALL SELECT 'bloqueos',count(*) FROM bloqueos_agenda UNION ALL SELECT 'reportes',count(*) FROM reportes_sesion UNION ALL SELECT 'mensajes',count(*) FROM mensajes UNION ALL SELECT 'valoraciones',count(*) FROM valoraciones_sesion UNION ALL SELECT 'resultados_nivel',count(*) FROM resultados_nivel UNION ALL SELECT 'incidencias',count(*) FROM incidencias;"
```

Las consultas de [comprobación de la semilla](comprobar-semilla.sql) muestran la distribución diaria y por estado, y fallan si detectan citas de fin de semana, solapamientos, cruces con bloqueos, duración u horario incorrectos, o si no hay entre 3 y 5 sesiones asistidas sin informe dentro de los últimos tres días laborables y exactamente dos borradores. Ejecútalas solo sobre una copia local recién sembrada: `psql -X -h 127.0.0.1 -U postgres -d ashakids_rediseno_check -v ON_ERROR_STOP=1 -f docs/rediseno/00-preparacion/comprobar-semilla.sql`.

## Estados vacío, carga y error sin modificar producción

Para vacío, entra con `T00002`; no tiene pacientes, citas, reportes ni conversaciones asociados. La presentación específica de cada vista aún debe verificarse, pues algunas pantallas pueden usar valores de demostración propios.

Para carga y error usa una prueba local de Playwright y coloca las rutas antes de navegar o de iniciar sesión; ajusta el patrón a la petición concreta observada en DevTools. Ejemplo para `/api/v1/terapeuta/**`:

```js
// Carga: retrasa y después deja pasar la petición real.
await page.route('**/api/v1/terapeuta/**', async route => {
  await new Promise(resolve => setTimeout(resolve, 3000));
  await route.continue();
});
// Para una prueba de error independiente, elimina la ruta anterior y simula 500.
await page.unrouteAll({ behavior: 'wait' });
await page.route('**/api/v1/terapeuta/**', route => route.fulfill({
  status: 500, contentType: 'application/json', body: JSON.stringify({ message: 'Error simulado' })
}));
// Sustituye 500 por 403 o 404 para comprobar errores 4xx por separado.
```

Estos ejemplos no son pruebas ejecutadas. Usar un contexto de navegador aislado, interceptar solo la petición que se quiere observar y retirar la ruta o cerrar el contexto al terminar; interceptar autenticación o todas las APIs puede impedir acceder a la vista. Consultar [la línea base](linea-base-calidad.md) para los comandos de calidad y las pruebas pendientes.
