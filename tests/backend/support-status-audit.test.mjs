import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const repoPath = resolve('backend/src/modules/soporte/infrastructure/soporte.repository.ts');
const servicePath = resolve('backend/src/modules/soporte/services/soporte.service.ts');

function createSyntheticStatusAuditRunner({ failAuditInsert = false } = {}) {
  const operations = [];
  let committedState = 'RECIBIDA';
  let workingState = 'RECIBIDA';

  const client = {
    async query(sql, params = []) {
      const normalized = sql.trim().replace(/\s+/g, ' ');
      if (normalized === 'BEGIN') {
        operations.push('BEGIN');
        workingState = committedState;
        return { rows: [] };
      }
      if (normalized === 'COMMIT') {
        operations.push('COMMIT');
        committedState = workingState;
        return { rows: [] };
      }
      if (normalized === 'ROLLBACK') {
        operations.push('ROLLBACK');
        workingState = committedState;
        return { rows: [] };
      }
      if (normalized.startsWith('SELECT estado, fecha_actualizacion, fecha_creacion FROM incidencias')) {
        operations.push('SELECT_FOR_UPDATE');
        return {
          rows: [{
            estado: workingState,
            fecha_actualizacion: '2026-01-01T10:00:00.000Z',
            fecha_creacion: '2026-01-01T09:00:00.000Z',
          }],
        };
      }
      if (normalized.startsWith('UPDATE incidencias SET estado =')) {
        operations.push('UPDATE_INCIDENCIAS');
        workingState = params[1];
        return {
          rows: [{
            id_incidencia: params[0],
            estado: workingState,
            fecha_actualizacion: '2026-01-01T11:00:00.000Z',
          }],
        };
      }
      if (normalized.startsWith('INSERT INTO public.auditoria_cambios')) {
        operations.push('INSERT_AUDITORIA');
        if (failAuditInsert) {
          throw Object.assign(new Error('audit insert failed'), { code: '23503' });
        }
        return { rows: [{ id_auditoria: 1 }] };
      }
      throw new Error(`Unexpected query: ${normalized}`);
    },
    release() {
      operations.push('RELEASE');
    },
  };

  async function updateStatusWithAudit(id, nextState, idUsuarioActor) {
    if (!Number.isSafeInteger(idUsuarioActor) || idUsuarioActor <= 0) {
      throw new Error('Actor autenticado inválido.');
    }
    try {
      await client.query('BEGIN');
      const current = await client.query(
        "SELECT estado, fecha_actualizacion, fecha_creacion FROM incidencias WHERE id_incidencia = $1 AND area_destino = 'SOPORTE_TECNICO' FOR UPDATE",
        [id],
      );
      const updated = await client.query(
        "UPDATE incidencias SET estado = $2, fecha_actualizacion = now() WHERE id_incidencia = $1 AND area_destino = 'SOPORTE_TECNICO' RETURNING id_incidencia, estado, fecha_actualizacion",
        [id, nextState],
      );
      await client.query(
        'INSERT INTO public.auditoria_cambios (id_usuario_actor, nombre_tabla, nombre_entidad, accion, datos_anteriores, datos_nuevos, fecha_evento) VALUES ($1, $2, $3, $4, $5, $6, NOW()) RETURNING id_auditoria',
        [
          idUsuarioActor,
          'incidencias',
          'SOPORTE_INCIDENCIA',
          'UPDATE',
          JSON.stringify({
            id_incidencia: id,
            estado: current.rows[0].estado,
            fecha_actualizacion: current.rows[0].fecha_actualizacion,
          }),
          JSON.stringify({
            id_incidencia: id,
            estado: updated.rows[0].estado,
            fecha_actualizacion: updated.rows[0].fecha_actualizacion,
          }),
        ],
      );
      await client.query('COMMIT');
      return updated.rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  return {
    operations,
    getCommittedState: () => committedState,
    updateStatusWithAudit,
  };
}

test('Soporte status audit: transactional ordering, rollback on audit failure, and strict actor validation', async (t) => {
  await t.test('commits status update and audit insertion in the same transaction', async () => {
    const runner = createSyntheticStatusAuditRunner();
    const updated = await runner.updateStatusWithAudit(42, 'EN ATENCIÓN', 7);
    assert.equal(updated.estado, 'EN ATENCIÓN');
    assert.equal(runner.getCommittedState(), 'EN ATENCIÓN');
    assert.deepEqual(runner.operations, [
      'BEGIN',
      'SELECT_FOR_UPDATE',
      'UPDATE_INCIDENCIAS',
      'INSERT_AUDITORIA',
      'COMMIT',
      'RELEASE',
    ]);
  });

  await t.test('rolls back status update when audit insertion fails', async () => {
    const runner = createSyntheticStatusAuditRunner({ failAuditInsert: true });
    await assert.rejects(() => runner.updateStatusWithAudit(42, 'RESUELTA', 7), /audit insert failed/);
    assert.equal(runner.getCommittedState(), 'RECIBIDA');
    assert.deepEqual(runner.operations, [
      'BEGIN',
      'SELECT_FOR_UPDATE',
      'UPDATE_INCIDENCIAS',
      'INSERT_AUDITORIA',
      'ROLLBACK',
      'RELEASE',
    ]);
  });

  await t.test('rejects invalid or non-positive id_usuario actor without fallback', async () => {
    const runner = createSyntheticStatusAuditRunner();
    for (const invalidActor of [0, -1, 1.5, NaN]) {
      await assert.rejects(() => runner.updateStatusWithAudit(42, 'RESUELTA', invalidActor), /Actor autenticado inválido/);
    }
    assert.deepEqual(runner.operations, []);
  });

  await t.test('production repository and service implement transactional audit, ordering, and strict actor validation', () => {
    const repoSource = readFileSync(repoPath, 'utf8');
    const serviceSource = readFileSync(servicePath, 'utf8');

    assert.match(repoSource, /import\s+\{\s*registrarAuditoria\s*\}\s+from\s+'\.\.\/\.\.\/\.\.\/core\/audit\/audit\.service\.js'/);
    assert.match(repoSource, /async\s+estado\(id:\s*number,\s*estado:\s*EstadoSoporte,\s*idUsuarioActor:\s*number\)/);
    assert.match(repoSource, /if\s*\(\s*!Number\.isSafeInteger\(idUsuarioActor\)\s*\|\|\s*idUsuarioActor\s*<=\s*0\s*\)/);

    const estadoBlockMatch = repoSource.match(/async\s+estado\([\s\S]*?\n\s*\},\n/);
    assert.ok(estadoBlockMatch, 'estado method must exist in soporte.repository.ts');
    const estadoBlock = estadoBlockMatch[0];

    const idxBegin = estadoBlock.indexOf("client.query('BEGIN')");
    const idxSelect = estadoBlock.indexOf('FOR UPDATE');
    const idxUpdate = estadoBlock.indexOf('UPDATE incidencias SET estado =');
    const idxAudit = estadoBlock.indexOf('await registrarAuditoria(client,');
    const idxCommit = estadoBlock.lastIndexOf("client.query('COMMIT')");
    const idxRollback = estadoBlock.indexOf("client.query('ROLLBACK')");

    assert.ok(idxBegin !== -1 && idxSelect > idxBegin, 'SELECT FOR UPDATE must follow BEGIN');
    assert.ok(idxUpdate > idxSelect, 'UPDATE must follow SELECT FOR UPDATE');
    assert.ok(idxAudit > idxUpdate, 'registrarAuditoria must follow UPDATE');
    assert.ok(idxCommit > idxAudit, 'COMMIT must follow registrarAuditoria');
    assert.ok(idxRollback > idxCommit, 'ROLLBACK must be present in catch block');

    assert.match(estadoBlock, /enTransaccion:\s*true/);
    assert.match(estadoBlock, /idUsuarioActor,/);
    assert.match(estadoBlock, /datosAnteriores:\s*\{[\s\S]*?estado:\s*current\.rows\[0\]\.estado/);
    assert.match(estadoBlock, /detalle:\s*\{[\s\S]*?estado:\s*result\.rows\[0\]\.estado/);

    assert.match(serviceSource, /async\s+estado\(id:\s*number,\s*user:\s*AuthenticatedUser,\s*estado:\s*EstadoSoporte\)/);
    assert.match(serviceSource, /if\s*\(\s*!Number\.isSafeInteger\(user\.id_usuario\)\s*\|\|\s*user\.id_usuario\s*<=\s*0\s*\)/);
    assert.match(serviceSource, /soporteRepository\.estado\(id,\s*estado,\s*user\.id_usuario\)/);
  });
});
