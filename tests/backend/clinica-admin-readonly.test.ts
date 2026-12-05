import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test, { afterEach } from 'node:test';
import type { Express, NextFunction, Request, Response } from 'express';
import { pool } from '../../backend/dist/core/database.js';
import { clinicaRouter } from '../../backend/dist/modules/clinica/routes/clinica.routes.js';

const requireFromBackend = createRequire(new URL('../../backend/package.json', import.meta.url));
const express = requireFromBackend('express') as typeof import('express');

const originalQuery = pool.query.bind(pool);

afterEach(() => {
  (pool as unknown as { query: typeof pool.query }).query = originalQuery;
});

const syntheticAdminUser = {
  id_usuario: 1,
  codigo_usuario: 'a00001',
  rol: 'ADMIN' as const,
  roles: ['ADMIN'],
  correo: 'admin@ashakids.test',
};

function createTestApp(): Express {
  const app = express();
  app.use(express.json());
  app.use((req: Request, _res: Response, next: NextFunction) => {
    req.user = syntheticAdminUser;
    next();
  });
  app.use('/api/v1/clinica', clinicaRouter);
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

const clinicalMutations: Array<{ method: 'POST' | 'PATCH'; path: string; body: Record<string, unknown> }> = [
  { method: 'POST', path: '/api/v1/clinica/sesiones', body: { id_cita: 1 } },
  { method: 'POST', path: '/api/v1/clinica/valoraciones', body: { id_paciente: 1 } },
  { method: 'PATCH', path: '/api/v1/clinica/tratamientos/1/desenlace', body: { estado_tratamiento: 'ALTA' } },
  { method: 'POST', path: '/api/v1/clinica/tratamientos/predecir-plan', body: { id_sesion: 1 } },
  { method: 'PATCH', path: '/api/v1/clinica/tratamientos/predicciones/1/descartar', body: { motivo: 'Prueba' } },
  {
    method: 'POST',
    path: '/api/v1/clinica/evaluaciones-fonologicas',
    body: { id_paciente: 1, id_sesion: 1, palabra_objetivo: 'casa' },
  },
  {
    method: 'PATCH',
    path: '/api/v1/clinica/evaluaciones-fonologicas/1/revision',
    body: { estado: 'CONFIRMADA' },
  },
];

test('ADMIN recibe 403 en todas las mutaciones clínicas de /api/v1/clinica sin consultar DB', async () => {
  let queryCalls = 0;
  (pool as unknown as { query: (...args: unknown[]) => Promise<unknown> }).query = async () => {
    queryCalls += 1;
    throw new Error('pool.query no debe ser llamado para ADMIN en mutaciones clínicas');
  };

  const app = createTestApp();
  await withServer(app, async (baseUrl) => {
    for (const mutation of clinicalMutations) {
      const response = await fetch(`${baseUrl}${mutation.path}`, {
        method: mutation.method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mutation.body),
      });

      assert.equal(
        response.status,
        403,
        `${mutation.method} ${mutation.path} debía responder 403 para ADMIN, respondió ${response.status}`,
      );
    }
  });

  assert.equal(queryCalls, 0, 'pool.query no debió ser llamado');
});

test('ADMIN recibe 403 en el listado de sesiones y las lecturas clínicas individuales sin consultar DB', async () => {
  let queryCalls = 0;
  (pool as unknown as { query: (...args: unknown[]) => Promise<unknown> }).query = async () => {
    queryCalls += 1;
    throw new Error('pool.query no debe ser llamado para ADMIN en lecturas clínicas individuales');
  };

  const individualClinicalReads = [
    '/api/v1/clinica/sesiones',
    '/api/v1/clinica/consentimientos/1',
    '/api/v1/clinica/diagnosticos-preliminares',
    '/api/v1/clinica/tratamientos/pronostico-estado',
    '/api/v1/clinica/tratamientos/predictor-catalog',
    '/api/v1/clinica/evaluaciones-fonologicas/1',
  ];

  const app = createTestApp();
  await withServer(app, async (baseUrl) => {
    for (const path of individualClinicalReads) {
      const response = await fetch(`${baseUrl}${path}`, { method: 'GET' });
      assert.equal(
        response.status,
        403,
        `GET ${path} debía responder 403 para ADMIN, respondió ${response.status}`,
      );
    }
  });

  assert.equal(queryCalls, 0, 'pool.query no debió ser llamado');
});
