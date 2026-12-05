import { test } from 'node:test';
import type { TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import express from '../../backend/node_modules/express/index.js';

process.env.ASHAKIDS_ENV_FILE = 'archivo-inexistente-para-pruebas.env';
process.env.ENVIRONMENT = 'test';
const { pool } = await import('../../backend/dist/core/database.js');
const { rateLimit } = await import('../../backend/dist/core/middleware/rate-limit.js');
const { migrateRateLimitBuckets } = await import('../../backend/dist/core/middleware/rate-limit.migration.js');

const require = createRequire(new URL('../../backend/package.json', import.meta.url));
const { PGlite } = require('@electric-sql/pglite');

async function startMemoryPostgres(t: TestContext) {
  const db = new PGlite();
  await db.waitReady;
  t.after(async () => { await db.close(); });

  const query = async (sql: string, values: unknown[] = []) => values.length
    ? db.query(sql, values)
    : (await db.exec(sql)).at(-1) ?? { rows: [] };

  t.mock.method(pool, 'connect', async () => ({ query, release() {} }));
  await migrateRateLimitBuckets();
  return db;
}

async function startLimiterApp(t: TestContext, limiter: ReturnType<typeof rateLimit>) {
  const app = express();
  app.use(express.json());
  app.post('/limited', limiter, (_req, res) => res.status(200).json({ ok: true }));
  const server = app.listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', resolve));
  t.after(() => new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve())));
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  return `http://127.0.0.1:${address.port}/limited`;
}

test('el límite permanece compartido entre instancias y una recreación del middleware', async (t) => {
  const db = await startMemoryPostgres(t);
  const observedKeys: string[] = [];
  t.mock.method(pool, 'query', async (sql: string, values: unknown[] = []) => {
    if (sql.includes('INSERT INTO public.api_rate_limit_buckets')) {
      assert.match(sql, /ON CONFLICT \(bucket_key\) DO UPDATE/);
      const key = String(values[0]);
      assert.match(key, /^[a-f0-9]{64}$/);
      observedKeys.push(key);
    }
    return values.length ? db.query(sql, values) : (await db.exec(sql)).at(-1) ?? { rows: [] };
  });

  // Emulate independently constructed application instances sharing the same PostgreSQL table.
  const firstInstance = await startLimiterApp(t, rateLimit(2, 60_000));
  const secondInstance = await startLimiterApp(t, rateLimit(2, 60_000));
  assert.equal((await fetch(firstInstance, { method: 'POST' })).status, 200);
  assert.equal((await fetch(secondInstance, { method: 'POST' })).status, 200);

  // A newly constructed limiter (as after restart) sees the persisted PostgreSQL count.
  const restartedInstance = await startLimiterApp(t, rateLimit(2, 60_000));
  const limited = await fetch(restartedInstance, { method: 'POST' });
  assert.equal(limited.status, 429);
  assert.notEqual(limited.headers.get('retry-after'), null);
  assert.deepEqual(await limited.json(), {
    detail: 'Demasiadas solicitudes. Inténtalo más tarde.',
    error: 'RATE_LIMIT_EXCEEDED',
  });

  assert.equal(observedKeys.length, 3);
  assert.equal(new Set(observedKeys).size, 1);
  assert.notEqual(observedKeys[0], '127.0.0.1');
  assert.equal((await db.query('SELECT count(*)::int AS total FROM public.api_rate_limit_buckets')).rows[0].total, 1);
});

test('falla cerrado con respuesta genérica si PostgreSQL no está disponible', async (t) => {
  t.mock.method(pool, 'query', async () => { throw new Error('database details must not escape'); });
  const url = await startLimiterApp(t, rateLimit(2, 60_000));
  const response = await fetch(url, { method: 'POST' });
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), {
    detail: 'El control de solicitudes no está disponible.',
    error: 'RATE_LIMIT_UNAVAILABLE',
  });
});

test('el scope pseudónimo agota el bucket del mismo identificador sin mezclar identificadores distintos', async (t) => {
  const db = await startMemoryPostgres(t);
  const observedKeys: string[] = [];
  t.mock.method(pool, 'query', async (sql: string, values: unknown[] = []) => {
    if (sql.includes('INSERT INTO public.api_rate_limit_buckets')) {
      const key = String(values[0]);
      assert.match(key, /^[a-f0-9]{64}$/);
      observedKeys.push(key);
    }
    return values.length ? db.query(sql, values) : (await db.exec(sql)).at(-1) ?? { rows: [] };
  });

  const scopedLimiter = rateLimit(2, 60_000, {
    scope: (req) => {
      const body = req.body as Record<string, unknown> | undefined;
      const raw = body?.codigo_usuario || body?.email;
      return typeof raw === 'string' && raw.trim() ? `resend:${raw.trim().toLowerCase()}` : null;
    },
  });
  const url = await startLimiterApp(t, scopedLimiter);
  const postWithCode = (codigo_usuario: string) => fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ codigo_usuario }),
  });

  assert.equal((await postWithCode('Familia01')).status, 200);
  assert.equal((await postWithCode('familia01')).status, 200);
  const exhausted = await postWithCode('familia01');
  assert.equal(exhausted.status, 429);
  assert.deepEqual(await exhausted.json(), {
    detail: 'Demasiadas solicitudes. Inténtalo más tarde.',
    error: 'RATE_LIMIT_EXCEEDED',
  });

  assert.equal((await postWithCode('otra02')).status, 200);
  assert.equal(new Set(observedKeys).size, 2);
  assert.ok(!observedKeys.some((key) => key.includes('familia01') || key.includes('otra02')));
});
