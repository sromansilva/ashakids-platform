import { pool } from '../../core/database.js';
import { settings } from '../../core/config.js';
import { purgeStaleData } from './whatsapp.conversation.js';
import { processWhatsAppQueueOnce } from './whatsapp.queue.js';

const SCHEDULER_LOCK_A = 8612;
const SCHEDULER_LOCK_B = 4;
const POLL_MS = 60 * 60 * 1000; // 1 hora
const DELIVERY_POLL_MS = 2_000;

function safeSchedulerErrorCode(error: unknown): string {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === 'string' && /^[A-Z0-9_-]{1,32}$/i.test(code)
    ? code
    : 'SCHEDULER_ERROR';
}

export interface SchedulerReadinessStatus {
  enabled: boolean;
  running: boolean;
  healthy: boolean | null;
}

export interface WhatsAppSchedulerReadinessStatus {
  retention: SchedulerReadinessStatus;
  delivery: SchedulerReadinessStatus;
}

/**
 * Planificador periódico de purga y retención de datos de WhatsApp:
 * - Borra borradores abandonados (> 24 h)
 * - Borra identificadores de mensajes procesados (> 7 d)
 * - Borra solicitudes rechazadas vencidas (> WHATSAPP_RETENTION_DAYS)
 * - Anonimiza solicitudes aprobadas vencidas (> WHATSAPP_RETENTION_DAYS)
 * - Elimina el campo JSONB de respuestas/transcripción de intentos del mundo VOZ (> 30 días),
 *   conservando el progreso, puntaje y estrellas del juego
 * - Limpia transcripciones (tentativa y revisada) de evaluaciones fonológicas clínicas (> 30 días),
 *   conservando la evaluación, observaciones, indicadores y reportes
 *
 * Funciona de manera independiente a si WHATSAPP_ENABLED está activo o no,
 * asegurando la higiene y privacidad de datos históricos.
 */
export class WhatsAppRetentionScheduler {
  private timer: ReturnType<typeof setInterval> | null = null;
  private deliveryTimer: ReturnType<typeof setInterval> | null = null;
  private inFlight: Promise<void> | null = null;
  private deliveryInFlight: Promise<void> | null = null;
  private lastRetentionRunSucceeded: boolean | null = null;
  private lastDeliveryRunSucceeded: boolean | null = null;

  getReadinessStatus(): WhatsAppSchedulerReadinessStatus {
    return {
      retention: {
        enabled: this.timer !== null,
        running: this.inFlight !== null,
        healthy: this.lastRetentionRunSucceeded,
      },
      delivery: {
        enabled: this.deliveryTimer !== null,
        running: this.deliveryInFlight !== null,
        healthy: this.lastDeliveryRunSucceeded,
      },
    };
  }

  start(): void {
    if (!this.timer) {
      void this.runOnce();
      this.timer = setInterval(() => void this.runOnce(), POLL_MS);
      this.timer.unref?.();
    }
    if (!this.deliveryTimer && settings.WHATSAPP_ENABLED) {
      void this.runDeliveryOnce();
      this.deliveryTimer = setInterval(() => void this.runDeliveryOnce(), DELIVERY_POLL_MS);
      this.deliveryTimer.unref?.();
    }
  }

  async stop(): Promise<void> {
    if (this.timer) clearInterval(this.timer);
    if (this.deliveryTimer) clearInterval(this.deliveryTimer);
    this.timer = null;
    this.deliveryTimer = null;
    await Promise.all([this.inFlight, this.deliveryInFlight]);
  }

  runOnce(): Promise<void> | null {
    if (this.inFlight) return this.inFlight;
    this.inFlight = this.execute()
      .catch((error) => {
        this.lastRetentionRunSucceeded = false;
        console.warn('[WhatsAppRetentionScheduler] Error en ciclo de purga de retención:', safeSchedulerErrorCode(error));
      })
      .finally(() => {
        this.inFlight = null;
      });
    return this.inFlight;
  }

  runDeliveryOnce(): Promise<void> | null {
    if (this.deliveryInFlight) return this.deliveryInFlight;
    this.deliveryInFlight = processWhatsAppQueueOnce()
      .then(() => {
        this.lastDeliveryRunSucceeded = true;
      })
      .catch((error) => {
        this.lastDeliveryRunSucceeded = false;
        const safeCode = safeSchedulerErrorCode(error);
        console.error('[WhatsAppQueue] Falló un ciclo de entrega', safeCode === 'SCHEDULER_ERROR' ? 'QUEUE_ERROR' : safeCode);
      })
      .finally(() => {
        this.deliveryInFlight = null;
      });
    return this.deliveryInFlight;
  }

  private async execute(): Promise<void> {
    let client;
    let locked = false;
    let succeeded = false;
    try {
      client = await pool.connect();
      const lockResult = await client.query<{ locked: boolean }>(
        'SELECT pg_try_advisory_lock($1, $2) AS locked;',
        [SCHEDULER_LOCK_A, SCHEDULER_LOCK_B],
      );
      locked = Boolean(lockResult.rows[0]?.locked);
      // Otro proceso puede poseer el lock y ejecutar el mismo trabajo.
      if (!locked) {
        succeeded = true;
        return;
      }

      await purgeStaleData();
      succeeded = true;
    } catch (error) {
      console.error('[WhatsAppRetentionScheduler] No se pudo ejecutar la purga de retención:', safeSchedulerErrorCode(error));
    } finally {
      this.lastRetentionRunSucceeded = succeeded;
      if (client) {
        if (locked) {
          try {
            await client.query('SELECT pg_advisory_unlock($1, $2);', [SCHEDULER_LOCK_A, SCHEDULER_LOCK_B]);
          } catch {
            this.lastRetentionRunSucceeded = false;
            console.error('[WhatsAppRetentionScheduler] No se pudo liberar el bloqueo del planificador.');
          }
        }
        client.release();
      }
    }
  }
}

export const whatsAppRetentionScheduler = new WhatsAppRetentionScheduler();
