import { settings } from '../../core/config.js';

/** Error acotado que no incluye URL, cuerpo ni datos de credenciales. */
export class GoogleApiTimeoutError extends Error {
  constructor() {
    super('Google no respondió dentro del tiempo permitido.');
    this.name = 'GoogleApiTimeoutError';
  }
}

/** Error acotado que indica que la petición a Google pudo haber sido procesada; no incluye URL, cuerpo ni credenciales. */
export class GoogleApiUncertainResultError extends Error {
  constructor(message = 'El resultado de la petición a Google es incierto.') {
    super(message);
    this.name = 'GoogleApiUncertainResultError';
  }
}

/**
 * Ejecuta una petición Google y consume su respuesta dentro del mismo límite.
 * El temporizador se limpia al resolver o fallar; no se reintentan peticiones
 * para no duplicar envíos de correo, eventos de Calendar o reuniones.
 */
export async function withGoogleApiTimeout<T>(
  request: (signal: AbortSignal) => Promise<T>,
): Promise<T> {
  const controller = new AbortController();
  let timedOut = false;
  const timeout = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, settings.GOOGLE_API_TIMEOUT_MS);

  try {
    return await request(controller.signal);
  } catch (error) {
    const name = (error as { name?: unknown } | null)?.name;
    if (timedOut || name === 'TimeoutError') {
      throw new GoogleApiTimeoutError();
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

export function isGoogleApiTimeoutError(error: unknown): error is GoogleApiTimeoutError {
  return error instanceof GoogleApiTimeoutError;
}

export function isGoogleApiUncertainResultError(error: unknown): error is GoogleApiUncertainResultError | GoogleApiTimeoutError {
  return error instanceof GoogleApiUncertainResultError || error instanceof GoogleApiTimeoutError;
}
