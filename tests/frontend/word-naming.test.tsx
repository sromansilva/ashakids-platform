import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NamingGame } from '@/modules/padre/presentation/Sessions/WordGames/NamingGame';
import { voiceService, type TranscripcionRespuesta } from '@/modules/mundo_asha/infrastructure/voiceService';
import { learningGames } from '@/modules/mundo_asha/infrastructure/learningGames';
import { clinicaService } from '@/modules/clinica/infrastructure/clinicalService';

vi.mock('@/modules/padre/presentation/Sessions/WordGames/recordingWav', () => ({
  recordingToWav: vi.fn(async (blob: Blob) => blob),
}));

class Recorder {
  static last: Recorder;
  static bytes = 1024;
  static isTypeSupported = () => true;
  state = 'inactive'; mimeType = 'audio/webm';
  onstop: (() => void) | null = null;
  ondataavailable: ((event: { data: Blob }) => void) | null = null;
  onerror: (() => void) | null = null;
  constructor() { Recorder.last = this; }
  start() { this.state = 'recording'; }
  stop() {
    this.state = 'inactive';
    this.ondataavailable?.({ data: new Blob(['x'.repeat(Recorder.bytes)], { type: this.mimeType }) });
    this.onstop?.();
  }
}
const trackStop = vi.fn();
const stream = { getTracks: () => [{ stop: trackStop }] };
const speech = { speak: vi.fn(), stop: vi.fn(), setVolume: vi.fn(), notice: '' };
const response = (match = true, text = 'perro', target = 'Perro'): TranscripcionRespuesta => ({
  estado: 'OK', transcripcion: text, comparacion: {
    frase_esperada: target, frase_obtenida: text,
    palabras_esperadas: [target.toLocaleLowerCase('es')], palabras_obtenidas: [text], palabras_omitidas: [], palabras_adicionales: [],
    es_coincidente: match, desglose: [], aviso: 'Comparación textual',
  },
});
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const baseProps = () => ({
  speech,
  mode: 'gentle' as const,
  patientId: 1,
  muted: false,
  volume: 0.7,
  onVolume: vi.fn(),
  onMute: vi.fn(),
  onBack: vi.fn(),
  onRestart: vi.fn(),
});
const play = () => { const finish = vi.fn(); return { ...render(<NamingGame {...baseProps()} finish={finish} />), finish }; };
async function record() { click('Grabar palabra'); await screen.findByRole('button', { name: 'Detener grabación' }); click('Detener grabación'); }

beforeEach(() => {
  vi.spyOn(Math, 'random').mockReturnValue(.999);
  vi.stubGlobal('MediaRecorder', Recorder); Recorder.bytes = 1024;
  vi.stubGlobal('URL', class extends URL {
    static createObjectURL = vi.fn(() => 'blob:word-test'); static revokeObjectURL = vi.fn();
  });
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: vi.fn().mockResolvedValue(stream) } });
  vi.spyOn(voiceService, 'transcribe').mockResolvedValue(response());
  vi.spyOn(clinicaService, 'getConsent').mockResolvedValue({ id_paciente: 1, consentido: true, estado: 'CONCEDIDO', tipo_consentimiento: 'EVALUACION_FONOLOGICA_IA', fecha_concesion: '2026-01-01T00:00:00Z' });
  trackStop.mockClear(); speech.stop.mockClear(); speech.speak.mockClear();
});
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it('permite oír el modelo, graba sólo por acción y exige confirmación antes de avanzar', async () => {
  const view = play();
  expect(navigator.mediaDevices.getUserMedia).not.toHaveBeenCalled();
  click('Escuchar la palabra'); expect(speech.speak).toHaveBeenCalledWith('Perro');
  click('Grabar palabra');
  await screen.findByRole('button', { name: 'Detener grabación' });
  expect(screen.getByRole('button', { name: 'Escuchar la palabra' })).toBeDisabled();
  expect(speech.stop).toHaveBeenCalled();
  click('Detener grabación');
  await screen.findByText('perro');
  expect(trackStop).toHaveBeenCalled();
  expect(voiceService.transcribe).toHaveBeenCalledWith(expect.any(Blob), { targetPhrase: 'Perro', patientId: 1, signal: expect.any(AbortSignal) });
  expect(screen.getByLabelText('Reproductor de mi grabación')).toHaveAttribute('src', 'blob:word-test');
  click(/Siguiente palabra/);
  click(/Continuar/);
  expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:word-test');
  expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1');
  expect(view.finish).not.toHaveBeenCalled();
});

