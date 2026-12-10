# Migraciones manuales de PostgreSQL

Las migraciones en esta carpeta están pensadas para bases de datos existentes que no se reinicializan desde `docker/init.sql`.

## Reglas de ejecución

- **Ejecutar una sola vez** por entorno como **propietario de las tablas / rol `postgres`**.
- **No ejecutar con `ashakids_app`** (ni con `ashakids_runtime`).
- **No ocultar como migración automática de startup** en el backend.

## Migraciones disponibles

### `20261206_message_retention.sql`
Crea de forma idempotente:
1. El índice `idx_mensajes_fecha_envio` sobre `public.mensajes (fecha_envio)`.
2. La función `public.purge_stale_mensajes()` (`SECURITY DEFINER`, `SET search_path = pg_catalog`, objetos calificados con `public.`, corte fijo de 30 días, borrado de `public.mensaje_adjuntos` antes de `public.mensajes`).
3. La revocación de `EXECUTE` a `PUBLIC` y concesión de `EXECUTE` a `ashakids_runtime`.

Ejecución en EC2 (desde el directorio del checkout del servidor, confirmando salida exitosa antes de desplegar la aplicación):

```bash
docker compose -f docker-compose.ec2.yml exec -T postgres psql -U postgres -d ashakids -v ON_ERROR_STOP=1 < docker/migrations/20261206_message_retention.sql
```

### `20261210_auth_mfa_lockout.sql`
Requiere que las tablas `public.usuarios` y `public.sesiones_autenticacion` ya existan en la base de datos. Agrega de forma idempotente las columnas de bloqueo temporal por intentos MFA fallidos y conteo de intentos MFA por sesión:
1. `public.usuarios.intentos_mfa_fallidos` (`integer DEFAULT 0 NOT NULL`)
2. `public.usuarios.mfa_bloqueado_hasta` (`timestamp with time zone`)
3. `public.sesiones_autenticacion.intentos_mfa` (`integer DEFAULT 0 NOT NULL`)

El backend intenta migrarlas durante el arranque, pero el rol de la aplicación no tiene privilegios `ALTER TABLE`; por eso deben existir antes de que la nueva versión pase su comprobación de readiness.

Ejecución en EC2 (antes de desplegar la versión que requiere estas columnas):

```bash
docker compose -f docker-compose.ec2.yml exec -T postgres psql -U postgres -d ashakids -v ON_ERROR_STOP=1 < docker/migrations/20261210_auth_mfa_lockout.sql
```
