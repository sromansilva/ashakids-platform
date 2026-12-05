import { createHash } from 'node:crypto';
import type { Request, RequestHandler } from 'express';
import { pool } from '../database.js';

interface RateLimitRow {
  request_count: number;
  expires_at: Date | string;
}

const CLEANUP_INTERVAL_MS = 5 * 60_000;
let cleanupTimerStarted = false;

/**
 * Elimina buckets expirados en segundo plano. Cada instancia puede hacer limpieza;
 * el DELETE es idempotente y la tabla compartida conserva el límite entre procesos.
 */
function startExpiredBucketCleanup(): void {
  if (cleanupTimerStarted) return;
  cleanupTimerStarted = true;

  const cleanupTimer = setInterval(() => {
    void pool.query(`
      DELETE FROM public.api_rate_limit_buckets
      WHERE bucket_key IN (
        SELECT bucket_key
        FROM public.api_rate_limit_buckets
        WHERE expires_at <= NOW()
        ORDER BY expires_at
        LIMIT 1000
      );
    `).catch(() => {
      // La limpieza es oportunista: el control del límite usa expiración en el upsert.
    });
  }, CLEANUP_INTERVAL_MS);
  cleanupTimer.unref();
}

export interface RateLimitOptions {
  scope?: (req: Request) => string | null | undefined;
}

function getPseudonymousBucketKey(req: Request, scope?: string): string {
  const endpoint = `${req.baseUrl}${req.path}`.replace(/\/{2,}/g, '/').toLowerCase();
  if (scope) {
    return createHash('sha256').update(`${endpoint}\nscope:${scope}`).digest('hex');
  }
  const clientAddress = req.ip || req.socket.remoteAddress || 'unknown';
  return createHash('sha256').update(`${endpoint}\n${clientAddress}`).digest('hex');
}

/**
 * Límite compartido por las instancias del backend mediante PostgreSQL.
 * Si el almacenamiento no responde, se falla cerrado con 503 para que la
 * protección no se convierta silenciosamente en un límite por proceso.
 */
export function rateLimit(max: number, windowMs: number, options?: RateLimitOptions): RequestHandler {
  if (!Number.isSafeInteger(max) || max < 1) throw new RangeError('max debe ser un entero positivo');
  if (!Number.isSafeInteger(windowMs) || windowMs < 1) throw new RangeError('windowMs debe ser un entero positivo');

  startExpiredBucketCleanup();

  return (req, res, next) => {
    let resolvedScope: string | undefined;
    if (options?.scope) {
      const rawScope = options.scope(req);
      if (typeof rawScope !== 'string' || rawScope.trim().length === 0) {
        next();
        return;
      }
      resolvedScope = rawScope.trim();
    }
    const bucketKey = getPseudonymousBucketKey(req, resolvedScope);
    void pool.query<RateLimitRow>(`
      INSERT INTO public.api_rate_limit_buckets AS current_bucket
        (bucket_key, request_count, window_started_at, expires_at)
      VALUES ($1, 1, NOW(), NOW() + ($2::bigint * INTERVAL '1 millisecond'))
      ON CONFLICT (bucket_key) DO UPDATE SET
        request_count = CASE
          WHEN current_bucket.expires_at <= NOW() THEN 1
          ELSE current_bucket.request_count + 1
        END,
        window_started_at = CASE
          WHEN current_bucket.expires_at <= NOW() THEN NOW()
          ELSE current_bucket.window_started_at
        END,
        expires_at = CASE
          WHEN current_bucket.expires_at <= NOW() THEN NOW() + ($2::bigint * INTERVAL '1 millisecond')
          ELSE current_bucket.expires_at
        END
      RETURNING request_count, expires_at;
    `, [bucketKey, windowMs]).then(({ rows }) => {
      const row = rows[0];
      if (!row || !Number.isFinite(Number(row.request_count))) {
        res.status(503).json({ detail: 'El control de solicitudes no está disponible.', error: 'RATE_LIMIT_UNAVAILABLE' });
        return;
      }

      const requestCount = Number(row.request_count);
      if (requestCount > max) {
        const expiresAt = new Date(row.expires_at).getTime();
        const retryAfterSeconds = Number.isFinite(expiresAt)
          ? Math.max(1, Math.ceil((expiresAt - Date.now()) / 1000))
          : Math.ceil(windowMs / 1000);
        res.setHeader('Retry-After', String(retryAfterSeconds));
        res.status(429).json({ detail: 'Demasiadas solicitudes. Inténtalo más tarde.', error: 'RATE_LIMIT_EXCEEDED' });
        return;
      }

      next();
    }).catch(() => {
      res.status(503).json({ detail: 'El control de solicitudes no está disponible.', error: 'RATE_LIMIT_UNAVAILABLE' });
    });
  };
}
