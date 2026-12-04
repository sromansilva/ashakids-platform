import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { EchoGameScreen } from '../../frontend/src/modules/padre/presentation/Sessions/FluencyGames/EchoGameScreen';
import type { useFluencySpeech } from '../../frontend/src/modules/padre/presentation/Sessions/FluencyGames/useFluencySpeech';

it('reproduce las grabaciones de cada burbuja y la frase completa sin voces del dispositivo', () => {
  const clips: MockAudio[] = [];
  class MockAudio {
    onended: (() => void) | null = null; onerror: (() => void) | null = null; ontimeupdate = null; volume = 1;
    play = vi.fn().mockResolvedValue(undefined); pause = vi.fn(); load = vi.fn(); removeAttribute = vi.fn();
    constructor(public src: string) { clips.push(this); }
  }
  vi.stubGlobal('Audio', MockAudio);
  const speech = { speak: vi.fn(), stop: vi.fn(), setVolume: vi.fn(), notice: '' } as ReturnType<typeof useFluencySpeech>;
  const view = render(<EchoGameScreen speech={speech} onBack={vi.fn()} onFinish={vi.fn()}/>);
  fireEvent.click(screen.getByRole('button', { name: /^duerme/ }));
  expect(clips.at(-1)?.src).toContain('92346c77168028dc.mp3');
  fireEvent.click(screen.getByRole('button', { name: /^El gato/ }));
  expect(clips.at(-1)?.src).toContain('b7860db99d8459f6.mp3');
  fireEvent.click(screen.getByRole('button', { name: /^duerme/ }));
  fireEvent.click(screen.getByRole('button', { name: /^en casa/ }));
  expect(clips.at(-1)?.src).toContain('d1b6e00f8d365041.mp3');
  fireEvent.click(screen.getByRole('button', { name: /Escucha la frase completa/ }));
  expect(clips.at(-1)?.src).toContain('acb73764fbd46764.mp3');
  view.unmount();
  vi.unstubAllGlobals();
});
