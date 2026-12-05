# T11 · Decisión de persistencia y migraciones

Fecha: 4 de diciembre de 2026  
Rama revisada: `feat/sroman`

## Decisión

**Mantener `pg` como capa de acceso y transacciones de PostgreSQL. No migrar ahora el backend a Drizzle. Retirar la instancia Drizzle y sus dependencias/configuración sobrantes en un cambio separado**, después de confirmar también los lockfiles y los comandos de CI/despliegue.

La revisión del código no encontró consumidores de la instancia `db = drizzle(pool)`. Los servicios trabajan con `pool.query()` y `PoolClient.query()`. En `tratamientoCohorte.ts`, el parámetro llamado `db` solo cumple la interfaz `Consultable.query`; sus llamadores pasan `pool` o un cliente de `pg`, por lo que no es la instancia Drizzle. `backend/package.json` aún declara `drizzle-orm`, `drizzle-kit`, `db:generate` y `db:push`, pero no se encontró un esquema ni un archivo de configuración de Drizzle en `backend/`.

Convertir las consultas actuales supondría cambiar un volumen amplio de servicios y transacciones sin un beneficio inmediato demostrado. La decisión deja una sola vía de consulta en el código activo y evita sostener una integración ORM vacía. Si el equipo elige Drizzle más adelante, debe hacerlo como una migración explícita por módulo, con esquema tipado, pruebas de transacción y una única estrategia de migración.

## Evidencia del repositorio

- [`backend/src/core/database.ts`](../../../backend/src/core/database.ts) crea y exporta el `Pool` de `pg`; también importa Drizzle y exporta una instancia, pero no hay importadores de ese símbolo en los módulos revisados.
- [`backend/src/modules/clinica/services/tratamientoCohorte.ts`](../../../backend/src/modules/clinica/services/tratamientoCohorte.ts) define una interfaz genérica con `query`. [`sesiones.service.ts`](../../../backend/src/modules/sesiones/sesiones.service.ts) le pasa un cliente transaccional y [`clinica.service.ts`](../../../backend/src/modules/clinica/services/clinica.service.ts) le pasa `pool`.
- La mayoría de los servicios y middlewares importan `pool`; las transacciones usan `pool.connect()` y las consultas del cliente conectado.
- [`backend/package.json`](../../../backend/package.json) conserva las dependencias y comandos de Drizzle. No se halló `drizzle.config.*` ni una carpeta de esquema Drizzle versionado.
- [`backend/src/index.ts`](../../../backend/src/index.ts) ejecuta migraciones TypeScript secuencialmente durante el arranque, salvo cuando `DEVELOPMENT_READ_ONLY` o `DEVELOPMENT_SKIP_BOOTSTRAP` están activos.
- Cuando PostgreSQL responde con el código de permisos `42501`, el arranque registra una advertencia y continúa bajo la suposición de que el esquema ya está aplicado. Los demás errores de migración detienen el arranque.

## Riesgo actual de arranque

Las migraciones del arranque no forman todavía una secuencia central con versiones aplicadas y una exclusión compartida entre despliegues. Si dos instancias arrancan a la vez pueden competir por DDL. Además, la excepción `42501` puede dejar arrancar una versión que necesita una tabla o columna que el usuario de aplicación no pudo crear. `DEVELOPMENT_SKIP_BOOTSTRAP=true` también evita ejecutar las migraciones y solo comprueba conexión, así que requiere que una etapa anterior haya preparado el esquema.

Varias migraciones usan operaciones idempotentes como `IF NOT EXISTS`, pero eso no reemplaza un registro de versiones, una exclusión de ejecución ni una comprobación de que el esquema requerido por la versión del backend esté listo.

## Secuencia segura para los próximos cambios de esquema

1. **Preparación:** respaldar la base de datos y revisar el SQL, el tiempo de bloqueo, los permisos y el impacto de cada migración. Separar el rol de migración, que puede aplicar DDL, del usuario de ejecución del API.
2. **Aplicación única:** ejecutar una tarea de migración versionada desde el despliegue o CI, con exclusión mutua (por ejemplo, advisory lock de PostgreSQL). No ejecutar DDL concurrentemente desde cada instancia HTTP.
3. **Expansión compatible:** aplicar primero tablas, columnas o índices aditivos compatibles con la versión actual. Registrar la versión solo después de que la transacción termine correctamente.
4. **Verificación:** validar versión aplicada, columnas/índices requeridos y las consultas críticas. Si una migración falla o faltan permisos, detener el despliegue; no iniciar la versión que depende de ese esquema.
5. **Despliegue gradual:** iniciar el API una vez completada la migración. Las instancias deben comprobar la versión mínima del esquema en readiness. Un código `42501` no debe tratarse como evidencia de que el esquema ya existe.
6. **Backfill y contracción:** poblar datos por lotes, validar recuentos y restricciones, y retirar columnas/tablas antiguas en un despliegue posterior cuando ninguna versión activa las use.
7. **Rollback:** ante un fallo de aplicación, volver al binario anterior y conservar el esquema expandido, que debe ser compatible. No ejecutar `DROP` como parte del rollback automático. Para cambios destructivos, usar una etapa expand-contract y tener respaldo y procedimiento de restauración antes de retirar datos.

## Alcance y pendiente de implementación

Esta entrega registra la decisión y la secuencia de despliegue; no modifica el arranque ni ejecuta migraciones sobre una base real. La retirada del export `db`, de `drizzle-orm`/`drizzle-kit` y de los scripts `db:*` debe ser un cambio de código pequeño que incluya la actualización de lockfiles y una búsqueda final de importadores. La ejecución de migraciones versionadas en una tarea única y el chequeo de versión en readiness quedan como trabajo de infraestructura separado.
