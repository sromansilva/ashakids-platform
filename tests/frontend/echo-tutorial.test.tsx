import { act, fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { EchoTutorial } from '../../frontend/src/modules/padre/presentation/Sessions/FluencyGames/EchoTutorial';
import type { useFluencySpeech } from '../../frontend/src/modules/padre/presentation/Sessions/FluencyGames/useFluencySpeech';

it('guía las instrucciones, permite volver y detiene la narración al jugar', () => {
  const clips: MockAudio[] = [];
  class MockAudio {
    onended: (() => void) | null = null; onerror: (() => void) | null = null; ontimeupdate: (() => void) | null = null;
    play = vi.fn().mockResolvedValue(undefined); pause = vi.fn(); duration = 3; currentTime = 0;
    constructor(public src: string) { clips.push(this); }
  }
  vi.stubGlobal('Audio', MockAudio);
  const speech = { speak: vi.fn(), stop: vi.fn(), setVolume: vi.fn(), notice: '' } as ReturnType<typeof useFluencySpeech>;
  const start = vi.fn();
  const view = render(<EchoTutorial speech={speech} onBack={vi.fn()} onStart={start}/>);
  expect(clips[0].src).toContain('/words/voice/fluency-v1/');
  act(() => clips[0].onended?.());
  expect(screen.getByRole('button', { name: /Toca cada burbuja/ }).getAttribute('aria-pressed')).toBe('true');
  fireEvent.click(screen.getByRole('button', { name: 'Atrás' }));
  expect(clips[1].pause).toHaveBeenCalled();
  expect(screen.getByRole('button', { name: /Escucha la frase completa/ }).getAttribute('aria-pressed')).toBe('true');
  fireEvent.click(screen.getByRole('button', { name: /Vamos a jugar/ }));
  expect(start).toHaveBeenCalledOnce();
  view.unmount(); vi.unstubAllGlobals();
});
