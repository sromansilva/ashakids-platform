import { test } from 'node:test';
import assert from 'node:assert/strict';
import { responder } from '../../backend/dist/modules/asistente/services/asistente.service.js';
import { contieneDatosClinicos, contieneDatosPersonales, contieneDatosSensibles, RESPUESTA_PRIVACIDAD, RESPUESTA_SEGURA } from '../../backend/dist/modules/asistente/services/asistente.policy.js';

test('identifica datos personales comunes y referencias familiares', () => {
  for (const text of [
    'correo prueba@example.com',
    'teléfono +51 987 654 321',
    'DNI 12345678',
    'Mi hijo Mateo usa AshaKids',
    'El paciente se llama Mateo Pérez',
  ]) assert.equal(contieneDatosPersonales(text), true, text);
  assert.equal(contieneDatosPersonales('¿Cómo agendo una cita virtual?'), false);
});

test('no envía datos personales ni clínicos individuales al proveedor', async () => {
  let calls = 0;
  const client = { generate: async () => { calls++; return { ok: true as const, text: 'Respuesta general.' }; } };
  for (const question of [
    'Agenda: correo prueba@example.com',
    'DNI 12345678, ¿dónde agendo?',
    'Mi hijo Mateo no pronuncia la r',
  ]) {
    const result = await responder(question, 'PADRE', undefined, client);
    assert.equal(result.origen, 'reglas');
    assert.equal(result.respuesta, RESPUESTA_PRIVACIDAD);
  }
  assert.equal(calls, 0);
});

test('solo envía a Gemini una plantilla fija para una intención permitida', async () => {
  let sent = '';
  const client = { generate: async ({ userText }: { userText: string }) => { sent = userText; return { ok: true as const, text: 'Abre Agenda.' }; } };
  const question = '¿Cómo puedo explorar el catálogo de terapeutas? texto privado no debe salir';
  const result = await responder(question, 'PADRE', 'especialistas', client);
  assert.equal(result.origen, 'ia');
  assert.equal(sent, 'Explica dónde consultar el directorio de especialistas en AshaKids.');
  assert.equal(sent.includes(question), false);
});

test('responde localmente a texto libre y nunca llama a Gemini sin una intención', async () => {
  let calls = 0;
  const client = { generate: async () => { calls++; return { ok: true as const, text: 'Respuesta general.' }; } };
  const result = await responder('¿Cómo puedo explorar el catálogo de terapeutas?', 'PADRE', undefined, client);
  assert.equal(result.origen, 'reglas');
  assert.equal(calls, 0);
});

test('rechaza respuestas sensibles de Gemini para todos los roles', async () => {
  const sensitiveOutputs = [
    'El paciente se llama Mateo Pérez.',
    'El teléfono de contacto es +51 987 654 321.',
    'Un diagnóstico de trastorno requiere evaluación profesional.',
  ];
  for (const role of ['PADRE', 'TERAPEUTA'] as const) {
    for (const text of sensitiveOutputs) {
      const client = { generate: async () => ({ ok: true as const, text }) };
      const result = await responder('¿Dónde encuentro la agenda?', role, 'agenda', client);
      assert.equal(result.origen, 'reglas', `${role}: ${text}`);
      assert.equal(result.respuesta, RESPUESTA_SEGURA, `${role}: ${text}`);
    }
  }
});

test('sustituye respuestas clínicas para familias y evita enviar datos clínicos', async () => {
  let calls = 0;
  const client = { generate: async () => { calls++; return { ok: true as const, text: 'El diagnóstico es un trastorno con puntaje 90%.' }; } };
  assert.equal((await responder('¿Dónde está la agenda?', 'PADRE', 'agenda', client)).respuesta, RESPUESTA_SEGURA);
  assert.equal(contieneDatosClinicos('Mi hijo tiene un diagnóstico de trastorno'), true);
  assert.equal(contieneDatosSensibles('Mi hijo tiene un diagnóstico de trastorno'), true);
  assert.equal((await responder('Mi hijo tiene un diagnóstico de trastorno', 'PADRE', undefined, client)).respuesta, RESPUESTA_PRIVACIDAD);
  assert.equal(calls, 1);
});
