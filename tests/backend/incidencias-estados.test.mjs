import { test } from 'node:test';
import assert from 'node:assert/strict';
import { memoryApp } from './support-test-helpers.mjs';
const { migrateIncidencias } = await import('../../backend/dist/modules/incidencias/incidencias.migration.js');

test('state migration preserves historical states, incident content, timestamps and notes', { timeout: 30000 }, async (t) => {
  const { db, users } = await memoryApp(t, { migrations: [migrateIncidencias] });
  // Simulate rows created by previous releases in an isolated PostgreSQL instance.
  await db.exec('ALTER TABLE incidencias DROP CONSTRAINT incidencias_estado_ck');
  const legacy = [
    ['RECIBIDA', 'RECIBIDA'], ['NUEVA', 'RECIBIDA'], ['ABIERTA', 'RECIBIDA'],
    ['LEIDA', 'EN ATENCIÓN'], ['LEÍDA', 'EN ATENCIÓN'], ['EN PROCESO', 'EN ATENCIÓN'],
    ['EN_PROCESO', 'EN ATENCIÓN'], ['EN_REVISION', 'EN ATENCIÓN'], ['EN ATENCIÓN', 'EN ATENCIÓN'],
    ['ATENDIDA', 'RESUELTA'], ['SOLUCIONADA', 'RESUELTA'], ['RESUELTA', 'RESUELTA'],
  ];
  const expected = [];
  for (const [previous, next] of legacy) {
    const result = await db.query(`INSERT INTO incidencias(tipo, solicitud, solicitante, rol_solicitante, prioridad, estado)
      VALUES ('Funcional', $1, 'Prueba', 'PADRE', 2, $2) RETURNING id_incidencia`, [`Contenido original: ${previous}`, previous]);
    expected.push({ id_incidencia: result.rows[0].id_incidencia, estado: previous });
  }
  await db.query(`INSERT INTO incidencia_notas(id_incidencia, id_autor, contenido, interna)
    VALUES ($1, $2, 'Nota que se debe conservar', true)`, [expected[0].id_incidencia, users.ADMIN.id_usuario]);
  const snapshot = async () => (await db.query('SELECT id_incidencia, solicitud, fecha_creacion, fecha_actualizacion FROM incidencias ORDER BY id_incidencia')).rows;
  const original = await snapshot();
  await migrateIncidencias();
  await migrateIncidencias();
  assert.deepEqual((await db.query('SELECT id_incidencia, estado FROM incidencias ORDER BY id_incidencia')).rows, expected);
  assert.deepEqual(await snapshot(), original);
  assert.equal((await db.query('SELECT contenido FROM incidencia_notas')).rows[0].contenido, 'Nota que se debe conservar');

});

test('admin and therapist incident APIs share the three-state workflow and reject obsolete inputs', { timeout: 30000 }, async (t) => {
  const { db, users, call } = await memoryApp(t, { migrations: [migrateIncidencias] });
  const therapist = (await db.query('SELECT id_terapeuta FROM terapeutas WHERE id_usuario=$1', [users.TERAPEUTA.id_usuario])).rows[0];
  for (const [user, tipo] of [
    [users.TERAPEUTA, 'Información de Perfil'],
    [users.TERAPEUTA, 'Problemas de información'],
    [users.ADMIN, 'Cuentas y Permisos'],
    [users.ADMIN, 'Problemas de permisos'],
    [users.ADMIN, 'Paciente / Agenda'],
    [users.ADMIN, 'Problemas de información'],
  ]) {
    const rejected = await call('/incidencias', { method: 'POST', cookie: user.cookie, body: {
      tipo, descripcion: 'Esta variedad no corresponde al rol solicitante.',
    } });
    assert.equal(rejected.status, 400);
  }
  for (const tipo of [
    'Acceso a pacientes asignados', 'Acceso a agenda y sesiones',
    'Permisos para reportes clínicos', 'Acceso a herramientas terapéuticas',
  ]) {
    const submitted = await call('/incidencias', { method: 'POST', cookie: users.TERAPEUTA.cookie, body: {
      tipo, descripcion: 'No puedo acceder a esta función de mi rol.',
    } });
    assert.equal(submitted.status, 201, JSON.stringify(submitted.data));
    assert.equal(submitted.data.area_destino, 'ADMINISTRACION');
  }
  const adminCreated = await call('/incidencias', { method: 'POST', cookie: users.PADRE.cookie, body: {
    tipo: 'Cuentas y Permisos', descripcion: 'Consulta sobre permisos de la cuenta.',
  } });
  assert.equal(adminCreated.status, 201);
  const adminId = adminCreated.data.id_incidencia;
  const adminPath = `/admin/incidencias/${adminId}`;
  for (const estado of ['RECIBIDA', 'EN ATENCIÓN', 'RESUELTA']) {
    const response = await call(adminPath, { method: 'PATCH', cookie: users.ADMIN.cookie, body: { estado } });
    assert.equal(response.status, 200, JSON.stringify(response.data));
    assert.equal(response.data.estado, estado);
  }
  for (const estado of ['LEIDA', 'LEÍDA', 'EN PROCESO', 'SOLUCIONADA', 'ATENDIDA', 'ABIERTA', null]) {
    assert.equal((await call(adminPath, { method: 'PATCH', cookie: users.ADMIN.cookie, body: { estado } })).status, 400);
  }
  assert.equal((await call(`/incidencias/${adminId}`, { cookie: users.PADRE.cookie })).data.estado, 'RESUELTA');

  const therapistIncident = (await db.query(`INSERT INTO incidencias (
    id_usuario, tipo, solicitud, solicitante, rol_solicitante, responsable, area_destino,
    id_terapeuta, prioridad, estado
  ) VALUES ($1, 'Paciente / Agenda', 'Consulta asignada', 'Familia de prueba', 'PADRE', 'terapeuta',
    'TERAPEUTA', $2, 2, 'RECIBIDA') RETURNING id_incidencia`, [users.PADRE.id_usuario, therapist.id_terapeuta])).rows[0];
  const therapistPath = `/incidencias/${therapistIncident.id_incidencia}/estado`;
  for (const estado of ['RECIBIDA', 'EN ATENCIÓN', 'RESUELTA']) {
    const response = await call(therapistPath, { method: 'PATCH', cookie: users.TERAPEUTA.cookie, body: { estado } });
    assert.equal(response.status, 200, JSON.stringify(response.data));
    assert.equal(response.data.estado, estado);
  }
  for (const estado of ['LEIDA', 'LEÍDA', 'EN PROCESO', 'SOLUCIONADA', 'ATENDIDA', 'ABIERTA', null]) {
    assert.equal((await call(therapistPath, { method: 'PATCH', cookie: users.TERAPEUTA.cookie, body: { estado } })).status, 400);
  }
  assert.equal((await call(`/incidencias/${therapistIncident.id_incidencia}`, { cookie: users.PADRE.cookie })).data.estado, 'RESUELTA');
});

