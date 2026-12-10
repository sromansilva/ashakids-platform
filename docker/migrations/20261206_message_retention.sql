-- Migración idempotente: retención de mensajes y adjuntos (> 30 días) bajo RLS.
-- IMPORTANTE: Ejecutar UNA VEZ como propietario de las tablas / rol postgres.
-- NO ejecutar con el rol ashakids_app ni ocultar como migración de startup.

CREATE INDEX IF NOT EXISTS idx_mensajes_fecha_envio
    ON public.mensajes USING btree (fecha_envio);

CREATE OR REPLACE FUNCTION public.purge_stale_mensajes()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
BEGIN
    DELETE FROM public.mensaje_adjuntos AS ma
     USING public.mensajes AS m
     WHERE ma.id_mensaje = m.id_mensaje
       AND m.fecha_envio < pg_catalog.now() - interval '30 days';

    DELETE FROM public.mensajes AS m
     WHERE m.fecha_envio < pg_catalog.now() - interval '30 days';
END;
$$;

REVOKE ALL ON FUNCTION public.purge_stale_mensajes() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.purge_stale_mensajes() TO ashakids_runtime;
