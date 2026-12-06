import { settings } from '../../../core/config.js';

export type SpeechTranscriptionEngine = 'wav2vec2-transcription';

export interface SpeechTranscription {
  texto: string;
  motor: SpeechTranscriptionEngine;
}

const MAX_AUDIO_BYTES = 512_000;

const VALIDATION_ERROR_MESSAGES: Record<413 | 415 | 422, string> = {
  413: 'La muestra de audio es demasiado grande. Intenta una grabación más corta.',
  415: 'El formato de audio no es compatible. Vuelve a grabar la muestra desde la aplicación.',
  422: 'No se pudo entender el audio o su duración no es válida. Graba como máximo 10 segundos en un lugar tranquilo.',
};

export class TranscriptionValidationError extends Error {
  readonly status: 413 | 415 | 422;

  constructor(status: 413 | 415 | 422, message = VALIDATION_ERROR_MESSAGES[status]) {
    super(message);
    this.name = 'TranscriptionValidationError';
    this.status = status;
  }
}

export class TranscriptionUnavailableError extends Error {
  readonly status = 503;

  constructor(message = 'El servicio de transcripción no está disponible.') {
    super(message);
    this.name = 'TranscriptionUnavailableError';
  }
}

export class SpeechTranscriptionService {
  async transcribirAudio(audio: Buffer | string, mimeType = 'audio/wav'): Promise<SpeechTranscription> {
    const ownsBuffer = !Buffer.isBuffer(audio);
    let audioBuffer: Buffer;
    if (Buffer.isBuffer(audio)) {
      audioBuffer = audio;
    } else {
      const rawBase64 = audio.replace(/^data:audio\/[^;]+;base64,/, '');
      if (!rawBase64 || !/^[A-Za-z0-9+/]*={0,2}$/.test(rawBase64)) {
        throw new Error('El audio no tiene un formato base64 válido.');
      }
      audioBuffer = Buffer.from(rawBase64, 'base64');
    }
    if (!audioBuffer.length) throw new Error('El audio está vacío.');
    try {
      if (audioBuffer.length > MAX_AUDIO_BYTES) {
        throw new TranscriptionValidationError(413);
      }

      const audioBlob = new Blob([audioBuffer], { type: mimeType });

      if (settings.ML_SERVICE_ENABLED && settings.ML_SERVICE_URL) {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 45_000);
        try {
          const formData = new FormData();
          formData.append('file', audioBlob, mimeType.includes('wav') ? 'audio.wav' : 'audio.webm');
          const response = await fetch(new URL('/transcribe/file', settings.ML_SERVICE_URL), {
            method: 'POST',
            body: formData,
            signal: controller.signal,
          });

          if (response.ok) {
            const data = (await response.json()) as { transcripcion?: unknown };
            if (typeof data.transcripcion === 'string' && data.transcripcion.trim()) {
              return { texto: data.transcripcion.trim(), motor: 'wav2vec2-transcription' };
            }
          } else if (response.status === 413 || response.status === 415 || response.status === 422) {
            throw new TranscriptionValidationError(response.status);
          }
        } catch (err) {
          if (err instanceof TranscriptionValidationError) {
            throw err;
          }
          // Keep the sample on the configured local Wav2Vec service only.
        } finally {
          clearTimeout(timeout);
        }
      }

      throw new TranscriptionUnavailableError();
    } finally {
      if (ownsBuffer) audioBuffer.fill(0);
    }
  }
}

export const speechTranscriptionService = new SpeechTranscriptionService();
