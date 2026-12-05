import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test, { afterEach } from 'node:test';
import type { Express, NextFunction, Request, Response } from 'express';
import { pool } from '../../backend/dist/core/database.js';
import { pacientesRouter } from '../../backend/dist/modules/pacientes/routes/pacientes.routes.js';

const requireFromBackend = createRequire(new URL('../../backend/package.json', import.meta.url));
const express = requireFromBackend('express') as typeof import('express');

const originalQuery = pool.query.bind(pool);

afterEach(() => {
  (pool as unknown as { query: typeof pool.query }).query = originalQuery;
});

const adminUser = {
  id_usuario: 1,
  codigo_usuario: 'a00001',
  rol: 'ADMIN' as const,
  roles: ['ADMIN'],
  correo: 'admin@ashakids.test',
  nombres: 'Admin',
  apellidos: 'Sistema',
  dni: '00000001',
  activo: true,
};

function createTestApp(): Express {
  const app = express();
  app.use(express.json());
  app.use((req: Request, _res: Response, next: NextFunction) => {
    req.user = adminUser;
    next();
  });
  app.use('/api/v1/pacientes', pacientesRouter);
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const status =
      typeof err === 'object' && err !== null && 'status' in err && typeof (err as { status?: unknown }).status === 'number'
        ? (err as { status: number }).status
        : 500;
    const message = err instanceof Error ? err.message : 'Error interno';
    res.status(status).json({ error: message });
  });
  return app;
}

async function withServer(app: Express, fn: (baseUrl: string) => Promise<void>): Promise<void> {
  const server = app.listen(0, '127.0.0.1');
  await new Promise<void>((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  try {
    const address = server.address();
    if (!address || typeof address === 'string') {
      throw new Error('No se pudo obtener el puerto efímero del servidor de prueba.');
    }
    await fn(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  }
}

test('endpoints clínicos y de práctica infantil de /api/v1/pacientes rechazan ADMIN con 403 antes de consultar DB', async () => {
  let dbCalled = false;
  (pool as unknown as { query: (...args: unknown[]) => Promise<unknown> }).query = async () => {
    dbCalled = true;
    throw new Error('No se esperaba consulta a DB para ADMIN en rutas clínicas/práctica de pacientes');
  };

  const cases: Array<{ method: 'GET' | 'POST'; path: string }> = [
    { method: 'GET', path: '/api/v1/pacientes/12/tratamientos' },
    { method: 'GET', path: '/api/v1/pacientes/12/recorrido' },
    { method: 'GET', path: '/api/v1/pacientes/12/juegos' },
    { method: 'GET', path: '/api/v1/pacientes/12/analiticas/fonemas' },
    { method: 'GET', path: '/api/v1/pacientes/12/analiticas/evolucion-fonologica' },
    { method: 'POST', path: '/api/v1/pacientes/12/juegos/bosque/intentos' },
    { method: 'POST', path: '/api/v1/pacientes/12/juegos/bosque/actividades' },
  ];

  await withServer(createTestApp(), async (baseUrl) => {
    for (const { method, path } of cases) {
      const response = await fetch(`${baseUrl}${path}`, {
        method,
        headers: method === 'POST' ? { 'content-type': 'application/json' } : undefined,
        body: method === 'POST' ? JSON.stringify({}) : undefined,
      });
      assert.equal(response.status, 403, `${method} ${path} debe responder 403 para ADMIN`);
      assert.equal(dbCalled, false, `${method} ${path} no debe consultar DB`);
    }
  });
});
