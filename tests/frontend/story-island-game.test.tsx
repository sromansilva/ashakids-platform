import { fireEvent, render, screen, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { StoryIslandGame } from '../../frontend/src/modules/padre/presentation/Sessions/WordGames/StoryIslandGame';
import type { WordSpeech } from '../../frontend/src/modules/padre/presentation/Sessions/WordGames/WordParts';

it('permite ordenar, intercambiar y devolver escenas antes de registrar el acierto',()=>{
 const speak=vi.fn(),complete=vi.fn();const speech={speak,stop:vi.fn()} as unknown as WordSpeech;
 render(<StoryIslandGame speech={speech} muted={false} volume={.7} onVolume={()=>{}} onMute={()=>{}} onBack={()=>{}} onReset={()=>{}} onComplete={complete} saveState="idle" onRetrySave={()=>{}}/>);
 const select=(name:string)=>fireEvent.click(screen.getByRole('button',{name:new RegExp(name)}));
 const place=(n:number)=>fireEvent.click(screen.getByRole('button',{name:`Colocar dibujo en espacio ${n}`}));
 const check=screen.getByRole('button',{name:'Comprobar historia'});expect(check).toBeDisabled();
 select('Crece una flor');expect(screen.getByRole('button',{name:'Crece una flor'})).toHaveAttribute('aria-pressed','true');place(1);select('Regamos con agua');place(2);select('Plantamos la semilla');place(3);
 fireEvent.click(check);expect(screen.getByText('¡Casi lo tienes! Probemos otro orden.')).toBeInTheDocument();expect(complete).not.toHaveBeenCalled();
 select('Crece una flor');select('Plantamos la semilla');
 const book=screen.getByLabelText('Espacios para ordenar la historia');expect(within(book).getByRole('button',{name:/Plantamos la semilla/})).toBeInTheDocument();
 select('Regamos con agua');select('Regamos con agua');expect(screen.getByRole('button',{name:'Colocar dibujo en espacio 2'})).toBeInTheDocument();select('Regamos con agua');place(2);
 fireEvent.click(check);expect(screen.getByText(/Completaste la historia/)).toBeInTheDocument();expect(complete).not.toHaveBeenCalled();expect(speak).toHaveBeenCalledWith('Primero, plantamos la semilla. Después, regamos con agua. Al final, crece una flor.');
 fireEvent.click(screen.getByRole('button',{name:/Siguiente historia/}));
 for(const [i,label] of ['Guardamos los juguetes','Leemos un cuento','Nos acostamos'].entries()){select(label);place(i+1)}
 fireEvent.click(screen.getByRole('button',{name:'Comprobar historia'}));expect(complete).not.toHaveBeenCalled();
 fireEvent.click(screen.getByRole('button',{name:/Siguiente historia/}));
 for(const [i,label] of ['Lavamos la manzana','La ponemos en la cesta','Compartimos la merienda'].entries()){select(label);place(i+1)}
 fireEvent.click(screen.getByRole('button',{name:'Comprobar historia'}));expect(complete).toHaveBeenCalledTimes(1);expect(screen.getByLabelText('Historias creadas: 3 de 3')).toBeInTheDocument();
});
