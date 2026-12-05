import { test } from 'node:test';
import assert from 'node:assert/strict';
import express from '../../backend/node_modules/express/index.js';
import { asistenteRouter } from '../../backend/dist/modules/asistente/routes/asistente.routes.js';
import { GeminiClient } from '../../backend/dist/modules/asistente/infrastructure/gemini.client.js';

const app = express();
app.use(express.json());
app.use((req, _res, next) => {
  const role = req.headers['x-test-role'];
  if (typeof role === 'string') req.user = { id_usuario: Number(req.headers['x-test-id'] || 1), rol: role, roles: [role], email: '', nombres: '', apellidos: '' };
  next();
});
app.use('/api/v1/asistente', asistenteRouter);

test('permisos, validación, cuota y respuestas del asistente', async (t) => {
  const server = app.listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', resolve));
  t.after(() => server.close());
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  const url = `http://127.0.0.1:${address.port}/api/v1/asistente/mensajes`;
  const call = (role?: string, body: unknown = { pregunta: '¿Dónde está la agenda?' }, id = 1) => fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...(role ? { 'x-test-role': role, 'x-test-id': String(id) } : {}) }, body: JSON.stringify(body) });
  assert.equal((await call()).status, 401);
  assert.equal((await call('ADMIN')).status, 403);
  assert.equal((await call('SOPORTE_TECNICO')).status, 403);
  assert.equal((await call('PADRE', { pregunta: 'Hola', rol: 'ADMIN' }, 2)).status, 400);
  assert.equal((await call('PADRE', { pregunta: 'a'.repeat(501) }, 2)).status, 400);
  const original = GeminiClient.prototype.generate;
  t.after(() => { GeminiClient.prototype.generate = original; });
  let providerCalls = 0;
  GeminiClient.prototype.generate = async () => {
    providerCalls += 1;
    return { ok: false, reason: 'disabled' };
  };
  const fallback = await call('PADRE', undefined, 3);
  assert.equal(fallback.status, 200);
  assert.equal((await fallback.json()).origen, 'reglas');
  assert.equal(providerCalls, 0, 'el texto libre sin tema no se envía al proveedor');
  GeminiClient.prototype.generate = async () => {
    providerCalls += 1;
    return { ok: true, text: 'Abre Agenda en tu panel.' };
  };
  const ai = await call('TERAPEUTA', { pregunta: '¿Dónde encuentro mi agenda?', tema: 'agenda' }, 4);
  assert.deepEqual(await ai.json(), { respuesta: 'Abre Agenda en tu panel.', origen: 'ia' });
  assert.equal(providerCalls, 1, 'el tema predefinido sí puede consultar el proveedor');
  for (let i = 0; i < 10; i++) assert.equal((await call('PADRE', undefined, 5)).status, 200);
  assert.equal(providerCalls, 1, 'las llamadas de cuota sin tema también se resuelven localmente');
  const limited = await call('PADRE', undefined, 5);
  assert.equal(limited.status, 429);
  assert.ok(limited.headers.get('retry-after'));
  assert.equal((await call('PADRE', undefined, 6)).status, 200);
});
