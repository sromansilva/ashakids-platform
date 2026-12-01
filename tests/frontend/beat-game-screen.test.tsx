import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { BeatGameScreen } from '../../frontend/src/modules/padre/presentation/Sessions/FluencyGames/BeatGameScreen';
import type { useFluencySpeech } from '../../frontend/src/modules/padre/presentation/Sessions/FluencyGames/useFluencySpeech';

const recorder = vi.hoisted(() => ({
  phase: 'ready', busy: false, message: '', result: null, recordingUrl: '', levels: [], elapsed: 0,
  start: vi.fn(), stop: vi.fn(), cancel: vi.fn(),
}));
vi.mock('../../frontend/src/modules/padre/presentation/Sessions/WordGames/useWordRecorder', () => ({ useWordRecorder: () => recorder }));

it('permite practicar las seis palabras sin calificar la pronunciación', () => {
  const finish = vi.fn();
  const speech = { speak: vi.fn(), stop: vi.fn(), setVolume: vi.fn(), notice: '' } as ReturnType<typeof useFluencySpeech>;
  render(<BeatGameScreen patientId={1} speech={speech} onBack={vi.fn()} onFinish={finish}/>);
  expect(screen.getByText('Palabra 1 de 6')).toBeTruthy();
  expect(screen.getByText(/no califica la pronunciación/i)).toBeTruthy();
  for (let word = 0; word < 6; word++) {
    while (screen.queryByRole('button', { name: 'Continuar' })) fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    const next = screen.queryByRole('button', { name: 'Siguiente palabra' });
    fireEvent.click(next ?? screen.getByRole('button', { name: 'Terminar ronda' }));
  }
  expect(finish).toHaveBeenCalledOnce();
});
