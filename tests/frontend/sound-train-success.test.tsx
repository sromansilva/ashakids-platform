import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { SoundTrainGame } from '../../frontend/src/modules/padre/presentation/Sessions/SoundGames/SoundTrainGame';
import type { SoundAudio } from '../../frontend/src/modules/padre/presentation/Sessions/SoundGames/useSoundAudio';

vi.mock('../../frontend/src/modules/padre/presentation/Sessions/SoundGames/soundRounds', () => ({
  soundRounds: () => Array.from({ length: 3 }, () => ({
    sounds: ['cow', 'cat'], options: ['cow', 'cat', 'dog'], answer: 'cow,cat',
    hint: 'Vaca, gato.', prompt: 'Escucha y ordena.', sequence: true,
  })),
}));

afterEach(() => vi.restoreAllMocks());

it('reproduce el sonido al acertar y respeta el silencio y el volumen', async () => {
  const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
  const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  const audio = { muted: false, play: vi.fn(async () => true), stop: vi.fn(), revision: () => 0 } as unknown as SoundAudio;
  const props = { audio, challenge: false, volume: 0.4, onVolumeChange: vi.fn(), onBack: vi.fn(), onComplete: vi.fn() };
  const view = render(<SoundTrainGame {...props} />);
  const trainSound = view.container.querySelector('audio')!;
  expect(trainSound.volume).toBe(0.4);
  fireEvent.click(screen.getByRole('button', { name: 'Escuchar la ronda' }));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Vaca' })).toBeEnabled());
  fireEvent.click(screen.getByRole('button', { name: 'Gato' }));
  fireEvent.click(screen.getByRole('button', { name: 'Vagón 1' }));
  fireEvent.click(screen.getByRole('button', { name: 'Vaca' }));
  fireEvent.click(screen.getByRole('button', { name: 'Vagón 2' }));
  fireEvent.click(screen.getByRole('button', { name: 'Comprobar mi tren' }));
  expect(play).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Vaca' }));
  fireEvent.click(screen.getByRole('button', { name: 'Vagón 1: Gato' }));
  fireEvent.click(screen.getByRole('button', { name: 'Gato' }));
  fireEvent.click(screen.getByRole('button', { name: 'Vagón 2' }));
  fireEvent.click(screen.getByRole('button', { name: 'Comprobar mi tren' }));
  expect(play).toHaveBeenCalledTimes(1);
  view.rerender(<SoundTrainGame {...props} audio={{ ...audio, muted: true }} volume={0.2} />);
  expect(trainSound.volume).toBe(0.2);
  expect(pause).toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
  view.rerender(<SoundTrainGame {...props} />);
  fireEvent.click(screen.getByRole('button', { name: 'Escuchar la ronda' }));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Vaca' })).toBeEnabled());
  view.rerender(<SoundTrainGame {...props} audio={{ ...audio, muted: true }} />);
  fireEvent.click(screen.getByRole('button', { name: 'Vaca' }));
  fireEvent.click(screen.getByRole('button', { name: 'Vagón 1' }));
  fireEvent.click(screen.getByRole('button', { name: 'Gato' }));
  fireEvent.click(screen.getByRole('button', { name: 'Vagón 2' }));
  fireEvent.click(screen.getByRole('button', { name: 'Comprobar mi tren' }));
  expect(play).toHaveBeenCalledTimes(1);
});
