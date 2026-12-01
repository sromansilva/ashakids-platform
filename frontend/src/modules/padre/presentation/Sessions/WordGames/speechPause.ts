/** Detecta una pausa después de sonido; no identifica ni evalúa pronunciación. */
export function createSpeechPauseDetector(threshold = 0.018, pauseMs = 1200) {
  let lastVoice: number | null = null;
  return (waveform: Uint8Array, now: number): boolean => {
    const rms = Math.sqrt(waveform.reduce((sum, sample) => sum + ((sample - 128) / 128) ** 2, 0) / waveform.length);
    if (rms > threshold) { lastVoice = now; return false; }
    return lastVoice !== null && now - lastVoice >= pauseMs;
  };
}
