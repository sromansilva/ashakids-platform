import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { SoundCountGame } from '../../frontend/src/modules/padre/presentation/Sessions/SoundGames/SoundCountGame';
import type { SoundAudio } from '../../frontend/src/modules/padre/presentation/Sessions/SoundGames/useSoundAudio';

vi.mock('../../frontend/src/modules/padre/presentation/Sessions/SoundGames/soundRounds', () => ({
  soundRounds: () => Array.from({ length: 3 }, () => ({ sounds: ['chick'], options: ['1', '2', '3'], answer: '1', hint: 'Un sonido.' })),
}));

it('espera el audio, permite reintentos y registra las tres rondas', async () => {
  const audio = { muted: false, loading: false, active: null, error: '', play: vi.fn(async () => true), stop: vi.fn(), revision: () => 0 } as unknown as SoundAudio;
  const onComplete = vi.fn();
  render(<SoundCountGame audio={audio} challenge={false} volume={0.7} onVolumeChange={vi.fn()} onBack={vi.fn()} onComplete={onComplete} onSpeak={vi.fn()} />);
  expect(screen.getByRole('button', { name: '4 sonidos' })).toBeDisabled();
  expect([...document.querySelectorAll('.count-game-answer')].map(card => card.querySelectorAll('.count-game-notes i').length)).toEqual([1, 2, 3, 4]);
  for (let round = 0; round < 3; round++) {
    fireEvent.click(screen.getByRole('button', { name: 'Escuchar la ronda' }));
    await waitFor(() => expect(screen.getByRole('button', { name: '1 sonido' })).toBeEnabled());
    fireEvent.click(screen.getByRole('button', { name: '2 sonidos' }));
    expect(screen.getByText(/Inténtalo otra vez/)).toBeInTheDocument();
    expect(onComplete).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: '1 sonido' }));
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', String(round + 1));
    expect(document.querySelectorAll('.count-game-stars .is-lit')).toHaveLength(round + 1);
    fireEvent.click(screen.getByRole('button', { name: round === 2 ? 'Terminar juego' : 'Siguiente ronda' }));
  }
  expect(onComplete).toHaveBeenCalledTimes(1);
  expect(screen.getByText('¡Contaste todos los sonidos!')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: '¡Jugar otra vez!' }));
  expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
});

it('ignora el audio pendiente cuando se reinicia la actividad', async () => {
  let finishAudio: (value: boolean) => void = () => {};
  const play = vi.fn(() => new Promise<boolean>(resolve => { finishAudio = resolve; }));
  const audio = { muted: false, loading: false, active: null, error: '', play, stop: vi.fn(), revision: () => 0 } as unknown as SoundAudio;
  render(<SoundCountGame audio={audio} challenge={false} volume={0.7} onVolumeChange={vi.fn()} onBack={vi.fn()} onComplete={vi.fn()} onSpeak={vi.fn()} />);
  fireEvent.click(screen.getByRole('button', { name: 'Escuchar la ronda' }));
  fireEvent.click(screen.getByRole('button', { name: 'Empezar otra vez' }));
  finishAudio(true);
  await waitFor(() => expect(screen.getByRole('button', { name: 'Escuchar la ronda' })).toBeEnabled());
  expect(screen.getByRole('button', { name: '1 sonido' })).toBeDisabled();
  expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
});
