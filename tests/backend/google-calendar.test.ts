import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { GoogleCalendarService, buildCalendarEventPayload } from '../../backend/dist/infrastructure/calendar/google-calendar.service.js';
import { GoogleCalendarAuthService } from '../../backend/dist/infrastructure/calendar/google-calendar-auth.service.js';
import { MeetService } from '../../backend/dist/infrastructure/meet/meet.service.js';
import { GmailService } from '../../backend/dist/infrastructure/mailer/gmail.service.js';
import { settings } from '../../backend/dist/core/config.js';

describe('Google Calendar appointment events', () => {
  it('creates a normal calendar event without requesting a video conference', () => {
    const event = buildCalendarEventPayload({
      topic: 'AshaKids · Sesión de terapia',
      startTime: '2026-10-31T11:00:00Z',
      durationMinutes: 40,
    });

    assert.equal(event.summary, 'AshaKids · Sesión de terapia');
    assert.equal(event.start.dateTime, '2026-10-31T11:00:00.000Z');
    assert.equal(event.end.dateTime, '2026-10-31T11:40:00.000Z');
    assert.equal('conferenceData' in event, false);
  });

  it('reports whether Calendar is configured without making an external request', () => {
    assert.equal(typeof GoogleCalendarService.isConfigured(), 'boolean');
  });

  it('reads conference state from an existing event without creating or patching it', async () => {
    const originalConfigured = GoogleCalendarService.isConfigured;
    const originalToken = GoogleCalendarAuthService.getAccessToken;
    const originalFetch = globalThis.fetch;
    let request: { url: string; method?: string; authorization: string | null } | null = null;
    GoogleCalendarService.isConfigured = () => true;
    GoogleCalendarAuthService.getAccessToken = async () => 'synthetic-calendar-access-token';
    globalThis.fetch = async (input, init) => {
      request = {
        url: String(input),
        method: init?.method,
        authorization: new Headers(init?.headers).get('Authorization'),
      };
      return new Response(JSON.stringify({
        id: 'synthetic-event-id',
        conferenceData: { createRequest: { status: { statusCode: 'pending' } } },
      }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    };

    try {
      assert.deepEqual(await GoogleCalendarService.getAppointmentConference('synthetic-event-id'), {
        status: 'PENDING', joinUrl: null,
      });
      assert.deepEqual(request, {
        url: 'https://www.googleapis.com/calendar/v3/calendars/primary/events/synthetic-event-id',
        method: 'GET', authorization: 'Bearer synthetic-calendar-access-token',
      });
    } finally {
      GoogleCalendarService.isConfigured = originalConfigured;
      GoogleCalendarAuthService.getAccessToken = originalToken;
      globalThis.fetch = originalFetch;
    }
  });

  it('requests Meet on the existing event with only the supplied conference request ID', async () => {
    const originalConfigured = GoogleCalendarService.isConfigured;
    const originalToken = GoogleCalendarAuthService.getAccessToken;
    const originalFetch = globalThis.fetch;
    let request: { url: string; method?: string; authorization: string | null; body: unknown } | null = null;
    GoogleCalendarService.isConfigured = () => true;
    GoogleCalendarAuthService.getAccessToken = async () => 'synthetic-calendar-access-token';
    globalThis.fetch = async (input, init) => {
      request = {
        url: String(input),
        method: init?.method,
        authorization: new Headers(init?.headers).get('Authorization'),
        body: JSON.parse(String(init?.body ?? '{}')),
      };
      return new Response(JSON.stringify({ conferenceData: { createRequest: { status: { statusCode: 'pending' } } } }), {
        status: 200, headers: { 'Content-Type': 'application/json' },
      });
    };

    try {
      assert.deepEqual(await GoogleCalendarService.requestAppointmentConference('synthetic-event-id', 'synthetic-new-request-id'), {
        status: 'PENDING', joinUrl: null,
      });
      assert.deepEqual(request, {
        url: 'https://www.googleapis.com/calendar/v3/calendars/primary/events/synthetic-event-id?conferenceDataVersion=1',
        method: 'PATCH',
        authorization: 'Bearer synthetic-calendar-access-token',
        body: { conferenceData: { createRequest: {
          requestId: 'synthetic-new-request-id', conferenceSolutionKey: { type: 'hangoutsMeet' },
        } } },
      });
    } finally {
      GoogleCalendarService.isConfigured = originalConfigured;
      GoogleCalendarAuthService.getAccessToken = originalToken;
      globalThis.fetch = originalFetch;
    }
  });

  it('configures Calendar and Meet with Calendar OAuth while Gmail is disabled', () => {
    const previous = {
      GOOGLE_CALENDAR_ENABLED: settings.GOOGLE_CALENDAR_ENABLED,
      GOOGLE_CALENDAR_CLIENT_ID: settings.GOOGLE_CALENDAR_CLIENT_ID,
      GOOGLE_CALENDAR_CLIENT_SECRET: settings.GOOGLE_CALENDAR_CLIENT_SECRET,
      GOOGLE_CALENDAR_REFRESH_TOKEN: settings.GOOGLE_CALENDAR_REFRESH_TOKEN,
      MEET_ENABLED: settings.MEET_ENABLED,
      GMAIL_ENABLED: settings.GMAIL_ENABLED,
      GMAIL_CLIENT_ID: settings.GMAIL_CLIENT_ID,
      GMAIL_CLIENT_SECRET: settings.GMAIL_CLIENT_SECRET,
      GMAIL_REFRESH_TOKEN: settings.GMAIL_REFRESH_TOKEN,
      GMAIL_SENDER_EMAIL: settings.GMAIL_SENDER_EMAIL,
    };

    try {
      Object.assign(settings, {
        GOOGLE_CALENDAR_ENABLED: true,
        GOOGLE_CALENDAR_CLIENT_ID: 'calendar-client-id',
        GOOGLE_CALENDAR_CLIENT_SECRET: 'calendar-client-secret',
        GOOGLE_CALENDAR_REFRESH_TOKEN: 'calendar-refresh-token',
        MEET_ENABLED: true,
        GMAIL_ENABLED: false,
        GMAIL_CLIENT_ID: '',
        GMAIL_CLIENT_SECRET: '',
        GMAIL_REFRESH_TOKEN: '',
        GMAIL_SENDER_EMAIL: '',
      });

      assert.equal(GmailService.isConfigured(), false);
      assert.equal(GoogleCalendarService.isConfigured(), true);
      assert.equal(MeetService.isConfigured(), true);
    } finally {
      Object.assign(settings, previous);
    }
  });

  it('refreshes the Calendar token using only Calendar OAuth credentials', async () => {
    const previousSettings = {
      GOOGLE_CALENDAR_CLIENT_ID: settings.GOOGLE_CALENDAR_CLIENT_ID,
      GOOGLE_CALENDAR_CLIENT_SECRET: settings.GOOGLE_CALENDAR_CLIENT_SECRET,
      GOOGLE_CALENDAR_REFRESH_TOKEN: settings.GOOGLE_CALENDAR_REFRESH_TOKEN,
      GMAIL_CLIENT_ID: settings.GMAIL_CLIENT_ID,
      GMAIL_CLIENT_SECRET: settings.GMAIL_CLIENT_SECRET,
      GMAIL_REFRESH_TOKEN: settings.GMAIL_REFRESH_TOKEN,
    };
    const originalFetch = globalThis.fetch;
    let requestBody = '';
    settings.GOOGLE_CALENDAR_CLIENT_ID = 'calendar-client-id';
    settings.GOOGLE_CALENDAR_CLIENT_SECRET = 'calendar-client-secret';
    settings.GOOGLE_CALENDAR_REFRESH_TOKEN = 'calendar-refresh-token';
    settings.GMAIL_CLIENT_ID = 'gmail-client-id';
    settings.GMAIL_CLIENT_SECRET = 'gmail-client-secret';
    settings.GMAIL_REFRESH_TOKEN = 'gmail-refresh-token';
    globalThis.fetch = async (input, init) => {
      assert.equal(String(input), 'https://oauth2.googleapis.com/token');
      requestBody = String(init?.body ?? '');
      return new Response(JSON.stringify({ access_token: 'synthetic-calendar-access-token', expires_in: 3600 }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    };

    try {
      assert.equal(await GoogleCalendarAuthService.getAccessToken(), 'synthetic-calendar-access-token');
      const params = new URLSearchParams(requestBody);
      assert.equal(params.get('client_id'), 'calendar-client-id');
      assert.equal(params.get('client_secret'), 'calendar-client-secret');
      assert.equal(params.get('refresh_token'), 'calendar-refresh-token');
    } finally {
      globalThis.fetch = originalFetch;
      Object.assign(settings, previousSettings);
    }
  });

  it('adds an existing Meet URL as an external link without requesting Meet conferencing', () => {
    const event = buildCalendarEventPayload({
      topic: 'AshaKids · Sesión virtual',
      startTime: '2026-10-31T11:00:00Z',
      durationMinutes: 40,
      meetUrl: 'https://meet.google.com/abc-defg-hij',
    });

    assert.match(event.description, /https:\/\/meet\.google\.com\/abc-defg-hij/);
    assert.equal('conferenceData' in event, false);
  });

  it('does not copy unrelated URLs into the Calendar description', () => {
    const event = buildCalendarEventPayload({
      topic: 'AshaKids · Sesión virtual',
      startTime: '2026-10-31T11:00:00Z',
      meetUrl: 'https://example.invalid/session/123',
    });

    assert.doesNotMatch(event.description, /example\.invalid/);
  });
});
