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

test('transcripción educativa: revalida consentimiento en la transacción si se revoca durante la inferencia', async (t) => {
  let registrarOptions: unknown;
  t.mock.method(pool, 'query', async (sql: string) => {
    if (sql.includes('consentimientos_ia')) return { rows: [{ estado: 'CONCEDIDO' }] };
    if (sql.includes('pacientes')) return { rows: [{ '?column?': 1 }] };
    throw new Error(`Consulta inesperada: ${sql}`);
  });
  t.mock.method(speechTranscriptionService, 'transcribirAudio', async () => ({ texto: 'El perro corre' }));
  t.mock.method(juegosService, 'registrarIntento', async (_pacienteId: number, _world: string, _data: unknown, options?: unknown) => {
    registrarOptions = options;
    throw Object.assign(
      new Error('CONSENT_REQUIRED: Se requiere la autorización explícita del tutor para evaluación asistida por IA (Ley 29733).'),
      { status: 403, code: 'CONSENT_REQUIRED' },
    );
  });

  const server = app.listen(0, '127.0.0.1');
  await new Promise<void>(resolve => server.once('listening', resolve));
  t.after(() => server.close());
  const address = server.address(); assert.ok(address && typeof address === 'object');
  const url = `http://127.0.0.1:${address.port}/educacion/voz/transcribir`;

  const form = new FormData();
  form.append('id_paciente', '1');
  form.append('nivel', '1');
  form.append('clave_intento', '123e4567-e89b-42d3-a456-426614174000');
  form.append('audio', new Blob([new Uint8Array(8)], { type: 'audio/webm' }), 'audio.webm');

  const response = await fetch(url, { method: 'POST', headers: { 'x-test-role': 'PADRE' }, body: form });
  assert.equal(response.status, 403);
  const body = await response.json();
  assert.match(String(body.mensaje), /CONSENT_REQUIRED/);
  assert.deepEqual(registrarOptions, { requireConsentTipo: 'EVALUACION_FONOLOGICA_IA' });
});

test('juegosService.registrarIntento: bloquea fila del paciente con FOR UPDATE y rechaza con 403 si consentimiento fue revocado', async (t) => {
  const executedSql: string[] = [];
  let released = false;
  t.mock.method(pool, 'query', async (sql: string) => {
    if (sql.includes('FROM tratamientos')) return { rows: [{ mundos_asignados: ['VOZ'] }] };
    throw new Error(`pool.query inesperado: ${sql}`);
  });
  t.mock.method(juegosService as unknown as { ensurePatientWorlds: (id: number, worlds: string[]) => Promise<void> }, 'ensurePatientWorlds', async () => {});
  t.mock.method(pool, 'connect', async () => ({
    query: async (sql: string) => {
      executedSql.push(sql);
      if (sql.includes('FROM public.consentimientos_ia')) return { rows: [{ estado: 'REVOCADO' }] };
      return { rows: [] };
    },
    release: () => { released = true; },
  }));

  await assert.rejects(
    () => juegosService.registrarIntento(1, 'VOZ', {
      nivel: 1,
      respuestas: ['El perro corre'],
      duracion_segundos: 5,
      clave_intento: '123e4567-e89b-42d3-a456-426614174000',
    }, { requireConsentTipo: 'EVALUACION_FONOLOGICA_IA' }),
    (err: { status?: number; code?: string }) => err.status === 403 && err.code === 'CONSENT_REQUIRED',
  );

  assert.equal(released, true);
  assert.ok(executedSql.some(sql => sql.includes('FROM public.pacientes WHERE id_paciente = $1 FOR UPDATE')));
  assert.ok(executedSql.some(sql => sql.includes('ROLLBACK;')));
  assert.equal(executedSql.some(sql => sql.includes('INSERT INTO resultados_nivel')), false);
});

