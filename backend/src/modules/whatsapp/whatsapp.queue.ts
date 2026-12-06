import { pool } from '../../core/database.js';
import { WhatsAppService } from '../../infrastructure/whatsapp/whatsapp.service.js';
import { applyIncomingMessage, type IncomingMessage } from './whatsapp.conversation.js';

const LEASE_MS = 2 * 60 * 1000;
const MAX_RETRY_DELAY_SECONDS = 5 * 60;
const BATCH_SIZE = 20;
const MAX_INBOX_ATTEMPTS = 8;

interface InboxRow {
  wamid: string;
  telefono: string;
  texto: string | null;
  recibido_en: Date | string;
  intentos: number;
}

interface OutboxRow {
  clave_idempotencia: string;
  telefono: string;
  texto: string;
  intentos: number;
}

function asDate(value: Date | string): Date {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? new Date() : date;
}

function retryDelaySeconds(attempts: number): number {
  return Math.min(MAX_RETRY_DELAY_SECONDS, 2 ** Math.min(Math.max(attempts, 1), 8));
}

function safeErrorCode(error: unknown): string {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === 'string' && /^[A-Z0-9_-]{1,32}$/i.test(code) ? code : 'PROCESSING_ERROR';
}

/** Persiste únicamente wamid, remitente, texto limitado y fecha; nunca el webhook crudo. */
export async function persistIncomingMessages(messages: IncomingMessage[]): Promise<void> {
  if (messages.length === 0) return;

  const receivedAt = new Date();
  const rows = messages.map((message, ordenLote) => {
    const parsed = message.receivedAt ? new Date(message.receivedAt) : receivedAt;
    const validReceivedAt = Number.isNaN(parsed.getTime()) ? receivedAt : parsed;
    return {
      wamid: message.wamid.slice(0, 255),
      telefono: message.from,
      texto: message.text?.slice(0, 500) ?? null,
      recibido_en: validReceivedAt.toISOString(),
      orden_lote: ordenLote,
    };
  });

  const client = await pool.connect();
  let discardClient = false;
  try {
    await client.query('BEGIN;');
    await client.query(
      `INSERT INTO public.whatsapp_webhook_inbox
         (wamid, telefono, texto, recibido_en, expira_en)
       SELECT incoming.wamid, incoming.telefono, incoming.texto,
              incoming.recibido_en, 'infinity'::timestamptz
         FROM jsonb_to_recordset($1::jsonb) AS incoming(
           wamid text, telefono text, texto text,
           recibido_en timestamptz, orden_lote bigint
         )
       ORDER BY incoming.orden_lote
       ON CONFLICT (wamid) DO NOTHING
       RETURNING recibido_secuencia;`,
      [JSON.stringify(rows)],
    );
    await client.query('COMMIT;');
  } catch (error) {
    try {
      await client.query('ROLLBACK;');
    } catch {
      discardClient = true;
    }
    throw error;
  } finally {
    client.release(discardClient);
  }
}

async function expireSensitivePayloads(): Promise<void> {
  await pool.query(
    `UPDATE public.whatsapp_delivery_outbox
        SET estado = 'EXPIRADO', telefono = NULL, texto = NULL, bloqueado_hasta = NULL
      WHERE estado IN ('PENDIENTE', 'ENVIANDO', 'REINTENTO', 'FALLIDO')
        AND expira_en <= now();`,
  );
}

