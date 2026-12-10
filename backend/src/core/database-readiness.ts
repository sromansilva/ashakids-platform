import { pool } from './database.js';

/**
 * Relational baseline consumed by the API. The base relations come from
 * docker/init.sql; the additive relations are created by the current backend
 * migrations. This check is deliberately read-only and never applies DDL.
 */
const REQUIRED_RELATIONS: string[] = [
  // docker/init.sql
  'actividades',
  'administradores',
  'auditoria_cambios',
  'bloqueos_agenda',
  'conversaciones',
  'evaluaciones_ia',
  'expedientes',
  'incidencias',
  'logros',
  'mensaje_adjuntos',
  'mensajes',
  'mundos',
  'niveles',
  'notificaciones',
  'objetivos',
  'pacientes',
  'perfil_logros',
  'perfiles',
  'preferencias_notificacion',
  'reportes_sesion',
  'reservas',
  'resultados_nivel',
  'roles',
  'sesiones',
  'sesiones_autenticacion',
  'suscripciones_boletin',
  'terapeutas',
  'tratamientos',
  'turnos_semanales',
  'tutores',
  'usuario_roles',
  'usuarios',
  'valoraciones_sesion',
  'api_rate_limit_buckets',
  // Critical relations created by backend migrations.
  'incidencia_notas',
  'consentimientos_ia',
  'evaluaciones_fonologicas',
  'predicciones_tratamiento',
  'tratamiento_variables_modelo',
  'notificacion_email_outbox',
  'whatsapp_conversaciones',
  'whatsapp_mensajes_procesados',
  'whatsapp_webhook_inbox',
  'whatsapp_delivery_outbox',
  'solicitudes_acceso_familia',
  // Padre module bootstrap migration.
  'solicitudes_baja_cuenta',
];

