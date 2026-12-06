export function safeGoogleMeetUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  try {
    // Compara la autoridad original para rechazar puertos explícitos (incluido :443),
    // credenciales y sufijos de dominio que URL puede normalizar.
    const authority = /^https:\/\/([^/?#]+)/i.exec(value)?.[1];
    if (!authority || authority.toLowerCase() !== 'meet.google.com') return null;

    const url = new URL(value);
    if (url.protocol !== 'https:' || url.hostname.toLowerCase() !== 'meet.google.com' || url.port || url.username || url.password) {
      return null;
    }
    if (!/^\/[a-z0-9]{3}-[a-z0-9]{4}-[a-z0-9]{3}\/?$/i.test(url.pathname)) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function isGoogleMeetUrl(value: unknown): value is string {
  return safeGoogleMeetUrl(value) !== null;
}
