import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { RoundGameScreen } from '../../frontend/src/modules/padre/presentation/Sessions/FluencyGames/RoundGameScreen';
import type { useFluencySpeech } from '../../frontend/src/modules/padre/presentation/Sessions/FluencyGames/useFluencySpeech';

vi.mock('../../frontend/src/modules/padre/presentation/Sessions/WordGames/useWordRecorder', () => ({
  useWordRecorder: () => ({ phase: 'result', busy: false, message: '', result: { transcripcion: 'Una mariposa' }, elapsed: 0, start: vi.fn(), stop: vi.fn() }),
}));
afterEach(() => vi.unstubAllGlobals());

it('avanza con las voces, muestra la transcripción y permite pasar de ronda al compartir', () => {
  let spoken: { onended: (() => void) | null } | undefined;
  const audioPaths: string[] = [];
  class FriendAudio {
    onended: (() => void) | null = null; onerror = null; playbackRate = 1;
    constructor(public src: string) { audioPaths.push(src); }
    play() { spoken = this; return Promise.resolve(); }
    pause() {}
  }
  vi.stubGlobal('Audio', FriendAudio);
  class Utterance { lang = ''; rate = 1; pitch = 1; voice = null; onend: (() => void) | null = null; onerror = null; constructor(public text: string) {} }
  let narrated: Utterance | undefined;
  const foxVoice = { name: 'Dalia', lang: 'es-MX' };
  const turtleVoice = { name: 'Paulina', lang: 'es-MX' };
  vi.stubGlobal('SpeechSynthesisUtterance', Utterance);
  vi.stubGlobal('speechSynthesis', { getVoices: () => [foxVoice, turtleVoice], speak: (value: Utterance) => { narrated = value; }, cancel: vi.fn() });
  const speech = { speak: vi.fn(), stop: vi.fn(), setVolume: vi.fn(), notice: '' } as ReturnType<typeof useFluencySpeech>;
  render(<RoundGameScreen patientId={1} speech={speech} onBack={vi.fn()} onFinish={vi.fn()}/>);
  expect(screen.queryByRole('button', { name: /Siguiente ronda/ })).toBeNull();
  act(() => spoken?.onended?.());
  expect(narrated?.voice).toEqual(turtleVoice);
  act(() => narrated?.onend?.());
  expect(audioPaths[1]).toBe('/words/voice/v106/49a85fb7f095e348.mp3');
  act(() => spoken?.onended?.());
  expect(audioPaths).toEqual(['/words/voice/hector-chat/hector-05.wav', '/words/voice/v106/49a85fb7f095e348.mp3', '/words/voice/round-prompts/jardin.mp3']);
  expect(screen.getByText('Una mariposa')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Compartir mi idea' }));
  expect(screen.getByRole('button', { name: /Siguiente ronda/ })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: /Siguiente ronda/ }));
  expect(screen.getByText('La pelota')).toBeTruthy();
  act(() => spoken?.onended?.());
  act(() => narrated?.onend?.());
  act(() => spoken?.onended?.());
  expect(audioPaths.at(-1)).toBe('/words/voice/round-prompts/pelota.mp3');
  fireEvent.click(screen.getByRole('button', { name: 'Compartir mi idea' }));
  fireEvent.click(screen.getByRole('button', { name: /Siguiente ronda/ }));
  expect(screen.getByText('Entre amigos')).toBeTruthy();
  act(() => spoken?.onended?.());
  act(() => narrated?.onend?.());
  act(() => spoken?.onended?.());
  expect(audioPaths.at(-1)).toBe('/words/voice/round-prompts/felicidad.mp3');
});

it('reproduce la pregunta grabada aunque no haya voz femenina instalada', () => {
  let playing: { onended: (() => void) | null } | undefined;
  let narrated: { onend: (() => void) | null } | undefined;
  const paths: string[] = [];
  class FriendAudio {
    onended: (() => void) | null = null; onerror = null; playbackRate = 1;
    constructor(public src: string) { paths.push(src); }
    play() { playing = this; return Promise.resolve(); }
    pause() {}
  }
  class Utterance { lang = ''; rate = 1; pitch = 1; voice = null; onend: (() => void) | null = null; onerror = null; constructor(public text: string) {} }
  vi.stubGlobal('Audio', FriendAudio);
  vi.stubGlobal('SpeechSynthesisUtterance', Utterance);
  vi.stubGlobal('speechSynthesis', { getVoices: () => [{ name: 'Voz masculina', lang: 'es-PE' }], speak: (value: typeof narrated) => { narrated = value; }, cancel: vi.fn() });
  const speech = { speak: vi.fn(), stop: vi.fn(), setVolume: vi.fn(), notice: '' } as ReturnType<typeof useFluencySpeech>;
  render(<RoundGameScreen patientId={1} speech={speech} onBack={vi.fn()} onFinish={vi.fn()}/>);
  act(() => playing?.onended?.());
  act(() => narrated?.onend?.());
  act(() => playing?.onended?.());
  expect(paths.at(-1)).toBe('/words/voice/round-prompts/jardin.mp3');
  expect(screen.queryByText(/No hay una voz femenina en español disponible/)).toBeNull();
  expect(screen.getByText(/¿Qué te gustaría ver en el jardín/)).toBeTruthy();
});