const REQUIRED_RUNTIME_COLUMNS: Array<{ table: string; column: string }> = [
  // Authentication security migration.
  { table: 'usuarios', column: 'intentos_fallidos' },
  { table: 'usuarios', column: 'bloqueado_hasta' },
  { table: 'usuarios', column: 'totp_secret' },
  { table: 'usuarios', column: 'totp_activado' },
  { table: 'usuarios', column: 'totp_temp_secret' },
  { table: 'usuarios', column: 'intentos_mfa_fallidos' },
  { table: 'usuarios', column: 'mfa_bloqueado_hasta' },
  { table: 'sesiones_autenticacion', column: 'intentos_mfa' },
  // Incidencias and therapist profile migrations.
  { table: 'incidencias', column: 'id_terapeuta' },
  { table: 'incidencias', column: 'titulo' },
  { table: 'incidencias', column: 'area_destino' },
  { table: 'incidencias', column: 'fecha_actualizacion' },
  { table: 'incidencias', column: 'es_prueba' },
  { table: 'terapeutas', column: 'telefono' },
  { table: 'terapeutas', column: 'cedula_profesional' },
  { table: 'terapeutas', column: 'foto_perfil' },
  { table: 'terapeutas', column: 'foto_perfil_mime' },
  // Clinical persistence migration.
  { table: 'reservas', column: 'google_calendar_event_id' },
  { table: 'reportes_sesion', column: 'estado_reporte' },
  { table: 'reportes_sesion', column: 'id_usuario_firma' },
  { table: 'reportes_sesion', column: 'fecha_firma' },
  { table: 'evaluaciones_fonologicas', column: 'transcripcion_revisada' },
  { table: 'evaluaciones_fonologicas', column: 'observacion_terapeuta' },
  { table: 'evaluaciones_fonologicas', column: 'resultado_clinico' },
  { table: 'evaluaciones_fonologicas', column: 'id_usuario_revision' },
  { table: 'evaluaciones_fonologicas', column: 'fecha_revision' },
  { table: 'evaluaciones_fonologicas', column: 'tipo_error_sugerido' },
  { table: 'evaluaciones_fonologicas', column: 'intentos' },
  { table: 'evaluaciones_fonologicas', column: 'nota_rapida' },
  { table: 'predicciones_tratamiento', column: 'id_sesion' },
  { table: 'predicciones_tratamiento', column: 'probabilidad_desercion' },
  { table: 'tratamientos', column: 'id_prediccion' },
  { table: 'tratamientos', column: 'frecuencia_semanal' },
  { table: 'tratamientos', column: 'fonemas_priorizados' },
  // Notifications, WhatsApp, and family request migrations.
  { table: 'notificaciones', column: 'id_solicitud' },
  { table: 'notificacion_email_outbox', column: 'fecha_hora_inicio' },
  { table: 'whatsapp_webhook_inbox', column: 'recibido_secuencia' },
  { table: 'solicitudes_acceso_familia', column: 'motivo_rechazo' },
  { table: 'solicitudes_acceso_familia', column: 'dni_verificacion_estado' },
  { table: 'solicitudes_acceso_familia', column: 'dni_verificado_en' },
  // Padre module bootstrap migration.
  { table: 'solicitudes_baja_cuenta', column: 'id_solicitud' },
  { table: 'solicitudes_baja_cuenta', column: 'id_usuario' },
  { table: 'solicitudes_baja_cuenta', column: 'estado' },
  { table: 'solicitudes_baja_cuenta', column: 'fecha_solicitud' },
  // Notification preferences and in-app inbox (docker/init.sql plus notification migration).
  { table: 'preferencias_notificacion', column: 'id_usuario' },
  { table: 'preferencias_notificacion', column: 'nueva_cita' },
  { table: 'preferencias_notificacion', column: 'cancelacion' },
  { table: 'preferencias_notificacion', column: 'reprogramacion' },
  { table: 'preferencias_notificacion', column: 'recordatorio' },
  { table: 'preferencias_notificacion', column: 'mensajes' },
  { table: 'notificaciones', column: 'id_notificacion' },
  { table: 'notificaciones', column: 'id_usuario' },
  { table: 'notificaciones', column: 'tipo' },
  { table: 'notificaciones', column: 'titulo' },
  { table: 'notificaciones', column: 'texto' },
  { table: 'notificaciones', column: 'id_reserva' },
  { table: 'notificaciones', column: 'id_conversacion' },
  { table: 'notificaciones', column: 'clave_evento' },
  { table: 'notificaciones', column: 'fecha_creacion' },
  { table: 'notificaciones', column: 'leida_en' },
  { table: 'notificacion_email_outbox', column: 'id_usuario' },
  { table: 'notificacion_email_outbox', column: 'id_reserva' },
  { table: 'notificacion_email_outbox', column: 'clave_evento' },
  { table: 'notificacion_email_outbox', column: 'estado' },
  { table: 'notificacion_email_outbox', column: 'intentos' },
  { table: 'notificacion_email_outbox', column: 'siguiente_intento' },
  { table: 'notificacion_email_outbox', column: 'lease_hasta' },
  { table: 'notificacion_email_outbox', column: 'ultimo_error' },
  { table: 'notificacion_email_outbox', column: 'fecha_creacion' },
  { table: 'notificacion_email_outbox', column: 'fecha_actualizacion' },
  // WhatsApp state, durable inbox, processed-message dedupe, and delivery outbox.
  { table: 'whatsapp_conversaciones', column: 'telefono' },
  { table: 'whatsapp_conversaciones', column: 'estado' },
  { table: 'whatsapp_conversaciones', column: 'datos' },
  { table: 'whatsapp_conversaciones', column: 'ultimo_mensaje_en' },
  { table: 'whatsapp_conversaciones', column: 'creado_en' },
  { table: 'whatsapp_mensajes_procesados', column: 'wamid' },
  { table: 'whatsapp_mensajes_procesados', column: 'recibido_en' },
  { table: 'whatsapp_webhook_inbox', column: 'wamid' },
  { table: 'whatsapp_webhook_inbox', column: 'telefono' },
  { table: 'whatsapp_webhook_inbox', column: 'texto' },
  { table: 'whatsapp_webhook_inbox', column: 'estado' },
  { table: 'whatsapp_webhook_inbox', column: 'intentos' },
  { table: 'whatsapp_webhook_inbox', column: 'disponible_en' },
  { table: 'whatsapp_webhook_inbox', column: 'recibido_en' },
  { table: 'whatsapp_webhook_inbox', column: 'expira_en' },
  { table: 'whatsapp_webhook_inbox', column: 'bloqueado_hasta' },
  { table: 'whatsapp_webhook_inbox', column: 'procesado_en' },
  { table: 'whatsapp_webhook_inbox', column: 'ultimo_error_codigo' },
  { table: 'whatsapp_delivery_outbox', column: 'clave_idempotencia' },
  { table: 'whatsapp_delivery_outbox', column: 'telefono' },
  { table: 'whatsapp_delivery_outbox', column: 'texto' },
  { table: 'whatsapp_delivery_outbox', column: 'estado' },
  { table: 'whatsapp_delivery_outbox', column: 'intentos' },
  { table: 'whatsapp_delivery_outbox', column: 'disponible_en' },
  { table: 'whatsapp_delivery_outbox', column: 'creado_en' },
  { table: 'whatsapp_delivery_outbox', column: 'expira_en' },
  { table: 'whatsapp_delivery_outbox', column: 'bloqueado_hasta' },
  { table: 'whatsapp_delivery_outbox', column: 'enviado_en' },
  { table: 'whatsapp_delivery_outbox', column: 'ultimo_error_codigo' },
  // Access-request fields used by the bot, admin workflow, and 30-day retention job.
  { table: 'solicitudes_acceso_familia', column: 'id_solicitud' },
  { table: 'solicitudes_acceso_familia', column: 'telefono' },
  { table: 'solicitudes_acceso_familia', column: 'nombres' },
  { table: 'solicitudes_acceso_familia', column: 'apellidos' },
  { table: 'solicitudes_acceso_familia', column: 'dni' },
  { table: 'solicitudes_acceso_familia', column: 'email' },
  { table: 'solicitudes_acceso_familia', column: 'estado' },
  { table: 'solicitudes_acceso_familia', column: 'consentimiento_en' },
  { table: 'solicitudes_acceso_familia', column: 'id_usuario_creado' },
  { table: 'solicitudes_acceso_familia', column: 'revisado_por' },
  { table: 'solicitudes_acceso_familia', column: 'revisado_en' },
  { table: 'solicitudes_acceso_familia', column: 'correo_estado' },
  { table: 'solicitudes_acceso_familia', column: 'aviso_whatsapp_estado' },
  { table: 'solicitudes_acceso_familia', column: 'ultimo_mensaje_en' },
  { table: 'solicitudes_acceso_familia', column: 'creado_en' },
];

