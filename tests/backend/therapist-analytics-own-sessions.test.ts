import test, { after, before, mock } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import type { AddressInfo } from 'node:net';

process.env.ASHAKIDS_ENV_FILE = '__ashakids_nonexistent_test__.env';
process.env.ENVIRONMENT = 'test';

const { pool } = await import('../../backend/dist/core/database.js');
const { sesionesRouter } = await import('../../backend/dist/modules/sesiones/sesiones.routes.js');

const requireFromBackend = createRequire(new URL('../../backend/package.json', import.meta.url));
const express = requireFromBackend('express');

let server: ReturnType<ReturnType<typeof express>['listen']>;
let baseUrl = '';

const SESSION_ROWS = [
  {
    id_sesion: 101,
    id_reserva: 201,
    fecha_hora_inicio_real: '2026-04-01T15:00:00.000Z',
    fecha_hora_fin_real: '2026-04-01T15:45:00.000Z',
    asistencia: 'ASISTIO',
    estado_sesion: 'FINALIZADA',
    id_paciente: 1,
    id_terapeuta: 10,
    id_terapeuta_user_id: 1001,
    id_tratamiento: 11,
    tipo_cita: 'TERAPIA',
    paciente_nombre: 'Lucas Perez',
    terapeuta_nombre: 'Terapeuta A',
    fecha_hora_inicio: '2026-04-01T15:00:00.000Z',
    fecha_hora_fin: '2026-04-01T15:45:00.000Z',
    modalidad: 'VIRTUAL',
    estado_reserva: 'COMPLETADA',
    fecha_creacion: '2026-03-25T10:00:00.000Z',
    meet_url: null,
    count_reporte: '1',
  },
  {
    id_sesion: 102,
    id_reserva: 202,
    fecha_hora_inicio_real: '2026-04-02T15:00:00.000Z',
    fecha_hora_fin_real: '2026-04-02T15:45:00.000Z',
    asistencia: 'ASISTIO',
    estado_sesion: 'FINALIZADA',
    id_paciente: 1,
    id_terapeuta: 20,
    id_terapeuta_user_id: 2002,
    id_tratamiento: 11,
    tipo_cita: 'TERAPIA',
    paciente_nombre: 'Lucas Perez',
    terapeuta_nombre: 'Terapeuta B',
    fecha_hora_inicio: '2026-04-02T15:00:00.000Z',
    fecha_hora_fin: '2026-04-02T15:45:00.000Z',
    modalidad: 'PRESENCIAL',
    estado_reserva: 'COMPLETADA',
    fecha_creacion: '2026-03-26T10:00:00.000Z',
    meet_url: null,
    count_reporte: '1',
  },
  {
    id_sesion: 103,
    id_reserva: 203,
    fecha_hora_inicio_real: '2026-04-03T15:00:00.000Z',
    fecha_hora_fin_real: '2026-04-03T15:45:00.000Z',
    asistencia: 'ASISTIO',
    estado_sesion: 'FINALIZADA',
    id_paciente: 2,
    id_terapeuta: 10,
    id_terapeuta_user_id: 1001,
    id_tratamiento: 12,
    tipo_cita: 'TERAPIA',
    paciente_nombre: 'Mia Gomez',
    terapeuta_nombre: 'Terapeuta A',
    fecha_hora_inicio: '2026-04-03T15:00:00.000Z',
    fecha_hora_fin: '2026-04-03T15:45:00.000Z',
    modalidad: 'VIRTUAL',
    estado_reserva: 'COMPLETADA',
    fecha_creacion: '2026-03-27T10:00:00.000Z',
    meet_url: null,
    count_reporte: '0',
  },
];

before(async () => {
  const app = express();
  app.use(express.json());
  app.use((req: any, _res: any, next: any) => {
    const role = String(req.headers['x-test-role'] || 'TERAPEUTA');
    const userId = Number(req.headers['x-test-user-id'] || (role === 'TERAPEUTA' ? 1001 : 5001));
    req.user = {
      id_usuario: userId,
      correo: `${role.toLowerCase()}@ashakids.test`,
      rol: role,
      roles: [role],
      nombre: `Usuario ${role}`,
    };
    next();
  });

  app.use('/api/v1/sesiones', sesionesRouter);
  app.use((err: any, _req: any, res: any, _next: any) => {
    res.status(err?.status ?? 500).json({ error: err?.message ?? 'Internal error' });
  });

  await new Promise<void>((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const address = server.address() as AddressInfo;
      baseUrl = `http://127.0.0.1:${address.port}`;
      resolve();
    });
  });
});

