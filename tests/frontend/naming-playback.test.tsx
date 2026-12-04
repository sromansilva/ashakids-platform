import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { NamingIslandRound } from '../../frontend/src/modules/padre/presentation/Sessions/WordGames/NamingIslandRound';
import type { WordSpeech } from '../../frontend/src/modules/padre/presentation/Sessions/WordGames/WordParts';

vi.mock('../../frontend/src/modules/padre/presentation/Sessions/WordGames/useWordRecorder',()=>({useWordRecorder:()=>({phase:'error',busy:false,message:'No se pudo transcribir.',result:null,recordingUrl:'blob:recording',elapsed:3,levels:Array(24).fill(0),start:vi.fn(),stop:vi.fn(),cancel:vi.fn()})}));
it('permite reproducir la grabación aunque falle la transcripción y respeta el volumen',async()=>{
  const play=vi.spyOn(HTMLMediaElement.prototype,'play').mockResolvedValue();
  const speech={speak:vi.fn(),stop:vi.fn(),notice:''} as unknown as WordSpeech;
  const props={target:'dog' as const,speech,muted:false,volume:.4,patientId:1,saving:false,solved:false,onFinish:vi.fn(),onAdvance:vi.fn()};
  const view=render(<NamingIslandRound {...props}/>);
  const player=screen.getByLabelText('Reproductor de mi grabación') as HTMLAudioElement;
  expect(player.volume).toBe(.4);
  fireEvent.click(screen.getByRole('button',{name:'Escuchar mi grabación'}));
  await waitFor(()=>expect(play).toHaveBeenCalled());
  view.rerender(<NamingIslandRound {...props} muted/>);
  expect(player.muted).toBe(true);
  fireEvent.click(screen.getByRole('button',{name:'Escuchar mi grabación'}));
  expect(screen.getByRole('status')).toHaveTextContent('Activa el sonido');
  play.mockRestore();
});
it('informa cuando el navegador rechaza la reproducción',async()=>{
  const play=vi.spyOn(HTMLMediaElement.prototype,'play').mockRejectedValue(new Error('play failed'));
  const speech={speak:vi.fn(),stop:vi.fn(),notice:''} as unknown as WordSpeech;
  render(<NamingIslandRound target="dog" speech={speech} muted={false} patientId={1} saving={false} solved={false} onFinish={()=>{}} onAdvance={()=>{}}/>);
  fireEvent.click(screen.getByRole('button',{name:'Escuchar mi grabación'}));
  expect(await screen.findByText(/No se pudo reproducir la grabación/)).toBeInTheDocument();
  play.mockRestore();
});
