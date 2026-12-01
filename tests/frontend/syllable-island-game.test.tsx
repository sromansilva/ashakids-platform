import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { SyllableIslandGame } from '../../frontend/src/modules/padre/presentation/Sessions/WordGames/SyllableIslandGame';
import type { WordSpeech } from '../../frontend/src/modules/padre/presentation/Sessions/WordGames/WordParts';
vi.mock('../../frontend/src/modules/padre/presentation/Sessions/WordGames/useSyllableAudio',()=>({useSyllableAudio:()=>({phase:'idle',level:0,url:'',message:'',start:vi.fn(),stop:vi.fn(),finishRecording:vi.fn(),discardRecording:vi.fn()})}));
it('permite corregir palmadas manuales y desbloquea el segundo nivel al completar tres palabras',()=>{
 const speech={speak:vi.fn(),stop:vi.fn(),setVolume:vi.fn(),notice:''} as unknown as WordSpeech;
 render(<SyllableIslandGame speech={speech} mode="challenge" muted={false} volume={.7} onVolume={()=>{}} onMute={()=>{}} onBack={()=>{}} onComplete={()=>{}}/>);
 expect(screen.getByRole('button',{name:/Nivel 2:/})).toBeDisabled();
 for(let round=0;round<3;round++){
  fireEvent.click(screen.getByRole('button',{name:'Comprobar palmadas'}));expect(screen.getByText(/casi lo tienes/i)).toBeInTheDocument();
  let tries=0;while(!screen.queryByText(/¡Excelente!/i)&&tries++<3){fireEvent.click(screen.getByRole('button',{name:'Añadir palmada'}));fireEvent.click(screen.getByRole('button',{name:'Comprobar palmadas'}));}
  expect(screen.getByText(/¡Excelente!/i)).toBeInTheDocument();fireEvent.click(screen.getByRole('button',{name:'Continuar'}));
 }
 expect(screen.getByRole('button',{name:/Nivel 2:/})).toBeEnabled();expect(screen.getByText('¡Nivel completado!')).toBeInTheDocument();
});
