import assert from 'node:assert/strict';
import test from 'node:test';
import { memoryApp } from './support-test-helpers.mjs';

test('GET therapist availability returns current and future blocks only for the requested therapist', async (t) => {
  const { db, users, call } = await memoryApp(t);
  const therapistId = (await db.query(
    'SELECT id_terapeuta FROM terapeutas WHERE id_usuario = $1',
    [users.TERAPEUTA.id_usuario],
  )).rows[0].id_terapeuta;
  const secondUser = (await db.query(
    `INSERT INTO usuarios(nombres, apellidos, codigo_usuario, email, password_hash, activo)
     VALUES ('Segundo', 'Terapeuta', 't-two', 't-two@example.invalid', 'unused', true)
     RETURNING id_usuario`,
  )).rows[0];
  const secondTherapistId = (await db.query(
    "INSERT INTO terapeutas(id_usuario, especialidad) VALUES ($1, 'Prueba secundaria') RETURNING id_terapeuta",
    [secondUser.id_usuario],
  )).rows[0].id_terapeuta;

  assert.notEqual(Number(therapistId), users.TERAPEUTA.id_usuario,
    'the fixture must exercise therapist IDs distinct from user IDs');

  await db.query(
    'INSERT INTO turnos_semanales(id_terapeuta, dia, hora) VALUES ($1, 1, 9), ($2, 2, 10)',
    [therapistId, secondTherapistId],
  );
  const futureStart = new Date(Date.now() + 48 * 60 * 60 * 1000);
  const otherStart = new Date(Date.now() + 72 * 60 * 60 * 1000);
  const pastStart = new Date(Date.now() - 48 * 60 * 60 * 1000);
  const activeStart = new Date(Date.now() - 30 * 60 * 1000);
  const activeEnd = new Date(Date.now() + 30 * 60 * 1000);
  await db.query(
    `INSERT INTO bloqueos_agenda(id_terapeuta, inicio, fin)
     VALUES ($1, $2, $3), ($1, $4, $5), ($1, $6, $7), ($8, $9, $10)`,
    [
      therapistId,
      futureStart,
      new Date(futureStart.getTime() + 60 * 60 * 1000),
      pastStart,
      new Date(pastStart.getTime() + 60 * 60 * 1000),
      activeStart,
      activeEnd,
      secondTherapistId,
      otherStart,
      new Date(otherStart.getTime() + 60 * 60 * 1000),
    ],
  );

  const unauthenticated = await call(`/terapeutas/${therapistId}/disponibilidad`);
  assert.equal(unauthenticated.status, 401);

  // This route is consumed by the family booking flow, so verify its existing
  // authenticated family access while keeping the response free of extra data.
  const response = await call(`/terapeutas/${therapistId}/disponibilidad`, {
    cookie: users.PADRE.cookie,
  });
  assert.equal(response.status, 200);
  assert.deepEqual(response.data.turnos, [{ dia: 1, hora: 9 }]);
  assert.equal(response.data.bloqueos.length, 2);
  assert.deepEqual(response.data.bloqueos.map(({ inicio }) => inicio), [activeStart.toISOString(), futureStart.toISOString()]);
  assert.deepEqual(response.data.bloqueos.map((block) => Object.keys(block).sort()), [
    ['fin', 'inicio'],
    ['fin', 'inicio'],
  ]);
  assert.deepEqual(response.data.bloqueos[0], { inicio: activeStart.toISOString(), fin: activeEnd.toISOString() });
  assert.deepEqual(response.data.bloqueos[1], {
    inicio: futureStart.toISOString(),
    fin: new Date(futureStart.getTime() + 60 * 60 * 1000).toISOString(),
  });
  assert.doesNotMatch(JSON.stringify(response.data.bloqueos), /motivo|descripcion|paciente/i);
});
