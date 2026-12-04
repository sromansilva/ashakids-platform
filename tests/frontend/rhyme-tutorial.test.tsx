import { act, fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { RhymeTutorial } from '../../frontend/src/modules/padre/presentation/Sessions/WordGames/RhymeTutorial';
import type { WordSpeech } from '../../frontend/src/modules/padre/presentation/Sessions/WordGames/WordParts';

it('narra y destaca los pasos sin iniciar una actividad de prueba', () => {
  const speech = { speak: vi.fn(), stop: vi.fn() } as unknown as WordSpeech;
  const onStart = vi.fn();
  render(<RhymeTutorial speech={speech} muted={false} volume={0.7} onVolume={() => {}} onMute={() => {}} onBack={() => {}} onStart={onStart}/>);
  expect(screen.getByText('¿Cómo se juega?')).toBeInTheDocument();
  expect(screen.queryByText(/puntuación|aciertos|nivel/i)).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /Escuchar instrucción/i }));
  expect(speech.speak).toHaveBeenCalledTimes(1);
  expect(screen.getByText('Escucha con atención.').closest('article')).toHaveClass('is-active');
  const progress = vi.mocked(speech.speak).mock.calls[0][2]!;
  act(() => progress(.65));
  expect(screen.getByText('Escucha las palabras de los dibujos.').closest('article')).toHaveClass('is-active');
  act(() => progress(.9));
  expect(screen.getByText('Elige la palabra que termina parecido.').closest('article')).toHaveClass('is-active');
  expect(onStart).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: /Vamos a jugar/i }));
  expect(onStart).toHaveBeenCalledTimes(1);
});
