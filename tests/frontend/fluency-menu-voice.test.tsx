import { fireEvent, render, screen, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { FluencyMenu } from '../../frontend/src/modules/padre/presentation/Sessions/FluencyGames/FluencyMenu';
import { BeatTutorial } from '../../frontend/src/modules/padre/presentation/Sessions/FluencyGames/BeatTutorial';
import { fluencyGames, visibleFluencyGameIds } from '../../frontend/src/modules/padre/presentation/Sessions/FluencyGames/fluencyContent';
import { fluencyVoiceFiles } from '../../frontend/src/modules/padre/presentation/Sessions/FluencyGames/fluencyVoiceIndex';
import { wordVoiceFiles } from '../../frontend/src/modules/padre/presentation/Sessions/WordGames/wordVoiceIndex';
import { voiceKey } from '../../frontend/src/modules/padre/presentation/Sessions/gameNarrator';
import type { useFluencySpeech } from '../../frontend/src/modules/padre/presentation/Sessions/FluencyGames/useFluencySpeech';

it('presenta seis juegos, sin los juegos eliminados, con numeración consecutiva', () => {
  const games = visibleFluencyGameIds.map(id => fluencyGames.find(game => game.id === id)!);
  render(<FluencyMenu games={games} visited={[]} catalog={false} age={null} notice="" onBack={vi.fn()} onSpeak={vi.fn()} onSelect={vi.fn()} onCatalog={vi.fn()} onLegacy={vi.fn()}/>);
  expect(screen.getAllByRole('article')).toHaveLength(6);
  for (const title of ['Islas para hacer una pausa', 'Tren de la conversación', 'Puente entre ideas']) {
    expect(screen.queryByRole('heading', { name: title })).toBeNull();
  }
  expect(screen.getByText('0/6 juegos visitados')).toBeTruthy();
});

it('usa clips de ASHA para las instrucciones de los juegos y el tambor', () => {
  for (const id of visibleFluencyGameIds.filter(value => value !== 'beat')) {
    const game = fluencyGames.find(item => item.id === id)!;
    expect(fluencyVoiceFiles[voiceKey(`${game.goal} ${game.steps.join(' ')}`)]).toBeTruthy();
  }
  const speak = vi.fn();
  const speech = { speak, stop: vi.fn(), setVolume: vi.fn(), notice: '' } as ReturnType<typeof useFluencySpeech>;
  render(<BeatTutorial speech={speech} onBack={vi.fn()} onStart={vi.fn()}/>);
  expect(fluencyVoiceFiles[voiceKey(speak.mock.calls[0][0])]).toBeTruthy();
  fireEvent.click(within(screen.getByRole('contentinfo')).getByRole('button', { name: 'Escuchar instrucción' }));
  expect(wordVoiceFiles[voiceKey(speak.mock.calls.at(-1)![0])]).toBeTruthy();
});
