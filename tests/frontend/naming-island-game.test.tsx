import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { NamingIslandRound, similarity } from '../../frontend/src/modules/padre/presentation/Sessions/WordGames/NamingIslandRound';
import type { WordSpeech } from '../../frontend/src/modules/padre/presentation/Sessions/WordGames/WordParts';

it('calcula similitud textual sin sustituir el texto reconocido',()=>{
  expect(similarity('Perro','Pero')).toBe(80);
  expect(similarity('Árbol','arbol')).toBe(100);
  expect(similarity('Perro','')).toBe(0);
});
it('muestra espera y permite continuar sin inventar una transcripción',()=>{
  const next=vi.fn();
  const speech={speak:vi.fn(),stop:vi.fn(),notice:''} as unknown as WordSpeech;
  render(<NamingIslandRound target="dog" speech={speech} muted={false} patientId={1} saving={false} solved={false} onFinish={next} onAdvance={()=>{}}/>);
  expect(screen.getByText('Tu transcripción aparecerá aquí')).toBeInTheDocument();
  expect(screen.getByText('Puedes jugar a tu ritmo.')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button',{name:/Siguiente palabra/}));
  expect(next).toHaveBeenCalledWith(false);
});
