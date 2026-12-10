import { emitNotificationEvent } from '../notificaciones/notification-events.js';
import { pool } from '../../core/database.js';
import { settings } from '../../core/config.js';
import { MSG, normalizeCommand, processMessage, type BotDraft, type BotState } from './whatsapp.bot.js';

export interface IncomingMessage {
  wamid: string;
  /** Teléfono (`from` de Meta). Nunca proviene de datos escritos por el cliente. */
  from: string;
  /** Texto del mensaje o null si no es de tipo texto. */
  text: string | null;
  /** Marca de tiempo autenticada que entrega Meta; opcional para llamadas internas/tests. */
  receivedAt?: string;
}

const KNOWN_STATES: BotState[] = ['INICIO', 'CONSENTIMIENTO', 'NOMBRES', 'APELLIDOS', 'DNI', 'CORREO', 'CONFIRMAR', 'FINALIZADA'];

function asState(value: unknown): BotState {
  return KNOWN_STATES.includes(value as BotState) ? (value as BotState) : 'INICIO';
}

function asDraft(value: unknown): BotDraft {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as BotDraft) : {};
}

/**
 * Procesa un mensaje entrante: deduplica por wamid, serializa por teléfono con
 * SELECT ... FOR UPDATE, avanza la máquina de estados y guarda la respuesta en outbox
 * dentro de la misma transacción (o devuelve null si el mensaje ya estaba procesado).
 */
