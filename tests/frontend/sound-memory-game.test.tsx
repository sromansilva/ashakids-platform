import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { SoundMemory } from '../../frontend/src/modules/padre/presentation/Sessions/SoundGames/SoundMemory';
import type { SoundAudio } from '../../frontend/src/modules/padre/presentation/Sessions/SoundGames/useSoundAudio';
it('muestra seis fichas y permite encontrar tres parejas', async () => {
 const play=vi.fn(async()=>true), audio={muted:false,error:'',play,stop:vi.fn()} as unknown as SoundAudio, done=vi.fn();
 render(<SoundMemory audio={audio} challenge next={vi.fn()} onComplete={done} volume={.7} onVolumeChange={vi.fn()} onToggleMuted={vi.fn()}/>);
 expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuemax','3');
 fireEvent.click(screen.getByRole('button',{name:'Ver una pista'}));
 const ids=Array.from({length:6},(_,i)=>screen.getByRole('button',{name:new RegExp(`^Ficha ${i+1}:`)}).getAttribute('aria-label')!.split(': ')[1]);
 await waitFor(()=>expect(screen.getByRole('button',{name:'Escuchar carta 1'})).toBeEnabled(),{timeout:2500});
 const groups=new Map<string,number[]>(); ids.forEach((id,index)=>groups.set(id,[...(groups.get(id)??[]),index+1]));
 let count=0;for(const pair of groups.values()){fireEvent.click(screen.getByRole('button',{name:`Escuchar carta ${pair[0]}`}));await waitFor(()=>expect(screen.getByRole('button',{name:`Escuchar carta ${pair[1]}`})).toBeEnabled());fireEvent.click(screen.getByRole('button',{name:`Escuchar carta ${pair[1]}`}));count++;await waitFor(()=>expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow',String(count)));}
 expect(done).toHaveBeenCalledTimes(1);expect(screen.getByText('¡Encontraste las parejas sonoras!')).toBeInTheDocument();
});

it('oculta automáticamente dos fichas distintas después de escuchar ambas', async () => {
 const play=vi.fn(async()=>true), audio={muted:false,error:'',play,stop:vi.fn()} as unknown as SoundAudio;
 render(<SoundMemory audio={audio} challenge next={vi.fn()} onComplete={vi.fn()} volume={.7} onVolumeChange={vi.fn()} onToggleMuted={vi.fn()}/>);
 fireEvent.click(screen.getByRole('button',{name:'Ver una pista'}));
 const ids=Array.from({length:6},(_,i)=>screen.getByRole('button',{name:new RegExp(`^Ficha ${i+1}:`)}).getAttribute('aria-label')!.split(': ')[1]);
 const second=ids.findIndex(id=>id!==ids[0])+1;
 await waitFor(()=>expect(screen.getByRole('button',{name:'Escuchar carta 1'})).toBeEnabled(),{timeout:2500});
 fireEvent.click(screen.getByRole('button',{name:'Escuchar carta 1'}));
 await waitFor(()=>expect(screen.getByRole('button',{name:`Escuchar carta ${second}`})).toBeEnabled());
 fireEvent.click(screen.getByRole('button',{name:`Escuchar carta ${second}`}));
 await waitFor(()=>expect(screen.getByText('¡Escuchemos otra vez!')).toBeInTheDocument());
 expect(play).toHaveBeenCalledTimes(2);
 await waitFor(()=>expect(screen.getByRole('button',{name:'Escuchar carta 1'})).toBeEnabled(),{timeout:2500});
});
