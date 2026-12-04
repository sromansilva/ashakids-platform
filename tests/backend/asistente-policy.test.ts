import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GeminiClient } from '../../backend/dist/modules/asistente/infrastructure/gemini.client.js';
import { responder } from '../../backend/dist/modules/asistente/services/asistente.service.js';
import { RESPUESTA_SEGURA } from '../../backend/dist/modules/asistente/services/asistente.policy.js';

test('enmascara datos identificables en el cuerpo enviado al proveedor', async (t) => {
  const original = globalThis.fetch;
  let sent = '';
  globalThis.fetch = async (_url, init) => {
    sent = String(init?.body);
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'Abre Agenda.' }] } }] }), { status: 200 });
  };
  t.after(() => { globalThis.fetch = original; });
  const client = new GeminiClient({ enabled: true, apiKey: 'test', model: 'test', timeoutMs: 1000 });
  const result = await responder('Agenda: correo prueba@example.com teléfono +51 987 654 321 DNI 12345678 enlace https://meet.google.com/abc-defg-hij', 'PADRE', undefined, client);
  assert.equal(result.origen, 'ia');
  for (const value of ['prueba@example.com', '987 654 321', '12345678', 'meet.google.com']) assert.ok(!sent.includes(value), value);
  assert.match(sent, /oculto/);
});

test('sustituye respuestas clínicas para familias y evita enviar datos clínicos', async () => {
  let calls = 0;
  const client = { generate: async () => { calls++; return { ok: true as const, text: 'El diagnóstico es un trastorno con puntaje 90%.' }; } };
  assert.equal((await responder('¿Dónde está la agenda?', 'PADRE', undefined, client)).respuesta, RESPUESTA_SEGURA);
  assert.equal((await responder('Mi hijo tiene un diagnóstico de trastorno', 'PADRE', undefined, client)).origen, 'reglas');
  assert.equal(calls, 1);
});
