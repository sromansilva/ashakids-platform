import pg from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { X509Certificate } from 'node:crypto';
import { createSecureContext } from 'node:tls';
import { settings } from './config.js';

const { Pool } = pg;

export type DatabaseSslConfig = false | { rejectUnauthorized: true; ca?: string };

/** Crea las opciones TLS que usa el pool y conserva la validación de certificados. */
export function createDatabaseSslConfig(enabled: boolean, caPem?: string): DatabaseSslConfig {
  if (!enabled) return false;
  const ca = caPem?.trim();
  if (ca) {
    const certificatePattern = /-----BEGIN CERTIFICATE-----[\s\S]*?-----END CERTIFICATE-----/g;
    const certificateBlocks = [...ca.matchAll(certificatePattern)].map(([block]) => block);
    const extraMaterial = ca.replace(certificatePattern, '').trim();
    if (!certificateBlocks.length || extraMaterial) {
      throw new TypeError('DB_SSL_CA_PEM debe contener un certificado CA en formato PEM.');
    }
    for (const block of certificateBlocks) new X509Certificate(block);
    createSecureContext({ ca });
  }
  return {
    rejectUnauthorized: true,
    ...(ca ? { ca } : {}),
  };
}

const sslConfig = createDatabaseSslConfig(settings.DB_SSL_ENABLED, settings.DB_SSL_CA_PEM);

export const pool = new Pool({
  host: settings.DB_HOST,
  port: settings.DB_PORT,
  database: settings.DB_NAME,
  user: settings.DB_USER,
  password: settings.DB_PASSWORD,
  ssl: sslConfig,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
  ...(settings.DEVELOPMENT_READ_ONLY ? { options: '-c default_transaction_read_only=on' } : {}),
});

pool.on('error', (err) => {
  console.warn('[Database Pool] Idle client connection drop caught:', err instanceof Error ? err.message : String(err));
});

export const db = drizzle(pool);

export async function testDatabaseConnection(): Promise<boolean> {
  try {
    const res = await pool.query('SELECT 1 as connected;');
    return res.rows.length > 0;
  } catch (err) {
    console.warn('[Database] PostgreSQL connection error:', err instanceof Error ? err.message : err);
    return false;
  }
}
