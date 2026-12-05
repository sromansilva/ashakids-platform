import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import type { Request, Response } from 'express';
import {
  requestContextMiddleware,
  resolveRequestId,
} from '../../backend/dist/core/middleware/request-context.middleware.js';
import {
  errorHandler,
  notFoundHandler,
} from '../../backend/dist/core/middleware/error.middleware.js';

const backendRequire = createRequire(new URL('../../backend/package.json', import.meta.url));
const { ZodError } = backendRequire('zod');

function createMockRes() {
  const headers: Record<string, string> = {};
  let statusCode = 200;
  let body: unknown;
  const res = {
    locals: {} as Record<string, unknown>,
    headersSent: false,
    setHeader(name: string, value: string) {
      headers[name.toLowerCase()] = value;
    },
    status(code: number) {
      statusCode = code;
      return res;
    },
    json(payload: unknown) {
      body = payload;
      res.headersSent = true;
      return res;
    },
  } as unknown as Response;

  return {
    res,
    getHeaders: () => headers,
    getStatus: () => statusCode,
    getBody: () => body as Record<string, unknown>,
  };
}

test('resolveRequestId acepta X-Request-Id válido y reemplaza uno inválido o ausente', () => {
  assert.equal(resolveRequestId('req-1234_abcd.01'), 'req-1234_abcd.01');

  const generatedMissing = resolveRequestId(undefined);
  assert.match(generatedMissing, /^[0-9a-f-]{36}$/i);

  const generatedInvalid = resolveRequestId('bad id with spaces\n<script>');
  assert.notEqual(generatedInvalid, 'bad id with spaces\n<script>');
  assert.match(generatedInvalid, /^[0-9a-f-]{36}$/i);
});

test('requestContextMiddleware propaga X-Request-Id en req, res.locals y cabecera', () => {
  const req = { headers: { 'x-request-id': 'trace_98765432' } } as unknown as Request;
  const mock = createMockRes();
  let nextCalled = false;

  requestContextMiddleware(req, mock.res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true);
  assert.equal(req.requestId, 'trace_98765432');
  assert.equal(mock.res.locals.requestId, 'trace_98765432');
  assert.equal(mock.getHeaders()['x-request-id'], 'trace_98765432');
});

test('notFoundHandler no refleja URL/query y devuelve requestId', () => {
  const req = {
    method: 'GET',
    originalUrl: '/api/v1/pacientes/123?correo=familia@example.com',
    headers: {},
  } as unknown as Request;
  const mock = createMockRes();
  requestContextMiddleware(req, mock.res, () => {});

  notFoundHandler(req, mock.res);

  assert.equal(mock.getStatus(), 404);
  assert.deepEqual(mock.getBody(), {
    error: 'Ruta no encontrada.',
    requestId: req.requestId,
  });
});

test('errorHandler mantiene campos 4xx/ZodError y propaga requestId', () => {
  const req = { headers: { 'x-request-id': 'req_4xx_12345' } } as unknown as Request;
  const mock4xx = createMockRes();
  requestContextMiddleware(req, mock4xx.res, () => {});

  const clientErr = Object.assign(new Error('Dato inválido'), { status: 422 });
  errorHandler(clientErr, req, mock4xx.res, () => {});

  assert.equal(mock4xx.getStatus(), 422);
  assert.deepEqual(mock4xx.getBody(), {
    error: 'Dato inválido',
    mensaje: 'Dato inválido',
    detail: 'Dato inválido',
    message: 'Dato inválido',
    requestId: 'req_4xx_12345',
  });

  const mockZod = createMockRes();
  requestContextMiddleware(req, mockZod.res, () => {});
  errorHandler(new ZodError([]), req, mockZod.res, () => {});
  assert.equal(mockZod.getStatus(), 400);
  assert.equal(mockZod.getBody().error, 'Error de validación en la petición.');
  assert.equal(mockZod.getBody().requestId, 'req_4xx_12345');
});

test('errorHandler 500 es uniforme, no filtra texto sensible y registra log sin PII', () => {
  const req = {
    headers: { 'x-request-id': 'req_500_12345' },
    originalUrl: '/api/v1/clinica?correo=secreto@example.com',
    body: { dni: '12345678' },
  } as unknown as Request;
  const mock = createMockRes();
  requestContextMiddleware(req, mock.res, () => {});

  const logged: string[] = [];
  const originalConsoleError = console.error;
  console.error = (...args: unknown[]) => {
    logged.push(args.map((a) => String(a)).join(' '));
  };

  try {
    const err = Object.assign(new Error('Fallo SQL con correo=secreto@example.com'), {
      code: 'ECONNREFUSED',
    });
    errorHandler(err, req, mock.res, () => {});
  } finally {
    console.error = originalConsoleError;
  }

  assert.equal(mock.getStatus(), 500);
  assert.deepEqual(mock.getBody(), {
    error: 'Error interno del servidor.',
    requestId: 'req_500_12345',
  });

  assert.equal(logged.length, 1);
  assert.match(logged[0], /req_500_12345/);
  assert.match(logged[0], /server_error/);
  assert.match(logged[0], /ECONNREFUSED/);
  assert.doesNotMatch(logged[0], /secreto@example\.com/);
  assert.doesNotMatch(logged[0], /12345678/);
});