async function claimInboxMessage(): Promise<InboxRow | null> {
  const result = await pool.query<InboxRow>(
    `WITH candidate AS (
       SELECT item.wamid
         FROM public.whatsapp_webhook_inbox item
        WHERE item.telefono IS NOT NULL
          AND item.disponible_en <= now()
          AND (
            item.estado IN ('PENDIENTE', 'REINTENTO')
            OR (item.estado = 'PROCESANDO' AND item.bloqueado_hasta <= now())
          )
          AND NOT EXISTS (
            SELECT 1
              FROM public.whatsapp_webhook_inbox earlier
             WHERE earlier.telefono = item.telefono
               AND earlier.estado IN ('PENDIENTE', 'PROCESANDO', 'REINTENTO')
               AND earlier.recibido_secuencia < item.recibido_secuencia
          )
        ORDER BY item.recibido_secuencia
        LIMIT 1
        FOR UPDATE SKIP LOCKED
     )
     UPDATE public.whatsapp_webhook_inbox item
        SET estado = 'PROCESANDO', intentos = item.intentos + 1,
            bloqueado_hasta = now() + ($1 * interval '1 millisecond'),
            ultimo_error_codigo = NULL
       FROM candidate
      WHERE item.wamid = candidate.wamid
     RETURNING item.wamid, item.telefono, item.texto, item.recibido_en, item.intentos;`,
    [LEASE_MS],
  );
  return result.rows[0] ?? null;
}

async function finishInboxMessage(wamid: string): Promise<void> {
  await pool.query(
    `UPDATE public.whatsapp_webhook_inbox
        SET estado = 'PROCESADO', telefono = NULL, texto = NULL,
            bloqueado_hasta = NULL, procesado_en = now(), ultimo_error_codigo = NULL
      WHERE wamid = $1 AND estado = 'PROCESANDO';`,
    [wamid],
  );
}

async function retryInboxMessage(message: InboxRow, error: unknown): Promise<void> {
  const errorCode = safeErrorCode(error);
  if (message.intentos >= MAX_INBOX_ATTEMPTS) {
    const result = await pool.query(
      `UPDATE public.whatsapp_webhook_inbox
          SET estado = 'FALLIDO', bloqueado_hasta = NULL, ultimo_error_codigo = $2
        WHERE wamid = $1 AND estado = 'PROCESANDO' AND intentos = $3
        RETURNING 1;`,
      [message.wamid, errorCode, message.intentos],
    );
    if ((result.rowCount ?? 0) > 0) {
      console.error('[WhatsAppQueue] Mensaje entrante agotó los intentos y pasó a FALLIDO', errorCode);
    }
    return;
  }

  await pool.query(
    `UPDATE public.whatsapp_webhook_inbox
        SET estado = 'REINTENTO',
            disponible_en = now() + ($2 * interval '1 second'),
            bloqueado_hasta = NULL,
            ultimo_error_codigo = $3
      WHERE wamid = $1 AND estado = 'PROCESANDO' AND intentos = $4;`,
    [message.wamid, retryDelaySeconds(message.intentos), errorCode, message.intentos],
  );
}

async function failExhaustedInboxMessages(): Promise<void> {
  const result = await pool.query(
    `UPDATE public.whatsapp_webhook_inbox
        SET estado = 'FALLIDO', bloqueado_hasta = NULL,
            ultimo_error_codigo = COALESCE(ultimo_error_codigo, 'MAX_ATTEMPTS')
      WHERE intentos >= $1
        AND estado IN ('PENDIENTE', 'REINTENTO')
      RETURNING 1;`,
    [MAX_INBOX_ATTEMPTS],
  );
  if ((result.rowCount ?? 0) > 0) {
    console.error('[WhatsAppQueue] Mensajes entrantes agotados pasaron a FALLIDO', result.rowCount, 'MAX_ATTEMPTS');
  }
}

async function processInboxBatch(): Promise<void> {
  for (let index = 0; index < BATCH_SIZE; index += 1) {
    const message = await claimInboxMessage();
    if (!message) return;

    const receivedAt = asDate(message.recibido_en);
    const normalized: IncomingMessage = {
      wamid: message.wamid,
      from: message.telefono,
      text: message.texto,
      receivedAt: receivedAt.toISOString(),
    };

    try {
      // El estado del bot, la solicitud y la respuesta pendiente se confirman juntos.
      // Si el worker cae antes de cerrar inbox, el wamid evita repetir los cambios.
      await applyIncomingMessage(normalized, receivedAt);
      await finishInboxMessage(message.wamid);
    } catch (error) {
      await retryInboxMessage(message, error);
      console.error('[WhatsAppQueue] No se pudo procesar un mensaje entrante', safeErrorCode(error));
    }
  }
}

