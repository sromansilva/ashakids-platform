import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test, { afterEach } from 'node:test';
import type { Express, NextFunction, Request, Response } from 'express';
import { pool } from '../../backend/dist/core/database.js';
import {
  assertSessionEditAccess,
  canEditSession,
} from '../../backend/dist/core/security/clinical-access.js';
import { sesionesRouter } from '../../backend/dist/modules/sesiones/sesiones.routes.js';
import { valoracionesRouter } from '../../backend/dist/modules/valoraciones/valoraciones.routes.js';

const requireFromBackend = createRequire(new URL('../../backend/package.json', import.meta.url));
const express = requireFromBackend('express') as typeof import('express');

const originalQuery = pool.query.bind(pool);

afterEach(() => {
  (pool as unknown as { query: typeof pool.query }).query = originalQuery;
});

function createTestApp(): Express {
  const app = express();
  app.use(express.json());
  app.use((req: Request, _res: Response, next: NextFunction) => {
    req.user = adminUser;
    next();
  });
  app.use('/api/v1/sesiones', sesionesRouter);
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

const adminUser = {
  id_usuario: 1,
  codigo_usuario: 'a00001',
  email: 'admin@ashakids.test',
  rol: 'ADMIN' as const,
  roles: ['ADMIN'],
  nombres: 'Admin',
  apellidos: 'Sistema',
  dni: '00000001',
  activo: true,
};

const therapistUser = {
  id_usuario: 20,
  codigo_usuario: 't00020',
  email: 'terapeuta@ashakids.test',
  rol: 'TERAPEUTA' as const,
  roles: ['TERAPEUTA'],
  nombres: 'Terapeuta',
  apellidos: 'Asignado',
  dni: '00000020',
  activo: true,
};

test('assertSessionEditAccess devuelve 403 para ADMIN antes de consultar DB y canEditSession devuelve false', async () => {
  let dbCalled = false;
  (pool as unknown as { query: (...args: unknown[]) => Promise<unknown> }).query = async () => {
    dbCalled = true;
    return { rows: [] };
  };

  await assert.rejects(
    () => assertSessionEditAccess(adminUser, 10),
    (err: unknown) => err instanceof Error && (err as { status?: number }).status === 403,
  );
  assert.equal(dbCalled, false);
  assert.equal(await canEditSession(adminUser, 10), false);
  assert.equal(dbCalled, false);
});

test('assertSessionEditAccess permite edición al TERAPEUTA asignado', async () => {
  (pool as unknown as { query: (...args: unknown[]) => Promise<unknown> }).query = async () => ({
    rows: [{ '?column?': 1 }],
  });

  await assert.doesNotReject(() => assertSessionEditAccess(therapistUser, 10));
  assert.equal(await canEditSession(therapistUser, 10), true);
});

test('ADMIN recibe 403 en mutaciones clínicas y GETs no permitidos sin tocar DB', async () => {
  const app = createTestApp();

  (pool as unknown as { query: (...args: unknown[]) => Promise<unknown> }).query = async () => {
    throw new Error('DB no debe ser consultada en rutas bloqueadas para ADMIN');
  };

  await withServer(app, async (baseUrl) => {
    const req = (method: string, path: string, body?: unknown) =>
      fetch(`${baseUrl}${path}`, {
        method,
        headers: {
          ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        },
        ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      });

    const blockedRequests: Array<Promise<globalThis.Response>> = [
      req('GET', '/api/v1/sesiones'),
      req('POST', '/api/v1/sesiones', { id_reserva: 1 }),
      req('POST', '/api/v1/sesiones/10/iniciar', {}),
      req('POST', '/api/v1/sesiones/10/cerrar', { asistencia: 'ASISTIO' }),
      req('POST', '/api/v1/sesiones/10/evaluacion-fonema/capturas-familia', {}),
      req('DELETE', '/api/v1/sesiones/10/evaluacion-fonema/capturas-familia/cap-1'),
      req('GET', '/api/v1/sesiones/10/evaluacion-fonema/capturas-familia/cap-1/resultado'),
      req('POST', '/api/v1/sesiones/10/evaluacion-fonema/capturas', {}),
      req('POST', '/api/v1/sesiones/10/evaluacion-fonema/capturas/cap-1/paquetes'),
      req('POST', '/api/v1/sesiones/10/evaluacion-fonema/capturas/cap-1/finalizar'),
      req('DELETE', '/api/v1/sesiones/10/evaluacion-fonema/capturas/cap-1'),
      req('POST', '/api/v1/sesiones/10/evaluacion-fonema', {}),
      req('POST', '/api/v1/sesiones/10/evaluar-fonema-en-vivo', {}),
      req('POST', '/api/v1/sesiones/10/evaluar-fragmento-fonetico', {}),
      req('POST', '/api/v1/sesiones/10/analizar-transcripcion-sesion', {}),
      req('PUT', '/api/v1/sesiones/10/reporte', {
        observaciones_iniciales: 'test',
        objetivos_trabajados: 'test',
        nivel_ayuda: '1',
        proximos_pasos: 'test',
      }),
      req('POST', '/api/v1/sesiones/10/reporte/firmar'),
      req('GET', '/api/v1/sesiones/10/plan'),
      req('POST', '/api/v1/sesiones/10/plan', {}),
      req('GET', '/api/v1/sesiones/10/valoracion'),
      req('POST', '/api/v1/sesiones/10/valoracion', {}),
      req('GET', '/api/v1/sesiones/10/seguimiento-articulacion'),
    ];

    const responses = await Promise.all(blockedRequests);
    for (const res of responses) {
      assert.equal(res.status, 403, `Se esperaba 403 y se obtuvo ${res.status} en ${res.url}: ${await res.clone().text()}`);
    }
  });
});

test('ADMIN no puede leer el detalle operativo y conserva lectura de reportes firmados JSON y PDF', async () => {
  const app = createTestApp();

  const sessionRow = {
    id_sesion: 10,
    id_reserva: 100,
    id_terapeuta_user_id: 20,
    count_reporte: '1',
    fecha_hora_inicio_real: '2026-05-01T10:00:00.000Z',
    fecha_hora_fin_real: '2026-05-01T10:45:00.000Z',
    asistencia: 'ASISTIO',
    estado_sesion: 'FINALIZADA',
    id_paciente: 3,
    id_terapeuta: 2,
    id_tratamiento: 5,
    tipo_cita: 'TERAPIA',
    paciente_nombre: 'Lucas Perez',
    terapeuta_nombre: 'Dra. Ana',
    fecha_hora_inicio: '2026-05-01T10:00:00.000Z',
    fecha_hora_fin: '2026-05-01T10:45:00.000Z',
    modalidad: 'VIRTUAL',
    estado_reserva: 'COMPLETADA',
    fecha_creacion: '2026-04-20T10:00:00.000Z',
    meet_url: null,
  };

  const reportRow = {
    id_reporte_sesion: 55,
    id_sesion: 10,
    fecha_creacion: '2026-05-01T10:50:00.000Z',
    observaciones_iniciales: 'Buena participación.',
    objetivos_trabajados: 'Fonema /r/',
    nivel_ayuda: '2',
    proximos_pasos: 'Continuar práctica en casa.',
    estado_reporte: 'FIRMADO',
    id_usuario_firma: 20,
    fecha_firma: '2026-05-01T11:00:00.000Z',
    firmado_por: 'Dra. Ana',
  };

  (pool as unknown as { query: (sql: string) => Promise<{ rows: unknown[] }> }).query = async (sql: string) => {
    if (sql.includes('SELECT 1 FROM sesiones s')) {
      return { rows: [{ '?column?': 1 }] };
    }
    if (sql.includes('COUNT(*)::int AS total')) {
      return { rows: [{ total: 1 }] };
    }
    if (sql.includes('FROM sesiones s') && sql.includes('id_terapeuta_user_id')) {
      return { rows: [sessionRow] };
    }
    if (sql.includes('FROM reportes_sesion')) {
      return { rows: [reportRow] };
    }
    return { rows: [] };
  };

  await withServer(app, async (baseUrl) => {
    const detailRes = await fetch(`${baseUrl}/api/v1/sesiones/10`, {
      headers: {},
    });
    assert.equal(detailRes.status, 403, await detailRes.clone().text());

    const reportRes = await fetch(`${baseUrl}/api/v1/sesiones/10/reporte`, {
      headers: {},
    });
    assert.equal(reportRes.status, 200);
    const reportBody = (await reportRes.json()) as { id_reporte_sesion: number };
    assert.equal(reportBody.id_reporte_sesion, 55);

    const pdfRes = await fetch(`${baseUrl}/api/v1/sesiones/10/reporte/pdf`, {
      headers: {},
    });
    assert.equal(pdfRes.status, 200);
    assert.match(String(pdfRes.headers.get('content-type')), /application\/pdf/);
  });
});

test('el índice de ADMIN solo devuelve reportes firmados y cuenta el mismo conjunto', async () => {
  const app = createTestApp();
  let listSql = '';
  let countSql = '';
  const signed = {
    id_sesion: 10,
    paciente_nombre: 'Lucas Perez',
    fecha_sesion: '2026-05-01T10:00:00.000Z',
    estado_reporte: 'FIRMADO',
  };
  const draft = { ...signed, id_sesion: 11, estado_reporte: 'BORRADOR' };

  (pool as unknown as { query: (sql: string) => Promise<{ rows: unknown[] }> }).query = async (sql: string) => {
    if (sql.includes('COUNT(DISTINCT rep.id_sesion)')) {
      countSql = sql;
      return { rows: [{ total: sql.includes("rep.estado_reporte = 'FIRMADO'") ? 1 : 2 }] };
    }
    if (sql.includes('FROM public.reportes_sesion rep')) {
      listSql = sql;
      return { rows: sql.includes("rep.estado_reporte = 'FIRMADO'") ? [signed] : [signed, draft] };
    }
    return { rows: [] };
  };

  await withServer(app, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/v1/sesiones/reportes/admin`, {
      headers: {},
    });
    assert.equal(response.status, 200, await response.clone().text());
    assert.equal(response.headers.get('x-total-count'), '1');
    assert.deepEqual(await response.json(), [signed]);
  });

  assert.match(listSql, /WHERE\s+rep\.estado_reporte\s*=\s*'FIRMADO'/i);
  assert.match(countSql, /WHERE\s+rep\.estado_reporte\s*=\s*'FIRMADO'/i);
});

test('ADMIN recibe reporte no disponible para borradores por JSON y PDF sin DB real', async () => {
  const app = createTestApp();
  const sessionRow = {
    id_sesion: 10,
    id_reserva: 100,
    id_terapeuta_user_id: 20,
    count_reporte: '1',
    fecha_hora_inicio_real: '2026-05-01T10:00:00.000Z',
    fecha_hora_fin_real: '2026-05-01T10:45:00.000Z',
    asistencia: 'ASISTIO',
    estado_sesion: 'FINALIZADA',
    id_paciente: 3,
    id_terapeuta: 2,
    id_tratamiento: 5,
    tipo_cita: 'TERAPIA',
    paciente_nombre: 'Lucas Perez',
    terapeuta_nombre: 'Dra. Ana',
    fecha_hora_inicio: '2026-05-01T10:00:00.000Z',
    fecha_hora_fin: '2026-05-01T10:45:00.000Z',
    modalidad: 'VIRTUAL',
    estado_reserva: 'COMPLETADA',
    fecha_creacion: '2026-04-20T10:00:00.000Z',
    meet_url: null,
  };
  const draftReport = {
    id_reporte_sesion: 56,
    id_sesion: 10,
    fecha_creacion: '2026-05-01T10:50:00.000Z',
    observaciones_iniciales: 'Borrador sin revisar.',
    objetivos_trabajados: 'Fonema /r/',
    nivel_ayuda: '2',
    proximos_pasos: 'Revisar.',
    estado_reporte: 'BORRADOR',
    id_usuario_firma: null,
    fecha_firma: null,
    firmado_por: null,
  };

  (pool as unknown as { query: (sql: string) => Promise<{ rows: unknown[] }> }).query = async (sql: string) => {
    if (sql.includes('SELECT 1 FROM sesiones s')) return { rows: [{ '?column?': 1 }] };
    if (sql.includes('id_terapeuta_user_id')) return { rows: [sessionRow] };
    if (sql.includes('FROM reportes_sesion')) return { rows: [draftReport] };
    return { rows: [] };
  };

  await withServer(app, async (baseUrl) => {
    const headers = {};
    const reportRes = await fetch(`${baseUrl}/api/v1/sesiones/10/reporte`, { headers });
    assert.equal(reportRes.status, 404);
    assert.match(String((await reportRes.json()).error), /no está disponible/i);

    const pdfRes = await fetch(`${baseUrl}/api/v1/sesiones/10/reporte/pdf`, { headers });
    assert.equal(pdfRes.status, 404);
    assert.match(String((await pdfRes.json()).error), /no está disponible/i);
  });
});

test('GET /api/v1/valoraciones bloquea ADMIN, PADRE y SOPORTE_TECNICO con 403 sin consultar DB y permite TERAPEUTA con su scope', async () => {
  const padreUser = {
    id_usuario: 30,
    codigo_usuario: 'p00030',
    email: 'padre@ashakids.test',
    rol: 'PADRE' as const,
    roles: ['PADRE'],
    nombres: 'Padre',
    apellidos: 'Familia',
    dni: '00000030',
    activo: true,
  };

  const soporteUser = {
    id_usuario: 40,
    codigo_usuario: 's00040',
    email: 'soporte@ashakids.test',
    rol: 'SOPORTE_TECNICO' as const,
    roles: ['SOPORTE_TECNICO'],
    nombres: 'Soporte',
    apellidos: 'Tecnico',
    dni: '00000040',
    activo: true,
  };

  let currentUser: typeof adminUser | typeof padreUser | typeof soporteUser | typeof therapistUser = adminUser;
  const app = express();
  app.use(express.json());
  app.use((req: Request, _res: Response, next: NextFunction) => {
    req.user = currentUser;
    next();
  });
  app.use('/api/v1/valoraciones', valoracionesRouter);
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const status =
      typeof err === 'object' && err !== null && 'status' in err && typeof (err as { status?: unknown }).status === 'number'
        ? (err as { status: number }).status
        : 500;
    const message = err instanceof Error ? err.message : 'Error interno';
    res.status(status).json({ error: message });
  });

  const capturedParams: unknown[][] = [];
  (pool as unknown as { query: (sql: string, params?: unknown[]) => Promise<{ rows: unknown[] }> }).query = async (
    sql: string,
    params: unknown[] = [],
  ) => {
    if (currentUser.rol !== 'TERAPEUTA') {
      throw new Error('DB no debe ser consultada para roles no autorizados');
    }
    capturedParams.push(params);
    if (sql.includes('COUNT(*)')) {
      return { rows: [{ total: '1' }] };
    }
    return {
      rows: [
        {
          id_valoracion: 1,
          id_sesion: 10,
          calificacion: 5,
          comentario: 'Excelente sesión',
          fecha_creacion: '2026-05-01T12:00:00.000Z',
          autor_nombre: 'Padre Familia',
          fecha_sesion: '2026-05-01T10:00:00.000Z',
        },
      ],
    };
  };

  await withServer(app, async (baseUrl) => {
    currentUser = adminUser;
    const adminRes = await fetch(`${baseUrl}/api/v1/valoraciones`);
    assert.equal(adminRes.status, 403);

    currentUser = padreUser;
    const padreRes = await fetch(`${baseUrl}/api/v1/valoraciones`);
    assert.equal(padreRes.status, 403);

    currentUser = soporteUser;
    const soporteRes = await fetch(`${baseUrl}/api/v1/valoraciones`);
    assert.equal(soporteRes.status, 403);

    currentUser = therapistUser;
    const therapistRes = await fetch(`${baseUrl}/api/v1/valoraciones`);
    assert.equal(therapistRes.status, 200);
    const body = (await therapistRes.json()) as Array<{ id_valoracion: number }>;
    assert.equal(body.length, 1);
    assert.equal(body[0].id_valoracion, 1);
    assert.ok(capturedParams.length > 0);
    assert.ok(capturedParams.every((params) => params.includes(therapistUser.id_usuario)));
  });
});
