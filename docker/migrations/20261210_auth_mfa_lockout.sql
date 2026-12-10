-- Migración idempotente para el bloqueo temporal por intentos MFA fallidos.
-- Ejecutar una sola vez como propietario de las tablas / rol postgres.
-- El rol de ejecución de la aplicación no tiene permisos para ALTER TABLE.

ALTER TABLE public.usuarios
    ADD COLUMN IF NOT EXISTS intentos_mfa_fallidos integer DEFAULT 0 NOT NULL,
    ADD COLUMN IF NOT EXISTS mfa_bloqueado_hasta timestamp with time zone;

ALTER TABLE public.sesiones_autenticacion
    ADD COLUMN IF NOT EXISTS intentos_mfa integer DEFAULT 0 NOT NULL;
