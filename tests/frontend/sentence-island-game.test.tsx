import { fireEvent, render, screen, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { SentenceIslandGame } from '../../frontend/src/modules/padre/presentation/Sessions/WordGames/SentenceIslandGame';
import { sentenceRounds } from '../../frontend/src/modules/padre/presentation/Sessions/WordGames/wordContent';
import type { WordSpeech } from '../../frontend/src/modules/padre/presentation/Sessions/WordGames/WordParts';

it('permite corregir una frase y cuenta el avance solo cuando está bien', () => {
  const speech = { speak: vi.fn(), stop: vi.fn(), notice: '' } as unknown as WordSpeech;
  render(<SentenceIslandGame speech={speech} mode="gentle" muted={false} volume={0.7} onVolume={()=>{}} onMute={()=>{}} onBack={()=>{}} onRestart={()=>{}} onComplete={()=>{}}/>);
  const phrase = screen.getByText(/Escucha y construye:/).textContent!;
  const round = sentenceRounds.find(item=>phrase.includes(item.phrase))!;
  const choices = within(screen.getByLabelText('Dibujos para construir la frase'));
  fireEvent.click(choices.getByRole('button',{name:round.words[1]}));
  fireEvent.click(choices.getByRole('button',{name:round.words[0]}));
  fireEvent.click(choices.getByRole('button',{name:round.words[2]}));
  fireEvent.click(screen.getByRole('button',{name:'Comprobar frase'}));
  expect(screen.getByRole('status')).toHaveTextContent('Prueba otra vez');
  expect(screen.getByLabelText('0 de 3 frases completadas')).toBeInTheDocument();
  for(let i=0;i<3;i++) fireEvent.click(screen.getByRole('button',{name:'Quitar último vagón'}));
  round.words.forEach(word=>fireEvent.click(choices.getByRole('button',{name:word})));
  fireEvent.click(screen.getByRole('button',{name:'Comprobar frase'}));
  expect(screen.getByLabelText('1 de 3 frases completadas')).toBeInTheDocument();
  expect(speech.speak).toHaveBeenCalledWith(round.phrase);
  fireEvent.click(screen.getByRole('button',{name:/Continuar/}));
  expect(screen.getByLabelText('1 de 3 frases completadas')).toBeInTheDocument();
});
