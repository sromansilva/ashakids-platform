import test, { after, before, mock } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import type { AddressInfo } from 'node:net';

process.env.ASHAKIDS_ENV_FILE = '__ashakids_nonexistent_test__.env';
process.env.ENVIRONMENT = 'test';

const { pool } = await import('../../backend/dist/core/database.js');
const { settings } = await import('../../backend/dist/core/config.js');
const { tratamientosRouter } = await import('../../backend/dist/modules/tratamientos/tratamientos.routes.js');
const { educacionRouter } = await import('../../backend/dist/modules/educacion/educacion.routes.js');
const { mundoAshaRouter } = await import('../../backend/dist/modules/mundo_asha/routes/mundo_asha.routes.js');
const { sesionesService } = await import('../../backend/dist/modules/sesiones/sesiones.service.js');
const { citasService } = await import('../../backend/dist/modules/citas/citas.service.js');

const requireFromBackend = createRequire(new URL('../../backend/package.json', import.meta.url));
const express = requireFromBackend('express');

let server: ReturnType<ReturnType<typeof express>['listen']>;
let baseUrl = '';

before(async () => {
  const app = express();
  app.use(express.json());
  app.use((req: any, _res: any, next: any) => {
    req.user = {
      id_usuario: 999,
      correo: 'admin@ashakids.test',
      rol: 'ADMIN',
      roles: ['ADMIN'],
      nombre: 'Admin Test',
    };
    next();
  });

  app.use('/api/v1/tratamientos', tratamientosRouter);
  app.use('/api/v1/educacion', educacionRouter);
  app.use('/api/v1/mundo-asha', mundoAshaRouter);

  await new Promise<void>((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address() as AddressInfo;
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

after(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()));
  });
});

test('ADMIN recibe 403 y no ejecuta pool.query en POST /api/v1/tratamientos, /educacion/voz/transcribir y /mundo-asha/progreso', async () => {
  const queryMock = mock.method(pool, 'query', async () => {
    throw new Error('pool.query no debe ejecutarse para ADMIN');
  });

  try {
    const jsonHeaders = { 'Content-Type': 'application/json' };

    const resTratamiento = await fetch(`${baseUrl}/api/v1/tratamientos`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify({ id_paciente: 1, id_terapeuta: 2, nombre_tratamiento: 'Plan bloqueado' }),
    });
    assert.equal(resTratamiento.status, 403);

    const resVoz = await fetch(`${baseUrl}/api/v1/educacion/voz/transcribir`, {
      method: 'POST',
    });
    assert.equal(resVoz.status, 403);

    const resProgreso = await fetch(`${baseUrl}/api/v1/mundo-asha/progreso`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify({ id_paciente: 1, id_mundo: 1, nivel: 1, puntuacion: 100 }),
    });
    assert.equal(resProgreso.status, 403);

    assert.equal(queryMock.mock.callCount(), 0);
  } finally {
    queryMock.mock.restore();
  }
});

test('ADMIN no recibe meet_url ni disponibilidad de reunión en el DTO de cita', async () => {
  const sampleAppointment = {
    id_reserva: 20,
    id_paciente: 3,
    id_terapeuta: 4,
    id_tratamiento: null,
    tipo_cita: 'TERAPIA',
    paciente_nombre: 'Paciente Test',
    terapeuta_nombre: 'Terapeuta Test',
    fecha_hora_inicio: '2026-12-05T15:00:00.000Z',
    fecha_hora_fin: '2026-12-05T15:40:00.000Z',
    modalidad: 'VIRTUAL',
    estado_reserva: 'CONFIRMADA',
    id_sesion: 10,
    estado_sesion: 'EN_CURSO',
    meet_url: 'https://meet.google.com/abc-defg-hij',
    meet_origen: 'AUTOMATICA',
  };
  const queryMock = mock.method(pool, 'query', async (sql: string) => {
    if (sql.includes('COUNT(DISTINCT r.id_reserva)')) return { rows: [{ total: '1' }], rowCount: 1 };
    return { rows: [sampleAppointment], rowCount: 1 };
  });
  const testModeBefore = settings.SESSION_TEST_MODE_ENABLED;
  settings.SESSION_TEST_MODE_ENABLED = true;

  try {
    const adminUser = {
      id_usuario: 999,
      email: 'admin@ashakids.test',
      nombres: 'Admin',
      apellidos: 'Test',
      rol: 'ADMIN' as const,
      roles: ['ADMIN'],
    };
    const appointment = await citasService.detalle(20, adminUser);
    assert.ok(appointment);
    assert.equal(appointment.meet_url, null);
    assert.equal(appointment.meet_origen, null);
    assert.equal(appointment.reunion_disponible, false);
    assert.equal(appointment.modo_prueba_disponible, false);
    assert.equal(appointment.estado_sesion, 'EN_CURSO');

    const list = await citasService.listar({ idReserva: 20, limit: 10 }, adminUser);
    assert.equal(list.items[0]?.meet_url, null);
    assert.equal(list.items[0]?.reunion_disponible, false);
  } finally {
    settings.SESSION_TEST_MODE_ENABLED = testModeBefore;
    queryMock.mock.restore();
  }
});

test('ADMIN recibe meet_url null en listar y detalle de sesiones sin romper campos de reporte', async () => {
  const sampleRow = {
    id_sesion: 10,
    id_reserva: 20,
    asistencia: 'ASISTIO',
    estado_sesion: 'EN_CURSO',
    id_paciente: 3,
    id_terapeuta: 4,
    id_tratamiento: 5,
    tipo_cita: 'SESION',
    fecha_hora_inicio: '2026-12-05T15:00:00.000Z',
    fecha_hora_fin: '2026-12-05T15:45:00.000Z',
    modalidad: 'VIRTUAL',
    estado_reserva: 'CONFIRMADA',
    fecha_creacion: '2026-12-01T10:00:00.000Z',
    meet_url: 'https://meet.google.com/abc-defg-hij',
    count_reporte: '1',
    paciente_nombre: 'Paciente Test',
    terapeuta_nombre: 'Terapeuta Test',
    id_terapeuta_user_id: 40,
  };

  const queryMock = mock.method(pool, 'query', async (sql: string) => {
    if (sql.trimStart().startsWith('SELECT COUNT(DISTINCT s.id_sesion')) {
      return { rows: [{ total: '1' }], rowCount: 1 };
    }
    return { rows: [sampleRow], rowCount: 1 };
  });

  try {
    const adminUser = {
      id_usuario: 999,
      correo: 'admin@ashakids.test',
      rol: 'ADMIN' as const,
      roles: ['ADMIN' as const],
      nombre: 'Admin Test',
    };

    const listResult = await sesionesService.listar({ limit: 10 }, adminUser);
    assert.equal(listResult.items.length, 1);
    assert.equal(listResult.items[0].id_sesion, 10);
    assert.equal(listResult.items[0].reporte_disponible, true);
    assert.equal(listResult.items[0].cita.id_reserva, 20);
    assert.equal(listResult.items[0].cita.meet_url, null);

    const detailResult = await sesionesService.detalle(10, adminUser);
    assert.ok(detailResult);
    assert.equal(detailResult.id_sesion, 10);
    assert.equal(detailResult.reporte_disponible, true);
    assert.equal(detailResult.cita.meet_url, null);
  } finally {
    queryMock.mock.restore();
  }
});
