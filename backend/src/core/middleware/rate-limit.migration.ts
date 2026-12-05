import { pool } from '../database.js';

/** Crea el almacenamiento compartido usado por el rate limiter del API. */
export async function migrateRateLimitBuckets(): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN;');
    await client.query(`
      CREATE TABLE IF NOT EXISTS public.api_rate_limit_buckets (
        bucket_key character(64) PRIMARY KEY CHECK (bucket_key ~ '^[0-9a-f]{64}$'),
        request_count integer NOT NULL CHECK (request_count > 0),
        window_started_at timestamptz NOT NULL,
        expires_at timestamptz NOT NULL
      );
      CREATE INDEX IF NOT EXISTS api_rate_limit_buckets_expires_idx
        ON public.api_rate_limit_buckets (expires_at);
    `);
    await client.query('COMMIT;');
  } catch (error) {
    await client.query('ROLLBACK;').catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}
