import assert from 'node:assert/strict';
import test from 'node:test';
import { memoryApp } from './support-test-helpers.mjs';

test('admin cuentas hidrata perfiles en GET, persiste PADRE/TERAPEUTA, valida estrictamente y hace rollback si falla auditoría', async (t) => {
  const app = await memoryApp(t);
  const admin = app.users.ADMIN;
  const parent = app.users.PADRE;
  const therapist = app.users.TERAPEUTA;

  await app.db.query(
    `UPDATE tutores SET parentesco = 'Madre', telefono = '999111222', direccion = 'Av. Inicial 100' WHERE id_usuario = $1`,
    [parent.id_usuario]
  );
  await app.db.query(
    `UPDATE terapeutas SET especialidad = 'Lenguaje', anios_experiencia = 4, idiomas = 'Español' WHERE id_usuario = $1`,
    [therapist.id_usuario]
  );

  const listRes = await app.call('/admin/cuentas', { cookie: admin.cookie });
  assert.equal(listRes.status, 200);
  const listedParent = listRes.data.items.find((item: any) => item.id_usuario === parent.id_usuario);
  const listedTherapist = listRes.data.items.find((item: any) => item.id_usuario === therapist.id_usuario);
  assert.deepEqual(listedParent.tutor, {
    id_tutor: listedParent.id_tutor,
    parentesco: 'Madre',
    telefono: '999111222',
    direccion: 'Av. Inicial 100',
  });
  assert.deepEqual(listedTherapist.terapeuta, {
    id_terapeuta: listedTherapist.id_terapeuta,
    especialidad: 'Lenguaje',
    anios_experiencia: 4,
    idiomas: 'Español',
  });

  const getParentRes = await app.call(`/admin/cuentas/${parent.id_usuario}`, { cookie: admin.cookie });
  assert.equal(getParentRes.status, 200);
  assert.equal(getParentRes.data.tutor.parentesco, 'Madre');

  const emptyBodyRes = await app.call(`/admin/cuentas/${parent.id_usuario}`, {
    method: 'PATCH',
    cookie: admin.cookie,
    body: {},
  });
  assert.equal(emptyBodyRes.status, 400);

  const unknownFieldRes = await app.call(`/admin/cuentas/${parent.id_usuario}`, {
    method: 'PATCH',
    cookie: admin.cookie,
    body: { nombres: 'NoDebeGuardarse', campo_desconocido: 'x' },
  });
  assert.equal(unknownFieldRes.status, 400);

  const auditCountBeforeIncompatible = (await app.db.query(
    `SELECT count(*)::int AS total FROM public.auditoria_cambios`
  )).rows[0].total;

  const incompatibleFieldRes = await app.call(`/admin/cuentas/${parent.id_usuario}`, {
    method: 'PATCH',
    cookie: admin.cookie,
    body: { nombres: 'NoDebeGuardarse', especialidad: 'Habla' },
  });
  assert.equal(incompatibleFieldRes.status, 400);

  const parentAfterIncompatible = await app.call(`/admin/cuentas/${parent.id_usuario}`, { cookie: admin.cookie });
  assert.notEqual(parentAfterIncompatible.data.nombres, 'NoDebeGuardarse');
  const auditCountAfterIncompatible = (await app.db.query(
    `SELECT count(*)::int AS total FROM public.auditoria_cambios`
  )).rows[0].total;
  assert.equal(auditCountAfterIncompatible, auditCountBeforeIncompatible);

  const tooLongIdiomasRes = await app.call(`/admin/cuentas/${therapist.id_usuario}`, {
    method: 'PATCH',
    cookie: admin.cookie,
    body: { idiomas: 'a'.repeat(51) },
  });
  assert.equal(tooLongIdiomasRes.status, 400);

  const updateParentRes = await app.call(`/admin/cuentas/${parent.id_usuario}`, {
    method: 'PATCH',
    cookie: admin.cookie,
    body: {
      nombres: 'Padre Editado',
      parentesco: 'Padre',
      telefono: '988777666',
      direccion: 'Jr. Nueva 250',
    },
  });
  assert.equal(updateParentRes.status, 200);
  assert.equal(updateParentRes.data.cuenta.nombres, 'Padre Editado');
  assert.equal(updateParentRes.data.cuenta.tutor.parentesco, 'Padre');
  assert.equal(updateParentRes.data.cuenta.tutor.telefono, '988777666');
  assert.equal(updateParentRes.data.cuenta.tutor.direccion, 'Jr. Nueva 250');

  const updateTherapistRes = await app.call(`/admin/cuentas/${therapist.id_usuario}`, {
    method: 'PATCH',
    cookie: admin.cookie,
    body: {
      especialidad: 'Habla y Fluidez',
      anios_experiencia: 7,
      idiomas: 'Español, Inglés',
    },
  });
  assert.equal(updateTherapistRes.status, 200);
  assert.equal(updateTherapistRes.data.cuenta.terapeuta.especialidad, 'Habla y Fluidez');
  assert.equal(updateTherapistRes.data.cuenta.terapeuta.anios_experiencia, 7);
  assert.equal(updateTherapistRes.data.cuenta.terapeuta.idiomas, 'Español, Inglés');

  const tutorAudit = (await app.db.query(
    `SELECT id_usuario_actor, datos_nuevos
     FROM public.auditoria_cambios
     WHERE nombre_tabla = 'tutores' AND nombre_entidad = $1
     ORDER BY id_auditoria DESC LIMIT 1`,
    [String(listedParent.id_tutor)]
  )).rows[0];
  assert.equal(tutorAudit.id_usuario_actor, admin.id_usuario);
  assert.deepEqual(tutorAudit.datos_nuevos.campos_modificados, ['parentesco', 'telefono', 'direccion']);
  assert.equal(JSON.stringify(tutorAudit.datos_nuevos).includes('988777666'), false);
  assert.equal(JSON.stringify(tutorAudit.datos_nuevos).includes('Jr. Nueva 250'), false);

  const therapistAudit = (await app.db.query(
    `SELECT id_usuario_actor, datos_nuevos
     FROM public.auditoria_cambios
     WHERE nombre_tabla = 'terapeutas' AND nombre_entidad = $1
     ORDER BY id_auditoria DESC LIMIT 1`,
    [String(listedTherapist.id_terapeuta)]
  )).rows[0];
  assert.equal(therapistAudit.id_usuario_actor, admin.id_usuario);
  assert.deepEqual(therapistAudit.datos_nuevos.campos_modificados, ['especialidad', 'anios_experiencia', 'idiomas']);
  assert.equal(JSON.stringify(therapistAudit.datos_nuevos).includes('Habla y Fluidez'), false);
  assert.equal(JSON.stringify(therapistAudit.datos_nuevos).includes('Español, Inglés'), false);

  await app.db.exec(`
    CREATE OR REPLACE FUNCTION public.fail_audit_insert() RETURNS trigger AS $$
    BEGIN
      RAISE EXCEPTION 'forced audit failure';
    END;
    $$ LANGUAGE plpgsql;
  `);
  await app.db.exec(`
    CREATE TRIGGER trg_fail_audit_insert
    BEFORE INSERT ON public.auditoria_cambios
    FOR EACH ROW EXECUTE FUNCTION public.fail_audit_insert();
  `);

  const rollbackRes = await app.call(`/admin/cuentas/${parent.id_usuario}`, {
    method: 'PATCH',
    cookie: admin.cookie,
    body: { nombres: 'RollbackNombre', telefono: '900000000' },
  });
  assert.equal(rollbackRes.status, 500);

  await app.db.exec(`DROP TRIGGER IF EXISTS trg_fail_audit_insert ON public.auditoria_cambios;`);
  await app.db.exec(`DROP FUNCTION IF EXISTS public.fail_audit_insert();`);

  const afterRollback = await app.call(`/admin/cuentas/${parent.id_usuario}`, { cookie: admin.cookie });
  assert.equal(afterRollback.data.nombres, 'Padre Editado');
  assert.equal(afterRollback.data.tutor.telefono, '988777666');

  const auditCountBeforeMissingProfile = (await app.db.query(
    `SELECT count(*)::int AS total FROM public.auditoria_cambios`
  )).rows[0].total;

  const missingTherapistProfileRes = await app.call(`/admin/cuentas/${parent.id_usuario}`, {
    method: 'PATCH',
    cookie: admin.cookie,
    body: { rol: 'TERAPEUTA' },
  });
  assert.equal(missingTherapistProfileRes.status, 409);

  const parentAfterMissingTherapist = await app.call(`/admin/cuentas/${parent.id_usuario}`, { cookie: admin.cookie });
  assert.equal(parentAfterMissingTherapist.data.rol, 'PADRE');

  const missingTutorProfileRes = await app.call(`/admin/cuentas/${therapist.id_usuario}`, {
    method: 'PATCH',
    cookie: admin.cookie,
    body: { rol: 'PADRE' },
  });
  assert.equal(missingTutorProfileRes.status, 409);

  const therapistAfterMissingTutor = await app.call(`/admin/cuentas/${therapist.id_usuario}`, { cookie: admin.cookie });
  assert.equal(therapistAfterMissingTutor.data.rol, 'TERAPEUTA');

  const auditCountAfterMissingProfile = (await app.db.query(
    `SELECT count(*)::int AS total FROM public.auditoria_cambios`
  )).rows[0].total;
  assert.equal(auditCountAfterMissingProfile, auditCountBeforeMissingProfile);

  await app.db.query(
    `INSERT INTO terapeutas (id_usuario, especialidad, anios_experiencia, idiomas)
     VALUES ($1, 'Lenguaje', 2, 'Español')`,
    [parent.id_usuario]
  );

  const toTherapistRes = await app.call(`/admin/cuentas/${parent.id_usuario}`, {
    method: 'PATCH',
    cookie: admin.cookie,
    body: { rol: 'TERAPEUTA' },
  });
  assert.equal(toTherapistRes.status, 200);
  assert.equal(toTherapistRes.data.cuenta.rol, 'TERAPEUTA');
  assert.equal(toTherapistRes.data.cuenta.terapeuta.especialidad, 'Lenguaje');

  const backToParentRes = await app.call(`/admin/cuentas/${parent.id_usuario}`, {
    method: 'PATCH',
    cookie: admin.cookie,
    body: { rol: 'PADRE' },
  });
  assert.equal(backToParentRes.status, 200);
  assert.equal(backToParentRes.data.cuenta.rol, 'PADRE');
  assert.equal(backToParentRes.data.cuenta.tutor.parentesco, 'Padre');

  const roleRows = (await app.db.query(
    `SELECT id_rol, activo FROM usuario_roles WHERE id_usuario = $1`,
    [parent.id_usuario]
  )).rows;
  assert.equal(roleRows.filter((r: any) => r.activo).length, 1);
  assert.equal(new Set(roleRows.map((r: any) => r.id_rol)).size, roleRows.length);
});
