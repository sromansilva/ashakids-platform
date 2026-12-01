import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { WordWorld } from '../../frontend/src/modules/padre/presentation/Sessions/WordGames/WordWorld';

it('abre el tutorial y el juego sin contenedores duplicados ni volumen inválido',()=>{
  const {container}=render(<WordWorld patientId={1} birthDate="2020-01-01" back={vi.fn()} legacy={vi.fn()}/>);
  fireEvent.click(screen.getByRole('button',{name:'Jugar Nombra el dibujo'}));
  expect(screen.getByRole('region',{name:'Tutorial: Nombra el dibujo'})).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button',{name:'¡Vamos a jugar!'}));
  expect(screen.getByRole('region',{name:'Juego: Nombra el dibujo'})).toBeInTheDocument();
  expect(screen.getAllByRole('button',{name:'Volver a los juegos'})).toHaveLength(1);
  expect(screen.getByRole('slider',{name:'Volumen general'})).toHaveValue('70');
  expect(container).not.toHaveTextContent('NaN');
  expect(container.querySelector('.word-world')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button',{name:'Volver a los juegos'}));
  expect(screen.getByRole('button',{name:'Jugar Nombra el dibujo'})).toBeInTheDocument();
});
