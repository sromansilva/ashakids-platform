import { describe, it, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { MeetService } from '../../backend/dist/infrastructure/meet/meet.service.js';
import { GoogleCalendarAuthService } from '../../backend/dist/infrastructure/calendar/google-calendar-auth.service.js';
import { GoogleCalendarService } from '../../backend/dist/infrastructure/calendar/google-calendar.service.js';
import { citasService } from '../../backend/dist/modules/citas/citas.service.js';
import { isGoogleApiUncertainResultError, GoogleApiUncertainResultError } from '../../backend/dist/infrastructure/google/google-request.js';
import { pool } from '../../backend/dist/core/database.js';

const CALENDAR_CREATE_URL = 'https://www.googleapis.com/calendar/v3/calendars/primary/events?conferenceDataVersion=1';

function mockMeetCreation(t: TestContext, responseBodies: object[]) {
  const originalIsConfigured = MeetService.isConfigured;
  const originalGetAccessToken = GoogleCalendarAuthService.getAccessToken;
  const originalFetch = globalThis.fetch;
  const requests: Array<{ url: string; method?: string; authorization: string | null }> = [];

  MeetService.isConfigured = () => true;
  GoogleCalendarAuthService.getAccessToken = async () => 'synthetic-access-token';
  globalThis.fetch = async (input, init) => {
    const headers = new Headers(init?.headers);
    requests.push({ url: String(input), method: init?.method, authorization: headers.get('Authorization') });
    const body = responseBodies.shift();
    if (!body) throw new Error('No hay respuesta sintética configurada para Meet.');
    return new Response(JSON.stringify(body), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  t.after(() => {
    MeetService.isConfigured = originalIsConfigured;
    GoogleCalendarAuthService.getAccessToken = originalGetAccessToken;
    globalThis.fetch = originalFetch;
  });

  return requests;
}

function assertSyntheticCalendarRequests(requests: ReturnType<typeof mockMeetCreation>, count: number) {
  assert.equal(requests.length, count);
  for (const request of requests) {
    assert.deepEqual(request, {
      url: CALENDAR_CREATE_URL,
      method: 'POST',
      authorization: 'Bearer synthetic-access-token',
    });
  }
}

describe('Google Meet & Calendar Integration Tests (TypeScript)', () => {
  it('1. Detects configuration mode gracefully without throwing exceptions', () => {
    const configured = MeetService.isConfigured();
    assert.equal(typeof configured, 'boolean');
  });

  it('does not enable Meet when Google Calendar is disabled', () => {
    const meetModuleUrl = new URL('../../backend/dist/infrastructure/meet/meet.service.js', import.meta.url).href;
    const probe = [
      `import { MeetService } from ${JSON.stringify(meetModuleUrl)};`,
      'let providerCalls = 0;',
      "globalThis.fetch = async () => { providerCalls += 1; throw new Error('Unexpected Google request'); };",
      'const configured = MeetService.isConfigured();',
      "const result = await MeetService.createMeeting({ topic: 'Synthetic test', startTime: '2030-10-31T11:00:00Z' });",
      "if (configured !== false || result !== null || providerCalls !== 0) process.exitCode = 1;",
      "else process.stdout.write('disabled-without-provider-call');",
    ].join('\n');
    const child = spawnSync(process.execPath, ['--input-type=module', '--eval', probe], {
      encoding: 'utf8',
      windowsHide: true,
      env: {
        PATH: process.env.PATH,
        SystemRoot: process.env.SystemRoot,
        WINDIR: process.env.WINDIR,
        TEMP: process.env.TEMP,
        TMP: process.env.TMP,
        ASHAKIDS_ENV_FILE: 'ashakids-test-env-not-loaded',
        ENVIRONMENT: 'test',
        DB_HOST: '127.0.0.1',
        DB_SSL_ENABLED: 'false',
        MEET_ENABLED: 'true',
        GOOGLE_CALENDAR_ENABLED: 'false',
        GOOGLE_CALENDAR_CLIENT_ID: 'synthetic-calendar-client-id',
        GOOGLE_CALENDAR_CLIENT_SECRET: 'synthetic-calendar-client-secret',
        GOOGLE_CALENDAR_REFRESH_TOKEN: 'synthetic-calendar-refresh-token',
        GMAIL_ENABLED: 'false',
      },
    });

    assert.equal(child.status, 0, child.error?.message || child.stderr || child.stdout);
    assert.equal(child.stdout.trim(), 'disabled-without-provider-call');
  });

  it('2. Creates a Meet event from a synthetic Calendar response', async (t) => {
    const requests = mockMeetCreation(t, [{
      id: 'synthetic-calendar-event-ready',
      hangoutLink: 'https://meet.google.com/syn-thet-ic1',
    }]);
    const result = await MeetService.createMeeting({
      topic: 'Cita de prueba',
      startTime: '2030-10-31T11:00:00Z',
      durationMinutes: 40,
    });

    assert.deepEqual(result, {
      id: 'synthetic-calendar-event-ready',
      status: 'READY',
      join_url: 'https://meet.google.com/syn-thet-ic1',
      start_url: 'https://meet.google.com/syn-thet-ic1',
    });
    assertSyntheticCalendarRequests(requests, 1);
  });

  it('does not publish a malformed room URL returned by Calendar', async (t) => {
    const requests = mockMeetCreation(t, [{
      id: 'calendar-event-without-valid-room-code',
      hangoutLink: 'https://meet.google.com/',
    }]);
    const result = await MeetService.createMeeting({
      topic: 'Cita de prueba',
      startTime: '2030-10-31T11:00:00Z',
      durationMinutes: 40,
    });

    assert.deepEqual(result, { id: 'calendar-event-without-valid-room-code', status: 'ACCEPTED_WITHOUT_URL' });
    assertSyntheticCalendarRequests(requests, 1);
  });

  it('preserves an accepted event when the Meet conference request is pending', async (t) => {
    const requests = mockMeetCreation(t, [{
      id: 'calendar-event-pending',
      conferenceData: { createRequest: { status: { statusCode: 'pending' } } },
    }, {
      id: 'calendar-event-status-absent',
      conferenceData: { createRequest: {} },
    }]);

    const result = await MeetService.createMeeting({
      topic: 'Reserva de prueba',
      startTime: '2030-12-05T11:00:00Z',
      durationMinutes: 40,
    });

    assert.deepEqual(result, { id: 'calendar-event-pending', status: 'PENDING' });

    const resultWithoutStatus = await MeetService.createMeeting({
      topic: 'Reserva de prueba',
      startTime: '2030-12-05T11:00:00Z',
      durationMinutes: 40,
    });

    assert.deepEqual(resultWithoutStatus, { id: 'calendar-event-status-absent', status: 'ACCEPTED_WITHOUT_URL' });
    assertSyntheticCalendarRequests(requests, 2);
  });
});

it('el GET de detalle consulta el estado de Meet sin solicitar cambios a Calendar ni escribir en reservas', async (t) => {
  const statements: string[] = [];
  const query = t.mock.method(pool, 'query', async (sql: string) => {
    statements.push(sql);
    if (sql.includes('COUNT(DISTINCT r.id_reserva)')) return { rows: [{ total: '1' }], rowCount: 1 } as any;
    if (sql.includes('SELECT r.google_calendar_event_id, r.meet_id')) {
      return { rows: [{ google_calendar_event_id: 'synthetic-event', meet_id: null }], rowCount: 1 } as any;
    }
    return { rows: [{
      id_reserva: 45, id_paciente: 12, id_terapeuta: 4, id_tratamiento: null,
      tipo_cita: 'TERAPIA', paciente_nombre: 'Paciente sintético', terapeuta_nombre: 'Terapeuta sintético',
      fecha_hora_inicio: '2026-12-05T15:00:00.000Z', fecha_hora_fin: '2026-12-05T15:40:00.000Z',
      modalidad: 'VIRTUAL', estado_reserva: 'CONFIRMADA', id_sesion: 9, estado_sesion: 'PROGRAMADA',
      meet_url: null, meet_origen: null,
    }], rowCount: 1 } as any;
  });
  t.mock.method(MeetService, 'isConfigured', () => true);
  const reads = t.mock.method(GoogleCalendarService, 'getAppointmentConference', async () => ({ status: 'PENDING' as const, joinUrl: null }));
  const patches = t.mock.method(GoogleCalendarService, 'requestAppointmentConference', async () => {
    throw new Error('El GET no debe solicitar ni reintentar una conferencia.');
  });

  const appointment = await citasService.detalle(45, {
    id_usuario: 904,
    email: 'therapist@example.invalid',
    nombres: 'Terapeuta',
    apellidos: 'Sintético',
    rol: 'TERAPEUTA',
    roles: ['TERAPEUTA'],
  });

  assert.equal(appointment?.meet_estado, 'GENERANDO');
  assert.equal(appointment?.puede_reconciliar_meet, true);
  assert.equal(reads.mock.callCount(), 1);
  assert.equal(patches.mock.callCount(), 0);
  assert.equal(statements.some((sql) => /^\s*UPDATE\s+reservas/i.test(sql)), false);
  assert.equal(JSON.stringify(appointment).includes('synthetic-event'), false);
  query.mock.restore();
});

it('POST de reconciliación reutiliza el evento y no reintenta mientras Google reporta pending', async (t) => {
  let accepted = false;
  let calendarReads = 0;
  const sqlCalls: string[] = [];
  t.mock.method(pool, 'query', async (sql: string) => {
    sqlCalls.push(sql);
    if (sql.includes('SELECT 1 FROM reservas r WHERE r.id_reserva')) return { rows: [{ id_reserva: 45 }], rowCount: 1 } as any;
    if (sql.includes('SELECT r.google_calendar_event_id, r.meet_id')) {
      return { rows: [{ google_calendar_event_id: 'synthetic-event', meet_id: accepted ? 'synthetic-event' : null, meet_url: null }], rowCount: 1 } as any;
    }
    if (/^\s*UPDATE\s+reservas/i.test(sql)) {
      accepted = true;
      return { rows: [{ id_reserva: 45 }], rowCount: 1 } as any;
    }
    throw new Error(`Consulta sintética inesperada: ${sql}`);
  });
  const lockCalls: unknown[][] = [];
  const client = {
    query: async (sql: string, params?: unknown[]) => {
      lockCalls.push([sql, ...(params ?? [])]);
      return { rows: [], rowCount: 1 };
    },
    release: () => undefined,
  };
  t.mock.method(pool, 'connect', async () => client as any);
  t.mock.method(MeetService, 'isConfigured', () => true);
  t.mock.method(MeetService, 'getConferenceRequestToken', async () => 'synthetic-access-token');
  t.mock.method(GoogleCalendarService, 'getAppointmentConference', async () => {
    calendarReads += 1;
    return { status: calendarReads === 1 ? 'NONE' as const : 'PENDING' as const, joinUrl: null };
  });
  const request = t.mock.method(GoogleCalendarService, 'requestAppointmentConference', async () => ({ status: 'PENDING' as const, joinUrl: null }));
  const therapist = {
    id_usuario: 904,
    email: 'therapist@example.invalid',
    nombres: 'Terapeuta',
    apellidos: 'Sintético',
    rol: 'TERAPEUTA' as const,
    roles: ['TERAPEUTA'],
  };

  const first = await citasService.reconciliarMeet(45, therapist);
  const second = await citasService.reconciliarMeet(45, therapist, { soloConsultar: true });

  assert.deepEqual(first, { meet_estado: 'GENERANDO' });
  assert.deepEqual(second, { meet_estado: 'GENERANDO' });
  assert.equal(request.mock.callCount(), 1);
  assert.equal(sqlCalls.filter((sql) => /^\s*UPDATE\s+reservas/i.test(sql)).length, 1);
  assert.equal(sqlCalls.some((sql) => /SET meet_id = COALESCE/i.test(sql)), true);
  assert.equal(lockCalls.filter(([sql]) => String(sql).includes('pg_advisory_lock(7423')).length, 2);
  assert.equal(lockCalls.every(([, reservationId]) => reservationId === 45), true);
});

it('no conserva Generando si Calendar no puede obtener autorización para inspeccionar', async (t) => {
  t.mock.method(MeetService, 'isConfigured', () => true);
  t.mock.method(GoogleCalendarService, 'isConfigured', () => true);
  t.mock.method(GoogleCalendarAuthService, 'getAccessToken', async () => {
    throw new Error('OAuth temporalmente no disponible');
  });
  const originalFetch = globalThis.fetch;
  let providerCalls = 0;
  globalThis.fetch = async () => {
    providerCalls += 1;
    throw new Error('No se esperaba llamar Calendar sin token.');
  };
  t.after(() => { globalThis.fetch = originalFetch; });

  const inspection = await MeetService.inspectExistingEvent('synthetic-event', true);

  assert.deepEqual(inspection, {
    meet_estado: 'NO_DISPONIBLE',
    puedeContinuar: false,
    debeSolicitar: false,
  });
  assert.equal(providerCalls, 0);
});

it('distingue un token ausente de un PATCH cuyo resultado es incierto', async (t) => {
  t.mock.method(GoogleCalendarService, 'isConfigured', () => true);
  t.mock.method(GoogleCalendarAuthService, 'getAccessToken', async () => null);
  const originalFetch = globalThis.fetch;
  let providerCalls = 0;
  globalThis.fetch = async () => {
    providerCalls += 1;
    throw new Error('No se debe emitir un PATCH sin autorización.');
  };
  t.after(() => { globalThis.fetch = originalFetch; });

  const result = await GoogleCalendarService.requestAppointmentConference('synthetic-event', 'synthetic-request-id');

  assert.deepEqual(result, { requestSent: false });
  assert.equal(providerCalls, 0);
});

it('no guarda una intención pendiente si falta el token antes del PATCH', async (t) => {
  const updates: string[] = [];
  t.mock.method(pool, 'query', async (sql: string) => {
    if (sql.includes('SELECT 1 FROM reservas r WHERE r.id_reserva')) return { rows: [{ id_reserva: 45 }], rowCount: 1 } as any;
    if (sql.includes('SELECT r.google_calendar_event_id, r.meet_id')) {
      return { rows: [{ google_calendar_event_id: 'synthetic-event', meet_id: null, meet_url: null }], rowCount: 1 } as any;
    }
    if (/^\s*UPDATE\s+reservas/i.test(sql)) {
      updates.push(sql);
      return { rows: [{ id_reserva: 45 }], rowCount: 1 } as any;
    }
    throw new Error(`Consulta sintética inesperada: ${sql}`);
  });
  const client = { query: async () => ({ rows: [], rowCount: 1 }), release: () => undefined };
  t.mock.method(pool, 'connect', async () => client as any);
  t.mock.method(MeetService, 'isConfigured', () => true);
  t.mock.method(GoogleCalendarService, 'getAppointmentConference', async () => ({ status: 'NONE' as const, joinUrl: null }));
  t.mock.method(MeetService, 'getConferenceRequestToken', async () => null);
  const request = t.mock.method(GoogleCalendarService, 'requestAppointmentConference', async () => {
    throw new Error('No se debe enviar el PATCH sin token.');
  });
  const therapist = {
    id_usuario: 904,
    email: 'therapist@example.invalid',
    nombres: 'Terapeuta',
    apellidos: 'Sintético',
    rol: 'TERAPEUTA' as const,
    roles: ['TERAPEUTA'],
  };

  const result = await citasService.reconciliarMeet(45, therapist);

  assert.deepEqual(result, { meet_estado: 'NO_DISPONIBLE' });
  assert.equal(updates.length, 0);
  assert.equal(request.mock.callCount(), 0);
});

it('un PATCH ambiguo conserva la intención y no emite otro PATCH mientras Calendar no confirme FAILURE', async (t) => {
  let markerSaved = false;
  let patchCalls = 0;
  t.mock.method(pool, 'query', async (sql: string) => {
    if (sql.includes('SELECT 1 FROM reservas r WHERE r.id_reserva')) return { rows: [{ id_reserva: 45 }], rowCount: 1 } as any;
    if (sql.includes('SELECT r.google_calendar_event_id, r.meet_id')) {
      return { rows: [{ google_calendar_event_id: 'synthetic-event', meet_id: markerSaved ? 'synthetic-event' : null, meet_url: null }], rowCount: 1 } as any;
    }
    if (/^\s*UPDATE\s+reservas/i.test(sql)) {
      markerSaved = true;
      return { rows: [{ id_reserva: 45 }], rowCount: 1 } as any;
    }
    throw new Error(`Consulta sintética inesperada: ${sql}`);
  });
  const client = { query: async () => ({ rows: [], rowCount: 1 }), release: () => undefined };
  t.mock.method(pool, 'connect', async () => client as any);
  t.mock.method(MeetService, 'isConfigured', () => true);
  t.mock.method(MeetService, 'getConferenceRequestToken', async () => 'synthetic-access-token');
  t.mock.method(GoogleCalendarService, 'getAppointmentConference', async () => ({ status: 'NONE' as const, joinUrl: null }));
  const request = t.mock.method(GoogleCalendarService, 'requestAppointmentConference', async () => {
    patchCalls += 1;
    return null;
  });
  const therapist = {
    id_usuario: 904,
    email: 'therapist@example.invalid',
    nombres: 'Terapeuta',
    apellidos: 'Sintético',
    rol: 'TERAPEUTA' as const,
    roles: ['TERAPEUTA'],
  };

  const uncertain = await citasService.reconciliarMeet(45, therapist);
  const poll = await citasService.reconciliarMeet(45, therapist);

  assert.deepEqual(uncertain, { meet_estado: 'GENERANDO' });
  assert.deepEqual(poll, { meet_estado: 'NO_DISPONIBLE' });
  assert.equal(markerSaved, true);
  assert.equal(request.mock.callCount(), 1);
  assert.equal(patchCalls, 1);
});

it('genera un requestId nuevo para cada reintento después de FAILURE explícito', async (t) => {
  t.mock.method(MeetService, 'isConfigured', () => true);
  t.mock.method(MeetService, 'getConferenceRequestToken', async () => 'synthetic-access-token');
  const requestIds: string[] = [];
  t.mock.method(GoogleCalendarService, 'requestAppointmentConference', async (_eventId: string, requestId: string) => {
    requestIds.push(requestId);
    return { status: 'FAILURE' as const, joinUrl: null };
  });

  assert.deepEqual(await MeetService.requestConferenceOnExistingEvent('synthetic-event', 'synthetic-access-token'), { meet_estado: 'FALLIDO' });
  assert.deepEqual(await MeetService.requestConferenceOnExistingEvent('synthetic-event', 'synthetic-access-token'), { meet_estado: 'FALLIDO' });
  assert.equal(requestIds.length, 2);
  assert.ok(requestIds[0]);
  assert.ok(requestIds[1]);
  assert.notEqual(requestIds[0], requestIds[1]);
});

it('rechaza asignar un enlace manual a una cita que no esté virtual, confirmada y abierta', async (t) => {
  const calls: string[] = [];
  const query = t.mock.method(pool, 'query', async (sql: string) => {
    calls.push(sql);
    if (sql.includes('scope_ter')) return { rows: [{ id_reserva: 45 }], rowCount: 1 } as any;
    return { rows: [], rowCount: 0 } as any;
  });
  const update = t.mock.method(GoogleCalendarService, 'updateAppointmentEvent', async () => {
    throw new Error('No debe tocar Google Calendar cuando el enlace no puede asignarse.');
  });
  const therapist = {
    id_usuario: 904,
    email: 'therapist@example.invalid',
    nombres: 'Terapeuta',
    apellidos: 'Sintético',
    rol: 'TERAPEUTA' as const,
    roles: ['TERAPEUTA'],
  };

  await assert.rejects(
    citasService.actualizarReunion(45, 'https://meet.google.com/abc-defg-hij', therapist),
    (error: unknown) => (error as { status?: number }).status === 409,
  );
  assert.equal(calls.some((sql) => /^\s*UPDATE\s+reservas/i.test(sql)), false);
  assert.match(calls.at(-1) ?? '', /estado_reserva[\s\S]*modalidad[\s\S]*estado_sesion/i);
  assert.equal(update.mock.callCount(), 0);
  query.mock.restore();
});

it('permite borrar un enlace manual aunque la cita ya no esté activa', async (t) => {
  let updateSql = '';
  t.mock.method(pool, 'query', async (sql: string) => {
    if (/^\s*UPDATE\s+reservas/i.test(sql)) {
      updateSql = sql;
      return { rows: [{ google_calendar_event_id: null, tipo_cita: 'TERAPIA', fecha_hora_inicio: '2026-12-05T15:00:00Z' }], rowCount: 1 } as any;
    }
    if (sql.includes('COUNT(DISTINCT r.id_reserva)')) return { rows: [{ total: '1' }], rowCount: 1 } as any;
    if (sql.includes('FROM reservas r')) return { rows: [{
      id_reserva: 45, id_paciente: 12, id_terapeuta: 4, id_tratamiento: null,
      tipo_cita: 'TERAPIA', paciente_nombre: 'Paciente sintético', terapeuta_nombre: 'Terapeuta sintético',
      fecha_hora_inicio: '2026-12-05T15:00:00.000Z', fecha_hora_fin: '2026-12-05T15:40:00.000Z',
      modalidad: 'PRESENCIAL', estado_reserva: 'CANCELADA', id_sesion: 9, estado_sesion: 'FINALIZADA',
      meet_url: null, meet_origen: null,
    }], rowCount: 1 } as any;
    return { rows: [{ id_reserva: 45 }], rowCount: 1 } as any;
  });
  const admin = {
    id_usuario: 1,
    email: 'admin@example.invalid',
    nombres: 'Admin',
    apellidos: 'Sintético',
    rol: 'ADMIN' as const,
    roles: ['ADMIN'],
  };

  const result = await citasService.actualizarReunion(45, null, admin);

  assert.equal(result.meet_url, null);
  assert.match(updateSql, /\$1::text IS NULL/);
});

it('rechaza ADMIN y terapeuta ajeno sin pedir una conferencia', async (t) => {
  const query = t.mock.method(pool, 'query', async () => ({ rows: [], rowCount: 0 } as any));
  const connect = t.mock.method(pool, 'connect', async () => {
    throw new Error('No debe adquirir lock para una cita fuera del alcance.');
  });
  const request = t.mock.method(GoogleCalendarService, 'requestAppointmentConference', async () => {
    throw new Error('No se debe llamar al proveedor.');
  });
  const admin = {
    id_usuario: 1,
    email: 'admin@example.invalid',
    nombres: 'Admin',
    apellidos: 'Sintético',
    rol: 'ADMIN' as const,
    roles: ['ADMIN'],
  };
  const otherTherapist = { ...admin, id_usuario: 905, rol: 'TERAPEUTA' as const, roles: ['TERAPEUTA'] };

  await assert.rejects(citasService.reconciliarMeet(45, admin), /Solo el terapeuta asignado/);
  await assert.rejects(citasService.reconciliarMeet(45, otherTherapist), /Cita no encontrada/);
  assert.equal(connect.mock.callCount(), 0);
  assert.equal(request.mock.callCount(), 0);
  query.mock.restore();
});

it('trata HTTP 5xx en MeetService.createMeeting como resultado incierto sin exponer cuerpo ni token', async (t) => {
  const originalIsConfigured = MeetService.isConfigured;
  const originalGetAccessToken = GoogleCalendarAuthService.getAccessToken;
  const originalFetch = globalThis.fetch;

  MeetService.isConfigured = () => true;
  GoogleCalendarAuthService.getAccessToken = async () => 'synthetic-secret-token';
  globalThis.fetch = async () => new Response('{"error":"sensitive-upstream-body"}', {
    status: 503,
    headers: { 'Content-Type': 'application/json' },
  });

  t.after(() => {
    MeetService.isConfigured = originalIsConfigured;
    GoogleCalendarAuthService.getAccessToken = originalGetAccessToken;
    globalThis.fetch = originalFetch;
  });

  await assert.rejects(
    MeetService.createMeeting({
      topic: 'Cita 5xx',
      startTime: '2030-10-31T11:00:00Z',
      durationMinutes: 40,
    }),
    (err: unknown) => {
      assert.equal(isGoogleApiUncertainResultError(err), true);
      assert.doesNotMatch((err as Error).message, /sensitive-upstream-body|synthetic-secret-token/);
      return true;
    },
  );
});

it('devuelve null en MeetService.createMeeting ante rechazo explícito HTTP 4xx', async (t) => {
  const originalIsConfigured = MeetService.isConfigured;
  const originalGetAccessToken = GoogleCalendarAuthService.getAccessToken;
  const originalFetch = globalThis.fetch;

  MeetService.isConfigured = () => true;
  GoogleCalendarAuthService.getAccessToken = async () => 'synthetic-secret-token';
  globalThis.fetch = async () => new Response('{"error":"bad_request"}', {
    status: 400,
    headers: { 'Content-Type': 'application/json' },
  });

  t.after(() => {
    MeetService.isConfigured = originalIsConfigured;
    GoogleCalendarAuthService.getAccessToken = originalGetAccessToken;
    globalThis.fetch = originalFetch;
  });

  const result = await MeetService.createMeeting({
    topic: 'Cita 4xx',
    startTime: '2030-10-31T11:00:00Z',
    durationMinutes: 40,
  });

  assert.equal(result, null);
});

it('CitasService.crear omite GoogleCalendarService.createAppointmentEvent cuando Meet devuelve resultado incierto', async (t) => {
  const startIso = '2030-11-04T15:00:00.000Z';
  const endIso = '2030-11-04T15:40:00.000Z';
  const mockClient = {
    query: async (sql: string) => {
      if (sql.includes('FROM turnos_semanales')) return { rows: [{ '?column?': 1 }], rowCount: 1 };
      if (sql.includes('INSERT INTO reservas')) {
        return {
          rows: [{
            id_reserva: 99,
            id_paciente: 12,
            id_terapeuta: 4,
            id_tratamiento: null,
            fecha_hora_inicio: startIso,
            fecha_hora_fin: endIso,
            modalidad: 'VIRTUAL',
            tipo_cita: 'INTRODUCTORIA',
            estado_reserva: 'CONFIRMADA',
            meet_id: null,
            meet_url: null,
            google_calendar_event_id: null,
          }],
          rowCount: 1,
        };
      }
      return { rows: [], rowCount: 0 };
    },
    release: () => {},
  };

  t.mock.method(pool, 'connect', async () => mockClient as any);
  t.mock.method(pool, 'query', async (sql: string) => {
    if (sql.includes('FROM pacientes WHERE id_paciente = $1')) return { rows: [{ '?column?': 1 }], rowCount: 1 } as any;
    if (sql.includes('FROM pacientes p') && sql.includes('id_tutor')) return { rows: [{ id_paciente: 12 }], rowCount: 1 } as any;
    if (sql.includes('FROM terapeutas')) return { rows: [{ id_terapeuta: 4 }], rowCount: 1 } as any;
    if (sql.includes('FROM reservas r')) {
      return { rows: [{ paciente_nombre: 'Paciente Sintético', terapeuta_nombre: 'Terapeuta Sintético' }], rowCount: 1 } as any;
    }
    return { rows: [], rowCount: 0 } as any;
  });
  t.mock.method(MeetService, 'createMeeting', async () => {
    throw new GoogleApiUncertainResultError('5xx incierto');
  });
  const calendarFallback = t.mock.method(GoogleCalendarService, 'createAppointmentEvent', async () => {
    throw new Error('No debe llamar a createAppointmentEvent ante resultado incierto.');
  });

  const admin = {
    id_usuario: 1,
    email: 'admin@example.invalid',
    nombres: 'Admin',
    apellidos: 'Sintético',
    rol: 'ADMIN' as const,
    roles: ['ADMIN'],
  };

  const created = await citasService.crear({
    id_paciente: 12,
    id_terapeuta: 4,
    tipo_cita: 'INTRODUCTORIA',
    modalidad: 'VIRTUAL',
    fecha_hora_inicio: startIso,
    fecha_hora_fin: endIso,
  }, admin);

  assert.equal(created.id_reserva, 99);
  assert.equal(calendarFallback.mock.callCount(), 0);
});

it('trata HTTP 200 sin data.id como resultado incierto en MeetService.createMeeting', async (t) => {
  mockMeetCreation(t, [
    {},
    { hangoutLink: 'https://meet.google.com/syn-thet-ic1' },
  ]);

  await assert.rejects(
    MeetService.createMeeting({
      topic: 'Cita 200 vacío',
      startTime: '2030-10-31T11:00:00Z',
      durationMinutes: 40,
    }),
    (err: unknown) => isGoogleApiUncertainResultError(err),
  );

  await assert.rejects(
    MeetService.createMeeting({
      topic: 'Cita 200 con URL sin id',
      startTime: '2030-10-31T11:00:00Z',
      durationMinutes: 40,
    }),
    (err: unknown) => isGoogleApiUncertainResultError(err),
  );
});

