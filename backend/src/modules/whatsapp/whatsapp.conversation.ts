import { emitNotificationEvent } from '../notificaciones/notification-events.js';
import { pool } from '../../core/database.js';
import { settings } from '../../core/config.js';
import { WhatsAppService } from '../../infrastructure/whatsapp/whatsapp.service.js';
import { MSG, normalizeCommand, processMessage, type BotDraft, type BotState } from './whatsapp.bot.js';

export interface IncomingMessage {
  wamid: string;
  /** Teléfono (`from` de Meta). Nunca proviene de datos escritos por el cliente. */
  from: string;
  /** Texto del mensaje o null si no es de tipo texto. */
  text: string | null;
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
 * SELECT ... FOR UPDATE, avanza la máquina de estados y devuelve la respuesta a enviar
 * (o null si el mensaje ya estaba procesado). Los fallos del proveedor no se manejan aquí.
 */
export async function applyIncomingMessage(msg: IncomingMessage, now = new Date()): Promise<string | null> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN;');

    const dedupe = await client.query(
      `INSERT INTO public.whatsapp_mensajes_procesados (wamid) VALUES ($1)
       ON CONFLICT (wamid) DO NOTHING RETURNING wamid;`,
      [msg.wamid],
    );
    if (dedupe.rowCount === 0) {
      await client.query('ROLLBACK;');
      return null;
    }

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
          `UPDATE public.whatsapp_conversaciones SET estado = 'INICIO', datos = '{}'::jsonb, ultimo_mensaje_en = $2 WHERE telefono = $1;`,
          [msg.from, now],
        );
        await client.query('COMMIT;');
        return MSG.cancelado;
      }
      if (latestEstado === 'PROCESANDO') {
        await client.query(
          `UPDATE public.solicitudes_acceso_familia SET ultimo_mensaje_en = $2
            WHERE telefono = $1 AND estado = 'PROCESANDO';`,
          [msg.from, now],
        );
        await client.query(
          `UPDATE public.whatsapp_conversaciones SET ultimo_mensaje_en = $2 WHERE telefono = $1;`,
          [msg.from, now],
        );
        await client.query('COMMIT;');
        return MSG.noCancelableEnRevision;
      }
      if (latestEstado === 'APROBADA') {
        await client.query(
          `UPDATE public.whatsapp_conversaciones SET ultimo_mensaje_en = $2 WHERE telefono = $1;`,
          [msg.from, now],
        );
        await client.query('COMMIT;');
        return MSG.noCancelableAprobada;
      }
    }

    if (latestEstado === 'PENDIENTE' || latestEstado === 'PROCESANDO' || latestEstado === 'APROBADA') {
      if (latestEstado !== 'APROBADA') {
        // Mantiene viva la ventana de 24 h de WhatsApp mientras la solicitud esté abierta.
        await client.query(
          `UPDATE public.solicitudes_acceso_familia SET ultimo_mensaje_en = $2
            WHERE telefono = $1 AND estado IN ('PENDIENTE', 'PROCESANDO');`,
          [msg.from, now],
        );
      }
      await client.query(`UPDATE public.whatsapp_conversaciones SET ultimo_mensaje_en = $2 WHERE telefono = $1;`, [msg.from, now]);
      await client.query('COMMIT;');
      return latestEstado === 'APROBADA' ? MSG.aprobada : MSG.enRevision;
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
          SET estado = $2, datos = $3::jsonb, ultimo_mensaje_en = $4
        WHERE telefono = $1;`,
      [msg.from, finalState, JSON.stringify(finalData), now],
    );

    await client.query('COMMIT;');
    return reply;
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
  try {
    await client.query('BEGIN');
    await client.query(
      `UPDATE public.whatsapp_conversaciones SET estado = 'INICIO', datos = '{}'::jsonb
        WHERE ultimo_mensaje_en < now() - interval '24 hours' AND datos <> '{}'::jsonb;`,
    );
    await client.query(
      `DELETE FROM public.whatsapp_conversaciones wc
        WHERE wc.ultimo_mensaje_en < now() - interval '24 hours'
          AND NOT EXISTS (
            SELECT 1 FROM public.solicitudes_acceso_familia s
            WHERE s.telefono = wc.telefono
          );`,
    );
    await client.query(`DELETE FROM public.whatsapp_mensajes_procesados WHERE recibido_en < now() - interval '7 days';`);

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
    await client.query('COMMIT');
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch {
      discardClient = true;
    }
    throw error;
  } finally {
    client.release(discardClient);
  }
}

/** Procesa y responde un mensaje. Nunca lanza y nunca registra contenido personal. */
export async function handleIncomingMessage(msg: IncomingMessage): Promise<void> {
  try {
    const reply = await applyIncomingMessage(msg);
    if (reply) await WhatsAppService.sendText(msg.from, reply);
  } catch (err) {
    const code = (err as { code?: string } | null)?.code;
    console.error('[WhatsApp] No se pudo procesar un mensaje entrante', code ? `(código ${code})` : '');
  }
}