after(async () => {
  mock.restoreAll();
  await new Promise<void>((resolve, reject) => {
    server.close((err?: Error) => (err ? reject(err) : resolve()));
  });
});

test('GET /api/v1/sesiones?solo_mias=true filtra sesiones propias del terapeuta A con total y paginación', async () => {
  const queries: Array<{ sql: string; params: unknown[] }> = [];
  const queryMock = mock.method(pool, 'query', async (sql: string, params: unknown[] = []) => {
    queries.push({ sql, params });
    const ownOnly = sql.includes('t_own.id_usuario = $1');
    const filtered = ownOnly
      ? SESSION_ROWS.filter((r) => r.id_terapeuta_user_id === 1001)
      : SESSION_ROWS;

    if (sql.includes('COUNT(DISTINCT s.id_sesion)')) {
      return { rows: [{ total: String(filtered.length) }] };
    }

    const limit = Number(params[params.length - 2] ?? 50);
    const offset = Number(params[params.length - 1] ?? 0);
    return { rows: filtered.slice(offset, offset + limit) };
  });

  try {
    const res = await fetch(`${baseUrl}/api/v1/sesiones?solo_mias=true&limit=1&offset=1`, {
      headers: { 'x-test-role': 'TERAPEUTA', 'x-test-user-id': '1001' },
    });
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('x-total-count'), '2');
    const body = (await res.json()) as Array<{ id_sesion: number; cita: { id_terapeuta: number } }>;
    assert.equal(body.length, 1);
    assert.equal(body[0].id_sesion, 102 + 1);
    assert.equal(body[0].cita.id_terapeuta, 10);
    assert.ok(queries.some((q) => q.sql.includes('EXISTS (SELECT 1 FROM terapeutas t_own WHERE t_own.id_terapeuta = r.id_terapeuta AND t_own.id_usuario = $1)')));
    assert.equal(queries[0].params[0], 1001);
  } finally {
    queryMock.mock.restore();
  }
});

test('GET /api/v1/sesiones sin solo_mias conserva visibilidad compartida y X-Total-Count', async () => {
  const queryMock = mock.method(pool, 'query', async (sql: string, params: unknown[] = []) => {
    assert.equal(sql.includes('t_own.id_usuario'), false);
    if (sql.includes('COUNT(DISTINCT s.id_sesion)')) {
      return { rows: [{ total: String(SESSION_ROWS.length) }] };
    }
    const limit = Number(params[params.length - 2] ?? 50);
    const offset = Number(params[params.length - 1] ?? 0);
    return { rows: SESSION_ROWS.slice(offset, offset + limit) };
  });

  try {
    const res = await fetch(`${baseUrl}/api/v1/sesiones`, {
      headers: { 'x-test-role': 'TERAPEUTA', 'x-test-user-id': '1001' },
    });
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('x-total-count'), '3');
    const body = (await res.json()) as Array<{ id_sesion: number }>;
    assert.deepEqual(
      body.map((item) => item.id_sesion),
      [101, 102, 103],
    );
  } finally {
    queryMock.mock.restore();
  }
});

test('GET /api/v1/sesiones?solo_mias=true deniega a PADRE con 403', async () => {
  const res = await fetch(`${baseUrl}/api/v1/sesiones?solo_mias=true`, {
    headers: { 'x-test-role': 'PADRE', 'x-test-user-id': '5001' },
  });
  assert.equal(res.status, 403);
});

test('GET /api/v1/sesiones?solo_mias=invalido rechaza valor inválido con 400', async () => {
  const res = await fetch(`${baseUrl}/api/v1/sesiones?solo_mias=invalido`, {
    headers: { 'x-test-role': 'TERAPEUTA', 'x-test-user-id': '1001' },
  });
  assert.equal(res.status, 400);
});
