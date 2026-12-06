import { describe, it, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { GmailService } from '../../backend/dist/infrastructure/mailer/gmail.service.js';
import { GoogleCalendarService } from '../../backend/dist/infrastructure/calendar/google-calendar.service.js';
import { settings } from '../../backend/dist/core/config.js';
import { GoogleApiTimeoutError } from '../../backend/dist/infrastructure/google/google-request.js';
import { AppointmentReminderScheduler } from '../../backend/dist/modules/notificaciones/recordatorios.scheduler.js';
import type { PoolClient } from 'pg';

const GMAIL_SEND_URL = 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send';

function mockGmailDelivery(t: TestContext) {
  const originalIsConfigured = GmailService.isConfigured;
  const originalGetAccessToken = GmailService.getAccessToken;
  const originalFetch = globalThis.fetch;
  const requests: Array<{ url: string; method?: string; authorization: string | null }> = [];

  GmailService.isConfigured = () => true;
  GmailService.getAccessToken = async () => 'synthetic-access-token';
  globalThis.fetch = async (input, init) => {
    const headers = new Headers(init?.headers);
    requests.push({ url: String(input), method: init?.method, authorization: headers.get('Authorization') });
    return new Response(JSON.stringify({ id: 'synthetic-gmail-message-id' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  t.after(() => {
    GmailService.isConfigured = originalIsConfigured;
    GmailService.getAccessToken = originalGetAccessToken;
    globalThis.fetch = originalFetch;
  });

  return requests;
}

function assertSyntheticGmailRequest(requests: ReturnType<typeof mockGmailDelivery>) {
  assert.deepEqual(requests, [{
    url: GMAIL_SEND_URL,
    method: 'POST',
    authorization: 'Bearer synthetic-access-token',
  }]);
}

describe('Gmail & Mailer Microservice Tests (TypeScript)', () => {
  it('1. Detects configuration mode gracefully without throwing exceptions', () => {
    const configured = GmailService.isConfigured();
    assert.equal(typeof configured, 'boolean');
  });

  it('keeps Gmail configured when Calendar OAuth credentials are absent', () => {
    const previous = {
      GMAIL_ENABLED: settings.GMAIL_ENABLED,
      GMAIL_CLIENT_ID: settings.GMAIL_CLIENT_ID,
      GMAIL_CLIENT_SECRET: settings.GMAIL_CLIENT_SECRET,
      GMAIL_REFRESH_TOKEN: settings.GMAIL_REFRESH_TOKEN,
      GMAIL_SENDER_EMAIL: settings.GMAIL_SENDER_EMAIL,
      GOOGLE_CALENDAR_ENABLED: settings.GOOGLE_CALENDAR_ENABLED,
      GOOGLE_CALENDAR_CLIENT_ID: settings.GOOGLE_CALENDAR_CLIENT_ID,
      GOOGLE_CALENDAR_CLIENT_SECRET: settings.GOOGLE_CALENDAR_CLIENT_SECRET,
      GOOGLE_CALENDAR_REFRESH_TOKEN: settings.GOOGLE_CALENDAR_REFRESH_TOKEN,
    };

    try {
      Object.assign(settings, {
        GMAIL_ENABLED: true,
        GMAIL_CLIENT_ID: 'gmail-client-id',
        GMAIL_CLIENT_SECRET: 'gmail-client-secret',
        GMAIL_REFRESH_TOKEN: 'gmail-refresh-token',
        GMAIL_SENDER_EMAIL: 'sender@example.invalid',
        GOOGLE_CALENDAR_ENABLED: true,
        GOOGLE_CALENDAR_CLIENT_ID: '',
        GOOGLE_CALENDAR_CLIENT_SECRET: '',
        GOOGLE_CALENDAR_REFRESH_TOKEN: '',
      });

      assert.equal(GmailService.isConfigured(), true);
      assert.equal(GoogleCalendarService.isConfigured(), false);
    } finally {
      Object.assign(settings, previous);
    }
  });

  it('2. Sends mail using a synthetic Gmail response', async (t) => {
    const requests = mockGmailDelivery(t);
    const result = await GmailService.sendMail({
      to: 'familia.prueba@ashakids.life',
      subject: 'Prueba de servicio de correo',
      text: 'Este es un correo de prueba del microservicio Gmail.',
    });

    assert.deepEqual(result, { success: true, status: 'ENVIADO', messageId: 'synthetic-gmail-message-id' });
    assertSyntheticGmailRequest(requests);
  });

  it('3. Generates welcome email with synthetic credentials without contacting Gmail', async (t) => {
    const requests = mockGmailDelivery(t);
    const result = await GmailService.sendWelcomeEmail({
      to: 'tutor.demo@ashakids.life',
      name: 'Familia de prueba',
      role: 'Tutor / Familia',
      code: 'TEST_ONLY_CODE',
      initialPassword: 'TEST_ONLY_PLACEHOLDER',
    });

    assert.equal(result.status, 'ENVIADO');
    assertSyntheticGmailRequest(requests);
  });

  it('4. Generates password reset email using a synthetic Gmail response', async (t) => {
    const requests = mockGmailDelivery(t);
    const result = await GmailService.sendPasswordResetEmail({
      to: 'terapeuta.demo@ashakids.life',
      resetUrl: 'https://ashakids.life/login?reset=token123',
    });

    assert.equal(result.status, 'ENVIADO');
    assertSyntheticGmailRequest(requests);
  });

  it('5. Generates appointment confirmation using a synthetic Gmail response', async (t) => {
    const requests = mockGmailDelivery(t);
    const result = await GmailService.sendAppointmentConfirmation({
      to: 'familia.demo@ashakids.life',
      patientOrTherapistName: 'Paciente de prueba',
      topic: 'Terapia de Lenguaje y Habla',
      date: '2030-11-01',
      time: '10:00 AM',
      meetUrl: 'https://meet.google.com/abc-defg-hij',
    });

    assert.equal(result.status, 'ENVIADO');
    assertSyntheticGmailRequest(requests);
  });

  it('does not retry an outbox reminder when Gmail delivery is uncertain', async (t) => {
    const originalIsConfigured = GmailService.isConfigured;
    const originalGetAccessToken = GmailService.getAccessToken;
    const originalFetch = globalThis.fetch;
    t.after(() => {
      GmailService.isConfigured = originalIsConfigured;
      GmailService.getAccessToken = originalGetAccessToken;
      globalThis.fetch = originalFetch;
    });

    GmailService.isConfigured = () => true;
    GmailService.getAccessToken = async () => 'synthetic-token';
    let fetchCalls = 0;
    globalThis.fetch = async () => {
      fetchCalls += 1;
      throw new GoogleApiTimeoutError();
    };

    const item = {
      id_usuario: 12,
      id_reserva: 34,
      fecha_hora_inicio: new Date(Date.now() + 5 * 60_000),
      clave_evento: 'recordatorio:5:34:synthetic',
      intentos: 1,
    };
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const fakeClient = {
      query: async (sql: string, params?: unknown[]) => {
        calls.push({ sql, params });
        if (sql.includes('SELECT id_usuario, id_reserva, fecha_hora_inicio, clave_evento, intentos')) {
          return { rows: [item], rowCount: 1 };
        }
        if (sql.includes('SELECT u.email, CONCAT(u.nombres')) {
          return { rows: [{ email: 'familia@example.test', parent_name: 'Tutora', patient_name: 'Paciente' }], rowCount: 1 };
        }
        return { rows: [], rowCount: 1 };
      },
    } as unknown as PoolClient;

    const scheduler = new AppointmentReminderScheduler();
    await (scheduler as unknown as { deliverEmailOutbox(client: PoolClient): Promise<void> })
      .deliverEmailOutbox(fakeClient);

    const terminalUpdate = calls.find(({ sql }) => sql.includes("SET estado = 'FALLO', intentos = 5"));
    assert.ok(terminalUpdate);
    assert.deepEqual(terminalUpdate.params?.slice(0, 2), [item.id_usuario, item.clave_evento]);
    assert.match(String(terminalUpdate.params?.[2]), /verifica la entrega antes de reenviar/i);
    assert.equal(calls.some(({ sql }) => sql.includes('SET estado = $3')), false);
    assert.equal(fetchCalls, 1);
  });
});

