import { act, fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { IslandsTutorial } from '../../frontend/src/modules/padre/presentation/Sessions/FluencyGames/IslandsTutorial';
import type { useFluencySpeech } from '../../frontend/src/modules/padre/presentation/Sessions/FluencyGames/useFluencySpeech';

it('muestra las tres instrucciones y permite volver o empezar sin ejercicios previos', () => {
  const back = vi.fn(), start = vi.fn(), stop = vi.fn();
  const speech = { speak: vi.fn(), stop, setVolume: vi.fn(), notice: '' } as ReturnType<typeof useFluencySpeech>;
  const view = render(<IslandsTutorial speech={speech} onBack={back} onStart={start}/>);
  expect(screen.getByText('Mira la frase y sus dos ideas.')).toBeTruthy();
  expect(screen.getByText('Pon una isla entre las ideas.')).toBeTruthy();
  expect(screen.getByText('Cruza cuando estés listo.')).toBeTruthy();
  expect(screen.getAllByAltText('Perrito explorador junto a dos islas y una bandera')).toHaveLength(1);
  fireEvent.click(screen.getByRole('button', { name: '¡Vamos a jugar!' }));
  expect(start).toHaveBeenCalledOnce();
  fireEvent.click(screen.getByRole('button', { name: /Volver a los juegos/ }));
  expect(back).toHaveBeenCalledOnce();
  view.unmount();
  expect(stop).toHaveBeenCalled();
});

it('reproduce los audios grabados de ASHA y resalta cada instrucción', () => {
  const clips: MockAudio[] = [];
  class MockAudio {
    onended: (() => void) | null = null;
    onerror: (() => void) | null = null;
    pause = vi.fn();
    play = vi.fn().mockResolvedValue(undefined);
    constructor(public src: string) { clips.push(this); }
  }
  vi.stubGlobal('Audio', MockAudio);
  const speech = { speak: vi.fn(), stop: vi.fn(), setVolume: vi.fn(), notice: '' } as ReturnType<typeof useFluencySpeech>;
  const view = render(<IslandsTutorial speech={speech} onBack={vi.fn()} onStart={vi.fn()}/>);
  expect(clips[0].src).toContain('/words/voice/fluency-v1/');
  act(() => clips[0].onended?.());
  expect(clips[1].src).toContain('/words/voice/fluency-v1/');
  act(() => clips[1].onended?.());
  expect(screen.getByText('Mira la frase y sus dos ideas.').closest('li')?.className).toContain('is-speaking');
  act(() => clips[2].onended?.());
  expect(screen.getByText('Pon una isla entre las ideas.').closest('li')?.className).toContain('is-speaking');
  view.unmount();
  expect(clips[3].pause).toHaveBeenCalled();
  vi.unstubAllGlobals();
});
