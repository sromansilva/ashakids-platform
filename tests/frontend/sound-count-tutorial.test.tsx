import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { SoundTutorial } from '../../frontend/src/modules/padre/presentation/Sessions/SoundGames/SoundTutorial';
import type { SoundAudio } from '../../frontend/src/modules/padre/presentation/Sessions/SoundGames/useSoundAudio';

it('cuenta solo sonidos completos y permite elegir después de tres', async () => {
  const play = vi.fn().mockResolvedValueOnce(false).mockResolvedValue(true);
  const audio = { play, muted: false, loading: false, active: null, error: '' } as unknown as SoundAudio;
  const onDemoComplete = vi.fn();
  render(<SoundTutorial title="Uno, dos... ¡a escuchar!" gameId="count" gameImage="" audio={audio}
    muted={false} volume={0.7} onBack={vi.fn()} onToggleMuted={vi.fn()} onVolumeChange={vi.fn()}
    onSpeak={vi.fn()} onStart={vi.fn()} onDemoComplete={onDemoComplete} />);

  const chick = screen.getByRole('button', { name: 'Escuchar al pollito' });
  expect(screen.getByRole('button', { name: '3 sonidos' })).toBeDisabled();
  fireEvent.click(chick);
  await waitFor(() => expect(play).toHaveBeenCalledTimes(1));
  expect(screen.getByRole('status', { name: '0 de 3 sonidos escuchados' })).toBeInTheDocument();
  for (let count = 1; count <= 3; count++) {
    fireEvent.click(chick);
    await screen.findByRole('status', { name: `${count} de 3 sonidos escuchados` });
  }
  fireEvent.click(screen.getByRole('button', { name: '2 sonidos' }));
  expect(onDemoComplete).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: '3 sonidos' }));
  expect(onDemoComplete).toHaveBeenCalledTimes(1);
  expect(screen.getByText('¡Muy bien! Escuchaste tres sonidos.')).toBeInTheDocument();
});
