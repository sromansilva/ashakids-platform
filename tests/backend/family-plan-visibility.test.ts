import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const { pool } = await import('../../backend/dist/core/database.js');
const { sesionesService } = await import('../../backend/dist/modules/sesiones/sesiones.service.js');
const { pacientesService } = await import('../../backend/dist/modules/pacientes/services/pacientes.service.js');
const { stripFamilyHiddenPlanSections } = await import('../../backend/dist/modules/clinica/domain/planNarrative.js');

const description = '[LÍNEA BASE CONFIRMADA]\nSimilitud fonética: 80%\n[OBJETIVOS TRABAJADOS EN INTRODUCTORIA]\nContexto clínico\n[RESULTADOS PREVIOS REVISADOS]\nResultado revisado: avance\n[OBJETIVOS DEL PLAN]\nPracticar';
const expected = '[OBJETIVOS DEL PLAN]\nPracticar';
const fallback = '[RECOMENDACIONES PARA LA FAMILIA]\nTu terapeuta te explicará el plan en la próxima sesión.';
const user = { id_usuario: 1, rol: 'PADRE', roles: ['PADRE'], nombres: 'Test', apellidos: '', email: 'test@example.invalid' };

test('ambas lecturas filtran planes estructurados y antiguos solo para PADRE', async (t) => {
  let current = description;
  t.mock.method(pool, 'query', async () => ({ rows: [{ id_tratamiento: 1, descripcion: current }] }));
  for (const [input, family] of [[description, expected], ['Notas clínicas antiguas', fallback]]) {
    current = input;
    for (const role of ['PADRE', 'TERAPEUTA', 'ADMIN'] as const) {
    const actor = { ...user, rol: role, roles: [role] };
    const expectedDescription = role === 'PADRE' ? family : input;
    assert.equal((await sesionesService.plan(1, actor))?.descripcion, expectedDescription);
    assert.equal((await pacientesService.tratamientos(1, { user: actor })).items[0].descripcion, expectedDescription);
    }
  }
});

test('el filtro descarta texto sin clasificar y secciones desconocidas o repetidas', () => {
  assert.equal(stripFamilyHiddenPlanSections(null), null);
  assert.equal(stripFamilyHiddenPlanSections('Texto anterior'), fallback);
  assert.equal(stripFamilyHiddenPlanSections('Preámbulo privado\n[OBJETIVOS DEL PLAN]\nMeta\n[SECCIÓN DESCONOCIDA]\nPrivado\n[RESULTADOS PREVIOS REVISADOS]\nUno\n[RESULTADOS PREVIOS REVISADOS]\nDos'), '[OBJETIVOS DEL PLAN]\nMeta');
  assert.equal(stripFamilyHiddenPlanSections('[LÍNEA BASE CONFIRMADA]\nUno\n[LÍNEA BASE CONFIRMADA]\nDos'), fallback);
});

test('TERAPEUTA limita tratamientos por su id_usuario y falla cerrado sin identidad', async (t) => {
  const calls: Array<{ sql: string; params: unknown[] }> = [];
  t.mock.method(pool, 'query', async (sql: string, params: unknown[] = []) => {
    calls.push({ sql, params });
    return { rows: [] };
  });

  const therapist = { ...user, id_usuario: 77, rol: 'TERAPEUTA', roles: ['TERAPEUTA'] };
  await pacientesService.tratamientos(42, { limit: 10, offset: 5, user: therapist });
  assert.equal(calls.length, 2);
  assert.match(calls[0].sql, /COUNT\(\*\)::integer\s+AS\s+total/i);
  assert.match(calls[0].sql, /AND\s+ter\.id_usuario\s*=\s*\$2/);
  assert.deepEqual(calls[0].params, [42, 77]);
  assert.match(calls[1].sql, /AND\s+ter\.id_usuario\s*=\s*\$4/);
  assert.deepEqual(calls[1].params, [42, 10, 5, 77]);

  const parent = { ...user, id_usuario: 77, rol: 'PADRE', roles: ['PADRE'] };
  await pacientesService.tratamientos(42, { user: parent });
  assert.equal(calls.length, 4);
  assert.match(calls[2].sql, /COUNT\(\*\)::integer\s+AS\s+total/i);
  assert.doesNotMatch(calls[2].sql, /AND\s+ter\.id_usuario\s*=\s*\$\d+/);
  assert.deepEqual(calls[2].params, [42]);
  assert.doesNotMatch(calls[3].sql, /AND\s+ter\.id_usuario\s*=\s*\$\d+/);
  assert.deepEqual(calls[3].params, [42, 50, 0]);

  const missingIdentity = { ...user, id_usuario: undefined as unknown as number, rol: 'TERAPEUTA', roles: ['TERAPEUTA'] };
  const closedResult = await pacientesService.tratamientos(42, { user: missingIdentity });
  assert.deepEqual(closedResult, { items: [], total: 0 });
  assert.equal(calls.length, 4);
});

