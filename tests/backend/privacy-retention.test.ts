import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';

const { settings } = await import('../../backend/dist/core/config.js');
const bot = await import('../../backend/dist/modules/whatsapp/whatsapp.bot.js');
const { maskEmail } = await import('../../backend/dist/core/security/masking.js');
const { app } = await import('../../backend/dist/app.js');
const { pool } = await import('../../backend/dist/core/database.js');
const { newsletterService } = await import('../../backend/dist/modules/newsletter/newsletter.service.js');
const { WhatsAppRetentionScheduler } = await import('../../backend/dist/modules/whatsapp/whatsapp.scheduler.js');
const { errorHandler } = await import('../../backend/dist/core/middleware/error.middleware.js');

after(async () => {
  await pool.end();
});

describe('V192 - Privacidad y Enmascaramiento de Logs (sin BD)', () => {
  it('enmascara correos electrónicos sin exponer identificadores completos', () => {
    assert.equal(maskEmail('maria@gmail.com'), 'ma***@gmail.com');
    assert.equal(maskEmail('ab@x.org'), 'a***@x.org');
    assert.equal(maskEmail('a@x.org'), 'a***@x.org');
    assert.equal(maskEmail('JUAN.PEREZ@EXAMPLE.COM'), 'ju***@example.com');
    assert.equal(maskEmail(''), '***');
    assert.equal(maskEmail('sin-arroba'), '***');
  });

  it('el aviso de privacidad del bot incluye el plazo de retención real de config', () => {
    assert.match(
      bot.MSG.bienvenida,
      new RegExp(`A los ${settings.WHATSAPP_RETENTION_DAYS} días desde la revisión, si se RECHAZA eliminaremos la solicitud y sus datos`, 'i'),
    );
    assert.match(
      bot.MSG.bienvenida,
      /si se APRUEBA, eliminaremos de la solicitud tus nombres, apellidos, correo, DNI y teléfono/i,
    );
    assert.match(bot.MSG.bienvenida, /esta depuración no elimina la cuenta creada/i);
  });

  it('los mensajes de CANCELAR son transparentes según el estado', () => {
    assert.match(bot.MSG.noCancelableEnRevision, /ya está en revisión.*no puede cancelarse/i);
    assert.doesNotMatch(bot.MSG.noCancelableEnRevision, /borr/i);
    assert.match(bot.MSG.noCancelableAprobada, /ya fue aprobada.*cuenta.*activa/i);
    assert.match(bot.MSG.noCancelableAprobada, /baja/i);
    assert.doesNotMatch(bot.MSG.noCancelableAprobada, /borré/i);
  });

  it('el scheduler de retención gestiona arranque, parada y llamadas en vuelo sin solapamiento', async (t) => {
    const originalWhatsAppEnabled = settings.WHATSAPP_ENABLED;
    settings.WHATSAPP_ENABLED = false;
    const queries: string[] = [];
    let released = false;

    t.mock.method(pool, 'connect', async () => ({
      query: async (sql: string) => {
        queries.push(sql);
        return { rows: [{ locked: false }], rowCount: 1 };
      },
      release() {
        released = true;
      },
    } as any));

    try {
      const scheduler = new WhatsAppRetentionScheduler();
      assert.equal(scheduler.runOnce(), scheduler.runOnce());
      scheduler.start();
      await scheduler.stop();
      assert.equal(released, true);
      assert.ok(queries.length >= 1);
      assert.ok(queries.every((sql) => /pg_try_advisory_lock/i.test(sql)));
    } finally {
      settings.WHATSAPP_ENABLED = originalWhatsAppEnabled;
    }
  });

  it('purgeStaleData elimina conversaciones terminales revisadas antes de borrar o anonimizar solicitudes', async (t) => {
    const { purgeStaleData } = await import('../../backend/dist/modules/whatsapp/whatsapp.conversation.js');
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    t.mock.method(pool, 'connect', async () => ({
      query: async (sql: string, params?: unknown[]) => {
        calls.push({ sql, params });
        return { rows: [], rowCount: 0 };
      },
      release() {},
    } as any));

    await purgeStaleData(30);

    const idxAbandoned = calls.findIndex(
      (c) => /DELETE FROM public\.whatsapp_conversaciones/i.test(c.sql) && /24 hours/i.test(c.sql),
    );
    const idxConv = calls.findIndex(
      (c) => /DELETE FROM public\.whatsapp_conversaciones/i.test(c.sql) && /RECHAZADA.*APROBADA/i.test(c.sql),
    );
    const idxRech = calls.findIndex((c) => /DELETE FROM public\.solicitudes_acceso_familia/i.test(c.sql));
    const idxApro = calls.findIndex((c) => /UPDATE public\.solicitudes_acceso_familia/i.test(c.sql));

    assert.ok(idxAbandoned >= 0, 'Debe ejecutar DELETE sobre whatsapp_conversaciones abandonadas (> 24 h) sin solicitud');
    assert.match(calls[idxAbandoned].sql, /NOT EXISTS\s*\(/i);
    assert.match(calls[idxAbandoned].sql, /solicitudes_acceso_familia/i);
    assert.ok(idxConv >= 0, 'Debe ejecutar DELETE sobre whatsapp_conversaciones terminales');
    assert.ok(idxRech > idxConv, 'Debe borrar RECHAZADA después de borrar whatsapp_conversaciones');
    assert.ok(idxApro > idxConv, 'Debe anonimizar APROBADA después de borrar whatsapp_conversaciones');
    assert.match(calls[idxConv].sql, /PENDIENTE.*PROCESANDO/);
    assert.match(calls[idxConv].sql, /s\.revisado_en IS NOT NULL/i);
    assert.match(calls[idxRech].sql, /revisado_en IS NOT NULL/i);
    assert.match(calls[idxApro].sql, /revisado_en IS NOT NULL/i);
    assert.doesNotMatch(calls[idxApro].sql, /COALESCE\(revisado_en,\s*creado_en\)/i);
    assert.deepEqual(calls[idxConv].params, [30]);
    assert.deepEqual(calls[idxRech].params, [30]);
    assert.deepEqual(calls[idxApro].params, [30]);
  });

  it('purgeStaleData elimina solo el campo JSONB respuestas de intentos del mundo VOZ mayores a 30 días sin borrar progreso', async (t) => {
    const { purgeStaleData } = await import('../../backend/dist/modules/whatsapp/whatsapp.conversation.js');
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    t.mock.method(pool, 'connect', async () => ({
      query: async (sql: string, params?: unknown[]) => {
        calls.push({ sql, params });
        return { rows: [], rowCount: 0 };
      },
      release() {},
    } as any));

    await purgeStaleData(30);

    const idxVoz = calls.findIndex((c) => /UPDATE public\.resultados_nivel/i.test(c.sql));
    assert.ok(idxVoz >= 0, 'Debe ejecutar UPDATE sobre public.resultados_nivel');
    assert.match(calls[idxVoz].sql, /detalle_resultados\s*=\s*r\.detalle_resultados\s*-\s*'respuestas'/i);
    assert.match(calls[idxVoz].sql, /a\.codigo_juego\s*=\s*'VOZ'/i);
    assert.match(calls[idxVoz].sql, /r\.detalle_resultados\s*\?\s*'respuestas'/i);
    assert.match(calls[idxVoz].sql, /r\.fecha_realizacion\s*<\s*now\(\)\s*-\s*interval\s*'30 days'/i);
    assert.doesNotMatch(calls[idxVoz].sql, /DELETE FROM public\.resultados_nivel/i);
  });

  it('purgeStaleData limpia solo transcripciones (detectada y revisada) de evaluaciones clínicas mayores a 30 días sin borrar filas ni informes', async (t) => {
    const { purgeStaleData } = await import('../../backend/dist/modules/whatsapp/whatsapp.conversation.js');
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    t.mock.method(pool, 'connect', async () => ({
      query: async (sql: string, params?: unknown[]) => {
        calls.push({ sql, params });
        return { rows: [], rowCount: 0 };
      },
      release() {},
    } as any));

    await purgeStaleData(90);

    const idxClin = calls.findIndex((c) => /UPDATE public\.evaluaciones_fonologicas/i.test(c.sql));
    assert.ok(idxClin >= 0, 'Debe ejecutar UPDATE sobre public.evaluaciones_fonologicas');
    assert.match(calls[idxClin].sql, /transcripcion_detectada\s*=\s*NULL/i);
    assert.match(calls[idxClin].sql, /transcripcion_revisada\s*=\s*NULL/i);
    assert.match(calls[idxClin].sql, /origen_evaluacion\s*=\s*'CLINICO'/i);
    assert.match(calls[idxClin].sql, /fecha_registro\s*<\s*now\(\)\s*-\s*interval\s*'30 days'/i);
    assert.match(
      calls[idxClin].sql,
      /transcripcion_detectada\s+IS\s+NOT\s+NULL\s+OR\s+transcripcion_revisada\s+IS\s+NOT\s+NULL/i,
    );
    assert.equal(calls[idxClin].params, undefined, 'No debe depender de WHATSAPP_RETENTION_DAYS');
    assert.doesNotMatch(calls[idxClin].sql, /DELETE FROM public\.evaluaciones_fonologicas/i);
    assert.doesNotMatch(calls[idxClin].sql, /LUDICO/i);
  });

  it('purgeStaleData invoca public.purge_stale_mensajes() sin DELETE directos del runtime ni tocar conversaciones/notificaciones', async (t) => {
    const { purgeStaleData } = await import('../../backend/dist/modules/whatsapp/whatsapp.conversation.js');
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    t.mock.method(pool, 'connect', async () => ({
      query: async (sql: string, params?: unknown[]) => {
        calls.push({ sql, params });
        return { rows: [], rowCount: 0 };
      },
      release() {},
    } as any));

    await purgeStaleData(90);

    const beginIndices = calls
      .map((c, idx) => (/^\s*BEGIN\s*$/i.test(c.sql) ? idx : -1))
      .filter((idx) => idx >= 0);
    const commitIndices = calls
      .map((c, idx) => (/^\s*COMMIT\s*$/i.test(c.sql) ? idx : -1))
      .filter((idx) => idx >= 0);
    const idxRoutine = calls.findIndex((c) => /SELECT\s+public\.purge_stale_mensajes\(\s*\)/i.test(c.sql));

    assert.ok(idxRoutine >= 0, 'Debe invocar SELECT public.purge_stale_mensajes()');
    assert.equal(beginIndices.length, 2, 'Debe abrir dos transacciones separadas');
    assert.equal(commitIndices.length, 2, 'Debe confirmar ambas transacciones');
    assert.ok(
      beginIndices[0] < commitIndices[0] &&
        commitIndices[0] < beginIndices[1] &&
        beginIndices[1] < idxRoutine &&
        idxRoutine < commitIndices[1],
      'Debe ejecutarse en una segunda transacción después de confirmar la primera',
    );
    assert.equal(calls[idxRoutine].params, undefined, 'No debe depender de WHATSAPP_RETENTION_DAYS');

    for (const c of calls) {
      assert.doesNotMatch(c.sql, /DELETE\s+FROM\s+(?:public\.)?mensaje_adjuntos\b/i, 'No debe ejecutar DELETE directo sobre mensaje_adjuntos');
      assert.doesNotMatch(c.sql, /DELETE\s+FROM\s+(?:public\.)?mensajes\b/i, 'No debe ejecutar DELETE directo sobre mensajes');
      assert.doesNotMatch(c.sql, /(?:DELETE\s+FROM|UPDATE)\s+public\.conversaciones\b/i);
      assert.doesNotMatch(c.sql, /(?:DELETE\s+FROM|UPDATE)\s+public\.notificaciones\b/i);
    }

    const { readFileSync } = await import('node:fs');
    const { resolve } = await import('node:path');
    const { fileURLToPath } = await import('node:url');
    const repoRoot = fileURLToPath(new URL('../..', import.meta.url));
    for (const relPath of ['docker/init.sql', 'docker/migrations/20261206_message_retention.sql']) {
      const sql = readFileSync(resolve(repoRoot, relPath), 'utf8');
      assert.match(sql, /CREATE\s+(?:OR\s+REPLACE\s+)?FUNCTION\s+public\.purge_stale_mensajes\(\)/i, relPath);
      assert.match(sql, /SECURITY\s+DEFINER/i, relPath);
      assert.match(sql, /SET\s+search_path\s*=\s*pg_catalog/i, relPath);
      assert.match(sql, /interval\s+'30 days'/i, relPath);
      assert.match(sql, /idx_mensajes_fecha_envio/i, relPath);
      assert.match(sql, /REVOKE\s+ALL\s+ON\s+FUNCTION\s+public\.purge_stale_mensajes\(\)\s+FROM\s+PUBLIC/i, relPath);
      assert.match(sql, /GRANT\s+EXECUTE\s+ON\s+FUNCTION\s+public\.purge_stale_mensajes\(\)\s+TO\s+ashakids_runtime/i, relPath);
      const delAdjIdx = sql.search(/DELETE\s+FROM\s+public\.mensaje_adjuntos/i);
      const delMsgIdx = sql.search(/DELETE\s+FROM\s+public\.mensajes\b/i);
      assert.ok(delAdjIdx >= 0 && delMsgIdx > delAdjIdx, `${relPath}: debe borrar mensaje_adjuntos antes que mensajes`);
    }
  });

  it('los errores 500 ocultan el mensaje técnico incluso en development y propagan requestId', () => {
    const originalEnv = settings.ENVIRONMENT;
    try {
      const err = new Error('database connection secret string failure');
      let status = 0;
      let body: any = null;
      const headers: Record<string, string> = {};
      const res: any = {
        locals: {},
        headersSent: false,
        setHeader(name: string, value: string) {
          headers[name.toLowerCase()] = value;
        },
        status(code: number) {
          status = code;
          return this;
        },
        json(payload: any) {
          body = payload;
          this.headersSent = true;
          return this;
        },
      };

      // En entorno de prueba o producción: mensaje debe ser undefined y debe incluir requestId coherente
      settings.ENVIRONMENT = 'production';
      errorHandler(err, {} as any, res, () => {});
      assert.equal(status, 500);
      assert.equal(body.error, 'Error interno del servidor.');
      assert.equal(body.mensaje, undefined);
      assert.equal(typeof body.requestId, 'string');
      assert.ok(body.requestId.length > 0);
      assert.equal(headers['x-request-id'], body.requestId);

      // En development: tampoco debe exponerse err.message y debe mantener requestId y X-Request-Id
      res.headersSent = false;
      settings.ENVIRONMENT = 'development';
      errorHandler(err, {} as any, res, () => {});
      assert.equal(status, 500);
      assert.equal(body.error, 'Error interno del servidor.');
      assert.equal(body.mensaje, undefined);
      assert.equal(typeof body.requestId, 'string');
      assert.ok(body.requestId.length > 0);
      assert.equal(headers['x-request-id'], body.requestId);
    } finally {
      settings.ENVIRONMENT = originalEnv;
    }
  });
});

describe('V192 - Protección CSRF y Health Check en HTTP (sin BD)', () => {
  let server: Server;
  let baseUrl = '';

  before(async () => {
    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        if (addr && typeof addr === 'object') {
          baseUrl = `http://127.0.0.1:${addr.port}`;
        }
        resolve();
      });
    });
  });

  after(async () => {
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('POST en /api/v1 con Origin no permitido es rechazado con 403', async () => {
    const res = await fetch(`${baseUrl}${settings.API_V1_PREFIX}/auth/logout`, {
      method: 'POST',
      headers: {
        Origin: 'https://malicious-site.example',
        'Content-Type': 'application/json',
      },
    });
    assert.equal(res.status, 403);
    const json = (await res.json()) as { error?: string; detail?: string };
    assert.equal(json.detail, 'Origen no permitido.');
    assert.equal(json.error, 'Origen no permitido.');
  });

  it('POST en /api/v1 con Referer no permitido es rechazado con 403', async () => {
    const res = await fetch(`${baseUrl}${settings.API_V1_PREFIX}/auth/logout`, {
      method: 'POST',
      headers: {
        Referer: 'https://malicious-site.example/attack-page',
        'Content-Type': 'application/json',
      },
    });
    assert.equal(res.status, 403);
  });

  it('POST en /api/v1 con Origin permitido en CORS_ORIGINS pasa el filtro CSRF', async () => {
    const allowedOrigin = settings.CORS_ORIGINS[0] || 'http://localhost:5173';
    const res = await fetch(`${baseUrl}${settings.API_V1_PREFIX}/auth/logout`, {
      method: 'POST',
      headers: {
        Origin: allowedOrigin,
        'Content-Type': 'application/json',
      },
    });
    // Debe superar el filtro CSRF (no devolver 403). Puede responder 200 o el resultado de logout
    assert.notEqual(res.status, 403);
  });

  it('peticiones públicas sin cookie y sin Origin ni Referer se permiten', async () => {
    const res = await fetch(`${baseUrl}${settings.API_V1_PREFIX}/auth/logout`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
    });
    assert.notEqual(res.status, 403);
  });

  it('conserva el POST público de newsletter para clientes sin sesión ni Origin', async (t) => {
    t.mock.method(pool, 'query', async (sql: string) => ({
      rows: sql.includes('api_rate_limit_buckets')
        ? [{ request_count: 1, expires_at: new Date(Date.now() + 60_000) }]
        : [],
    }));
    t.mock.method(newsletterService, 'subscribe', async () => ({ message: 'ok', estado: 'PENDIENTE' }));
    const res = await fetch(`${baseUrl}${settings.API_V1_PREFIX}/newsletter/suscripciones`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'sin-sesion@example.test', consent: true }),
    });
    assert.equal(res.status, 202);
  });

  it('rechaza peticiones modificadoras con cookie de sesión cuando faltan Origin y Referer', async () => {
    const res = await fetch(`${baseUrl}${settings.API_V1_PREFIX}/auth/logout`, {
      method: 'POST',
      headers: {
        Cookie: `${settings.SESSION_COOKIE_NAME}=synthetic-session`,
        'Content-Type': 'application/json',
      },
    });
    assert.equal(res.status, 403);
    const json = (await res.json()) as { error?: string; detail?: string };
    assert.equal(json.detail, 'Se requiere un origen permitido para esta sesión.');
    assert.equal(json.error, 'Origen requerido.');
  });

  it('permite la sesión por cookie con un Origin permitido', async (t) => {
    t.mock.method(pool, 'query', async () => ({ rows: [] }));
    const res = await fetch(`${baseUrl}${settings.API_V1_PREFIX}/auth/logout`, {
      method: 'POST',
      headers: {
        Referer: `${settings.CORS_ORIGINS[0] || 'http://localhost:5173'}/app`,
        Cookie: `${settings.SESSION_COOKIE_NAME}=synthetic-session`,
        'Content-Type': 'application/json',
      },
    });
    assert.equal(res.status, 200);
  });

  it('permite solicitudes con bearer token sin Origin ni Referer', async (t) => {
    t.mock.method(pool, 'query', async () => ({ rows: [] }));
    const res = await fetch(`${baseUrl}${settings.API_V1_PREFIX}/auth/logout`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer synthetic-token',
        'Content-Type': 'application/json',
      },
    });
    assert.equal(res.status, 200);
  });

  it('el webhook de WhatsApp queda excluido de la verificación CSRF', async (t) => {
    t.mock.method(pool, 'query', async () => ({ rows: [] }));
    const res = await fetch(`${baseUrl}${settings.API_V1_PREFIX}/whatsapp/webhook`, {
      method: 'POST',
      headers: {
        Cookie: `${settings.SESSION_COOKIE_NAME}=synthetic-session`,
        'Content-Type': 'application/json',
      },
      body: '{}',
    });
    // No debe ser 403 de CSRF (devolverá 401 por firma HMAC ausente o 404 si WHATSAPP_ENABLED=false)
    assert.notEqual(res.status, 403);
  });

  it('las peticiones GET no se ven afectadas por el filtro CSRF', async () => {
    const res = await fetch(`${baseUrl}${settings.API_V1_PREFIX}/health`, {
      method: 'GET',
      headers: {
        Origin: 'https://some-other-site.example',
      },
    });
    assert.equal(res.status, 200);
  });
});