export async function applyIncomingMessage(msg: IncomingMessage, now = new Date()): Promise<string | null> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN;');

    const dedupe = await client.query(
      `INSERT INTO public.whatsapp_mensajes_procesados (wamid, recibido_en) VALUES ($1, $2)
       ON CONFLICT (wamid) DO NOTHING RETURNING wamid;`,
      [msg.wamid, now],
    );
    if (dedupe.rowCount === 0) {
      await client.query('ROLLBACK;');
      return null;
    }

    const commitWithReply = async (reply: string | null): Promise<string | null> => {
      if (reply) {
        const receivedAt = msg.receivedAt ? new Date(msg.receivedAt) : now;
        const expiresAt = Number.isNaN(receivedAt.getTime())
          ? new Date(now.getTime() + 24 * 60 * 60 * 1000)
          : new Date(receivedAt.getTime() + 24 * 60 * 60 * 1000);
        await client.query(
          `INSERT INTO public.whatsapp_delivery_outbox
             (clave_idempotencia, telefono, texto, estado, disponible_en, expira_en)
           VALUES ($1, $2, $3, 'PENDIENTE', now(), $4)
           ON CONFLICT (clave_idempotencia) DO NOTHING;`,
          [`entrada:${msg.wamid}`, msg.from, reply, expiresAt],
        );
      }
      await client.query('COMMIT;');
      return reply;
    };

    // Garantiza la fila y la bloquea: dos mensajes seguidos del mismo número se procesan en orden.
    await client.query(
      `INSERT INTO public.whatsapp_conversaciones (telefono) VALUES ($1) ON CONFLICT (telefono) DO NOTHING;`,
      [msg.from],
    );
    const convResult = await client.query(
      `SELECT estado, datos, ultimo_mensaje_en FROM public.whatsapp_conversaciones WHERE telefono = $1 FOR UPDATE;`,
      [msg.from],
    );
    const conv = convResult.rows[0] as { estado: unknown; datos: unknown; ultimo_mensaje_en: Date };

    // Una solicitud abierta o aprobada manda sobre el flujo: no se crea otra.
    const latest = await client.query(
      `SELECT estado FROM public.solicitudes_acceso_familia
        WHERE telefono = $1 ORDER BY creado_en DESC, id_solicitud DESC LIMIT 1;`,
      [msg.from],
    );
    const latestEstado = latest.rows[0]?.estado as string | undefined;
    const isCancelar = msg.text !== null && normalizeCommand(msg.text) === 'CANCELAR';

    if (isCancelar) {
      if (latestEstado === 'PENDIENTE' || latestEstado === 'RECHAZADA') {
        await client.query(
          `DELETE FROM public.solicitudes_acceso_familia WHERE telefono = $1 AND estado = $2;`,
          [msg.from, latestEstado],
        );
        await client.query(
          `UPDATE public.whatsapp_conversaciones
              SET estado = 'INICIO', datos = '{}'::jsonb,
                  ultimo_mensaje_en = GREATEST(ultimo_mensaje_en, $2)
            WHERE telefono = $1;`,
          [msg.from, now],
        );
        return commitWithReply(MSG.cancelado);
      }
      if (latestEstado === 'PROCESANDO') {
        await client.query(
          `UPDATE public.solicitudes_acceso_familia
              SET ultimo_mensaje_en = GREATEST(ultimo_mensaje_en, $2)
            WHERE telefono = $1 AND estado = 'PROCESANDO';`,
          [msg.from, now],
        );
        await client.query(
          `UPDATE public.whatsapp_conversaciones
              SET ultimo_mensaje_en = GREATEST(ultimo_mensaje_en, $2)
            WHERE telefono = $1;`,
          [msg.from, now],
        );
        return commitWithReply(MSG.noCancelableEnRevision);
      }
      if (latestEstado === 'APROBADA') {
        await client.query(
          `UPDATE public.whatsapp_conversaciones
              SET ultimo_mensaje_en = GREATEST(ultimo_mensaje_en, $2)
            WHERE telefono = $1;`,
          [msg.from, now],
        );
        return commitWithReply(MSG.noCancelableAprobada);
      }
    }

    if (latestEstado === 'PENDIENTE' || latestEstado === 'PROCESANDO' || latestEstado === 'APROBADA') {
      if (latestEstado !== 'APROBADA') {
        // Mantiene viva la ventana de 24 h de WhatsApp mientras la solicitud esté abierta.
        await client.query(
          `UPDATE public.solicitudes_acceso_familia
              SET ultimo_mensaje_en = GREATEST(ultimo_mensaje_en, $2)
            WHERE telefono = $1 AND estado IN ('PENDIENTE', 'PROCESANDO');`,
          [msg.from, now],
        );
      }
      await client.query(
        `UPDATE public.whatsapp_conversaciones
            SET ultimo_mensaje_en = GREATEST(ultimo_mensaje_en, $2)
          WHERE telefono = $1;`,
        [msg.from, now],
      );
      return commitWithReply(latestEstado === 'APROBADA' ? MSG.aprobada : MSG.enRevision);
    }

    const output = processMessage({
      state: asState(conv.estado),
      data: asDraft(conv.datos),
      text: msg.text,
      now,
      lastMessageAt: conv.ultimo_mensaje_en ? new Date(conv.ultimo_mensaje_en) : null,
    });

    let reply = output.reply;
    let finalState = output.state;
    let finalData = output.data;

    if (output.crearSolicitud && output.solicitud) {
      const s = output.solicitud;
      const inserted = await client.query(
        `INSERT INTO public.solicitudes_acceso_familia
           (telefono, nombres, apellidos, dni, email, estado, consentimiento_en, ultimo_mensaje_en)
         VALUES ($1, $2, $3, $4, $5, 'PENDIENTE', $6, $7)
         ON CONFLICT (telefono) WHERE estado IN ('PENDIENTE', 'PROCESANDO') DO NOTHING
         RETURNING id_solicitud;`,
        [msg.from, s.nombres, s.apellidos, s.dni, s.email, s.consentimiento_en, now],
      );
      if (inserted.rowCount) {
        const solicitudId = Number(inserted.rows[0].id_solicitud);
        const admins = await client.query(`SELECT DISTINCT u.id_usuario FROM public.usuarios u
          JOIN public.usuario_roles ur ON ur.id_usuario = u.id_usuario AND ur.activo = TRUE
          JOIN public.roles r ON r.id_rol = ur.id_rol AND r.nombre_rol = 'ADMIN'
          WHERE u.activo = TRUE;`);
        for (const admin of admins.rows) {
          await emitNotificationEvent(client, {
            userId: Number(admin.id_usuario), preference: null, type: 'SOLICITUD_ACCESO',
            title: 'Nueva solicitud de acceso',
            text: 'Una familia pidió acceso por WhatsApp. Revísala en Solicitudes.',
            solicitudId, eventKey: `solicitud-acceso:${solicitudId}`,
          });
        }
      } else {
        reply = MSG.enRevision;
        finalState = 'FINALIZADA';
        finalData = {};
      }
    }

    await client.query(
      `UPDATE public.whatsapp_conversaciones
          SET estado = $2, datos = $3::jsonb,
              ultimo_mensaje_en = GREATEST(ultimo_mensaje_en, $4)
        WHERE telefono = $1;`,
      [msg.from, finalState, JSON.stringify(finalData), now],
    );

    return commitWithReply(reply);
  } catch (err) {
    await client.query('ROLLBACK;').catch(() => undefined);
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Borra borradores abandonados (> 24 h), wamids (> 7 d),
 * elimina conversaciones abandonadas (> 24 h) sin ninguna solicitud asociada,
 * elimina conversaciones terminales expiradas (cuando no hay solicitud PENDIENTE/PROCESANDO vigente),
 * borra solicitudes RECHAZADAS revisadas hace más que el plazo de retención,
 * y anonimiza solicitudes APROBADAS revisadas hace más que el plazo de retención
 * (nombres, apellidos, email, dni y telefono a NULL).
 */
export async function purgeStaleData(retentionDays = settings.WHATSAPP_RETENTION_DAYS): Promise<void> {
  const client = await pool.connect();
  let discardClient = false;
  let inTransaction = false;
  try {
    await client.query('BEGIN');
    inTransaction = true;
    await client.query(
      `UPDATE public.whatsapp_conversaciones wc
          SET estado = 'INICIO', datos = '{}'::jsonb
        WHERE wc.ultimo_mensaje_en < now() - interval '24 hours'
          AND wc.datos <> '{}'::jsonb
          -- A backlog in the durable queue still needs this conversation context.
          AND NOT EXISTS (
            SELECT 1 FROM public.whatsapp_webhook_inbox pending_inbox
             WHERE pending_inbox.telefono = wc.telefono
               AND pending_inbox.estado IN ('PENDIENTE', 'PROCESANDO', 'REINTENTO')
          );`,
    );
    await client.query(
      `DELETE FROM public.whatsapp_conversaciones wc
        WHERE wc.ultimo_mensaje_en < now() - interval '24 hours'
          AND NOT EXISTS (
            SELECT 1 FROM public.whatsapp_webhook_inbox pending_inbox
             WHERE pending_inbox.telefono = wc.telefono
               AND pending_inbox.estado IN ('PENDIENTE', 'PROCESANDO', 'REINTENTO')
          )
          AND NOT EXISTS (
            SELECT 1 FROM public.solicitudes_acceso_familia s
            WHERE s.telefono = wc.telefono
          );`,
    );
    await client.query(`DELETE FROM public.whatsapp_mensajes_procesados WHERE recibido_en < now() - interval '7 days';`);
    await client.query(
      `UPDATE public.whatsapp_webhook_inbox
          SET estado = 'EXPIRADO', telefono = NULL, texto = NULL, bloqueado_hasta = NULL,
              procesado_en = COALESCE(procesado_en, now())
        WHERE estado IN ('PENDIENTE', 'PROCESANDO', 'REINTENTO', 'FALLIDO')
          AND expira_en <= now();`,
    );
    await client.query(
      `DELETE FROM public.whatsapp_webhook_inbox
        WHERE estado IN ('PROCESADO', 'FALLIDO', 'EXPIRADO')
          AND recibido_en < now() - interval '7 days';`,
    );
    await client.query(
      `UPDATE public.whatsapp_delivery_outbox
          SET estado = 'EXPIRADO', telefono = NULL, texto = NULL, bloqueado_hasta = NULL
        WHERE estado IN ('PENDIENTE', 'ENVIANDO', 'REINTENTO', 'FALLIDO')
          AND expira_en <= now();`,
    );
    await client.query(
      `DELETE FROM public.whatsapp_delivery_outbox
        WHERE estado IN ('ENVIADO', 'FALLIDO', 'EXPIRADO')
          AND creado_en < now() - interval '7 days';`,
    );

    // Eliminar conversaciones asociadas antes de borrar RECHAZADAS o anonimizar telefono en APROBADAS.
    await client.query(
      `DELETE FROM public.whatsapp_conversaciones wc
        WHERE EXISTS (
          SELECT 1 FROM public.solicitudes_acceso_familia s
          WHERE s.telefono = wc.telefono
            AND s.estado IN ('RECHAZADA', 'APROBADA')
            AND s.revisado_en IS NOT NULL
            AND s.revisado_en < now() - ($1 * interval '1 day')
        )
        AND NOT EXISTS (
          SELECT 1 FROM public.solicitudes_acceso_familia active
          WHERE active.telefono = wc.telefono
            AND active.estado IN ('PENDIENTE', 'PROCESANDO')
        )
        AND NOT EXISTS (
          SELECT 1 FROM public.whatsapp_webhook_inbox pending_inbox
          WHERE pending_inbox.telefono = wc.telefono
            AND pending_inbox.estado IN ('PENDIENTE', 'PROCESANDO', 'REINTENTO')
        );`,
      [retentionDays],
    );

    await client.query(
      `DELETE FROM public.solicitudes_acceso_familia
        WHERE estado = 'RECHAZADA'
          AND revisado_en IS NOT NULL
          AND revisado_en < now() - ($1 * interval '1 day');`,
      [retentionDays],
    );

    await client.query(
      `UPDATE public.solicitudes_acceso_familia
        SET nombres = NULL, apellidos = NULL, email = NULL, dni = NULL, telefono = NULL
        WHERE estado = 'APROBADA'
          AND (
            nombres IS NOT NULL
            OR apellidos IS NOT NULL
            OR email IS NOT NULL
            OR dni IS NOT NULL
            OR telefono IS NOT NULL
          )
          AND revisado_en IS NOT NULL
          AND revisado_en < now() - ($1 * interval '1 day');`,
      [retentionDays],
    );

    // Purga de transcripciones de juego (mundo VOZ) mayores a 30 días:
    // elimina únicamente el campo JSONB 'respuestas' conservando progreso, puntaje y estrellas.
    await client.query(
      `UPDATE public.resultados_nivel r
          SET detalle_resultados = r.detalle_resultados - 'respuestas'
         FROM public.niveles n
         JOIN public.mundos m ON m.id_mundo = n.id_mundo
         JOIN public.actividades a ON a.id_actividad = m.id_actividad
        WHERE r.id_nivel = n.id_nivel
          AND a.codigo_juego = 'VOZ'
          AND r.detalle_resultados ? 'respuestas'
          AND r.fecha_realizacion < now() - interval '30 days';`,
    );

    // Purga de transcripciones clínicas (tentativa y revisada) mayores a 30 días:
    // establece NULL únicamente en transcripcion_detectada y transcripcion_revisada,
    // conservando la evaluación, observaciones, indicadores y reportes.
    await client.query(
      `UPDATE public.evaluaciones_fonologicas
          SET transcripcion_detectada = NULL,
              transcripcion_revisada = NULL
        WHERE origen_evaluacion = 'CLINICO'
          AND fecha_registro < now() - interval '30 days'
          AND (transcripcion_detectada IS NOT NULL OR transcripcion_revisada IS NOT NULL);`,
    );

    await client.query('COMMIT');
    inTransaction = false;

    // Purga de adjuntos y mensajes de AshaKids mayores a 30 días desde fecha_envio:
    // se ejecuta en una segunda transacción separada (BEGIN/COMMIT) mediante la función
    // SECURITY DEFINER public.purge_stale_mensajes(), ya que mensajes y mensaje_adjuntos
    // tienen RLS sin política DELETE para ashakids_runtime. Así, si la rutina falta o falla,
    // las purgas anteriores ya quedaron confirmadas y solo se revierte esta segunda transacción.
    // La función elimina primero mensaje_adjuntos y luego mensajes con corte fijo de 30 días,
    // conservando metadata de conversaciones y notificaciones genéricas.
    await client.query('BEGIN');
    inTransaction = true;
    await client.query('SELECT public.purge_stale_mensajes();');
    await client.query('COMMIT');
    inTransaction = false;
  } catch (error) {
    if (inTransaction) {
      try {
        await client.query('ROLLBACK');
      } catch {
        discardClient = true;
      }
    }
    throw error;
  } finally {
    client.release(discardClient);
  }
}
