import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { GeminiClient } from '../../backend/dist/modules/asistente/infrastructure/gemini.client.js';

const config = { enabled: true, apiKey: 'test-secret-key', model: 'gemini-2.5-flash-lite', timeoutMs: 100 };
const input = { systemInstruction: 'Instrucci?n general', userText: 'Pregunta general', maxOutputTokens: 120 };
const json = (value: unknown, status = 200) => new Response(JSON.stringify(value), { status, headers: { 'Content-Type': 'application/json' } });

describe('GeminiClient', () => {
  it('no llama al proveedor cuando est? desactivado o falta la clave', async (t) => {
    const fetchMock = t.mock.method(globalThis, 'fetch', async () => { throw new Error('unexpected'); });
    for (const options of [{ ...config, enabled: false }, { ...config, apiKey: '  ' }]) {
      assert.deepEqual(await new GeminiClient(options).generate(input), { ok: false, reason: 'disabled' });
    }
    assert.equal(fetchMock.mock.callCount(), 0);
  });

  it('env?a URL, cabecera y cuerpo esperados, sin incluir la clave en URL ni cuerpo', async (t) => {
    t.mock.method(globalThis, 'fetch', async (url, init) => {
      assert.equal(String(url), 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent');
      assert.equal(init?.method, 'POST');
      const headers = new Headers(init?.headers);
      assert.equal(headers.get('x-goog-api-key'), config.apiKey);
      assert.equal(headers.get('content-type'), 'application/json');
      assert.ok(!String(url).includes(config.apiKey));
      assert.ok(!String(init?.body).includes(config.apiKey));
      assert.deepEqual(JSON.parse(String(init?.body)), {
        systemInstruction: { parts: [{ text: input.systemInstruction }] },
        contents: [{ role: 'user', parts: [{ text: input.userText }] }],
        generationConfig: { temperature: 0.4, maxOutputTokens: 120 },
        safetySettings: ['HARM_CATEGORY_HARASSMENT', 'HARM_CATEGORY_HATE_SPEECH', 'HARM_CATEGORY_SEXUALLY_EXPLICIT', 'HARM_CATEGORY_DANGEROUS_CONTENT'].map((category) => ({ category, threshold: 'BLOCK_LOW_AND_ABOVE' })),
      });
      return json({ candidates: [{ content: { parts: [{ text: ' Hola ' }, { text: 'mundo ' }] } }] });
    });
    assert.deepEqual(await new GeminiClient(config).generate(input), { ok: true, text: 'Hola mundo' });
  });

  it('clasifica timeout y aborta la petici?n', async (t) => {
    t.mock.method(globalThis, 'fetch', async (_url, init) => new Promise((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => reject(new Error('aborted')));
    }));
    assert.deepEqual(await new GeminiClient({ ...config, timeoutMs: 10 }).generate(input), { ok: false, reason: 'timeout' });
  });

  for (const [label, response, reason] of [
    ['429', json({}, 429), 'rate_limited'],
    ['5xx', json({}, 503), 'http_error'],
    ['prompt bloqueado', json({ promptFeedback: { blockReason: 'SAFETY' } }), 'blocked'],
    ['candidato bloqueado', json({ candidates: [{ finishReason: 'SAFETY' }] }), 'blocked'],
    ['candidatos vacíos', json({ candidates: [] }), 'empty'],
    ['texto vacío', json({ candidates: [{ content: { parts: [{ text: '  ' }] } }] }), 'empty'],
  ] as const) {
    it(`clasifica ${label}`, async (t) => {
      t.mock.method(globalThis, 'fetch', async () => response);
      assert.deepEqual(await new GeminiClient(config).generate(input), { ok: false, reason });
    });
  }

  it('clasifica fallos de red sin propagar excepciones', async (t) => {
    t.mock.method(globalThis, 'fetch', async () => { throw new Error('failure with secret'); });
    assert.deepEqual(await new GeminiClient(config).generate(input), { ok: false, reason: 'network' });
  });
});
