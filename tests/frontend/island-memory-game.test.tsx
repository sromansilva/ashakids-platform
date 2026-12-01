import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { IslandMemoryGame } from '../../frontend/src/modules/padre/presentation/Sessions/WordGames/IslandMemoryGame';

afterEach(()=>vi.useRealTimers());
describe('Parejas escondidas',()=>{
 it('permite observar sin límite, descubrir parejas y avanzar de nivel',()=>{
  vi.useFakeTimers();
  render(<IslandMemoryGame muted volume={0.7} onVolume={vi.fn()} onMute={vi.fn()} onBack={vi.fn()} onSpeak={vi.fn()} onComplete={vi.fn()}/>);
  const board=screen.getByLabelText('Tablero de parejas');
  const cards=within(board).getAllByRole('button');
  const labels=cards.map(card=>card.getAttribute('aria-label')!.split(', carta')[0]);
  fireEvent.click(screen.getByLabelText('Sin límite de observación'));
  act(()=>vi.advanceTimersByTime(10000));
  expect(screen.getByText('¡Observa y recuerda los dibujos!')).toBeTruthy();
  fireEvent.click(screen.getByText('¡Ya las vi!'));
  for(const name of new Set(labels)){
   const indices=labels.map((value,index)=>value===name?index:-1).filter(index=>index>=0);
   fireEvent.click(cards[indices[0]]);fireEvent.click(cards[indices[1]]);
   act(()=>vi.advanceTimersByTime(650));
  }
  expect(screen.getByText('¡Excelente memoria!',{selector:'strong'})).toBeTruthy();
  fireEvent.click(screen.getByText('Siguiente nivel'));
  expect(screen.getByText('Explorador curioso')).toBeTruthy();
  expect(within(board).getAllByRole('button')).toHaveLength(6);
 });
});
