import test from 'node:test';
import assert from 'node:assert/strict';
import { pool } from '../../backend/dist/core/database.js';
import { inspectDatabaseReadiness } from '../../backend/dist/core/database-readiness.js';

test('inspectDatabaseReadiness returns schemaReady: true when relations, columns, and purge_stale_mensajes() exist', async (t) => {
  let capturedSql = '';
  let capturedParams: unknown[] = [];

  t.mock.method(pool, 'query', async (sql: string, params: unknown[]) => {
    capturedSql = sql;
    capturedParams = params;
    return { rows: [] };
  });

  const readiness = await inspectDatabaseReadiness();

  assert.deepEqual(readiness, { databaseConnected: true, schemaReady: true });
  assert.match(capturedSql, /pg_catalog\.to_regprocedure\(required\.procedure_signature\)\s+IS\s+NULL/);
  assert.match(
    capturedSql,
    /pg_catalog\.has_function_privilege\(\s*current_user\s*,\s*pg_catalog\.to_regprocedure\(required\.procedure_signature\)\s*,\s*'EXECUTE'\s*\)/,
  );
  assert.deepEqual(capturedParams[3], ['public.purge_stale_mensajes()']);
  const columnPairs = (capturedParams[1] as string[]).map((table, i) => `${table}.${(capturedParams[2] as string[])[i]}`);
  assert.ok(columnPairs.includes('usuarios.intentos_mfa_fallidos'));
  assert.ok(columnPairs.includes('usuarios.mfa_bloqueado_hasta'));
});

test('inspectDatabaseReadiness returns schemaReady: false when purge_stale_mensajes() is missing', async (t) => {
  let capturedSql = '';
  let capturedParams: unknown[] = [];

  t.mock.method(pool, 'query', async (sql: string, params: unknown[]) => {
    capturedSql = sql;
    capturedParams = params;
    return { rows: [{ schema_issue: 1 }] };
  });

  const readiness = await inspectDatabaseReadiness();

  assert.deepEqual(readiness, { databaseConnected: true, schemaReady: false });
  assert.match(capturedSql, /pg_catalog\.to_regprocedure\(required\.procedure_signature\)\s+IS\s+NULL/);
  assert.match(
    capturedSql,
    /pg_catalog\.has_function_privilege\(\s*current_user\s*,\s*pg_catalog\.to_regprocedure\(required\.procedure_signature\)\s*,\s*'EXECUTE'\s*\)/,
  );
  assert.deepEqual(capturedParams[3], ['public.purge_stale_mensajes()']);
  const columnPairs = (capturedParams[1] as string[]).map((table, i) => `${table}.${(capturedParams[2] as string[])[i]}`);
  assert.ok(columnPairs.includes('usuarios.intentos_mfa_fallidos'));
  assert.ok(columnPairs.includes('usuarios.mfa_bloqueado_hasta'));
});

test('inspectDatabaseReadiness returns databaseConnected: false and schemaReady: false on query error', async (t) => {
  t.mock.method(pool, 'query', async () => {
    throw new Error('connection refused');
  });

  const readiness = await inspectDatabaseReadiness();

  assert.deepEqual(readiness, { databaseConnected: false, schemaReady: false });
});
