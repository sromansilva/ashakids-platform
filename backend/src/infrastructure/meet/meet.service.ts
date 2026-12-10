import { randomUUID } from 'node:crypto';
import { settings } from '../../core/config.js';
import { isGoogleMeetUrl } from '../../core/security/google-meet-url.js';
import { GoogleCalendarAuthService } from '../calendar/google-calendar-auth.service.js';
import { GoogleCalendarService } from '../calendar/google-calendar.service.js';
import {
  GoogleApiUncertainResultError,
  isGoogleApiUncertainResultError,
  withGoogleApiTimeout,
} from '../google/google-request.js';

export type MeetMeetingResult =
  | { id: string; status: 'READY'; join_url: string; start_url: string }
  | { id: string; status: 'PENDING' | 'ACCEPTED_WITHOUT_URL' };

export type MeetProvisionState = 'GENERANDO' | 'LISTO' | 'FALLIDO' | 'NO_DISPONIBLE';
export type MeetReconciliationResult = { meet_estado: MeetProvisionState; meet_url?: string };
export type MeetConferenceRequestResult = MeetReconciliationResult & { requestNotSent?: true };
export type MeetInspectionResult = MeetReconciliationResult & { puedeContinuar: boolean; debeSolicitar: boolean };

export class MeetService {
  /**
   * Determina si la integración con Google Meet / Calendar está disponible.
   * Utiliza el OAuth de Calendar; Gmail conserva credenciales y token independientes.
   */
  static isConfigured(): boolean {
    return (
      Boolean(settings.MEET_ENABLED) &&
      Boolean(settings.GOOGLE_CALENDAR_ENABLED) &&
      GoogleCalendarAuthService.isConfigured()
    );
  }

  /** Obtains authorization before persisting a Meet request intent. */
  static async getConferenceRequestToken(): Promise<string | null> {
    if (!this.isConfigured()) return null;
    try {
      return await GoogleCalendarAuthService.getAccessToken();
    } catch {
      return null;
    }
  }

  /**
   * Crea una reunión en Google Meet usando la API de Google Calendar con conferenceDataVersion=1.
   * Devuelve el enlace permanente de Google Meet (ej. https://meet.google.com/xxx-yyyy-zzz).
   * El evento se crea sin `attendees`: la familia no es invitada y no recibe el enlace por
   * Google Calendar; solo lo ve en AshaKids cuando el terapeuta inicia la sesión.
   */
  static async createMeeting(params: {
    topic: string;
    startTime: string;
    durationMinutes?: number;
  }): Promise<MeetMeetingResult | null> {
    if (!this.isConfigured()) return null;

    try {
      const token = await GoogleCalendarAuthService.getAccessToken();
      if (!token) return null;

      const duration = params.durationMinutes || 40;
      const startDate = new Date(params.startTime);
      const startIso = !isNaN(startDate.getTime()) ? startDate.toISOString() : new Date().toISOString();
      const endIso = new Date(new Date(startIso).getTime() + duration * 60000).toISOString();
      const requestId = randomUUID();

      return await withGoogleApiTimeout(async (signal) => {
        let res: Response;
        try {
          res = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events?conferenceDataVersion=1', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              summary: params.topic || 'AshaKids · Sesión Terapéutica',
              description: 'Sesión terapéutica en la plataforma Ashakids • https://ashakids.life',
              start: { dateTime: startIso },
              end: { dateTime: endIso },
              conferenceData: {
                createRequest: {
                  requestId,
                  conferenceSolutionKey: {
                    type: 'hangoutsMeet',
                  },
                },
              },
            }),
            signal,
          });
        } catch (fetchErr) {
          const name = (fetchErr as { name?: unknown } | null)?.name;
          if (name === 'AbortError' || name === 'TimeoutError') {
            throw fetchErr;
          }
          throw new GoogleApiUncertainResultError('Error de red tras intentar crear la reunión en Google.');
        }

        if (!res.ok) {
          if (res.status >= 400 && res.status < 500) {
            console.warn('[MeetService] Google Calendar API rechazó la solicitud:', res.status);
            return null;
          }
          console.warn('[MeetService] Google Calendar API devolvió estado incierto:', res.status);
          throw new GoogleApiUncertainResultError('Google Calendar respondió con error de servidor.');
        }