test('PGlite: TERAPEUTA solo ve su propio plan y PADRE conserva visibilidad familiar de ambos', async () => {
  const requireFromBackend = createRequire(new URL('../../backend/package.json', import.meta.url));
  const { PGlite } = requireFromBackend('@electric-sql/pglite');
  const db = new PGlite();
  const originalQuery = pool.query.bind(pool);

  try {
    await db.exec(`
      CREATE TABLE usuarios (
        id_usuario INTEGER PRIMARY KEY,
        nombres TEXT NOT NULL,
        apellidos TEXT
      );
      CREATE TABLE terapeutas (
        id_terapeuta INTEGER PRIMARY KEY,
        id_usuario INTEGER NOT NULL
      );
      CREATE TABLE pacientes (
        id_paciente INTEGER PRIMARY KEY,
        nombres_paciente TEXT NOT NULL,
        apellidos_paciente TEXT
      );
      CREATE TABLE expedientes (
        id_expediente INTEGER PRIMARY KEY,
        id_paciente INTEGER NOT NULL
      );
      CREATE TABLE tratamientos (
        id_tratamiento INTEGER PRIMARY KEY,
        id_expediente INTEGER NOT NULL,
        id_terapeuta INTEGER,
        nombre_tratamiento TEXT NOT NULL,
        descripcion TEXT,
        area TEXT,
        mundos_asignados TEXT[],
        sesiones_recomendadas INTEGER,
        id_sesion_origen INTEGER,
        id_prediccion INTEGER,
        frecuencia_semanal INTEGER,
        fonemas_priorizados TEXT[],
        estado_tratamiento TEXT,
        fecha_inicio DATE,
        fecha_fin DATE
      );
      CREATE TABLE reservas (
        id_reserva INTEGER PRIMARY KEY,
        id_tratamiento INTEGER
      );
      CREATE TABLE sesiones (
        id_sesion INTEGER PRIMARY KEY,
        id_reserva INTEGER,
        estado_sesion TEXT,
        asistencia TEXT
      );

      INSERT INTO usuarios (id_usuario, nombres, apellidos) VALUES
        (77, 'Ana', 'Terapeuta'),
        (88, 'Beto', 'Terapeuta');
      INSERT INTO terapeutas (id_terapeuta, id_usuario) VALUES
        (10, 77),
        (20, 88);
      INSERT INTO pacientes (id_paciente, nombres_paciente, apellidos_paciente) VALUES
        (1, 'Leo', 'Prueba');
      INSERT INTO expedientes (id_expediente, id_paciente) VALUES
        (1, 1);
      INSERT INTO tratamientos (id_tratamiento, id_expediente, id_terapeuta, nombre_tratamiento, descripcion) VALUES
        (101, 1, 10, 'Plan Terapeuta A 1', '${description.replace(/'/g, "''")}'),
        (102, 1, 20, 'Plan Terapeuta B 1', '${description.replace(/'/g, "''")}'),
        (103, 1, 10, 'Plan Terapeuta A 2', '${description.replace(/'/g, "''")}'),
        (104, 1, 20, 'Plan Terapeuta B 2', '${description.replace(/'/g, "''")}'),
        (105, 1, 10, 'Plan Terapeuta A 3', '${description.replace(/'/g, "''")}');
    `);

    pool.query = ((sql: string, params?: unknown[]) => db.query(sql, params)) as typeof pool.query;

    const therapistA = { ...user, id_usuario: 77, rol: 'TERAPEUTA', roles: ['TERAPEUTA'] };
    const therapistPage1 = await pacientesService.tratamientos(1, { limit: 2, offset: 0, user: therapistA });
    assert.equal(therapistPage1.total, 3);
    assert.deepEqual(therapistPage1.items.map(item => item.id_tratamiento), [105, 103]);
    assert.equal(therapistPage1.items[0].descripcion, description);
    assert.equal(therapistPage1.items.some(item => item.id_tratamiento === 102 || item.id_tratamiento === 104), false);

    const therapistOutOfRange = await pacientesService.tratamientos(1, { limit: 2, offset: 10, user: therapistA });
    assert.deepEqual(therapistOutOfRange.items, []);
    assert.equal(therapistOutOfRange.total, 3);

    const parent = { ...user, id_usuario: 1, rol: 'PADRE', roles: ['PADRE'] };
    const parentPage1 = await pacientesService.tratamientos(1, { limit: 2, offset: 0, user: parent });
    assert.equal(parentPage1.total, 5);
    assert.deepEqual(parentPage1.items.map(item => item.id_tratamiento), [105, 104]);
    assert.equal(parentPage1.items[0].descripcion, expected);
    assert.equal(parentPage1.items[1].descripcion, expected);

    const parentPage2 = await pacientesService.tratamientos(1, { limit: 2, offset: 2, user: parent });
    assert.equal(parentPage2.total, 5);
    assert.deepEqual(parentPage2.items.map(item => item.id_tratamiento), [103, 102]);

    const parentOutOfRange = await pacientesService.tratamientos(1, { limit: 2, offset: 10, user: parent });
    assert.deepEqual(parentOutOfRange.items, []);
    assert.equal(parentOutOfRange.total, 5);
  } finally {
    pool.query = originalQuery;
    await db.close();
  }
});
