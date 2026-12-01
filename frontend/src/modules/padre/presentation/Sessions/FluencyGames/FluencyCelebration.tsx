import { useEffect } from 'react';
import { ArrowLeft, RotateCcw, Sparkles, Star, Volume2 } from 'lucide-react';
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
  const status = saveState === 'saving' ? 'Guardando tu participación…' : saveState === 'saved' ? 'Tu participación fue guardada.' : saveState === 'error' ? 'No pudimos guardar tu participación. Puedes intentarlo otra vez.' : '';
  return <main className="fluency-finish" aria-label="Celebración de la actividad">
    <nav className="fluency-finish-nav"><button type="button" onClick={onBack}><ArrowLeft/> Volver a los juegos</button><img src="/illustrations/fluency-menu/chat-world-sign.png" alt="Mundo de Fluidez"/><button type="button" onClick={() => speech.speak(voice)}><Volume2/> Escuchar a ASHA</button></nav>
    <section className="fluency-finish-panel" aria-labelledby="fluency-finish-title">
      <div className="fluency-finish-top"><span>Ritmo de las Palabras</span><h1 id="fluency-finish-title">¡Buena ronda!</h1><p>¡Lo hiciste genial! Cada palabra es una nueva aventura.</p></div>
      <div className="fluency-finish-content"><div className="fluency-finish-puppy"><div className="fluency-finish-bubble">{item.message}</div><img src="/illustrations/fluency-menu/puppy-explorer.png" alt="Perrito explorador celebrando"/></div>
        <div className="fluency-finish-center"><span className="fluency-finish-tag">Actividad completada</span><div className="fluency-finish-emblem" aria-hidden="true"><Sparkles/><Star/><Sparkles/></div><h2>{item.message}</h2><p>Gracias por compartir a tu propio ritmo.</p><button type="button" className="fluency-finish-listen" onClick={() => speech.speak(voice)}><Volume2/> Escuchar felicitación</button><span className="fluency-finish-spoken">«Todos comparten una idea»</span></div>
        <div className="fluency-finish-art"><img src={`/illustrations/fluency-menu/${item.art}`} alt=""/></div></div>
      <p className="fluency-finish-status" role="status">{status}</p>{saveState === 'error' && <button type="button" className="fluency-finish-retry" onClick={onRetry}>Reintentar guardado</button>}
      <div className="fluency-finish-actions"><button type="button" onClick={onReplay}><RotateCcw/> Volver a jugar</button><button type="button" onClick={onBack}><ArrowLeft/> Volver a los juegos</button></div>
    </section>
  </main>;
}