const REQUIRED_FUNCTIONS: string[] = [
  'public.purge_stale_mensajes()',
];

export interface DatabaseReadiness {
  databaseConnected: boolean;
  schemaReady: boolean;
}

/** Checks PostgreSQL connectivity and required public relations without writes. */
export async function inspectDatabaseReadiness(): Promise<DatabaseReadiness> {
  try {
    const result = await pool.query<{ schema_issue: number }>(
      `WITH missing_relations AS (
         SELECT 1
         FROM unnest($1::text[]) AS required(relation_name)
         WHERE NOT EXISTS (
           SELECT 1
           FROM pg_catalog.pg_class AS rel
           WHERE rel.relname = required.relation_name
             AND rel.relnamespace = pg_catalog.to_regnamespace('public')
             AND rel.relkind IN ('r', 'p')
         )
       ), required_columns AS (
         SELECT *
         FROM unnest($2::text[], $3::text[]) AS required(table_name, column_name)
       ), missing_columns AS (
         SELECT 1
         FROM required_columns AS required
         WHERE NOT EXISTS (
           SELECT 1
           FROM pg_catalog.pg_class AS rel
           JOIN pg_catalog.pg_attribute AS attr ON attr.attrelid = rel.oid
           WHERE rel.relname = required.table_name
             AND rel.relnamespace = pg_catalog.to_regnamespace('public')
             AND rel.relkind IN ('r', 'p')
             AND attr.attname = required.column_name
             AND attr.attnum > 0
             AND NOT attr.attisdropped
         )
       ), missing_functions AS (
         SELECT 1
         FROM unnest($4::text[]) AS required(procedure_signature)
         WHERE pg_catalog.to_regprocedure(required.procedure_signature) IS NULL
            OR NOT pg_catalog.has_function_privilege(
              current_user,
              pg_catalog.to_regprocedure(required.procedure_signature),
              'EXECUTE'
            )
       )
       SELECT 1 AS schema_issue FROM missing_relations
       UNION ALL
       SELECT 1 AS schema_issue FROM missing_columns
       UNION ALL
       SELECT 1 AS schema_issue FROM missing_functions;`,
      [
        REQUIRED_RELATIONS,
        REQUIRED_RUNTIME_COLUMNS.map(({ table }) => table),
        REQUIRED_RUNTIME_COLUMNS.map(({ column }) => column),
        REQUIRED_FUNCTIONS,
      ],
    );

    // The catalog query returns a generic issue marker, never table or column names.
    return { databaseConnected: true, schemaReady: result.rows.length === 0 };
  } catch {
    // Health and startup logs must not expose database error text or identifiers.
    return { databaseConnected: false, schemaReady: false };
  }
}
