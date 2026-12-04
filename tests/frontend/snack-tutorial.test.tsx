import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { SnackTutorial } from '../../frontend/src/modules/padre/presentation/Sessions/WordGames/SnackTutorial';
import type { WordSpeech } from '../../frontend/src/modules/padre/presentation/Sessions/WordGames/WordParts';
import { wordVoiceFiles } from '../../frontend/src/modules/padre/presentation/Sessions/WordGames/wordVoiceIndex';
import { voiceKey } from '../../frontend/src/modules/padre/presentation/Sessions/WordGames/wordNarrator';
it('narra instrucciones existentes y permite empezar sin una actividad previa',()=>{
 const speak=vi.fn(),start=vi.fn();const speech={speak,stop:vi.fn(),notice:''} as unknown as WordSpeech;
 render(<SnackTutorial speech={speech} muted={false} volume={.7} onVolume={()=>{}} onMute={()=>{}} onBack={()=>{}} onStart={start}/>);
 expect(screen.getAllByRole('article')).toHaveLength(3);
 fireEvent.click(screen.getByRole('button',{name:'Escuchar instrucción'}));expect(wordVoiceFiles[voiceKey(speak.mock.calls[0][0])]).toBeTruthy();
 fireEvent.click(screen.getByRole('button',{name:'¡Vamos a jugar!'}));expect(start).toHaveBeenCalledOnce();
});
