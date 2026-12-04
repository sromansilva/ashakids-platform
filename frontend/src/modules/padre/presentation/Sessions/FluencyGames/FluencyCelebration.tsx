import { useEffect } from 'react';
import { ArrowLeft, Volume2 } from 'lucide-react';
import { SoundToggle, WorldCelebration } from '../shared/WorldJourney';
import type { FluencyGameId } from './fluencyContent';
import { useFluencySpeech } from './useFluencySpeech';
import './fluency-celebration.css';

const celebration: Record<FluencyGameId, { message: string; art: string }> = {
  beat: { message: '¡Qué bien seguiste el ritmo!', art: 'beat.webp' },
  islands: { message: '¡Encontraste tu propio ritmo!', art: 'islands.webp' },
  turns: { message: '¡Qué bien escuchaste a tu amigo!', art: 'turns.webp' },
  echo: { message: '¡Tus palabras hicieron un gran eco!', art: 'echo.webp' },
  chat: { message: '¡Qué bonita conversación!', art: 'chat.webp' },
  wordpath: { message: '¡Llegaste a tu meta, a tu ritmo!', art: 'wordpath.webp' },
  round: { message: '¡Todos compartimos nuestro turno!', art: 'round.webp' },
  story: { message: '¡Qué bonito cuento compartieron!', art: 'chat.webp' },
  listen: { message: '¡Qué bonito es escuchar y compartir!', art: 'turns.webp' },
  train: { message: '¡Cada idea encontró su lugar!', art: 'train.webp' },
  bridge: { message: '¡Uniste tus ideas a tu ritmo!', art: 'bridge.webp' },
};

const voice = 'Todos comparten una idea.';
export function FluencyCelebration({ gameId, speech, saveState, onRetry, onReplay, onBack }: {
  gameId: FluencyGameId; speech: ReturnType<typeof useFluencySpeech>;
  saveState: 'idle' | 'saving' | 'saved' | 'error'; onRetry: () => void; onReplay: () => void; onBack: () => void;
}) {
  const item = celebration[gameId];
  useEffect(() => { speech.speak(voice); return () => speech.stop(); }, [speech.speak, speech.stop]);
  return <main className="fluency-finish" aria-label="Celebración de la actividad">
    <nav className="fluency-finish-nav" aria-label="Navegación de celebración">
      <button type="button" className="fluency-finish-back" onClick={onBack} aria-label="Volver a los juegos"><ArrowLeft aria-hidden="true"/><span className="fluency-finish-back-full">Volver a los juegos</span><span className="fluency-finish-back-short" aria-hidden="true">Volver</span></button>
      <img src="/illustrations/fluency-menu/chat-world-sign.png" alt="Mundo de Fluidez"/>
      <div className="fluency-finish-nav-sound">
        <SoundToggle/>
        <button type="button" className="fluency-finish-nav-listen" onClick={() => speech.speak(voice)} aria-label="Escuchar instrucción" title="Escuchar instrucción"><Volume2 aria-hidden="true"/><span className="fluency-finish-nav-label">Escuchar instrucción</span></button>
      </div>
    </nav>
    <WorldCelebration
      title="¡Buena ronda!"
      message={item.message}
      subtitle="Gracias por compartir a tu propio ritmo."
      state={saveState}
      retry={onRetry}
      replay={onReplay}
      back={onBack}
      extras={<>
        <div className="fluency-finish-art"><img src={`/illustrations/fluency-menu/${item.art}`} alt=""/></div>
        <button type="button" className="fluency-finish-listen asha-press asha-press-light" onClick={() => speech.speak(voice)}><Volume2/> Escuchar felicitación</button>
      </>}
    />
  </main>;
}