// Suite con PostgreSQL aislado
const isolatedDb =
  process.env.ASHAKIDS_RUN_DB_E2E === '1' &&
  settings.ENVIRONMENT === 'test' &&
  ['localhost', '127.0.0.1', '::1'].includes(settings.DB_HOST) &&
  /_(test|e2e)$/.test(settings.DB_NAME);
const skipDb = isolatedDb ? false : 'requiere ASHAKIDS_RUN_DB_E2E=1, ENVIRONMENT=test, DB local y DB_NAME terminado en _test o _e2e';

describe('V192 - Purga y Manejo de CANCELAR (BD aislada)', { skip: skipDb }, () => {
  let applyIncomingMessage: (msg: any, now?: Date) => Promise<string | null>;
  let purgeStaleData: (retentionDays?: number) => Promise<void>;
  let migrateWhatsApp: () => Promise<void>;

  before(async () => {
    const conv = await import('../../backend/dist/modules/whatsapp/whatsapp.conversation.js');
    applyIncomingMessage = conv.applyIncomingMessage;
    purgeStaleData = conv.purgeStaleData;
    const mig = await import('../../backend/dist/modules/whatsapp/whatsapp.migration.js');
    migrateWhatsApp = mig.migrateWhatsApp;
    await migrateWhatsApp();
  });

  it('CANCELAR borra la solicitud si estaba en estado RECHAZADA', async () => {
    const phone = `519${Math.floor(10000000 + Math.random() * 89999999)}`;
    const r = await pool.query(
      `INSERT INTO public.solicitudes_acceso_familia
        (telefono, nombres, apellidos, dni, email, estado, consentimiento_en, revisado_en)
       VALUES ($1, 'Juan', 'Pérez', '87654321', 'juan@test.com', 'RECHAZADA', now() - interval '2 days', now() - interval '1 day')
       RETURNING id_solicitud;`,
      [phone],
    );
    const id = r.rows[0].id_solicitud;

    try {
      const reply = await applyIncomingMessage({
        wamid: `wamid.test.rechazada.${Date.now()}`,
        from: phone,
        text: 'CANCELAR',
      });
      assert.equal(reply, bot.MSG.cancelado);

      const check = await pool.query(`SELECT 1 FROM public.solicitudes_acceso_familia WHERE id_solicitud = $1;`, [id]);
      assert.equal(check.rowCount, 0, 'La solicitud rechazada debió ser eliminada de la BD');
    } finally {
      await pool.query(`DELETE FROM public.solicitudes_acceso_familia WHERE id_solicitud = $1;`, [id]);
      await pool.query(`DELETE FROM public.whatsapp_conversaciones WHERE telefono = $1;`, [phone]);
    }
  });

  it('CANCELAR en estado PROCESANDO no borra nada y responde que está en revisión', async () => {
    const phone = `519${Math.floor(10000000 + Math.random() * 89999999)}`;
    const r = await pool.query(
      `INSERT INTO public.solicitudes_acceso_familia
        (telefono, nombres, apellidos, dni, email, estado, consentimiento_en)
       VALUES ($1, 'Rosa', 'Flores', '76543210', 'rosa@test.com', 'PROCESANDO', now())
       RETURNING id_solicitud;`,
      [phone],
    );
    const id = r.rows[0].id_solicitud;

    try {
      const reply = await applyIncomingMessage({
        wamid: `wamid.test.procesando.${Date.now()}`,
        from: phone,
        text: 'CANCELAR',
      });
      assert.equal(reply, bot.MSG.noCancelableEnRevision);

      const check = await pool.query(`SELECT estado FROM public.solicitudes_acceso_familia WHERE id_solicitud = $1;`, [id]);
      assert.equal(check.rowCount, 1, 'La solicitud en proceso NO debe borrarse');
      assert.equal(check.rows[0].estado, 'PROCESANDO');
    } finally {
      await pool.query(`DELETE FROM public.solicitudes_acceso_familia WHERE id_solicitud = $1;`, [id]);
      await pool.query(`DELETE FROM public.whatsapp_conversaciones WHERE telefono = $1;`, [phone]);
    }
  });

  it('CANCELAR en estado APROBADA no borra y explica cómo pedir la baja', async () => {
    const phone = `519${Math.floor(10000000 + Math.random() * 89999999)}`;
    const r = await pool.query(
      `INSERT INTO public.solicitudes_acceso_familia
        (telefono, nombres, apellidos, dni, email, estado, consentimiento_en, revisado_en)
       VALUES ($1, 'Carlos', 'Gómez', '65432109', 'carlos@test.com', 'APROBADA', now(), now())
       RETURNING id_solicitud;`,
      [phone],
    );
    const id = r.rows[0].id_solicitud;

    try {
      const reply = await applyIncomingMessage({
        wamid: `wamid.test.aprobada.${Date.now()}`,
        from: phone,
        text: 'CANCELAR',
      });
      assert.equal(reply, bot.MSG.noCancelableAprobada);

      const check = await pool.query(`SELECT estado FROM public.solicitudes_acceso_familia WHERE id_solicitud = $1;`, [id]);
      assert.equal(check.rowCount, 1, 'La solicitud aprobada NO debe borrarse');
      assert.equal(check.rows[0].estado, 'APROBADA');
    } finally {
      await pool.query(`DELETE FROM public.solicitudes_acceso_familia WHERE id_solicitud = $1;`, [id]);
      await pool.query(`DELETE FROM public.whatsapp_conversaciones WHERE telefono = $1;`, [phone]);
    }
  });

  it('la purga programada borra rechazadas antiguas y anonimiza aprobadas antiguas', async () => {
    const basePhone = Math.floor(10000000 + Math.random() * 89999990);
    const pOldRechazada = `519${basePhone}`;
    const pRecentRechazada = `519${basePhone + 1}`;
    const pOldAprobada = `519${basePhone + 2}`;
    const pRecentAprobada = `519${basePhone + 3}`;

    const inserted: number[] = [];

    try {
      // 1. Rechazada antigua (> 30 días)
      const r1 = await pool.query(
        `INSERT INTO public.solicitudes_acceso_familia
          (telefono, nombres, apellidos, dni, email, estado, consentimiento_en, revisado_en)
         VALUES ($1, 'Test1', 'Old', '11111111', 't1@test.com', 'RECHAZADA', now() - interval '40 days', now() - interval '35 days')
         RETURNING id_solicitud;`,
        [pOldRechazada],
      );
      inserted.push(r1.rows[0].id_solicitud);

      // 2. Rechazada reciente (< 30 días)
      const r2 = await pool.query(
        `INSERT INTO public.solicitudes_acceso_familia
          (telefono, nombres, apellidos, dni, email, estado, consentimiento_en, revisado_en)
         VALUES ($1, 'Test2', 'Recent', '22222222', 't2@test.com', 'RECHAZADA', now() - interval '10 days', now() - interval '5 days')
         RETURNING id_solicitud;`,
        [pRecentRechazada],
      );
      inserted.push(r2.rows[0].id_solicitud);

      // 3. Aprobada antigua (> 30 días)
      const r3 = await pool.query(
        `INSERT INTO public.solicitudes_acceso_familia
          (telefono, nombres, apellidos, dni, email, estado, consentimiento_en, revisado_en)
         VALUES ($1, 'Test3', 'OldApp', '33333333', 't3@test.com', 'APROBADA', now() - interval '40 days', now() - interval '35 days')
         RETURNING id_solicitud;`,
        [pOldAprobada],
      );
      inserted.push(r3.rows[0].id_solicitud);

      // 4. Aprobada reciente (< 30 días)
      const r4 = await pool.query(
        `INSERT INTO public.solicitudes_acceso_familia
          (telefono, nombres, apellidos, dni, email, estado, consentimiento_en, revisado_en)
         VALUES ($1, 'Test4', 'RecentApp', '44444444', 't4@test.com', 'APROBADA', now() - interval '10 days', now() - interval '5 days')
         RETURNING id_solicitud;`,
        [pRecentAprobada],
      );
      inserted.push(r4.rows[0].id_solicitud);

      // Ejecutamos la purga con 30 días
      await purgeStaleData(30);

      // Verificaciones:
      // r1 (rechazada antigua): DEBE haber sido borrada
      const check1 = await pool.query(`SELECT 1 FROM public.solicitudes_acceso_familia WHERE id_solicitud = $1;`, [r1.rows[0].id_solicitud]);
      assert.equal(check1.rowCount, 0, 'La solicitud rechazada vencida debió ser borrada');

      // r2 (rechazada reciente): DEBE conservarse
      const check2 = await pool.query(`SELECT 1 FROM public.solicitudes_acceso_familia WHERE id_solicitud = $1;`, [r2.rows[0].id_solicitud]);
      assert.equal(check2.rowCount, 1, 'La solicitud rechazada reciente debe conservarse');

      // r3 (aprobada antigua): DEBE anonimizarse (nombres, apellidos, email, dni y telefono a NULL)
      const check3 = await pool.query(
        `SELECT nombres, apellidos, email, dni, telefono, estado FROM public.solicitudes_acceso_familia WHERE id_solicitud = $1;`,
        [r3.rows[0].id_solicitud],
      );
      assert.equal(check3.rowCount, 1);
      assert.equal(check3.rows[0].nombres, null, 'Los nombres de la aprobada vencida debieron ser anonimizados a NULL');
      assert.equal(check3.rows[0].apellidos, null, 'Los apellidos de la aprobada vencida debieron ser anonimizados a NULL');
      assert.equal(check3.rows[0].email, null, 'El email de la aprobada vencida debió ser anonimizado a NULL');
      assert.equal(check3.rows[0].dni, null, 'El DNI de la aprobada vencida debió ser anonimizado a NULL');
      assert.equal(check3.rows[0].telefono, null, 'El teléfono de la aprobada vencida debió ser anonimizado a NULL');
      assert.equal(check3.rows[0].estado, 'APROBADA');

      // r4 (aprobada reciente): NO debe anonimizarse todavía
      const check4 = await pool.query(
        `SELECT nombres, apellidos, email, dni, telefono FROM public.solicitudes_acceso_familia WHERE id_solicitud = $1;`,
        [r4.rows[0].id_solicitud],
      );
      assert.equal(check4.rowCount, 1);
      assert.equal(check4.rows[0].nombres, 'Test4');
      assert.equal(check4.rows[0].apellidos, 'RecentApp');
      assert.equal(check4.rows[0].email, 't4@test.com');
      assert.equal(check4.rows[0].dni, '44444444');
      assert.equal(check4.rows[0].telefono, pRecentAprobada);
    } finally {
      await pool.query(`DELETE FROM public.solicitudes_acceso_familia WHERE id_solicitud = ANY($1::int[]);`, [inserted]).catch(() => undefined);
    }
  });

  it('la purga conserva solicitudes terminales legacy sin revisado_en y respeta PENDIENTE/PROCESANDO', async () => {
    const basePhone = Math.floor(10000000 + Math.random() * 89999990);
    const pTerm = `519${basePhone}`;
    const pWithActive = `519${basePhone + 1}`;
    const pLegacy = `519${basePhone + 2}`;
    const pAbandoned = `519${basePhone + 3}`;
    const inserted: number[] = [];

    try {
      await pool.query(
        `INSERT INTO public.whatsapp_conversaciones (telefono, estado, datos, ultimo_mensaje_en)
         VALUES ($1, 'FINALIZADA', '{}'::jsonb, now() - interval '40 days'),
                ($2, 'FINALIZADA', '{}'::jsonb, now() - interval '40 days'),
                ($3, 'FINALIZADA', '{}'::jsonb, now() - interval '40 days'),
                ($4, 'NOMBRES', '{"consentimiento":true}'::jsonb, now() - interval '25 hours');`,
        [pTerm, pWithActive, pLegacy, pAbandoned],
      );

      // Terminal expirada sin solicitud activa -> debe borrar conversación
      const r1 = await pool.query(
        `INSERT INTO public.solicitudes_acceso_familia
          (telefono, nombres, apellidos, dni, email, estado, consentimiento_en, revisado_en)
         VALUES ($1, 'Term', 'Exp', '11111112', 'term@test.com', 'APROBADA', now() - interval '40 days', now() - interval '35 days')
         RETURNING id_solicitud;`,
        [pTerm],
      );
      inserted.push(r1.rows[0].id_solicitud);

      // Terminal expirada + solicitud PENDIENTE activa para el mismo teléfono -> conversación debe conservarse
      const r2 = await pool.query(
        `INSERT INTO public.solicitudes_acceso_familia
          (telefono, nombres, apellidos, dni, email, estado, consentimiento_en, revisado_en)
         VALUES ($1, 'Old', 'Rech', '22222223', 'old@test.com', 'RECHAZADA', now() - interval '40 days', now() - interval '35 days')
         RETURNING id_solicitud;`,
        [pWithActive],
      );
      inserted.push(r2.rows[0].id_solicitud);

      const r3 = await pool.query(
        `INSERT INTO public.solicitudes_acceso_familia
          (telefono, nombres, apellidos, dni, email, estado, consentimiento_en)
         VALUES ($1, 'Act', 'Pend', '33333334', 'act@test.com', 'PENDIENTE', now())
         RETURNING id_solicitud;`,
        [pWithActive],
      );
      inserted.push(r3.rows[0].id_solicitud);

      // Legacy terminal sin fecha de revisión: el plazo de retención aún no puede empezar.
      const r4 = await pool.query(
        `INSERT INTO public.solicitudes_acceso_familia
          (telefono, nombres, apellidos, dni, email, estado, consentimiento_en, creado_en, revisado_en)
         VALUES ($1, 'Leg', 'Null', '44444445', 'leg@test.com', 'RECHAZADA', now() - interval '40 days', now() - interval '35 days', NULL)
         RETURNING id_solicitud;`,
        [pLegacy],
      );
      inserted.push(r4.rows[0].id_solicitud);

      await purgeStaleData(30);

      const convTerm = await pool.query(`SELECT 1 FROM public.whatsapp_conversaciones WHERE telefono = $1;`, [pTerm]);
      assert.equal(convTerm.rowCount, 0, 'La conversación terminal expirada debió ser eliminada');

      const convActive = await pool.query(`SELECT 1 FROM public.whatsapp_conversaciones WHERE telefono = $1;`, [pWithActive]);
      assert.equal(convActive.rowCount, 1, 'La conversación con solicitud PENDIENTE vigente debe conservarse');

      const convLegacy = await pool.query(`SELECT 1 FROM public.whatsapp_conversaciones WHERE telefono = $1;`, [pLegacy]);
      assert.equal(convLegacy.rowCount, 1, 'La conversación legacy debe conservarse mientras no tenga fecha de revisión');

      const legCheck = await pool.query(`SELECT 1 FROM public.solicitudes_acceso_familia WHERE id_solicitud = $1;`, [r4.rows[0].id_solicitud]);
      assert.equal(legCheck.rowCount, 1, 'La solicitud RECHAZADA legacy debe conservarse mientras no tenga fecha de revisión');

      const convAbandoned = await pool.query(`SELECT 1 FROM public.whatsapp_conversaciones WHERE telefono = $1;`, [pAbandoned]);
      assert.equal(convAbandoned.rowCount, 0, 'La conversación abandonada (> 24 h) sin solicitud debió ser eliminada');
    } finally {
      await pool.query(`DELETE FROM public.solicitudes_acceso_familia WHERE id_solicitud = ANY($1::int[]);`, [inserted]).catch(() => undefined);
      await pool.query(`DELETE FROM public.whatsapp_conversaciones WHERE telefono = ANY($1::text[]);`, [[pTerm, pWithActive, pLegacy, pAbandoned]]).catch(() => undefined);
    }
  });
});
