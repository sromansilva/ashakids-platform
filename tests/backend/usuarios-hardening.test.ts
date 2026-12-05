import assert from 'node:assert/strict';
import test from 'node:test';
import { memoryApp } from './support-test-helpers.mjs';

test('usuarios exige ADMIN, valida entradas y conserva el cambio propio de contraseña', async (t) => {
  const app = await memoryApp(t);

  assert.equal((await app.call('/usuarios')).status, 401);
  assert.equal((await app.call('/usuarios', { method: 'POST', body: {} })).status, 401);

  const parent = app.users.PADRE;
  const therapist = app.users.TERAPEUTA;
  const admin = app.users.ADMIN;
  assert.equal((await app.call('/usuarios', { cookie: parent.cookie })).status, 403);
  assert.equal((await app.call(`/usuarios/${admin.id_usuario}`, { cookie: therapist.cookie })).status, 403);
  assert.equal((await app.call('/usuarios?limit=abc', { cookie: admin.cookie })).status, 400);
  assert.equal((await app.call('/usuarios/abc', { cookie: admin.cookie })).status, 400);
  assert.equal((await app.call('/usuarios/99999999', { cookie: admin.cookie })).status, 404);

  const unsafeAdminCreation = await app.call('/usuarios', {
    method: 'POST',
    cookie: admin.cookie,
    body: { nombres: 'Admin', apellidos: 'Invitado', email: 'admin-invitado@example.invalid', rol: 'ADMIN' },
  });
  assert.equal(unsafeAdminCreation.status, 400);
  assert.equal((await app.db.query('SELECT count(*)::int AS total FROM usuarios')).rows[0].total, 3);

  const badEdit = await app.call(`/usuarios/${parent.id_usuario}`, {
    method: 'PATCH',
    cookie: admin.cookie,
    body: { password: 'Temporal-Insegura-123' },
  });
  assert.equal(badEdit.status, 400);

  const selfPasswordChange = await app.call(`/usuarios/${parent.id_usuario}`, {
    method: 'PATCH',
    cookie: parent.cookie,
    body: { current_password: app.password, password: 'Nueva-Clave-Segura-2026!' },
  });
  assert.equal(selfPasswordChange.status, 200);
  assert.equal(selfPasswordChange.data.success, true);

  const invitation = await app.call('/usuarios', {
    method: 'POST',
    cookie: admin.cookie,
    body: { nombres: 'Familia', apellidos: 'Prueba', email: 'familia-nueva@example.invalid', rol: 'PADRE' },
  });
  assert.equal(invitation.status, 201);
  assert.deepEqual(invitation.data.roles, ['PADRE']);
  assert.notEqual(invitation.data.correo_bienvenida, 'ENVIADO');

  const stored = (await app.db.query(
    'SELECT password_hash, password_change_required FROM usuarios WHERE id_usuario = $1',
    [invitation.data.id_usuario],
  )).rows[0];
  assert.equal(stored.password_change_required, true);
  assert.match(stored.password_hash, /^\$argon2/);
  assert.notEqual(stored.password_hash, '$argon2id$v=19$m=65536,t=3,p=4$dummyhash');
});
