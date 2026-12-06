import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { settings } from '../../backend/dist/core/config.js';
import {
  TranscriptionUnavailableError,
  TranscriptionValidationError,
  SpeechTranscriptionService,
} from '../../backend/dist/modules/mundo_asha/services/speech-transcription.service.js';

describe('Wav2Vec transcription service', () => {
  it('uses a returned transcript without inventing a pronunciation score', async () => {
    const originalFetch = globalThis.fetch;
    const originalEnabled = settings.ML_SERVICE_ENABLED;
    let requestPath = '';
    let requestBody: FormData | null = null;
    settings.ML_SERVICE_ENABLED = true;
    globalThis.fetch = async (input, init) => {
      requestPath = new URL(String(input)).pathname;
      requestBody = init?.body instanceof FormData ? init.body : null;
      return new Response(JSON.stringify({ transcripcion: ' pelota ' }), { status: 200 });
    };

    try {
      const service = new SpeechTranscriptionService();
      const result = await service.transcribirAudio('UklGRiQAAABXQVZFZm10IBAAAAABAAEA', 'audio/wav');
      assert.deepEqual(result, { texto: 'pelota', motor: 'wav2vec2-transcription' });
      assert.equal(requestPath, '/transcribe/file');
      assert.ok(requestBody?.get('file') instanceof Blob);
    } finally {
      globalThis.fetch = originalFetch;
      settings.ML_SERVICE_ENABLED = originalEnabled;
    }
  });

  it('keeps audio on the local Wav2Vec service when transcription is unavailable', async () => {
    const originalFetch = globalThis.fetch;
    const originalEnabled = settings.ML_SERVICE_ENABLED;
    const requestHosts: string[] = [];
    settings.ML_SERVICE_ENABLED = true;
    globalThis.fetch = async (input) => {
      requestHosts.push(new URL(String(input)).host);
      return new Response('unavailable', { status: 503 });
    };

    try {
      const service = new SpeechTranscriptionService();
      await assert.rejects(
        service.transcribirAudio('UklGRiQAAABXQVZFZm10IBAAAAABAAEA', 'audio/wav'),
        (err: unknown) =>
          err instanceof TranscriptionUnavailableError && err.status === 503,
      );
      assert.deepEqual(requestHosts, ['127.0.0.1:8001']);
    } finally {
      globalThis.fetch = originalFetch;
      settings.ML_SERVICE_ENABLED = originalEnabled;
    }
  });

  for (const status of [413, 415, 422] as const) {
    it(`maps ML HTTP ${status} to TranscriptionValidationError with status ${status}`, async () => {
      const originalFetch = globalThis.fetch;
      const originalEnabled = settings.ML_SERVICE_ENABLED;
      settings.ML_SERVICE_ENABLED = true;
      globalThis.fetch = async () => new Response(JSON.stringify({ detail: 'error' }), { status });

      try {
        const service = new SpeechTranscriptionService();
        await assert.rejects(
          service.transcribirAudio(Buffer.from('synthetic-audio'), 'audio/wav'),
          (err: unknown) =>
            err instanceof TranscriptionValidationError &&
            err.status === status &&
            err.message.length > 0,
        );
      } finally {
        globalThis.fetch = originalFetch;
        settings.ML_SERVICE_ENABLED = originalEnabled;
      }
    });
  }

  it('throws TranscriptionUnavailableError (503) on malformed 200 response or network failure', async () => {
    const originalFetch = globalThis.fetch;
    const originalEnabled = settings.ML_SERVICE_ENABLED;
    settings.ML_SERVICE_ENABLED = true;

    try {
      const service = new SpeechTranscriptionService();

      globalThis.fetch = async () => new Response(JSON.stringify({ transcripcion: 123 }), { status: 200 });
      await assert.rejects(
        service.transcribirAudio(Buffer.from('synthetic-audio'), 'audio/wav'),
        (err: unknown) => err instanceof TranscriptionUnavailableError && err.status === 503,
      );

      globalThis.fetch = async () => {
        throw new TypeError('fetch failed');
      };
      await assert.rejects(
        service.transcribirAudio(Buffer.from('synthetic-audio'), 'audio/wav'),
        (err: unknown) => err instanceof TranscriptionUnavailableError && err.status === 503,
      );
    } finally {
      globalThis.fetch = originalFetch;
      settings.ML_SERVICE_ENABLED = originalEnabled;
    }
  });

  it('rejects audio exceeding 512_000 bytes locally with status 413 before calling fetch', async () => {
    const originalFetch = globalThis.fetch;
    const originalEnabled = settings.ML_SERVICE_ENABLED;
    let fetchCalled = false;
    settings.ML_SERVICE_ENABLED = true;
    globalThis.fetch = async () => {
      fetchCalled = true;
      return new Response(JSON.stringify({ transcripcion: 'ok' }), { status: 200 });
    };

    try {
      const service = new SpeechTranscriptionService();
      const oversized = Buffer.alloc(512_001, 1);
      await assert.rejects(
        service.transcribirAudio(oversized, 'audio/wav'),
        (err: unknown) => err instanceof TranscriptionValidationError && err.status === 413,
      );
      assert.equal(fetchCalled, false);
    } finally {
      globalThis.fetch = originalFetch;
      settings.ML_SERVICE_ENABLED = originalEnabled;
    }
  });
});
