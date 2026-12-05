import { settings } from '../../core/config.js';
import { GoogleCalendarAuthService } from './google-calendar-auth.service.js';
import { isGoogleMeetUrl as isMeetingUrl } from '../../core/security/google-meet-url.js';
import { isGoogleApiTimeoutError, withGoogleApiTimeout } from '../google/google-request.js';

export interface CalendarEventResult {
  id: string;
  htmlLink?: string;
}

export type CalendarConferenceStatus = 'NONE' | 'PENDING' | 'SUCCESS' | 'FAILURE';

export interface CalendarConferenceState {
  status: CalendarConferenceStatus;
  joinUrl: string | null;
}

/**
 * El evento vive solo en el calendario de la cuenta organizadora de AshaKids y se crea SIN
 * `attendees`: la familia no es invitada ni recibe correos de Google con el enlace de Meet.
 * Esto es intencional: la familia obtiene el enlace únicamente desde AshaKids cuando el
 * terapeuta inicia la sesión (ver buildMeetFields en citas.service.ts). No agregar invitados.
 */
export function buildCalendarEventPayload(params: {
  topic: string;
  startTime: string;
  durationMinutes?: number;
  meetUrl?: string | null;
}) {
  const start = new Date(params.startTime);
  if (Number.isNaN(start.getTime())) throw new Error('La fecha de la cita no es válida para Google Calendar.');
  const end = new Date(start.getTime() + (params.durationMinutes || 40) * 60_000);
  const meetLink = isMeetingUrl(params.meetUrl) ? `\nEnlace de videoconsulta (Google Meet): ${params.meetUrl}` : '';
  return {
    summary: params.topic || 'AshaKids · Sesión terapéutica',
    description: `Cita programada desde AshaKids.${meetLink}`,
    start: { dateTime: start.toISOString() },
    end: { dateTime: end.toISOString() },
  };
}

/** Creates a calendar appointment only. It never requests a video conference. */
export class GoogleCalendarService {
  static isConfigured(): boolean {
    return Boolean(settings.GOOGLE_CALENDAR_ENABLED) && GoogleCalendarAuthService.isConfigured();
  }

