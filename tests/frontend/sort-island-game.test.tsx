import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { SortIslandGame } from '../../frontend/src/modules/padre/presentation/Sessions/WordGames/SortIslandGame';
import { words, type WordId } from '../../frontend/src/modules/padre/presentation/Sessions/WordGames/wordContent';
import type { WordSpeech } from '../../frontend/src/modules/padre/presentation/Sessions/WordGames/WordParts';

afterEach(()=>vi.useRealTimers());
it('permite reintentar y completar los cuatro niveles sin duplicar aciertos',()=>{
 vi.useFakeTimers();const complete=vi.fn();const speech={speak:vi.fn(),stop:vi.fn()} as unknown as WordSpeech;
 render(<SortIslandGame speech={speech} muted={false} volume={.7} onVolume={()=>{}} onMute={()=>{}} onBack={()=>{}} onComplete={complete}/>);
 const labels:Record<string,string>={animal:'Animales',fruta:'Frutas',juguete:'Juguetes',transporte:'Transportes',ropa:'Prendas de vestir'};
 for(let level=0;level<4;level++){
  for(let i=0;i<4+2*level;i++){
   const object=screen.getByRole('button',{name:/Escuchar o arrastrar/});const name=object.getAttribute('aria-label')!.replace('Escuchar o arrastrar ','');const id=(Object.keys(words) as WordId[]).find(key=>words[key].name===name)!;
   fireEvent.click(object);expect(object).toHaveAttribute('aria-pressed','true');
   if(level===0&&i===0){const wrong=words[id].category==='animal'?'Frutas':'Animales';fireEvent.click(screen.getByRole('button',{name:new RegExp(`^${wrong}`)}));act(()=>vi.advanceTimersByTime(450));expect(screen.getByText(/Dibujos ordenados: 0\s*\/\s*4/)).toBeInTheDocument();}
   if(level===0&&i===0) fireEvent.click(object);
   fireEvent.click(screen.getByRole('button',{name:new RegExp(`^${labels[words[id].category]}`)}));act(()=>vi.advanceTimersByTime(650));
  }
  if(level<3)fireEvent.click(screen.getByRole('button',{name:/Siguiente nivel/}));
 }
 expect(screen.getByText('¡Lo lograste!')).toBeInTheDocument();expect(screen.getByText('Clasificaste 28 dibujos.')).toBeInTheDocument();expect(complete).toHaveBeenCalledTimes(1);
});
