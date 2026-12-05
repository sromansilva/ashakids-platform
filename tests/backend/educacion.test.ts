import { test } from 'node:test';
import assert from 'node:assert/strict';
import express from '../../backend/node_modules/express/index.js';

process.env.ASHAKIDS_ENV_FILE = 'archivo-inexistente-para-pruebas.env';
process.env.ENVIRONMENT = 'test';
const { pool } = await import('../../backend/dist/core/database.js');
const { educacionRouter } = await import('../../backend/dist/modules/educacion/educacion.routes.js');
const { speechTranscriptionService } = await import('../../backend/dist/modules/mundo_asha/services/speech-transcription.service.js');
const { juegosService } = await import('../../backend/dist/modules/juegos/juegos.service.js');

const app = express();
app.use((req, _res, next) => {
  const role = req.headers['x-test-role'];
  if (typeof role === 'string') req.user = { id_usuario: 1, email: '', nombres: '', apellidos: '', rol: role as 'PADRE', roles: [role] };
  next();
});
app.use('/educacion', educacionRouter);
app.use((err: { code?: string }, _req: unknown, res: express.Response, _next: express.NextFunction) => res.status(err.code === 'LIMIT_FILE_SIZE' ? 413 : 500).json({ error: err.code }));

test('transcripción educativa: PADRE captura audio y ADMIN no captura ni registra intentos', async (t) => {
  let consent = true, owner = true, transcriptions = 0, attempts = 0;
  t.mock.method(pool, 'query', async (sql: string) => {
    if (sql.includes('consentimientos_ia')) return { rows: consent ? [{ estado: 'CONCEDIDO' }] : [] };
    if (sql.includes('pacientes')) return { rows: owner ? [{ '?column?': 1 }] : [] };
    throw new Error(`Consulta inesperada: ${sql}`);
  });
  t.mock.method(speechTranscriptionService, 'transcribirAudio', async () => { transcriptions++; return { texto: 'Hola mundo' }; });
  t.mock.method(juegosService, 'registrarIntento', async () => {
    attempts++;
    return { id_intento: 7, experiencia_otorgada: 3, resumen: {} };
  });
  const server = app.listen(0, '127.0.0.1');
  await new Promise<void>(resolve => server.once('listening', resolve));
  t.after(() => server.close());
  const address = server.address(); assert.ok(address && typeof address === 'object');
  const url = `http://127.0.0.1:${address.port}/educacion/voz/transcribir`;
  const call = (role?: string, fields: Record<string, string> = { id_paciente: '1' }, mime = 'audio/webm', size = 8) => {
    const form = new FormData(); for (const [key, value] of Object.entries(fields)) form.append(key, value);
    if (size) form.append('audio', new Blob([new Uint8Array(size)], { type: mime }), 'audio.webm');
    return fetch(url, { method: 'POST', headers: role ? { 'x-test-role': role } : {}, body: form });
  };
  assert.equal((await call()).status, 401);
  for (const role of ['TERAPEUTA', 'SOPORTE_TECNICO', 'ADMIN']) assert.equal((await call(role)).status, 403);
  assert.equal((await call('PADRE', {})).status, 400);
  assert.equal((await call('PADRE', { id_paciente: '1', nivel: '8' })).status, 400);
  assert.equal((await call('PADRE', { id_paciente: '1', nivel: '1' })).status, 400);
  assert.equal((await call('PADRE', { id_paciente: '1', duracion_segundos: '3601' })).status, 400);
  assert.equal((await call('PADRE', { id_paciente: '1' }, 'audio/webm', 0)).status, 400);
  assert.equal((await call('PADRE', undefined, 'text/plain')).status, 415);
  assert.equal((await call('PADRE', undefined, 'audio/webm', 10 * 1024 * 1024 + 1)).status, 413);
  owner = false; assert.equal((await call('PADRE')).status, 404); owner = true;
  consent = false; assert.equal((await call('PADRE')).status, 403); consent = true;
  assert.equal(transcriptions, 0);
  const response = await call('PADRE', { id_paciente: '1', frase_esperada: 'Hola mundo' });
  assert.equal(response.status, 200);
  const body = await response.json(); assert.equal(body.transcripcion, 'Hola mundo'); assert.equal(body.comparacion.es_coincidente, true); assert.equal(body.guardado, false);
  const saved = await call('ADMIN', { id_paciente: '1', nivel: '1', clave_intento: '123e4567-e89b-42d3-a456-426614174000' });
  assert.equal(saved.status, 403);
  assert.equal(transcriptions, 1);
  assert.equal(attempts, 0);
});