  static async createAppointmentEvent(params: {
    topic: string;
    startTime: string;
    durationMinutes?: number;
    meetUrl?: string | null;
  }): Promise<CalendarEventResult | null> {
    if (!this.isConfigured()) return null;

    const token = await GoogleCalendarAuthService.getAccessToken();
    if (!token) return null;

    try {
      return await withGoogleApiTimeout(async (signal) => {
        const response = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(buildCalendarEventPayload(params)),
          signal,
        });

        if (!response.ok) {
          const detail = await response.text();
          console.warn('[GoogleCalendarService] No se pudo crear el evento:', response.status, detail);
          return null;
        }

        const data = await response.json() as { id?: string; htmlLink?: string };
        return data.id ? { id: data.id, htmlLink: data.htmlLink } : null;
      });
    } catch (error) {
      console.warn(
        '[GoogleCalendarService] Error creando el evento:',
        isGoogleApiTimeoutError(error) ? 'La petición a Google excedió el tiempo límite.' : error,
      );
      return null;
    }
  }

  static async updateAppointmentEvent(eventId: string, params: {
    topic: string;
    startTime: string;
    durationMinutes?: number;
    meetUrl?: string | null;
  }): Promise<boolean> {
    if (!this.isConfigured()) return false;
    const token = await GoogleCalendarAuthService.getAccessToken();
    if (!token) return false;
    try {
      return await withGoogleApiTimeout(async (signal) => {
        const response = await fetch(
          'https://www.googleapis.com/calendar/v3/calendars/primary/events/' + encodeURIComponent(eventId) + '?conferenceDataVersion=1',
          {
            method: 'PATCH',
            headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
            body: JSON.stringify(buildCalendarEventPayload(params)),
            signal,
          },
        );
        if (!response.ok) {
          console.warn('[GoogleCalendarService] No se pudo actualizar el evento:', response.status, await response.text());
          return false;
        }
        return true;
      });
    } catch (error) {
      console.warn(
        '[GoogleCalendarService] Error actualizando el evento:',
        isGoogleApiTimeoutError(error) ? 'La petición a Google excedió el tiempo límite.' : error,
      );
      return false;
    }
  }

  /** Reads conference state from an existing Calendar event without creating or changing it. */
  static async getAppointmentConference(eventId: string): Promise<CalendarConferenceState | null> {
    if (!this.isConfigured() || !eventId.trim()) return null;
    try {
      const token = await GoogleCalendarAuthService.getAccessToken();
      if (!token) return null;
      return await withGoogleApiTimeout(async (signal) => {
        const response = await fetch(
          'https://www.googleapis.com/calendar/v3/calendars/primary/events/' + encodeURIComponent(eventId),
          { method: 'GET', headers: { Authorization: 'Bearer ' + token }, signal },
        );
        if (!response.ok) {
          console.warn('[GoogleCalendarService] No se pudo consultar la conferencia de Calendar:', response.status);
          return null;
        }
        const data = await response.json() as {
          hangoutLink?: string;
          conferenceData?: {
            createRequest?: { status?: { statusCode?: string } };
            entryPoints?: Array<{ entryPointType?: string; uri?: string }>;
          };
        };
        const statusCode = String(data.conferenceData?.createRequest?.status?.statusCode ?? '').toLowerCase();
        const status: CalendarConferenceStatus = statusCode === 'pending' ? 'PENDING'
          : statusCode === 'success' ? 'SUCCESS'
            : statusCode === 'failure' ? 'FAILURE' : 'NONE';
        const candidate = data.hangoutLink || data.conferenceData?.entryPoints?.find((point) => point.entryPointType === 'video')?.uri;
        return { status, joinUrl: isMeetingUrl(candidate) ? candidate : null };
      });
    } catch (error) {
      console.warn(
        '[GoogleCalendarService] Error consultando la conferencia de Calendar:',
        isGoogleApiTimeoutError(error) ? 'La petición a Google excedió el tiempo límite.' : 'Error de conexión.',
      );
      return null;
    }
  }

  /** Requests a conference on an existing event. Callers must provide a fresh requestId per attempt. */
  static async requestAppointmentConference(
    eventId: string,
    requestId: string,
    accessToken?: string,
  ): Promise<CalendarConferenceState | { requestSent: false } | null> {
    if (!this.isConfigured() || !eventId.trim() || !requestId.trim()) return { requestSent: false };
    let token = accessToken ?? null;
    if (!token) {
      try {
        token = await GoogleCalendarAuthService.getAccessToken();
      } catch {
        return { requestSent: false };
      }
    }
    if (!token) return { requestSent: false };
    try {
      return await withGoogleApiTimeout(async (signal) => {
        const response = await fetch(
          'https://www.googleapis.com/calendar/v3/calendars/primary/events/' + encodeURIComponent(eventId) + '?conferenceDataVersion=1',
          {
            method: 'PATCH',
            headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
            body: JSON.stringify({
              conferenceData: {
                createRequest: {
                  requestId,
                  conferenceSolutionKey: { type: 'hangoutsMeet' },
                },
              },
            }),
            signal,
          },
        );
        if (!response.ok) {
          console.warn('[GoogleCalendarService] No se pudo solicitar Meet en el evento existente:', response.status);
          if (response.status === 401 || response.status === 403) return { requestSent: false };
          return null;
        }
        const data = await response.json() as {
          hangoutLink?: string;
          conferenceData?: {
            createRequest?: { status?: { statusCode?: string } };
            entryPoints?: Array<{ entryPointType?: string; uri?: string }>;
          };
        };
        const statusCode = String(data.conferenceData?.createRequest?.status?.statusCode ?? '').toLowerCase();
        const status: CalendarConferenceStatus = statusCode === 'pending' ? 'PENDING'
          : statusCode === 'success' ? 'SUCCESS'
            : statusCode === 'failure' ? 'FAILURE' : 'NONE';
        const candidate = data.hangoutLink || data.conferenceData?.entryPoints?.find((point) => point.entryPointType === 'video')?.uri;
        return { status, joinUrl: isMeetingUrl(candidate) ? candidate : null };
      });
    } catch (error) {
      console.warn(
        '[GoogleCalendarService] Error solicitando Meet en el evento existente:',
        isGoogleApiTimeoutError(error) ? 'La petición a Google excedió el tiempo límite.' : 'Error de conexión.',
      );
      return null;
    }
  }

  static async cancelAppointmentEvent(eventId: string): Promise<boolean> {
    if (!this.isConfigured()) return false;
    const token = await GoogleCalendarAuthService.getAccessToken();
    if (!token) return false;
    try {
      return await withGoogleApiTimeout(async (signal) => {
        const response = await fetch(
          'https://www.googleapis.com/calendar/v3/calendars/primary/events/' + encodeURIComponent(eventId),
          { method: 'DELETE', headers: { Authorization: 'Bearer ' + token }, signal },
        );
        return response.ok || response.status === 404 || response.status === 410;
      });
    } catch (error) {
      console.warn(
        '[GoogleCalendarService] Error cancelando el evento:',
        isGoogleApiTimeoutError(error) ? 'La petición a Google excedió el tiempo límite.' : error,
      );
      return false;
    }
  }
}

export { isMeetingUrl };
