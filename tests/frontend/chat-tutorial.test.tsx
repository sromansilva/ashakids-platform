import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ChatTutorial } from '../../frontend/src/modules/padre/presentation/Sessions/FluencyGames/ChatTutorial';
import type { useFluencySpeech } from '../../frontend/src/modules/padre/presentation/Sessions/FluencyGames/useFluencySpeech';

afterEach(() => vi.unstubAllGlobals());
const speech = { speak: vi.fn(), stop: vi.fn(), setVolume: vi.fn(), notice: '' } as ReturnType<typeof useFluencySpeech>;

it('reproduce la narración grabada y permite avanzar y empezar', () => {
  const clips: MockAudio[] = [];
  class MockAudio {
    onplaying: (() => void) | null = null;
    onended: (() => void) | null = null;
    onerror: (() => void) | null = null;
    pause = vi.fn();
    play = vi.fn().mockResolvedValue(undefined);
    constructor(public src: string) { clips.push(this); }
  }
  vi.stubGlobal('Audio', MockAudio);
  const start = vi.fn();
  render(<ChatTutorial speech={speech} onBack={vi.fn()} onStart={start}/>);
  expect(clips[0].src).toContain('793875b49daa3992.mp3');
  fireEvent.click(screen.getByRole('button', { name: /Siguiente paso/ }));
  expect(screen.getByRole('button', { name: /Escucha o mira las respuestas/ }).getAttribute('aria-pressed')).toBe('true');
  expect(clips.at(-1)?.src).toContain('1af3ad4c44dff622.mp3');
  fireEvent.click(screen.getByRole('button', { name: /Vamos a jugar/ }));
  expect(start).toHaveBeenCalledOnce();
});

it('permite avanzar cuando el navegador bloquea la reproducción automática', async () => {
  class BlockedAudio {
    onplaying = null; onended = null; onerror = null;
    pause = vi.fn();
    play = vi.fn().mockRejectedValue(new Error('blocked'));
  }
  vi.stubGlobal('Audio', BlockedAudio);
  render(<ChatTutorial speech={speech} onBack={vi.fn()} onStart={vi.fn()}/>);
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('volver a intentar'));
  fireEvent.click(screen.getByRole('button', { name: /Siguiente paso/ }));
  expect(screen.getByRole('button', { name: /Escucha o mira las respuestas/ }).getAttribute('aria-pressed')).toBe('true');
});
