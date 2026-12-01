import { fireEvent, render, screen, cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FluencyCelebration } from '../../frontend/src/modules/padre/presentation/Sessions/FluencyGames/FluencyCelebration';
import { fluencyGames } from '../../frontend/src/modules/padre/presentation/Sessions/FluencyGames/fluencyContent';
import type { useFluencySpeech } from '../../frontend/src/modules/padre/presentation/Sessions/FluencyGames/useFluencySpeech';

afterEach(cleanup);
describe('Celebración de Ritmo de las Palabras', () => {
  it.each(fluencyGames)('presenta una celebración y acciones reales para $title', game => {
    const speech = { speak: vi.fn(), stop: vi.fn(), setVolume: vi.fn(), notice: '' } as ReturnType<typeof useFluencySpeech>;
    const onReplay = vi.fn(); const onBack = vi.fn(); const onRetry = vi.fn();
    const { unmount } = render(<FluencyCelebration gameId={game.id} speech={speech} saveState="error" onRetry={onRetry} onReplay={onReplay} onBack={onBack}/>);
    expect(screen.getByRole('heading', { name: '¡Buena ronda!' })).toBeTruthy();
    expect(screen.getByText('Actividad completada')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /siguiente nivel/i })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar guardado' }));
    fireEvent.click(screen.getByRole('button', { name: /Volver a jugar/ }));
    fireEvent.click(screen.getAllByRole('button', { name: /Volver a los juegos/ })[0]);
    expect(onRetry).toHaveBeenCalledOnce(); expect(onReplay).toHaveBeenCalledOnce(); expect(onBack).toHaveBeenCalledOnce();
    expect(speech.speak).toHaveBeenCalledWith('Todos comparten una idea.');
    unmount(); expect(speech.stop).toHaveBeenCalled();
  });
});
