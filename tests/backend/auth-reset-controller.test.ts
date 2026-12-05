import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import type { Request, Response, NextFunction } from 'express';

process.env.ASHAKIDS_ENV_FILE = 'archivo-inexistente-para-prueba.env';
process.env.ENVIRONMENT = 'test';

const [{ authController }, { pool }, { createResetToken }] = await Promise.all([
  import('../../backend/dist/modules/auth/controllers/auth.controller.js'),
  import('../../backend/dist/core/database.js'),
  import('../../backend/dist/core/security/password-reset-token.js'),
]);
const require = createRequire(new URL('../../backend/package.json', import.meta.url));
const argon2 = require('@node-rs/argon2');

type Query = (sql: string, values?: unknown[]) => Promise<{ rows: Array<Record<string, unknown>>; rowCount?: number }>;

function responseCapture() {
  const capture: { statusCode: number; body?: unknown } = { statusCode: 200 };
  const response = {
    status(code: number) {
      capture.statusCode = code;
      return response;
    },
    json(body: unknown) {
      capture.body = body;
      return response;
    },
  };
  return { capture, response: response as unknown as Response };
}

async function callCreatePassword(body: unknown) {
  const { capture, response } = responseCapture();
  let nextError: unknown;
  const request = { body } as Request;
  await authController.createPassword(request, response, ((error?: unknown) => { nextError = error; }) as NextFunction);
  return { capture, nextError };
}

test('restablecer contraseña bloquea la fila y confirma cambio y revocación en la misma transacción', async (t) => {
  const statements: string[] = [];
  let released = false;
  let storedHash = '';
  const currentHash = 'hash-sintetico-anterior';
  const token = createResetToken(17, 'p00017', currentHash);
  const rawPassword = '  clave-sintetica-12 ';
  const query: Query = async (sql, values = []) => {
    statements.push(sql.replace(/\s+/g, ' ').trim());
    if (/SELECT .*FOR UPDATE/i.test(sql.replace(/\s+/g, ' '))) {
      return { rows: [{ id_usuario: 17, codigo_usuario: 'p00017', email: 'p00017@example.invalid', password_hash: currentHash, activo: true }] };
    }
    if (/UPDATE usuarios/i.test(sql)) storedHash = String(values[0] ?? '');
    return { rows: [], rowCount: 1 };
  };
  t.mock.method(pool, 'connect', async () => ({ query, release: () => { released = true; } }));

  const { capture, nextError } = await callCreatePassword({ token, new_password: rawPassword });

  assert.equal(nextError, undefined);
  assert.deepEqual(capture.body, {
    message: '¡Contraseña actualizada con éxito! Ya puedes iniciar sesión.',
    codigo_usuario: 'p00017',
  });
  assert.ok(statements[0] === 'BEGIN');
  assert.ok(statements.some((sql) => /SELECT .*FOR UPDATE/i.test(sql)));
  assert.ok(statements.some((sql) => /UPDATE usuarios/i.test(sql)));
  assert.ok(statements.some((sql) => /UPDATE sesiones_autenticacion/i.test(sql)));
  assert.equal(statements.at(-1), 'COMMIT');
  assert.ok(storedHash);
  assert.equal(await argon2.verify(storedHash, rawPassword), true);
  assert.equal(await argon2.verify(storedHash, rawPassword.trim()), false);
  assert.equal(released, true);
});

test('rechaza contraseñas fuera del rango 12–128 sin abrir una conexión', async (t) => {
  let connectCalls = 0;
  t.mock.method(pool, 'connect', async () => {
    connectCalls += 1;
    throw new Error('no debe conectarse');
  });

  for (const password of ['corta', 'x'.repeat(129)]) {
    const { capture, nextError } = await callCreatePassword({ token: 'token-sintetico', new_password: password });
    assert.equal(nextError, undefined);
    assert.equal(capture.statusCode, 400);
    assert.deepEqual(capture.body, { error: 'La nueva contraseña debe tener entre 12 y 128 caracteres.' });
  }

  assert.equal(connectCalls, 0);
});

test('un fallo al revocar sesiones revierte el cambio y no responde éxito', async (t) => {
  const statements: string[] = [];
  let released = false;
  const currentHash = 'hash-sintetico-anterior';
  const token = createResetToken(18, 'p00018', currentHash);
  const query: Query = async (sql) => {
    statements.push(sql.replace(/\s+/g, ' ').trim());
    if (/SELECT .*FOR UPDATE/i.test(sql.replace(/\s+/g, ' '))) {
      return { rows: [{ id_usuario: 18, codigo_usuario: 'p00018', email: 'p00018@example.invalid', password_hash: currentHash, activo: true }] };
    }
    if (/UPDATE sesiones_autenticacion/i.test(sql)) throw new Error('fallo sintético al revocar sesiones');
    return { rows: [], rowCount: 1 };
  };
  t.mock.method(pool, 'connect', async () => ({ query, release: () => { released = true; } }));

  const { capture, nextError } = await callCreatePassword({ token, new_password: 'clave-sintetica-123' });

  assert.ok(nextError instanceof Error);
  assert.equal(capture.body, undefined);
  assert.ok(statements.includes('ROLLBACK'));
  assert.ok(!statements.includes('COMMIT'));
  assert.equal(released, true);
});

