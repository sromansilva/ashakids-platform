import { app } from './app.js';
import { settings } from './core/config.js';
import { pool } from './core/database.js';
import { inspectDatabaseReadiness } from './core/database-readiness.js';
import { migrateIncidencias } from './modules/incidencias/incidencias.migration.js';
import { seedIncidencias } from './modules/incidencias/incidencias.seed.js';
import { migrateTerapeutaProfile } from './modules/terapeuta/terapeuta-profile.migration.js';
import { migrateClinicaSchema } from './modules/clinica/clinica.migration.js';
import { migrateNotificacionesSchema } from './modules/notificaciones/notificaciones.migration.js';
import { migrateWhatsApp } from './modules/whatsapp/whatsapp.migration.js';
import { appointmentReminderScheduler } from './modules/notificaciones/recordatorios.scheduler.js';
import { whatsAppRetentionScheduler } from './modules/whatsapp/whatsapp.scheduler.js';
import { migrateSoporteSchema } from './modules/soporte/soporte.migration.js';
import { migrateAuthSecurity } from './modules/auth/auth.migration.js';
import { migrateRateLimitBuckets } from './core/middleware/rate-limit.migration.js';
import { migratePadreSchema } from './modules/padre/padre.migration.js';

let server: ReturnType<typeof app.listen> | undefined;
let shutdownRequested = false;

async function startServer(): Promise<void> {
  try {
    if (!settings.DEVELOPMENT_READ_ONLY && !settings.DEVELOPMENT_SKIP_BOOTSTRAP) {
      await migrateIncidencias();
      await migrateTerapeutaProfile();
      await migrateClinicaSchema();
      await migrateWhatsApp();
      await migrateNotificacionesSchema();
      await migrateSoporteSchema();
      await migrateAuthSecurity();
      await migratePadreSchema();
      await migrateRateLimitBuckets();
      if (process.env.SEED_DEMO_INCIDENCIAS === 'true' && settings.ENVIRONMENT !== 'production') {
        await seedIncidencias();
      }
    }
  } catch (err: unknown) {
    const isPermissionError =
      typeof err === 'object' &&
      err !== null &&
      'code' in err &&
      (err as { code: string }).code === '42501';
    if (isPermissionError) {
      console.warn('[Bootstrap] DDL no autorizado; se validará el esquema existente con una consulta de solo lectura.');
    } else {
      console.error('[Bootstrap] No se pudo completar el esquema requerido; el servidor no iniciará.');
      await pool.end();
      process.exitCode = 1;
      return;
    }
  }

  // Always verify the expected schema after migrations or an explicit bootstrap skip.
  // A DDL permission error is tolerated only when this read-only contract succeeds.
  const databaseReadiness = await inspectDatabaseReadiness();
  if (!databaseReadiness.databaseConnected || !databaseReadiness.schemaReady) {
    console.error('[Readiness] No se pudo validar el esquema requerido; el servidor no iniciará.');
    await pool.end();
    process.exitCode = 1;
    return;
  }

  if (shutdownRequested) {
    await pool.end();
    return;
  }
  server = app.listen(settings.PORT, settings.HOST, () => {
    console.log(`🚀 ASHAKids TypeScript Backend listening on http://${settings.HOST}:${settings.PORT}`);
    console.log(`📁 Modular Layered Architecture enabled.`);
    console.log(`🔗 API Prefix: ${settings.API_V1_PREFIX}`);
    if (!settings.DEVELOPMENT_READ_ONLY && !settings.DEVELOPMENT_SKIP_BOOTSTRAP) {
      appointmentReminderScheduler.start();
      whatsAppRetentionScheduler.start();
    }
  });
}

void startServer();

process.on('SIGTERM', () => {
  console.log('SIGTERM signal received. Closing HTTP server...');
  shutdownRequested = true;
  if (!server) {
    void Promise.allSettled([appointmentReminderScheduler.stop(), whatsAppRetentionScheduler.stop()])
      .finally(() => pool.end())
      .finally(() => process.exit(0));
    return;
  }
  server.close(async () => {
    console.log('HTTP server closed.');
    await Promise.allSettled([appointmentReminderScheduler.stop(), whatsAppRetentionScheduler.stop()]);
    await pool.end();
    process.exit(0);
  });
});
