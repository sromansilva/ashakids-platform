import { mock, test } from 'node:test';
import assert from 'node:assert/strict';

process.env.ASHAKIDS_ENV_FILE = '__nonexistent_env_file__';
process.env.ENVIRONMENT = 'test';

const {
  assertFamilyAppointmentChangeWindow,
  canFamilyModifyAppointment,
} = await import('../../backend/dist/modules/citas/family-appointment-change-policy.js');
const { pool } = await import('../../backend/dist/core/database.js');
const { citasService } = await import('../../backend/dist/modules/citas/citas.service.js');

const NOW = new Date('2026-12-07T10:00:00.000Z');
const EXACT_24H = new Date('2026-12-08T10:00:00.000Z');
const JUST_UNDER_24H = new Date(EXACT_24H.getTime() - 1);
const PAST_APPOINTMENT = new Date('2026-12-07T09:00:00.000Z');

test('PADRE puede modificar cuando faltan exactamente 24 horas', () => {
  assert.equal(canFamilyModifyAppointment('PADRE', EXACT_24H, NOW), true);
  assert.doesNotThrow(() => {
    assertFamilyAppointmentChangeWindow('PADRE', EXACT_24H, NOW);
  });
});

test('PADRE es rechazado con 409 cuando falta justo menos de 24 horas', () => {
  assert.equal(canFamilyModifyAppointment('PADRE', JUST_UNDER_24H, NOW), false);
  assert.throws(
    () => assertFamilyAppointmentChangeWindow('PADRE', JUST_UNDER_24H, NOW),
    (err: unknown) =>
      err instanceof Error &&
      (err as { status?: number }).status === 409 &&
      err.message.includes('24 horas'),
  );
});

test('PADRE es rechazado con 409 para una cita pasada', () => {
  assert.equal(canFamilyModifyAppointment('PADRE', PAST_APPOINTMENT, NOW), false);
  assert.throws(
    () => assertFamilyAppointmentChangeWindow('PADRE', PAST_APPOINTMENT, NOW),
    (err: unknown) =>
      err instanceof Error &&
      (err as { status?: number }).status === 409 &&
      err.message.includes('24 horas'),
  );
});

test('ADMIN y TERAPEUTA omiten la ventana de 24 horas', () => {
  for (const role of ['ADMIN', 'TERAPEUTA'] as const) {
    assert.equal(canFamilyModifyAppointment(role, JUST_UNDER_24H, NOW), true);
    assert.equal(canFamilyModifyAppointment(role, PAST_APPOINTMENT, NOW), true);
    assert.doesNotThrow(() => {
      assertFamilyAppointmentChangeWindow(role, JUST_UNDER_24H, NOW);
      assertFamilyAppointmentChangeWindow(role, PAST_APPOINTMENT, NOW);
    });
  }
});

test('PADRE es rechazado con 409 cuando la fecha de la cita es inválida', () => {
  for (const invalidDate of ['fecha-invalida', new Date('invalid')] as const) {
    assert.equal(canFamilyModifyAppointment('PADRE', invalidDate, NOW), false);
    assert.throws(
      () => assertFamilyAppointmentChangeWindow('PADRE', invalidDate, NOW),
      (err: unknown) =>
        err instanceof Error &&
        (err as { status?: number }).status === 409 &&
        err.message.includes('24 horas'),
    );
  }
});

test('citasService.reprogramar rechaza con 409 a PADRE cuando faltan 23 horas sin abrir conexión ni escribir', async () => {
  const in23Hours = new Date(Date.now() + 23 * 60 * 60 * 1000);
  const in48Hours = new Date(Date.now() + 48 * 60 * 60 * 1000);
  const parentUser = { id_usuario: 99, rol: 'PADRE', correo: 'padre@test.local' } as const;
  const executedSql: string[] = [];

  mock.method(pool, 'query', async (sql: string) => {
    executedSql.push(sql);
    if (sql.includes('FROM reservas WHERE id_reserva = $1 LIMIT 1')) {
      return {
        rows: [{
          id_paciente: 1,
          id_terapeuta: 2,
          tipo_cita: 'TERAPIA',
          modalidad: 'VIRTUAL',
          estado_reserva: 'CONFIRMADA',
          meet_url: null,
          google_calendar_event_id: null,
          fecha_hora_inicio: in23Hours,
        }],
      };
    }
    if (sql.includes('FROM sesiones WHERE id_reserva = $1 LIMIT 1')) {
      return { rows: [] };
    }
    return { rows: [{ id_reserva: 101 }] };
  });

  const connectMock = mock.method(pool, 'connect', async () => {
    throw new Error('pool.connect no debe invocarse cuando falla la validación previa de 24 horas');
  });

  try {
    await assert.rejects(
      () => citasService.reprogramar(101, { fecha_hora_inicio: in48Hours.toISOString() }, parentUser as never),
      (err: unknown) =>
        err instanceof Error &&
        (err as { status?: number }).status === 409 &&
        err.message.includes('24 horas'),
    );
    assert.equal(connectMock.mock.callCount(), 0);
    assert.equal(executedSql.some((sql) => /^\s*(?:INSERT|UPDATE|DELETE)\b/i.test(sql)), false);
  } finally {
    mock.restoreAll();
  }
});

test('citasService.cambiarEstado CANCELADA rechaza con 409 a PADRE cuando faltan 23 horas, hace ROLLBACK y libera cliente', async () => {
  const in23Hours = new Date(Date.now() + 23 * 60 * 60 * 1000);
  const parentUser = { id_usuario: 99, rol: 'PADRE', correo: 'padre@test.local' } as const;
  const executedSql: string[] = [];
  let released = false;

  mock.method(pool, 'query', async (sql: string) => {
    executedSql.push(sql);
    return { rows: [{ id_reserva: 102 }] };
  });

  const fakeClient = {
    query: async (sql: string) => {
      executedSql.push(sql);
      if (sql.includes('FROM reservas r LEFT JOIN sesiones s')) {
        return {
          rows: [{
            estado_reserva: 'CONFIRMADA',
            fecha_hora_inicio: in23Hours,
            google_calendar_event_id: null,
            estado_sesion: null,
          }],
        };
      }
      return { rows: [] };
    },
    release: () => {
      released = true;
    },
  };

  mock.method(pool, 'connect', async () => fakeClient as never);

  try {
    await assert.rejects(
      () => citasService.cambiarEstado(102, 'CANCELADA', parentUser as never),
      (err: unknown) =>
        err instanceof Error &&
        (err as { status?: number }).status === 409 &&
        err.message.includes('24 horas'),
    );
    assert.equal(executedSql.some((sql) => /\bROLLBACK\b/i.test(sql)), true);
    assert.equal(executedSql.some((sql) => /^\s*(?:INSERT|UPDATE|DELETE)\b/i.test(sql)), false);
    assert.equal(released, true);
  } finally {
    mock.restoreAll();
  }
});