it('muestra la transcripción textual con aviso explícito y permite volver a grabar', async () => {
  vi.mocked(voiceService.transcribe).mockResolvedValue(response(false, 'gato', 'Perro'));
  play(); await record(); await screen.findByText('gato');
  expect(screen.getByText(/Comparamos textos; no evaluamos tu pronunciación/)).toBeInTheDocument();
  click('Grabar otra vez'); await screen.findByRole('button', { name: 'Detener grabación' });
});

it('permite avanzar sin micrófono y completa tres rondas', () => {
  const { finish } = play();
  for (let i = 0; i < 3; i++) {
    click(/Siguiente palabra/);
    click(/Continuar/);
  }
  expect(finish).toHaveBeenCalledOnce();
  expect(voiceService.transcribe).not.toHaveBeenCalled();
});

it('completa tres grabaciones coincidentes con consentimiento por paciente y sin nivel ni intento', async () => {
  const { finish } = play();
  for (const word of ['Perro', 'Gato', 'Casa']) {
    vi.mocked(voiceService.transcribe).mockResolvedValue(response(true, word.toLowerCase(), word));
    await record(); await screen.findByText(word.toLowerCase());
    click(/Siguiente palabra/); click(/Continuar/);
  }
  expect(finish).toHaveBeenCalledOnce();
  for (const [, options] of vi.mocked(voiceService.transcribe).mock.calls) expect(Object.keys(options!)).toEqual(['targetPhrase', 'patientId', 'signal']);
  for (const [, options] of vi.mocked(voiceService.transcribe).mock.calls) expect(options?.patientId).toBe(1);
});

it('does not open the microphone when the selected child has not consented', async () => {
  vi.mocked(clinicaService.getConsent).mockResolvedValue({ id_paciente: 1, consentido: false, estado: 'REVOCADO', tipo_consentimiento: 'EVALUACION_FONOLOGICA_IA', fecha_concesion: null });
  play(); click('Grabar palabra');
  await screen.findByText('El tutor debe autorizar el reconocimiento de voz para este niño antes de grabar.');
  expect(navigator.mediaDevices.getUserMedia).not.toHaveBeenCalled();
  expect(voiceService.transcribe).not.toHaveBeenCalled();
});

it('recupera permisos denegados y permite seguir sin grabar', async () => {
  vi.mocked(navigator.mediaDevices.getUserMedia).mockRejectedValue(new DOMException('denied', 'NotAllowedError'));
  play(); click('Grabar palabra'); await screen.findByText(/El micrófono no tiene permiso/);
  click(/Siguiente palabra/); expect(screen.getByRole('button', { name: /Continuar/ })).toBeInTheDocument();
});

it('no conserva un micrófono concedido después de salir de la actividad', async () => {
  let allow!: (value: MediaStream) => void;
  vi.mocked(navigator.mediaDevices.getUserMedia).mockReturnValue(new Promise(resolve => { allow = resolve; }));
  const view = play(); click('Grabar palabra');
  await waitFor(() => expect(navigator.mediaDevices.getUserMedia).toHaveBeenCalledOnce());
  view.unmount();
  await act(async () => { allow(stream as unknown as MediaStream); });
  expect(trackStop).toHaveBeenCalled(); expect(voiceService.transcribe).not.toHaveBeenCalled();
});

it('cancela durante la grabación y apaga el micrófono sin subir audio', async () => {
  play(); click('Grabar palabra'); await screen.findByRole('button', { name: 'Detener grabación' }); click('Cancelar grabación');
  expect(trackStop).toHaveBeenCalled(); expect(voiceService.transcribe).not.toHaveBeenCalled();
});

