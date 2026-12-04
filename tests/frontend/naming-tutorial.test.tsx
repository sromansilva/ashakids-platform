import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { NamingTutorial } from '../../frontend/src/modules/padre/presentation/Sessions/WordGames/NamingTutorial';
import type { WordSpeech } from '../../frontend/src/modules/padre/presentation/Sessions/WordGames/WordParts';

it('narra las instrucciones y entra al juego sin solicitar el micrófono', () => {
  const speech = { speak: vi.fn(), stop: vi.fn(), notice: '' } as unknown as WordSpeech;
  const start = vi.fn();
  const getUserMedia = vi.fn();
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia } });
  const view = render(<NamingTutorial speech={speech} mode="gentle" muted={false} volume={0.7} onVolume={()=>{}} onMute={()=>{}} onBack={()=>{}} onStart={start}/>);
  expect(screen.getByText('Primeros pasos')).toBeInTheDocument();
  expect(screen.getByText('Pulsa el micrófono y di la palabra.')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button',{name:'Escuchar instrucción'}));
  expect(speech.speak).toHaveBeenCalledWith(expect.stringContaining('Escucha tu grabación'), expect.any(Function));
  fireEvent.click(screen.getByRole('button',{name:'Detener narración'}));
  fireEvent.click(screen.getByRole('button',{name:'¡Vamos a jugar!'}));
  expect(start).toHaveBeenCalledTimes(1);
  expect(getUserMedia).not.toHaveBeenCalled();
  view.unmount();
  expect(speech.stop).toHaveBeenCalled();
});