test('juegosService.registrarIntento: llamadas genéricas sin requireConsentTipo no consultan consentimientos_ia', async (t) => {
  const executedSql: string[] = [];
  t.mock.method(pool, 'query', async (sql: string) => {
    if (sql.includes('FROM tratamientos')) return { rows: [{ mundos_asignados: ['HABLA'] }] };
    throw new Error(`pool.query inesperado: ${sql}`);
  });
  t.mock.method(juegosService as unknown as { ensurePatientWorlds: (id: number, worlds: string[]) => Promise<void> }, 'ensurePatientWorlds', async () => {});
  t.mock.method(juegosService, 'getProgresoPaciente', async () => ({}));
  t.mock.method(pool, 'connect', async () => ({
    query: async (sql: string) => {
      executedSql.push(sql);
      if (sql.includes('FROM niveles n')) return { rows: [{ id_nivel: 10 }] };
      if (sql.includes('COALESCE(MAX(numero_intento), 0) + 1')) return { rows: [{ numero: 1 }] };
      if (sql.includes('INSERT INTO resultados_nivel')) return { rows: [{ id_resultado_nivel: 99 }] };
      return { rows: [] };
    },
    release: () => {},
  }));

  const result = await juegosService.registrarIntento(1, 'HABLA', {
    nivel: 1,
    respuestas: ['Mesa'],
    duracion_segundos: 4,
    clave_intento: '123e4567-e89b-42d3-a456-426614174000',
  });

  assert.equal(result.id_intento, 99);
  assert.equal(executedSql.some(sql => sql.includes('consentimientos_ia')), false);
  assert.equal(executedSql.some(sql => sql.includes('FOR UPDATE')), false);
  assert.ok(executedSql.some(sql => sql.includes('INSERT INTO resultados_nivel')));
});

test('juegosService.registrarIntento: camino genérico VOZ sin consentimiento ejecuta FOR UPDATE, guarda progreso y omite respuestas', async (t) => {
  const executedSql: string[] = [];
  let insertedDetalleJson: string | undefined;
  t.mock.method(pool, 'query', async (sql: string) => {
    if (sql.includes('FROM tratamientos')) return { rows: [{ mundos_asignados: ['VOZ'] }] };
    throw new Error(`pool.query inesperado: ${sql}`);
  });
  t.mock.method(juegosService as unknown as { ensurePatientWorlds: (id: number, worlds: string[]) => Promise<void> }, 'ensurePatientWorlds', async () => {});
  t.mock.method(juegosService, 'getProgresoPaciente', async () => ({}));
  t.mock.method(pool, 'connect', async () => ({
    query: async (sql: string, params?: unknown[]) => {
      executedSql.push(sql);
      if (sql.includes('FROM public.consentimientos_ia')) return { rows: [] };
      if (sql.includes('FROM niveles n')) return { rows: [{ id_nivel: 11 }] };
      if (sql.includes('COALESCE(MAX(numero_intento), 0) + 1')) return { rows: [{ numero: 1 }] };
      if (sql.includes('INSERT INTO resultados_nivel')) {
        insertedDetalleJson = String(params?.[5] ?? '');
        return { rows: [{ id_resultado_nivel: 100 }] };
      }
      return { rows: [] };
    },
    release: () => {},
  }));

  const result = await juegosService.registrarIntento(1, 'VOZ', {
    nivel: 1,
    respuestas: ['Transcripcion sensible sin consentimiento'],
    duracion_segundos: 5,
    clave_intento: '123e4567-e89b-42d3-a456-426614174000',
  });

  assert.equal(result.id_intento, 100);
  assert.ok(executedSql.some(sql => sql.includes('FROM public.pacientes WHERE id_paciente = $1 FOR UPDATE')));
  assert.ok(executedSql.some(sql => sql.includes('FROM public.consentimientos_ia')));
  assert.ok(insertedDetalleJson);
  const parsed = JSON.parse(insertedDetalleJson);
  assert.equal('respuestas' in parsed, false);
  assert.equal(insertedDetalleJson.includes('Transcripcion sensible sin consentimiento'), false);
});
