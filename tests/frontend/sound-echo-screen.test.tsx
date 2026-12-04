import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { SoundEchoScreen } from '../../frontend/src/modules/padre/presentation/Sessions/SoundGames/SoundEchoScreen';
import { soundGames } from '../../frontend/src/modules/padre/presentation/Sessions/SoundGames/soundGames';

it('muestra el progreso real y conserva los controles del bosque', () => {
  const select = vi.fn(), change = vi.fn(), speak = vi.fn();
  render(<SoundEchoScreen adventures={soundGames.filter(item => ['memory','missing','odd'].includes(item.id))} completedIds={['missing']} muted={false} volume={0.7} challenge={false} notice="" practiceState="idle" onBack={vi.fn()} onToggleMuted={vi.fn()} onVolumeChange={vi.fn()} onChallengeChange={change} onSpeak={speak} onSelectAdventure={select} onAdventureButtonRef={vi.fn()} onRetrySave={vi.fn()}/>);
  expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1');
  expect(screen.getByText('1/3 aventuras')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', {name: /Un poquito más/}));
  expect(change).toHaveBeenCalledWith(true);
  fireEvent.click(screen.getByRole('button', {name: /Escuchar voz de ASHA/}));
  expect(speak).toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', {name: /Jugar Parejas que se escuchan/}));
  expect(select).toHaveBeenCalledWith('memory');
});


it('permite silenciar, volver y comunica cuando la voz no está disponible', () => {
  const mute = vi.fn(), back = vi.fn(), speak = vi.fn();
  const props = { adventures: soundGames.filter(item => ['memory','missing','odd'].includes(item.id)), completedIds: [] as string[], muted: false, volume: 0.7, challenge: false, notice: '', practiceState: 'idle' as const, onBack: back, onToggleMuted: mute, onVolumeChange: vi.fn(), onChallengeChange: vi.fn(), onSpeak: speak, onSelectAdventure: vi.fn(), onAdventureButtonRef: vi.fn(), onRetrySave: vi.fn() };
  const view = render(<SoundEchoScreen {...props}/>);
  fireEvent.click(screen.getByRole('button', {name:'Sonido activado'}));
  expect(mute).toHaveBeenCalledOnce();
  fireEvent.click(screen.getByRole('button', {name:'Volver al mapa del taller'}));
  expect(back).toHaveBeenCalledOnce();
  view.rerender(<SoundEchoScreen {...props} muted notice="La voz no está disponible."/>);
  expect(screen.getByRole('button', {name:'Escuchar voz de ASHA'})).toBeDisabled();
  expect(screen.getByRole('button', {name:'Sonido desactivado'})).toHaveAttribute('aria-pressed', 'false');
  expect(screen.getByRole('status')).toHaveTextContent('La voz no está disponible.');
  expect(speak).not.toHaveBeenCalled();
});