it('ignora una respuesta tardía después de cancelar y aborta su petición', async () => {
  let resolve!: (value: TranscripcionRespuesta) => void;
  vi.mocked(voiceService.transcribe).mockReturnValue(new Promise(done => { resolve = done; }));
  play(); await record(); await screen.findByText('Estamos transcribiendo tu grabación…');
  const options = vi.mocked(voiceService.transcribe).mock.calls[0][1] as { signal: AbortSignal };
  click('Cancelar grabación');
  expect(options.signal.aborted).toBe(true);
  await act(async () => { resolve(response()); });
  expect(screen.queryByText('perro')).not.toBeInTheDocument();
});

it.each(['empty', 'network', 'short', 'large'])('recupera %s sin inventar una transcripción', async kind => {
  if (kind === 'empty') vi.mocked(voiceService.transcribe).mockResolvedValue({ estado: 'AUDIO_VACIO', transcripcion: '' });
  if (kind === 'network') vi.mocked(voiceService.transcribe).mockRejectedValue(new Error('offline'));
  if (kind === 'short') Recorder.bytes = 100;
  if (kind === 'large') Recorder.bytes = 5 * 1024 * 1024 + 1;
  play(); await record();
  await waitFor(() => expect(screen.queryByText('Estamos transcribiendo tu grabación…')).not.toBeInTheDocument());
  expect(screen.getByText('Tu transcripción aparecerá aquí')).toBeInTheDocument();
  if (kind === 'short' || kind === 'large') expect(voiceService.transcribe).not.toHaveBeenCalled();
});

it('detiene la grabación automáticamente a los diez segundos', async () => {
  vi.useFakeTimers(); play(); click('Grabar palabra');
  await act(async () => {});
  expect(Recorder.last.state).toBe('recording');
  await act(async () => { vi.advanceTimersByTime(10000); });
  expect(Recorder.last.state).toBe('inactive'); expect(trackStop).toHaveBeenCalled();
  expect(voiceService.transcribe).toHaveBeenCalledOnce();
});

it('detiene y descarta la grabación al ocultar la página', async () => {
  play(); click('Grabar palabra'); await screen.findByRole('button', { name: 'Detener grabación' });
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
  fireEvent(document, new Event('visibilitychange'));
  expect(trackStop).toHaveBeenCalled(); expect(voiceService.transcribe).not.toHaveBeenCalled();
});

it('guarda el intento de una palabra dirigida en el nivel enlazado por el API', async () => {
  const progress = {
    id_paciente: 1, version: 'basica-1', experiencia: 50, nivel: 1,
    mundos: [], medallas: [], intentos_totales: 1, experiencia_siguiente_nivel: 200,
  };
  const attempt = vi.spyOn(learningGames, 'attempt').mockResolvedValue({
    id_intento: 9, correcto: true, experiencia_otorgada: 50, repetido: false, resumen: progress,
  });
  vi.mocked(voiceService.transcribe).mockResolvedValue(response(true, 'perro', 'Perro'));
  const onProgressSaved = vi.fn();
  render(<NamingGame
    {...baseProps()}
    finish={vi.fn()}
    focusedPhonemes={['/rr/']}
    focusedWordLevels={[{ wordId: 'dog', phoneme: '/rr/', level: 4 }]}
    gameVersion="basica-1"
    onProgressSaved={onProgressSaved}
  />);
  await record();
  await screen.findByText('perro');
  click(/Siguiente palabra/);
  await waitFor(() => expect(attempt).toHaveBeenCalledOnce());
  expect(attempt).toHaveBeenCalledWith(1, 'LENGUAJE', expect.objectContaining({
    version: 'basica-1', nivel: 4, respuestas: ['Perro'],
  }));
  expect(onProgressSaved).toHaveBeenCalledWith(progress);
});

it('no sustituye con palabras genéricas un objetivo de fonema sin nivel asignado', () => {
  render(<NamingGame {...baseProps()} finish={vi.fn()} focusedPhonemes={['/rr/']} focusedWordLevels={[]} />);
  expect(screen.getByRole('alert')).toHaveTextContent('No están disponibles las palabras asociadas');
  expect(screen.queryByText('Gato')).not.toBeInTheDocument();
});
