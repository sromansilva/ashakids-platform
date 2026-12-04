import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { SoundOddTutorial } from '../../frontend/src/modules/padre/presentation/Sessions/SoundGames/SoundOddTutorial';
import type { SoundAudio } from '../../frontend/src/modules/padre/presentation/Sessions/SoundGames/useSoundAudio';
it('reproduce tres sonidos, permite reintentar y reconoce al distinto', async () => {
 const random = vi.spyOn(Math, 'random').mockReturnValue(0);
 const audio = { muted: false, error: '', play: vi.fn(async () => true), stop: vi.fn(), revision: () => 0 } as unknown as SoundAudio;
 render(<SoundOddTutorial audio={audio} volume={.7} onVolumeChange={vi.fn()} onBack={vi.fn()} onToggleMuted={vi.fn()} onSpeak={vi.fn()} onStart={vi.fn()}/>);
 expect(screen.getByRole('button',{name:'Escuchar y elegir ficha 1'})).toBeDisabled();
 fireEvent.click(screen.getByRole('button',{name:'Escuchar el coro'}));
 await waitFor(()=>expect(screen.getByRole('button',{name:'Escuchar y elegir ficha 1'})).toBeEnabled(),{timeout:3000});
 expect(vi.mocked(audio.play).mock.calls.map(call=>call[0])).toEqual(['dog','cow','cow']);
 fireEvent.click(screen.getByRole('button',{name:'Escuchar y elegir ficha 2'})); await screen.findByText(/Sigamos escuchando/);
 fireEvent.click(screen.getByRole('button',{name:'Escuchar y elegir ficha 1'})); await screen.findByText(/Encontraste el sonido diferente/);
 random.mockRestore();
});
