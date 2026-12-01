import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ChatGameScreen } from '../../frontend/src/modules/padre/presentation/Sessions/FluencyGames/ChatGameScreen';
import type { useFluencySpeech } from '../../frontend/src/modules/padre/presentation/Sessions/FluencyGames/useFluencySpeech';
import { hectorVoiceFiles } from '../../frontend/src/modules/padre/presentation/Sessions/FluencyGames/hectorVoiceIndex';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

afterEach(() => vi.unstubAllGlobals());
const speech = { speak: vi.fn(), stop: vi.fn(), setVolume: vi.fn(), notice: '' } as ReturnType<typeof useFluencySpeech>;

it('incluye un archivo de Héctor para cada frase segmentada', () => {
  const folder = resolve(process.cwd(), 'public/words/voice/hector-chat');
  const entries = JSON.parse(readFileSync(resolve(folder, 'manifest.json'), 'utf8')) as { text: string; file: string }[];
  expect(entries).toHaveLength(20);
  for (const entry of entries) {
    expect(hectorVoiceFiles[entry.text.trim().toLocaleLowerCase('es')]).toBe(`/words/voice/hector-chat/${entry.file}`);
    expect(existsSync(resolve(folder, entry.file))).toBe(true);
  }
});

it('permite responder directamente y seguir sin controles intermedios cuando no hay audio', () => {
  vi.stubGlobal('Audio', undefined);
  vi.stubGlobal('speechSynthesis', { cancel: vi.fn(), getVoices: () => [] });
  render(<ChatGameScreen speech={speech} onBack={vi.fn()} onFinish={vi.fn()}/>);
  expect(screen.getByRole('button', { name: '¡Yo también quiero tocarlo!' })).toBeEnabled();
  expect(screen.queryByRole('button', { name: /Continuar|Compartir respuesta/ })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: '¡Yo también quiero tocarlo!' }));
  expect(screen.getByText('¡Genial! Podemos tocar juntos.')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /Siguiente conversación/ }));
  expect(screen.getByLabelText('Conversación 2 de 3')).toBeInTheDocument();
});

it('espera la voz del amigo y encadena la respuesta con su reacción', () => {
  vi.stubGlobal('Audio', undefined);
  const spoken: FakeUtterance[] = [];
  class FakeUtterance {
    voice: unknown; lang = ''; rate = 1; pitch = 1;
    onstart: (() => void) | null = null;
    onend: (() => void) | null = null;
    onerror: (() => void) | null = null;
    constructor(public text: string) {}
  }
  const child = { lang: 'es-MX', name: 'Spanish Child' };
  const female = { lang: 'es-MX', name: 'Dalia Female' };
  vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance);
  vi.stubGlobal('speechSynthesis', { cancel: vi.fn(), getVoices: () => [female, child], speak: (u: FakeUtterance) => spoken.push(u) });
  render(<ChatGameScreen speech={speech} onBack={vi.fn()} onFinish={vi.fn()}/>);
  expect(spoken[0].text).toBe('Me gusta jugar con el tambor.');
  expect(spoken[0].voice).toBe(child);
  expect(screen.getByRole('button', { name: '¡Qué entretenido!' })).toBeDisabled();
  act(() => spoken[0].onend?.());
  fireEvent.click(screen.getByRole('button', { name: '¡Qué entretenido!' }));
  expect(spoken.at(-1)?.text).toBe('¡Qué entretenido!');
  expect(spoken.at(-1)?.voice).toBe(female);
  expect(screen.getByRole('button', { name: /Siguiente conversación/ })).toBeDisabled();
  act(() => spoken.at(-1)?.onend?.());
  expect(spoken.at(-1)?.text).toBe('¡Sí! Me divierto mucho creando ritmos.');
  expect(spoken.at(-1)?.voice).toBe(child);
  act(() => spoken.at(-1)?.onend?.());
  expect(screen.getByRole('button', { name: /Siguiente conversación/ })).toBeEnabled();
});

it('usa la grabación de Héctor y espera a que termine antes de habilitar respuestas', () => {
  const clips: Clip[] = [];
  class Clip {
    onplaying: (() => void) | null = null;
    onended: (() => void) | null = null;
    onerror: (() => void) | null = null;
    pause = vi.fn(); play = vi.fn().mockResolvedValue(undefined);
    constructor(public src: string) { clips.push(this); }
  }
  vi.stubGlobal('Audio', Clip);
  render(<ChatGameScreen speech={speech} onBack={vi.fn()} onFinish={vi.fn()}/>);
  expect(clips[0].src).toBe('/words/voice/hector-chat/hector-01.wav');
  expect(screen.getByRole('button', { name: '¡Qué entretenido!' })).toBeDisabled();
  act(() => clips[0].onended?.());
  expect(screen.getByRole('button', { name: '¡Qué entretenido!' })).toBeEnabled();
  fireEvent.click(screen.getByRole('button', { name: '¡Yo también quiero tocarlo!' }));
  expect(clips.at(-1)?.src).toBe('/words/voice/hector-chat/hector-03.wav');
  expect(screen.getByRole('button', { name: /Siguiente conversación/ })).toBeDisabled();
  act(() => clips.at(-1)?.onended?.());
  expect(screen.getByRole('button', { name: /Siguiente conversación/ })).toBeEnabled();
});
