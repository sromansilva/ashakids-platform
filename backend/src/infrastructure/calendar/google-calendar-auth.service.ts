import { settings } from '../../core/config.js';
import { isGoogleApiTimeoutError, withGoogleApiTimeout } from '../google/google-request.js';

export class GoogleCalendarAuthService {
  private static cachedToken: { token: string; expiresAt: number } | null = null;

  static isConfigured(): boolean {
    return Boolean(
      settings.GOOGLE_CALENDAR_CLIENT_ID &&
      settings.GOOGLE_CALENDAR_CLIENT_SECRET &&
      settings.GOOGLE_CALENDAR_REFRESH_TOKEN,
    );
  }

  static async getAccessToken(): Promise<string | null> {
    if (!this.isConfigured()) return null;

    const now = Date.now();
    if (this.cachedToken && this.cachedToken.expiresAt > now + 60_000) {
      return this.cachedToken.token;
    }

    try {
      const bodyParams = new URLSearchParams({
        grant_type: 'refresh_token',
        client_id: settings.GOOGLE_CALENDAR_CLIENT_ID,
        client_secret: settings.GOOGLE_CALENDAR_CLIENT_SECRET,
        refresh_token: settings.GOOGLE_CALENDAR_REFRESH_TOKEN,
      });

      const result = await withGoogleApiTimeout(async (signal) => {
        const response = await fetch('https://oauth2.googleapis.com/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: bodyParams.toString(),
          signal,
        });
        if (!response.ok) return { ok: false as const, status: response.status };
        return {
          ok: true as const,
          data: (await response.json()) as { access_token?: string; expires_in?: number },
        };
      });

      if (!result.ok) {
        console.error('[GoogleCalendarAuthService] Error renovando OAuth token:', result.status);
        return null;
      }

      if (!result.data.access_token) return null;

      const token = result.data.access_token;
      this.cachedToken = {
        token,
        expiresAt: now + (result.data.expires_in ?? 3600) * 1000,
      };
      return token;
    } catch (error) {
      console.error(
        '[GoogleCalendarAuthService] Excepción renovando OAuth token:',
        isGoogleApiTimeoutError(error)
          ? 'La petición a Google excedió el tiempo límite.'
          : error instanceof Error ? error.message : String(error),
      );
      return null;
    }
  }
}
