import test from 'node:test';
import assert from 'node:assert/strict';
import { memoryApp } from './support-test-helpers.mjs';
import { pool } from '../../backend/dist/core/database.js';

test('cambiarRol ejecuta transición PADRE->TERAPEUTA->PADRE con una sola relación activa, auditoría sin PII y rollback si falla auditoría', async (t) => {
  const { db, users, call } = await memoryApp(t);
  const targetId = users.PADRE.id_usuario;
  const adminId = users.ADMIN.id_usuario;
  const adminCookie = users.ADMIN.cookie;

  // 1. PADRE -> TERAPEUTA
  const res1 = await call(`/admin/cuentas/${targetId}/rol`, {
    method: 'PATCH',
    cookie: adminCookie,
    body: { rol: 'TERAPEUTA' },
  });
  assert.equal(res1.status, 200);
  assert.equal(res1.data.rol, 'TERAPEUTA');

  const activeAfter1 = await db.query(
    `SELECT r.nombre_rol
     FROM usuario_roles ur
     JOIN roles r ON r.id_rol = ur.id_rol
     WHERE ur.id_usuario = $1 AND ur.activo = true`,
    [targetId]
  );
  assert.equal(activeAfter1.rows.length, 1);
  assert.equal(activeAfter1.rows[0].nombre_rol, 'TERAPEUTA');

  // 2. TERAPEUTA -> PADRE (regreso a rol anterior sin colisión UNIQUE)
  const res2 = await call(`/admin/cuentas/${targetId}/rol`, {
    method: 'PATCH',
    cookie: adminCookie,
    body: { rol: 'PADRE' },
  });
  assert.equal(res2.status, 200);
  assert.equal(res2.data.rol, 'PADRE');

  const activeAfter2 = await db.query(
    `SELECT r.nombre_rol
     FROM usuario_roles ur
     JOIN roles r ON r.id_rol = ur.id_rol
     WHERE ur.id_usuario = $1 AND ur.activo = true`,
    [targetId]
  );
  assert.equal(activeAfter2.rows.length, 1);
  assert.equal(activeAfter2.rows[0].nombre_rol, 'PADRE');

  // Verificar auditoría: actor + before/after sin PII
  const auditRows = await db.query(
    `SELECT id_usuario_actor, accion, datos_anteriores, datos_nuevos
     FROM public.auditoria_cambios
     WHERE nombre_tabla = 'usuario_roles' AND nombre_entidad = $1 AND accion = 'CAMBIAR_ROL'
     ORDER BY id_auditoria ASC`,
    [String(targetId)]
  );
  assert.equal(auditRows.rows.length, 2);

  const [firstAudit, secondAudit] = auditRows.rows;
  assert.equal(Number(firstAudit.id_usuario_actor), adminId);
  assert.deepEqual(firstAudit.datos_anteriores, { id_usuario: targetId, rol: 'PADRE' });
  assert.deepEqual(firstAudit.datos_nuevos, { id_usuario: targetId, rol: 'TERAPEUTA' });

  assert.equal(Number(secondAudit.id_usuario_actor), adminId);
  assert.deepEqual(secondAudit.datos_anteriores, { id_usuario: targetId, rol: 'TERAPEUTA' });
  assert.deepEqual(secondAudit.datos_nuevos, { id_usuario: targetId, rol: 'PADRE' });

  for (const row of auditRows.rows) {
    const serialized = JSON.stringify({ a: row.datos_anteriores, n: row.datos_nuevos }).toLowerCase();
    for (const piiKey of ['email', 'dni', 'password', 'nombres', 'apellidos']) {
      assert.equal(serialized.includes(piiKey), false, `Auditoría no debe contener ${piiKey}`);
    }
  }

  // 3. Forzar fallo de INSERT de auditoría y verificar rollback del rol
  const originalConnect = pool.connect.bind(pool);
  t.mock.method(pool, 'connect', async () => {
    const client = await originalConnect();
    const originalQuery = client.query.bind(client);
    return {
      ...client,
      query: async (sql: string, values?: unknown[]) => {
        if (typeof sql === 'string' && sql.includes('INSERT INTO public.auditoria_cambios')) {
          throw new Error('FORCED_AUDIT_INSERT_FAILURE');
        }
        return originalQuery(sql, values);
      },
      release: () => client.release(),
    };
  });

  const resFail = await call(`/admin/cuentas/${targetId}/rol`, {
    method: 'PATCH',
    cookie: adminCookie,
    body: { rol: 'TERAPEUTA' },
  });
  assert.equal(resFail.status, 500);

  const activeAfterFail = await db.query(
    `SELECT r.nombre_rol
     FROM usuario_roles ur
     JOIN roles r ON r.id_rol = ur.id_rol
     WHERE ur.id_usuario = $1 AND ur.activo = true`,
    [targetId]
  );
  assert.equal(activeAfterFail.rows.length, 1);
  assert.equal(activeAfterFail.rows[0].nombre_rol, 'PADRE');
});