        let data: {
          id?: string;
          hangoutLink?: string;
          conferenceData?: {
            createRequest?: { status?: { statusCode?: string } };
            entryPoints?: Array<{ entryPointType?: string; uri?: string }>;
          };
        } | null;
        try {
          data = (await res.json()) as typeof data;
        } catch {
          throw new GoogleApiUncertainResultError('Respuesta exitosa de Google imposible de interpretar.');
        }

        if (!data || typeof data !== 'object' || !data.id) {
          throw new GoogleApiUncertainResultError('Respuesta exitosa de Google imposible de interpretar.');
        }

        const meetUrl =
          data.hangoutLink ||
          data.conferenceData?.entryPoints?.find((e) => e.entryPointType === 'video')?.uri;

        if (!meetUrl || !isGoogleMeetUrl(meetUrl)) {
          return {
            id: data.id,
            status: data.conferenceData?.createRequest?.status?.statusCode === 'pending'
              ? 'PENDING' as const
              : 'ACCEPTED_WITHOUT_URL' as const,
          };
        }

        return {
          id: data.id,
          status: 'READY',
          join_url: meetUrl,
          start_url: meetUrl,
        };
      });
    } catch (err) {
      if (isGoogleApiUncertainResultError(err)) {
        console.warn('[MeetService] El resultado de creación en Google es incierto; no se reintentará.');
        throw err;
      }
      console.warn('[MeetService] No se pudo obtener autorización para crear la reunión en Google Meet.');
      return null;
    }
  }

  /** Requests a conference on the same event; callers persist intent before invoking this method. */
  static async requestConferenceOnExistingEvent(eventId: string, accessToken?: string): Promise<MeetConferenceRequestResult> {
    if (!this.isConfigured() || !eventId.trim()) return { meet_estado: 'NO_DISPONIBLE', requestNotSent: true };
    const token = accessToken ?? await this.getConferenceRequestToken();
    if (!token) return { meet_estado: 'NO_DISPONIBLE', requestNotSent: true };
    const requested = await GoogleCalendarService.requestAppointmentConference(eventId, randomUUID(), token);
    if (!requested) return { meet_estado: 'GENERANDO' };
    if ('requestSent' in requested) return { meet_estado: 'NO_DISPONIBLE', requestNotSent: true };
    // A failed/timeout PATCH may have been accepted. The persisted intent prevents duplicate retries.
    if (requested.joinUrl && isGoogleMeetUrl(requested.joinUrl)) {
      return { meet_estado: 'LISTO', meet_url: requested.joinUrl };
    }
    if (requested.status === 'FAILURE') {
      return { meet_estado: 'FALLIDO' };
    }
    if (requested.status === 'SUCCESS') return { meet_estado: 'NO_DISPONIBLE' };
    // Google creates conference data asynchronously; an accepted patch without a status is pending.
    return { meet_estado: 'GENERANDO' };
  }

  /** Read-only inspection for the therapist detail GET; it never requests or retries a conference. */
  static async inspectExistingEvent(eventId: string, requestAlreadyMade = false): Promise<MeetInspectionResult> {
    if (!this.isConfigured() || !eventId.trim()) return { meet_estado: 'NO_DISPONIBLE', puedeContinuar: false, debeSolicitar: false };
    const current = await GoogleCalendarService.getAppointmentConference(eventId);
    if (!current) return { meet_estado: 'NO_DISPONIBLE', puedeContinuar: false, debeSolicitar: false };
    if (current.joinUrl && isGoogleMeetUrl(current.joinUrl)) return { meet_estado: 'LISTO', meet_url: current.joinUrl, puedeContinuar: true, debeSolicitar: false };
    if (current.status === 'PENDING') return { meet_estado: 'GENERANDO', puedeContinuar: true, debeSolicitar: false };
    if (current.status === 'FAILURE') return { meet_estado: 'FALLIDO', puedeContinuar: true, debeSolicitar: true };
    if (current.status === 'NONE' && requestAlreadyMade) {
      // The request may have timed out before Google accepted it. Do not spin forever or
      // retry ambiguously; only an explicit provider FAILURE unlocks another request.
      return { meet_estado: 'NO_DISPONIBLE', puedeContinuar: false, debeSolicitar: false };
    }
    if (current.status === 'NONE') return { meet_estado: 'NO_DISPONIBLE', puedeContinuar: true, debeSolicitar: true };
    // SUCCESS without a validated room URL and provider read errors are not retryable failures.
    return { meet_estado: 'NO_DISPONIBLE', puedeContinuar: false, debeSolicitar: false };
  }
}