test('tokens inválidos o con usuario inexistente comparten status y mensaje', async (t) => {
  const currentHash = 'hash-sintetico-anterior';
  const validShapeToken = createResetToken(19, 'p00019', currentHash);
  const [payload, signature] = validShapeToken.split('.');
  const invalidSignature = `${payload}.${signature![0] === 'A' ? 'B' : 'A'}${signature!.slice(1)}`;
  let hasUser = false;
  const sharedQuery: Query = async (sql) => {
    if (/SELECT .*FOR UPDATE/i.test(sql.replace(/\s+/g, ' '))) {
      return { rows: hasUser ? [{ id_usuario: 19, codigo_usuario: 'p00019', email: 'p00019@example.invalid', password_hash: currentHash, activo: true }] : [] };
    }
    return { rows: [], rowCount: 1 };
  };
  t.mock.method(pool, 'connect', async () => ({ query: sharedQuery, release() {} }));
  const absent = await callCreatePassword({ token: validShapeToken, new_password: 'clave-sintetica-123' });
  assert.equal(absent.capture.statusCode, 400);
  assert.deepEqual(absent.capture.body, { error: 'El enlace de recuperación no es válido o ha expirado.' });

  hasUser = true;
  const invalid = await callCreatePassword({ token: invalidSignature, new_password: 'clave-sintetica-123' });
  assert.equal(invalid.capture.statusCode, absent.capture.statusCode);
  assert.deepEqual(invalid.capture.body, absent.capture.body);
});

test('rechaza payload de token con identificador malformado antes de consultar PostgreSQL', async (t) => {
  let connectCalls = 0;
  t.mock.method(pool, 'connect', async () => {
    connectCalls += 1;
    throw new Error('no debe conectarse');
  });
  const payload = Buffer.from(JSON.stringify({ id_usuario: 'no-es-un-id', codigo_usuario: 'p00020' })).toString('base64url');
  const { capture, nextError } = await callCreatePassword({ token: `${payload}.firma-invalida`, new_password: 'clave-sintetica-123' });

  assert.equal(nextError, undefined);
  assert.equal(capture.statusCode, 400);
  assert.deepEqual(capture.body, { error: 'El enlace de recuperación no es válido o ha expirado.' });
  assert.equal(connectCalls, 0);
});

test('rechaza firma inválida (incluso con longitud distinta) sin llamar pool.connect', async (t) => {
  let connectCalls = 0;
  t.mock.method(pool, 'connect', async () => {
    connectCalls += 1;
    throw new Error('no debe conectarse');
  });
  const validToken = createResetToken(20, 'p00020', 'hash-sintetico-anterior');
  const [payload] = validToken.split('.');
  const { capture, nextError } = await callCreatePassword({
    token: `${payload}.firma-corta`,
    new_password: 'clave-sintetica-123',
  });

  assert.equal(nextError, undefined);
  assert.equal(capture.statusCode, 400);
  assert.deepEqual(capture.body, { error: 'El enlace de recuperación no es válido o ha expirado.' });
  assert.equal(connectCalls, 0);
});

test('rechaza token si codigo_usuario firmado no coincide con la cuenta bloqueada', async (t) => {
  const statements: string[] = [];
  let released = false;
  const currentHash = 'hash-sintetico-anterior';
  const token = createResetToken(21, 'p00021', currentHash);
  const query: Query = async (sql) => {
    statements.push(sql.replace(/\s+/g, ' ').trim());
    if (/SELECT .*FOR UPDATE/i.test(sql.replace(/\s+/g, ' '))) {
      return {
        rows: [
          {
            id_usuario: 21,
            codigo_usuario: 'p99999',
            email: 'p99999@example.invalid',
            password_hash: currentHash,
            activo: true,
          },
        ],
      };
    }
    return { rows: [], rowCount: 1 };
  };
  t.mock.method(pool, 'connect', async () => ({ query, release: () => { released = true; } }));

  const { capture, nextError } = await callCreatePassword({ token, new_password: 'clave-sintetica-123' });

  assert.equal(nextError, undefined);
  assert.equal(capture.statusCode, 400);
  assert.deepEqual(capture.body, { error: 'El enlace de recuperación no es válido o ha expirado.' });
  assert.ok(statements.includes('ROLLBACK'));
  assert.ok(!statements.includes('COMMIT'));
  assert.equal(released, true);
});