test('PATCH /incidencias/:id/estado enforces role and therapist ownership before update', { timeout: 30000 }, async (t) => {
  const { db, users, call } = await memoryApp(t, { migrations: [migrateIncidencias] });
  const therapist = (await db.query('SELECT id_terapeuta FROM terapeutas WHERE id_usuario=$1', [users.TERAPEUTA.id_usuario])).rows[0];
  const otherTherapistUser = (await db.query(
    `INSERT INTO usuarios (codigo_usuario, email, nombres, apellidos, password_hash, activo)
     VALUES ('T200', 'terapeuta.otro@example.test', 'Otro', 'Terapeuta', 'hash', true)
     RETURNING id_usuario`
  )).rows[0];
  const otherTherapist = (await db.query(
    `INSERT INTO terapeutas (id_usuario, especialidad)
     VALUES ($1, 'Lenguaje')
     RETURNING id_terapeuta`,
    [otherTherapistUser.id_usuario]
  )).rows[0];

  const secretDescripcion = 'Detalle clinico confidencial de otro usuario.';
  const foreignIncident = (await db.query(
    `INSERT INTO incidencias (
       id_usuario, tipo, solicitud, solicitante, rol_solicitante, responsable, area_destino,
       id_terapeuta, prioridad, estado
     ) VALUES ($1, 'Paciente / Agenda', $2, 'Otro Solicitante', 'ADMIN', 'terapeuta',
       'TERAPEUTA', $3, 2, 'RECIBIDA') RETURNING id_incidencia`,
    [users.ADMIN.id_usuario, secretDescripcion, otherTherapist.id_terapeuta]
  )).rows[0];

  // PADRE sobre incidencia ajena: 403, sin cambio de estado ni exposicion de descripcion
  const padreAttempt = await call(`/incidencias/${foreignIncident.id_incidencia}/estado`, {
    method: 'PATCH',
    cookie: users.PADRE.cookie,
    body: { estado: 'RESUELTA' },
  });
  assert.equal(padreAttempt.status, 403);
  assert.equal(padreAttempt.data?.descripcion, undefined);
  assert.equal(JSON.stringify(padreAttempt.data || {}).includes(secretDescripcion), false);
  assert.equal(
    (await db.query('SELECT estado FROM incidencias WHERE id_incidencia=$1', [foreignIncident.id_incidencia])).rows[0].estado,
    'RECIBIDA'
  );

  // TERAPEUTA no asignado: 403, sin cambio de estado
  const unassignedAttempt = await call(`/incidencias/${foreignIncident.id_incidencia}/estado`, {
    method: 'PATCH',
    cookie: users.TERAPEUTA.cookie,
    body: { estado: 'EN ATENCIÓN' },
  });
  assert.equal(unassignedAttempt.status, 403);
  assert.equal(
    (await db.query('SELECT estado FROM incidencias WHERE id_incidencia=$1', [foreignIncident.id_incidencia])).rows[0].estado,
    'RECIBIDA'
  );

  // TERAPEUTA asignado: 200 y actualiza estado
  const assignedIncident = (await db.query(
    `INSERT INTO incidencias (
       id_usuario, tipo, solicitud, solicitante, rol_solicitante, responsable, area_destino,
       id_terapeuta, prioridad, estado
     ) VALUES ($1, 'Paciente / Agenda', 'Consulta asignada al terapeuta', 'Familia de prueba', 'PADRE', 'terapeuta',
       'TERAPEUTA', $2, 2, 'RECIBIDA') RETURNING id_incidencia`,
    [users.PADRE.id_usuario, therapist.id_terapeuta]
  )).rows[0];
  const assignedAttempt = await call(`/incidencias/${assignedIncident.id_incidencia}/estado`, {
    method: 'PATCH',
    cookie: users.TERAPEUTA.cookie,
    body: { estado: 'EN ATENCIÓN' },
  });
  assert.equal(assignedAttempt.status, 200, JSON.stringify(assignedAttempt.data));
  assert.equal(assignedAttempt.data.estado, 'EN ATENCIÓN');

  // ADMIN: 200 sobre cualquier incidencia
  const adminAttempt = await call(`/incidencias/${foreignIncident.id_incidencia}/estado`, {
    method: 'PATCH',
    cookie: users.ADMIN.cookie,
    body: { estado: 'RESUELTA' },
  });
  assert.equal(adminAttempt.status, 200, JSON.stringify(adminAttempt.data));
  assert.equal(adminAttempt.data.estado, 'RESUELTA');
});
