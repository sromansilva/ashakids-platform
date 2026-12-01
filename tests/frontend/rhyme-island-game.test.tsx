import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { RhymeIslandGame } from '../../frontend/src/modules/padre/presentation/Sessions/WordGames/RhymeIslandGame';
import type { WordSpeech } from '../../frontend/src/modules/padre/presentation/Sessions/WordGames/WordParts';

it('permite corregir una respuesta y registra el avance solo al acertar', () => {
  const speech = { speak: vi.fn(), stop: vi.fn(), notice: '' } as unknown as WordSpeech;
  const finish = vi.fn();
  render(<RhymeIslandGame speech={speech} mode="gentle" muted={false} volume={0.7} onVolume={() => {}} onMute={() => {}} onBack={() => {}} onRestart={() => {}} onComplete={finish}/>);
  const answer: Record<string, string> = { gato: 'Zapato', sol: 'Caracol', flor: 'Tambor', manzana: 'Banana' };
  for (let i = 0; i < 3; i++) {
    const title = screen.getByRole('heading', { name: /¿Qué termina parecido a/i }).textContent!.toLowerCase();
    const correct = Object.keys(answer).find(word => title.includes(word))!;
    const choices = screen.getAllByRole('button', { name: /^Elegir / });
    const wrong = choices.find(button => !button.getAttribute('aria-label')!.includes(answer[correct]))!;
    fireEvent.click(wrong); fireEvent.click(screen.getByRole('button', { name: /¡Estas riman!/ }));
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', String(i));
    fireEvent.click(screen.getByRole('button', { name: `Elegir ${answer[correct]}` }));
    fireEvent.click(screen.getByRole('button', { name: /¡Estas riman!/ }));
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', String(i + 1));
    fireEvent.click(screen.getByRole('button', { name: i === 2 ? 'Terminar juego' : 'Continuar' }));
  }
  expect(finish).toHaveBeenCalledTimes(1);
});
