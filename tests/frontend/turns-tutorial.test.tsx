import { act, fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { TurnsTutorial } from '../../frontend/src/modules/padre/presentation/Sessions/FluencyGames/TurnsTutorial';
import type { useFluencySpeech } from '../../frontend/src/modules/padre/presentation/Sessions/FluencyGames/useFluencySpeech';

it('narra con la voz grabada, resalta los pasos y detiene el audio al comenzar', () => {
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
  const onStart = vi.fn();
  const view = render(<TurnsTutorial speech={speech} onBack={vi.fn()} onStart={onStart}/>);
  expect(clips[0].src).toContain('/words/voice/fluency-v1/');
  act(() => clips[0].onended?.());
  expect(screen.getByRole('button', { name: /Escucha lo que cuenta tu amigo/ }).getAttribute('aria-pressed')).toBe('true');
  fireEvent.click(screen.getByRole('button', { name: /Espera a que termine/ }));
  expect(clips[1].pause).toHaveBeenCalled();
  expect(screen.getByRole('button', { name: /Espera a que termine/ }).getAttribute('aria-pressed')).toBe('true');
  fireEvent.click(screen.getByRole('button', { name: 'Siguiente paso' }));
  expect(screen.getByRole('button', { name: /Después puedes compartir tu idea/ }).getAttribute('aria-pressed')).toBe('true');
  fireEvent.click(screen.getByRole('button', { name: /Vamos a jugar/ }));
  expect(clips.at(-1)?.pause).toHaveBeenCalled();
  expect(onStart).toHaveBeenCalledOnce();
  view.unmount();
  vi.unstubAllGlobals();
});
