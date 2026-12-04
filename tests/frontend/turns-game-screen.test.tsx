import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { TurnsGameScreen } from '../../frontend/src/modules/padre/presentation/Sessions/FluencyGames/TurnsGameScreen';
import type { useFluencySpeech } from '../../frontend/src/modules/padre/presentation/Sessions/FluencyGames/useFluencySpeech';

afterEach(() => vi.unstubAllGlobals());

it('dice la pregunta, espera y habilita el turno sin obligar a grabar', () => {
  let spoken: { text: string; onend: (() => void) | null } | undefined;
  class Utterance {
    lang = ''; rate = 1; voice = null; onend: (() => void) | null = null; onerror: (() => void) | null = null;
    constructor(public text: string) {}
  }
  vi.stubGlobal('SpeechSynthesisUtterance', Utterance);
  vi.stubGlobal('speechSynthesis', { getVoices: () => [{ name: 'Microsoft Dalia', lang: 'es-MX' }], speak: (value: typeof spoken) => { spoken = value; }, cancel: vi.fn() });
  const speech = { speak: vi.fn(), stop: vi.fn(), setVolume: vi.fn(), notice: '' } as ReturnType<typeof useFluencySpeech>;
  render(<TurnsGameScreen patientId={1} speech={speech} onBack={vi.fn()} onFinish={vi.fn()}/>);
  expect(spoken?.text).toContain('¿Cuál es tu animal favorito?');
  expect(screen.queryByRole('button', { name: 'Iniciar grabación' })).toBeNull();
  act(() => spoken?.onend?.());
  expect(screen.getByText('Esperamos con calma')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: /Estoy listo/ }));
  expect(screen.getByRole('button', { name: 'Iniciar grabación' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: /Siguiente conversación/ }));
  expect(spoken?.text).toContain('¿Qué te gusta hacer cuando juegas?');
});
