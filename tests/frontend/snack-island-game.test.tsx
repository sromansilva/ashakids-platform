import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { SnackIslandGame } from '../../frontend/src/modules/padre/presentation/Sessions/WordGames/SnackIslandGame';
import type { WordSpeech } from '../../frontend/src/modules/padre/presentation/Sessions/WordGames/WordParts';

it('reparte, devuelve y completa los cuatro niveles antes de registrar la participación', () => {
  const onComplete = vi.fn(), onRestart = vi.fn();
  const speech = { speak: vi.fn(), stop: vi.fn() } as unknown as WordSpeech;
  render(<SnackIslandGame speech={speech} muted={false} volume={0.7} onVolume={() => {}} onMute={() => {}} onBack={() => {}} onComplete={onComplete} onRestart={onRestart} saveState="idle" onRetrySave={() => {}} />);
  fireEvent.click(screen.getByRole('button', { name: /Comprobar merienda/ }));
  expect(screen.getByText('Todavía hay un amiguito esperando.')).toBeInTheDocument();
  const first = screen.getAllByRole('button', { name: /Seleccionar/ })[0];
  fireEvent.click(first);
  expect(first).toHaveAttribute('aria-pressed', 'true');
  fireEvent.click(screen.getAllByRole('button', { name: /Plato vacío/ })[0]);
  expect(screen.getByText('1/2')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /en plato de/ }));
  fireEvent.click(screen.getByRole('button', { name: /Devolver fruta seleccionada/ }));
  expect(screen.getByText('0/2')).toBeInTheDocument();
  for (let level = 0; level < 4; level++) {
    for (let i = 0; i < level + 2; i++) {
      fireEvent.click(screen.getAllByRole('button', { name: /Seleccionar/ }).find(button => !button.hasAttribute('disabled'))!);
      fireEvent.click(screen.getAllByRole('button', { name: /Plato vacío/ })[0]);
    }
    fireEvent.click(screen.getByRole('button', { name: /Comprobar merienda/ }));
    if (level < 3) { expect(onComplete).not.toHaveBeenCalled(); fireEvent.click(screen.getByRole('button', { name: /Siguiente nivel/ })); }
  }
  expect(onComplete).toHaveBeenCalledTimes(1);
  expect(screen.getByText(/Fiesta en la isla! Todos/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /Jugar otra vez/ }));
  expect(onRestart).toHaveBeenCalledTimes(1);
  expect(screen.getByText('0/2')).toBeInTheDocument();
});

it('permite soltar una fruta en un plato y rechaza un plato ocupado', () => {
  vi.stubGlobal('PointerEvent', MouseEvent);
  const speech = { speak: vi.fn(), stop: vi.fn() } as unknown as WordSpeech;
  render(<SnackIslandGame speech={speech} muted={false} volume={0.7} onVolume={() => {}} onMute={() => {}} onBack={() => {}} onComplete={() => {}} onRestart={() => {}} saveState="idle" onRetrySave={() => {}} />);
  const plate = screen.getAllByRole('button', { name: /Plato vacío/ })[0];
  const fruit = screen.getAllByRole('button', { name: /Seleccionar/ })[0];
  const original = document.elementFromPoint;
  document.elementFromPoint = () => plate;
  fireEvent.pointerDown(fruit, { pointerId: 1, button: 0, clientX: 20, clientY: 20 });
  fireEvent.pointerMove(fruit, { pointerId: 1, clientX: 80, clientY: 80 });
  fireEvent.pointerUp(fruit, { pointerId: 1, clientX: 80, clientY: 80 });
  document.elementFromPoint = original;
  expect(screen.getByText('1/2')).toBeInTheDocument();
  fireEvent.click(screen.getAllByRole('button', { name: /Seleccionar/ }).find(button => !button.hasAttribute('disabled'))!);
  fireEvent.click(screen.getByRole('button', { name: /en plato de/ }));
  expect(screen.getByText('Este amiguito ya tiene su fruta. Busca otro plato.')).toBeInTheDocument();
  expect(screen.getByText('1/2')).toBeInTheDocument();
  vi.unstubAllGlobals();
});