async function claimOutboxMessage(): Promise<OutboxRow | null> {
  const result = await pool.query<OutboxRow>(
    `WITH candidate AS (
       SELECT item.clave_idempotencia
         FROM public.whatsapp_delivery_outbox item
        WHERE item.telefono IS NOT NULL
          AND item.texto IS NOT NULL
          AND item.expira_en > now()
          AND item.disponible_en <= now()
          AND (
            item.estado IN ('PENDIENTE', 'REINTENTO')
            OR (item.estado = 'ENVIANDO' AND item.bloqueado_hasta <= now())
          )
          AND NOT EXISTS (
            SELECT 1
              FROM public.whatsapp_delivery_outbox earlier
             WHERE earlier.telefono = item.telefono
               AND earlier.estado IN ('PENDIENTE', 'ENVIANDO', 'REINTENTO')
               AND earlier.expira_en > now()
               AND (earlier.creado_en, earlier.clave_idempotencia) <
                   (item.creado_en, item.clave_idempotencia)
          )
        ORDER BY item.creado_en, item.clave_idempotencia
        LIMIT 1
        FOR UPDATE SKIP LOCKED
     )
     UPDATE public.whatsapp_delivery_outbox item
        SET estado = 'ENVIANDO', intentos = item.intentos + 1,
            bloqueado_hasta = now() + ($1 * interval '1 millisecond'),
            ultimo_error_codigo = NULL
       FROM candidate
      WHERE item.clave_idempotencia = candidate.clave_idempotencia
     RETURNING item.clave_idempotencia, item.telefono, item.texto, item.intentos;`,
    [LEASE_MS],
  );
  return result.rows[0] ?? null;
}

async function deliverOutboxBatch(): Promise<void> {
  if (!WhatsAppService.isConfigured()) return;

  for (let index = 0; index < BATCH_SIZE; index += 1) {
    const message = await claimOutboxMessage();
    if (!message) return;

    let sent = false;
    let errorCode = 'PROVIDER_ERROR';
    try {
      const result = await WhatsAppService.sendText(message.telefono, message.texto);
      sent = result.success;
      errorCode = result.status;
    } catch (error) {
      errorCode = safeErrorCode(error);
    }

    if (sent) {
      await pool.query(
        `UPDATE public.whatsapp_delivery_outbox
            SET estado = 'ENVIADO', telefono = NULL, texto = NULL,
                bloqueado_hasta = NULL, enviado_en = now(), ultimo_error_codigo = NULL
          WHERE clave_idempotencia = $1 AND estado = 'ENVIANDO';`,
        [message.clave_idempotencia],
      );
      continue;
    }

    const expired = await pool.query(
      `UPDATE public.whatsapp_delivery_outbox
          SET estado = 'REINTENTO',
              disponible_en = now() + ($2 * interval '1 second'),
              bloqueado_hasta = NULL, ultimo_error_codigo = $3
        WHERE clave_idempotencia = $1 AND estado = 'ENVIANDO'
          AND expira_en > now()
        RETURNING clave_idempotencia;`,
      [message.clave_idempotencia, retryDelaySeconds(message.intentos), errorCode],
    );
    if (expired.rowCount === 0) {
      await pool.query(
        `UPDATE public.whatsapp_delivery_outbox
            SET estado = 'EXPIRADO', telefono = NULL, texto = NULL,
                bloqueado_hasta = NULL, ultimo_error_codigo = $2
          WHERE clave_idempotencia = $1 AND estado = 'ENVIANDO';`,
        [message.clave_idempotencia, errorCode],
      );
      continue;
    }

    console.error('[WhatsAppQueue] No se pudo enviar una respuesta del bot', errorCode);
  }
}

/** Procesa inbox/outbox con filas bloqueadas por lease y reintentos idempotentes en BD. */
export async function processWhatsAppQueueOnce(): Promise<void> {
  await expireSensitivePayloads();
  await failExhaustedInboxMessages();
  await processInboxBatch();
  await deliverOutboxBatch();
}
