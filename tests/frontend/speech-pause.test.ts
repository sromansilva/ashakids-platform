import { describe, expect, it } from 'vitest';
import { createSpeechPauseDetector } from '../../frontend/src/modules/padre/presentation/Sessions/WordGames/speechPause';

describe('detección de pausa para el camino', () => {
  it('espera sonido y una pausa completa, reiniciando el tiempo si el niño sigue hablando', () => {
    const detect = createSpeechPauseDetector();
    const silence = new Uint8Array(128).fill(128);
    const voice = new Uint8Array(128).fill(150);
    expect(detect(silence, 3000)).toBe(false);
    expect(detect(voice, 3100)).toBe(false);
    expect(detect(silence, 4000)).toBe(false);
    expect(detect(voice, 4100)).toBe(false);
    expect(detect(silence, 5299)).toBe(false);
    expect(detect(silence, 5300)).toBe(true);
  });
});
