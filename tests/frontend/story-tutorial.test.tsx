import { existsSync } from 'node:fs';
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { StoryTutorial } from '../../frontend/src/modules/padre/presentation/Sessions/WordGames/StoryTutorial';
import { wordVoiceFiles } from '../../frontend/src/modules/padre/presentation/Sessions/WordGames/wordVoiceIndex';
import { voiceKey } from '../../frontend/src/modules/padre/presentation/Sessions/WordGames/wordNarrator';
import type { WordSpeech } from '../../frontend/src/modules/padre/presentation/Sessions/WordGames/WordParts';

it('reproduce instrucciones disponibles y permite comenzar sin una práctica',()=>{
 const speak=vi.fn(),start=vi.fn();const speech={speak} as unknown as WordSpeech;
 render(<StoryTutorial speech={speech} muted={false} volume={.7} onVolume={()=>{}} onMute={()=>{}} onBack={()=>{}} onStart={start}/>);
 expect(screen.getByRole('heading',{name:/mira las imágenes/i})).toBeInTheDocument();
 fireEvent.click(screen.getByRole('button',{name:'Escuchar instrucción'}));
 const file=wordVoiceFiles[voiceKey(speak.mock.calls[0][0])];expect(file).toBeTruthy();expect(existsSync(`public/words/voice/v106/${file}`)).toBe(true);
 fireEvent.click(screen.getByRole('button',{name:'¡Vamos a jugar!'}));expect(start).toHaveBeenCalledOnce();
});
