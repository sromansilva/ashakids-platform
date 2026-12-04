import { test } from 'node:test';
import assert from 'node:assert/strict';
import express from '../../backend/node_modules/express/index.js';

process.env.ASHAKIDS_ENV_FILE = 'archivo-inexistente-para-pruebas.env';
process.env.ENVIRONMENT = 'test';
const { pool } = await import('../../backend/dist/core/database.js');
const { newsletterRouter } = await import('../../backend/dist/modules/newsletter/newsletter.routes.js');
const { GmailService } = await import('../../backend/dist/infrastructure/mailer/gmail.service.js');
const { errorHandler } = await import('../../backend/dist/core/middleware/error.middleware.js');
const app = express(); app.use(express.json()); app.use('/newsletter', newsletterRouter); app.use(errorHandler);

test('newsletter público: validación, duplicados y enlaces, sin correo real', async (t) => {
  const inserts: Array<{ sql: string; values: unknown[] }> = [];
  const messages: Array<{ to: string }> = [];
  t.mock.method(pool, 'query', async (sql: string, values: unknown[]) => {
    if (sql.includes('INSERT INTO suscripciones_boletin')) { inserts.push({ sql, values }); return { rows: [], rowCount: 1 }; }
    if (sql.includes('UPDATE suscripciones_boletin')) return { rows: [{ id_suscripcion: 1 }], rowCount: 1 };
    throw new Error(`Consulta inesperada: ${sql}`);
  });
  t.mock.method(GmailService, 'sendNewsletterConfirmation', async (message: { to: string }) => { messages.push(message); return true; });
  const server = app.listen(0, '127.0.0.1'); await new Promise<void>(resolve => server.once('listening', resolve)); t.after(() => server.close());
  const address = server.address(); assert.ok(address && typeof address === 'object');
  const url = `http://127.0.0.1:${address.port}/newsletter`;
  const subscribe = (body: unknown) => fetch(`${url}/suscripciones`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  assert.equal((await subscribe({ email: 'invalido' })).status, 400);
  assert.equal((await subscribe({})).status, 400);
  await t.test('rechaza la suscripción sin consentimiento', async () => {
    assert.equal((await subscribe({ email: 'sin-consentimiento@example.com' })).status, 400);
  });
  await t.test('rechaza el consentimiento falso', async () => {
    assert.equal((await subscribe({ email: 'consentimiento-falso@example.com', consent: false })).status, 400);
  });
  // Los intentos anteriores evidencian el defecto pendiente; se reinician las observaciones.
  inserts.length = 0; messages.length = 0;
  assert.equal((await subscribe({ email: 'Persona@example.com', consent: true })).status, 202);
  assert.equal((await subscribe({ email: 'persona@example.com', consent: true })).status, 202);
  assert.equal(inserts.length, 2); assert.equal(inserts[0].values[0], 'persona@example.com'); assert.equal(inserts[1].values[0], 'persona@example.com');
  assert.match(inserts[1].sql, /ON CONFLICT \(correo\) DO UPDATE/); assert.equal(messages.length, 2);
  for (const [path, expected] of [['confirmar', 'confirmada'], ['baja', 'baja']]) {
    const response = await fetch(`${url}/${path}?token=test`, { redirect: 'manual' });
    assert.equal(response.status, 302); assert.match(response.headers.get('location') || '', new RegExp(`newsletter=${expected}`));
  }
});
