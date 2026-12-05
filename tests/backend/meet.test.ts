import { describe, it, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { MeetService } from '../../backend/dist/infrastructure/meet/meet.service.js';
import { GmailService } from '../../backend/dist/infrastructure/mailer/gmail.service.js';

const CALENDAR_CREATE_URL = 'https://www.googleapis.com/calendar/v3/calendars/primary/events?conferenceDataVersion=1';

function mockMeetCreation(t: TestContext, responseBodies: object[]) {
  const originalIsConfigured = MeetService.isConfigured;
  const originalGetAccessToken = GmailService.getAccessToken;
  const originalFetch = globalThis.fetch;
  const requests: Array<{ url: string; method?: string; authorization: string | null }> = [];

  MeetService.isConfigured = () => true;
  GmailService.getAccessToken = async () => 'synthetic-access-token';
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
    GmailService.getAccessToken = originalGetAccessToken;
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
        GMAIL_ENABLED: 'true',
        GMAIL_CLIENT_ID: 'synthetic-client-id',
        GMAIL_CLIENT_SECRET: 'synthetic-client-secret',
        GMAIL_REFRESH_TOKEN: 'synthetic-refresh-token',
        GMAIL_SENDER_EMAIL: 'synthetic@example.invalid',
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

