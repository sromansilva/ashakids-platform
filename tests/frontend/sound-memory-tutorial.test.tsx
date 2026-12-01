import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { SoundTutorialScene } from '../../frontend/src/modules/padre/presentation/Sessions/SoundGames/SoundTutorialScene';
import type { SoundAudio } from '../../frontend/src/modules/padre/presentation/Sessions/SoundGames/useSoundAudio';
it('escucha y encuentra parejas en la práctica de memoria', async () => {
 const audio={muted:false,loading:false,active:null,error:'',play:vi.fn(async()=>true),stop:vi.fn()} as unknown as SoundAudio;
 render(<SoundTutorialScene gameId="memory" audio={audio} step={0} onStepChange={vi.fn()} onComplete={vi.fn()}/>);
 fireEvent.click(screen.getByRole('button',{name:'Voltear ficha 1'}));
 await waitFor(()=>expect(screen.getByRole('button',{name:'Voltear ficha 3'})).toBeEnabled());
 fireEvent.click(screen.getByRole('button',{name:'Voltear ficha 3'}));
 await waitFor(()=>expect(screen.getByText('¡Encontraste una pareja! Busca la siguiente.')).toBeInTheDocument());
 expect(audio.play).toHaveBeenCalledTimes(2);
 fireEvent.click(screen.getByRole('button',{name:/Repetir demostración/}));
 expect(screen.getByRole('button',{name:'Voltear ficha 1'})).toBeEnabled();
});

it('vuelve a ocultar las fichas distintas después de escuchar ambas', async () => {
 const audio={muted:false,loading:false,active:null,error:'',play:vi.fn(async()=>true),stop:vi.fn()} as unknown as SoundAudio;
 render(<SoundTutorialScene gameId="memory" audio={audio} step={0} onStepChange={vi.fn()} onComplete={vi.fn()}/>);
 fireEvent.click(screen.getByRole('button',{name:'Voltear ficha 1'}));
 await waitFor(()=>expect(screen.getByText('Toca otra ficha y escucha si suena igual.')).toBeInTheDocument());
 fireEvent.click(screen.getByRole('button',{name:'Voltear ficha 2'}));
 await waitFor(()=>expect(screen.getByText('¡Escuchemos otra vez!')).toBeInTheDocument());
 expect(audio.play).toHaveBeenCalledTimes(2);
 await waitFor(()=>expect(screen.getByRole('button',{name:'Voltear ficha 1'})).toBeEnabled(),{timeout:2500});
 expect(screen.getByText('Inténtalo otra vez: toca una ficha.')).toBeInTheDocument();
});

