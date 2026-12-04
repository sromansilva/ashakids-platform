import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { expect, it, vi } from 'vitest';
import { WordpathGameScreen } from '../../frontend/src/modules/padre/presentation/Sessions/FluencyGames/WordpathGameScreen';
import type { useFluencySpeech } from '../../frontend/src/modules/padre/presentation/Sessions/FluencyGames/useFluencySpeech';

const mockVoice = vi.hoisted(() => ({ transcript: '', patientId: 0, autoStop: false, fail: false }));
vi.mock('../../frontend/src/modules/padre/presentation/Sessions/WordGames/useWordRecorder', () => ({
  useWordRecorder: (_target: string, _stop: () => void, patientId: number, options?: { autoStopAfterSpeech?: boolean }) => {
    mockVoice.patientId = patientId;
    mockVoice.autoStop = options?.autoStopAfterSpeech === true;
    const [phase, setPhase] = useState('ready');
    const [result, setResult] = useState<{ transcripcion: string } | null>(null);
    return { phase, busy: phase === 'recording', result, message: phase === 'error' ? 'La respuesta está tardando. Puedes volver a intentar.' : '',
      start: () => { if (mockVoice.fail) { setPhase('error'); return; } setResult({ transcripcion: mockVoice.transcript }); setPhase('result'); },
      stop: () => { setResult({ transcripcion: mockVoice.transcript }); setPhase('result'); },
      cancel: () => { setResult(null); setPhase('ready'); },
    };
  },
}));

const speech = { speak: vi.fn(), stop: vi.fn(), setVolume: vi.fn(), notice: '' } as ReturnType<typeof useFluencySpeech>;
const say = (word: string, transcript = word) => {
  mockVoice.transcript = transcript;
  fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${word.replace('.', '\\.')}.*, siguiente piedra`) }));
};

it('espera una grabación coincidente antes de avanzar y permite reintentar', () => {
  render(<WordpathGameScreen patientId={17} speech={speech} onBack={vi.fn()} onFinish={vi.fn()}/>);
  expect(mockVoice.patientId).toBe(17);
  expect(mockVoice.autoStop).toBe(true);
  expect((screen.getByRole('button', { name: 'tortuga' }) as HTMLButtonElement).disabled).toBe(true);
  say('La', 'otra');
  expect(screen.getByRole('button', { name: /La, siguiente piedra/ }).className).toContain('is-retry');
  expect(screen.getByText(/transcripción tentativa/)).toBeTruthy();
  expect((screen.getByRole('button', { name: 'tortuga' }) as HTMLButtonElement).disabled).toBe(true);
  say('La', '¡LA!');
  expect(screen.getByRole('button', { name: 'La' }).className).toContain('is-done');
  expect(screen.getByText('1 de 4 piedras recorridas')).toBeTruthy();
  expect((screen.getByRole('button', { name: /tortuga, siguiente piedra/ }) as HTMLButtonElement).disabled).toBe(false);
  fireEvent.click(screen.getByRole('button', { name: /Empezar de nuevo/ }));
  expect(screen.getByText('0 de 4 piedras recorridas')).toBeTruthy();
});

it('completa los ocho caminos solo después de decir cada palabra', () => {
  const finish = vi.fn();
  render(<WordpathGameScreen patientId={17} speech={speech} onBack={vi.fn()} onFinish={finish}/>);
  const rounds = [['La', 'tortuga', 'camina', 'lento.'], ['El', 'conejo', 'salta', 'feliz.'], ['La', 'mariposa', 'vuela', 'alto.'], ['El', 'gato', 'mira', 'el sol.'], ['El', 'pájaro', 'canta', 'suave.'], ['El', 'caracol', 'pasea', 'tranquilo.'], ['El', 'perrito', 'juega', 'contento.'], ['El', 'pez', 'nada', 'feliz.']];
  const images = ['turtle', 'rabbit', 'butterfly', 'cat', 'bird', 'snail', 'dog', 'fish'];
  rounds.forEach((words, index) => {
    expect(screen.getByLabelText(`Nivel ${index + 1} de 8`)).toBeTruthy();
    expect(screen.getByRole('img', { name: words[1] }).getAttribute('src')).toBe(`/illustrations/wordpath-animals/${images[index]}.png`);
    words.forEach(word => say(word));
    fireEvent.click(screen.getByRole('button', { name: index === 7 ? /Llegué a mi ritmo/ : /Siguiente camino/ }));
  });
  expect(finish).toHaveBeenCalledTimes(1);
});

it('explica cómo continuar cuando falla el micrófono', () => {
  mockVoice.fail = true;
  try {
    render(<WordpathGameScreen patientId={17} speech={speech} onBack={vi.fn()} onFinish={vi.fn()}/>);
    fireEvent.click(screen.getByRole('button', { name: /La, siguiente piedra/ }));
    expect(screen.getByText('No pudimos usar el micrófono. Puedes seguir con el botón Lo dijo.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Lo dijo' }));
    expect(screen.getByText('1 de 4 piedras recorridas')).toBeTruthy();
  } finally { mockVoice.fail = false; }
});
