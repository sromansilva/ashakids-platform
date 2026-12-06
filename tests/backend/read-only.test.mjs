import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';

process.env.ENVIRONMENT = 'test';
process.env.DEVELOPMENT_READ_ONLY = 'true';
const { pool } = await import('../../backend/dist/core/database.js');
const { createApp } = await import('../../backend/dist/app.js');

after(async () => {
  await pool.end();
});

test('read-only development protects both the database connection and HTTP writes', async (t) => {
  assert.equal(pool.options.options, '-c default_transaction_read_only=on');
  const query = t.mock.method(pool, 'query', async (sql) => {
    assert.match(sql, /pg_catalog\.pg_class/);
    assert.match(sql, /pg_catalog\.pg_attribute/);
    return { rows: [] };
  });
  const server = createApp().listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  assert.equal((await fetch(base + '/health/ready')).status, 200);
  for (const method of ['POST', 'PATCH', 'PUT', 'DELETE']) {
    const response = await fetch(base + '/api/v1/admin/cuentas/soporte', { method, headers: { 'Content-Type': 'application/json' }, body: '{}' });
    assert.equal(response.status, 503, method);
  }
  assert.equal(query.mock.calls.length, 1);
});

test('readiness reports an incomplete schema without exposing missing relations', async (t) => {
  t.mock.method(pool, 'query', async (sql) => {
    assert.match(sql, /pg_catalog\.pg_class/);
    assert.match(sql, /pg_catalog\.pg_attribute/);
    return { rows: [{ schema_issue: 1 }] };
  });
  const server = createApp().listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  });

  const base = `http://127.0.0.1:${server.address().port}`;
  const response = await fetch(base + '/health/ready');
  assert.equal(response.status, 503);
  const body = await response.json();
  assert.equal(body.database, 'connected');
  assert.equal(body.schema, 'incomplete');
  assert.equal(body.error, 'Servicio no disponible');
  assert.doesNotMatch(JSON.stringify(body), /usuarios/);
});

test('readiness reports a missing migration column without exposing its name', async (t) => {
  t.mock.method(pool, 'query', async (sql, values) => {
    assert.match(sql, /pg_catalog\.pg_attribute/);
    assert.ok(Array.isArray(values?.[2]));
    assert.ok(values[2].includes('intentos_mfa'));
    return { rows: [{ schema_issue: 1 }] };
  });
  const server = createApp().listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  });

  const base = `http://127.0.0.1:${server.address().port}`;
  const response = await fetch(base + '/health/ready');
  assert.equal(response.status, 503);
  const body = await response.json();
  assert.equal(body.database, 'connected');
  assert.equal(body.schema, 'incomplete');
  assert.equal(body.error, 'Servicio no disponible');
  assert.doesNotMatch(JSON.stringify(body), /intentos_mfa|sesiones_autenticacion/);
});

test('readiness covers WhatsApp outbox runtime columns without exposing the missing column', async (t) => {
  t.mock.method(pool, 'query', async (sql, values) => {
    assert.match(sql, /missing_columns/);
    assert.match(sql, /pg_catalog\.pg_attribute/);
    assert.ok(Array.isArray(values?.[1]));
    assert.ok(Array.isArray(values?.[2]));
    assert.equal(values[1].length, values[2].length);
    const requiredPairs = values[1].map((table, index) => [table, values[2][index]]);
    const simulatedMissingColumns = new Set(['whatsapp_delivery_outbox.ultimo_error_codigo']);
    const detectedMissingColumns = requiredPairs.filter(([table, column]) => simulatedMissingColumns.has(`${table}.${column}`));
    assert.equal(detectedMissingColumns.length, 1);
    // Synthetic catalog result: the required WhatsApp outbox column is absent.
    return { rows: detectedMissingColumns.map(() => ({ schema_issue: 1 })) };
  });
  const server = createApp().listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  });

  const base = `http://127.0.0.1:${server.address().port}`;
  const response = await fetch(base + '/health/ready');
  assert.equal(response.status, 503);
  const body = await response.json();
  assert.equal(body.database, 'connected');
  assert.equal(body.schema, 'incomplete');
  assert.equal(body.error, 'Servicio no disponible');
  assert.doesNotMatch(JSON.stringify(body), /whatsapp_delivery_outbox|ultimo_error_codigo/);
});
