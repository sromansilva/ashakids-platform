import { pool } from '../../core/database.js';

/** Creates the family account deactivation request table during bootstrap. */
export async function migratePadreSchema(): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN;');
    await client.query(`
      CREATE TABLE IF NOT EXISTS public.solicitudes_baja_cuenta (
        id_solicitud SERIAL PRIMARY KEY,
        id_usuario INTEGER NOT NULL REFERENCES public.usuarios(id_usuario) ON DELETE CASCADE,
        estado VARCHAR(20) NOT NULL DEFAULT 'PENDIENTE',
        fecha_solicitud TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
    await client.query('COMMIT;');
  } catch (error) {
    await client.query('ROLLBACK;').catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}
