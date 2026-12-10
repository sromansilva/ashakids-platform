import test from 'node:test';
import assert from 'node:assert/strict';

process.env.ASHAKIDS_ENV_FILE = '__ashakids_nonexistent_test__.env';
process.env.ENVIRONMENT = 'test';

const { responder } = await import('../../backend/dist/modules/asistente/services/asistente.service.js');
const { RESPUESTA_PRIVACIDAD } = await import('../../backend/dist/modules/asistente/services/asistente.policy.js');
const { GeminiClient } = await import('../../backend/dist/modules/asistente/infrastructure/gemini.client.js');

function createMockClient(reply = 'Puedes revisar tu agenda en el menú principal.') {
  const calls: Array<{ systemInstruction: string; userText: string; maxOutputTokens: number }> = [];
  const client = {
    generate: async (input: { systemInstruction: string; userText: string; maxOutputTokens: number }) => {
      calls.push(input);
      return { ok: true as const, text: reply };
    },
  } as unknown as InstanceType<typeof GeminiClient>;
  return { client, calls };
}

test('bloquea datos sensibles (nombres, identificadores y datos clínicos) sin llamar a Gemini', async () => {
  const casosSensibles = [
    'Mi hijo se llama Mateo y tiene 5 años',
    'Su DNI es 12345678 y quiero ver su agenda',
    'Correo de contacto: familia@ejemplo.com',
    'Tiene diagnóstico de trastorno del habla y tartamudez',
  ];

  for (const pregunta of casosSensibles) {
    const { client, calls } = createMockClient();
    const res = await responder(pregunta, 'PADRE', 'agenda', client);
    assert.equal(res.origen, 'reglas');
    assert.equal(res.respuesta, RESPUESTA_PRIVACIDAD);
    assert.equal(calls.length, 0);
  }
});

test('bloquea texto libre ambiguo sin tema predefinido y no llama a Gemini', async () => {
  const { client, calls } = createMockClient();
  const res = await responder('Quiero saber cómo funciona esto exactamente', 'PADRE', undefined, client);

  assert.equal(res.origen, 'reglas');
  assert.equal(calls.length, 0);
});

test('envía a Gemini únicamente la intención predefinida y nunca el texto libre del usuario', async () => {
  const { client, calls } = createMockClient('En la sección Agenda puedes consultar tus próximas citas.');
  const textoLibre = 'Pregunta libre que nunca debe llegar al proveedor';
  const res = await responder(textoLibre, 'PADRE', 'agenda', client);

  assert.equal(res.origen, 'ia');
  assert.equal(calls.length, 1);
  assert.equal(calls[0].userText.includes(textoLibre), false);
  assert.equal(calls[0].systemInstruction.includes(textoLibre), false);
  assert.match(calls[0].userText, /agenda general en AshaKids/i);
});
