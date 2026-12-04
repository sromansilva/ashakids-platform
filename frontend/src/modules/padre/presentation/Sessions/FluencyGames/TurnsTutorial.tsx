import { FamilyGameNotice } from '../FamilyGameNotice';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Flower2, Hourglass, MessageCircle, Volume2 } from 'lucide-react';
import { SoundToggle } from '../shared/WorldJourney';
import { Btn } from '@/shared/presentation/components/common/Btn';
import { voiceKey } from '../gameNarrator';
import { fluencyVoiceFiles } from './fluencyVoiceIndex';
import { useFluencySpeech } from './useFluencySpeech';
import './beat-tutorial.css';
import './turns-tutorial.css';

const intro = 'Acompaña una conversación escuchando y esperando tu turno.';
const steps = ['Escucha lo que cuenta tu amigo.', 'Espera a que termine.', 'Después puedes compartir tu idea.'];
const Icons = [Volume2, Hourglass, MessageCircle];

export function TurnsTutorial({ speech, onBack, onStart }: {
  speech: ReturnType<typeof useFluencySpeech>; onBack: () => void; onStart: () => void;
}) {
  const [step, setStep] = useState<number | null>(null);
  const [notice, setNotice] = useState(false);
  const sequence = useRef(0);
  const audio = useRef<HTMLAudioElement | null>(null);
  const stop = useCallback(() => {
    sequence.current += 1;
    speech.stop();
    if (audio.current) {
      audio.current.onended = null;
      audio.current.onerror = null;
      audio.current.pause();
      audio.current = null;
    }
  }, [speech.stop]);

  const play = useCallback((from: number | null, all: boolean) => {
    stop(); setNotice(false);
    const token = sequence.current;
    const parts = from === null ? [intro, ...steps] : all ? steps.slice(from) : [steps[from]];
    const start = from === null ? -1 : from;
    const next = (index: number) => {
      if (token !== sequence.current) return;
      if (index >= parts.length) { audio.current = null; return; }
      const position = start + index;
      setStep(position < 0 ? null : position);
      const file = fluencyVoiceFiles[voiceKey(parts[index])];
      if (!file || typeof Audio === 'undefined') { setNotice(true); return; }
      const player = new Audio(`/words/voice/fluency-v1/${file}`);
      audio.current = player;
      const failed = () => { if (token === sequence.current) setNotice(true); };
      player.onended = () => next(index + 1);
      player.onerror = failed;
      try { void player.play().catch(failed); } catch { failed(); }
    };
    next(0);
  }, [stop]);

  useEffect(() => {
    play(null, true);
    const hide = () => { if (document.hidden) stop(); };
    document.addEventListener('visibilitychange', hide);
    return () => { stop(); document.removeEventListener('visibilitychange', hide); };
  }, [play, stop]);

  return <main className="beat-tutorial turns-tutorial" aria-label="Tutorial de Pasa el turno">
    <nav className="beat-nav" aria-label="Navegación del mundo">
      <button type="button" className="asha-press asha-press-light" onClick={() => { stop(); onBack(); }}><ArrowLeft/> Volver a los juegos</button>
      <div className="beat-sign"><Flower2/><span>Mundo de Fluidez</span><Flower2/></div>
      <SoundToggle/><button type="button" className="asha-press asha-press-light" onClick={() => play(null, true)}><Volume2/> Escuchar instrucción</button>
    </nav>
    <header className="beat-hero turns-hero">
      <span className="turns-hero-bubbles" aria-hidden="true"><i>•••</i><i>•••</i></span>
      <div><h1 className="font-display">Pasa el turno<span className="turns-title-rays" aria-hidden="true"><i/><i/><i/></span></h1><p>Escuchamos y compartimos.</p></div>
      <img className="beat-hero-puppy" src="/illustrations/fluency-menu/puppy-turns-header.png" alt="Perrito explorador saludando"/>
    </header>
    <section className="beat-panel turns-panel" aria-labelledby="turns-heading">
      <FamilyGameNotice optional/>
      <header className="turns-panel-top">
        <div className="beat-panel-heading"><span>Antes de empezar</span><h2 id="turns-heading" className="font-display">Así se juega: Pasa el turno</h2></div>
        <button type="button" className="beat-listen asha-press asha-press-light" onClick={() => play(0, true)}><Volume2/> Escuchar instrucción</button>
      </header>
      <div className="turns-content">
        <div className="turns-scene"><img src="/illustrations/fluency-menu/turns-conversation.png" alt="Dos amigos comparten una conversación con el perrito explorador"/>
          <p>Escuchamos, esperamos y luego compartimos nuestra idea.</p>
        </div>
        <div className="beat-guide turns-guide"><h3>{intro}</h3>
          <ol>{steps.map((text, index) => {
            const Icon = Icons[index];
            return <li key={text}><button type="button" className={`beat-step beat-step-${index + 1} ${step === index ? 'is-speaking' : ''}`} aria-pressed={step === index} onClick={() => play(index, false)}>
              <span className="beat-number">{index + 1}</span><span className="beat-icon" aria-hidden="true"><Icon/></span><span>{text}</span>
            </button></li>;
          })}</ol>
        </div>
      </div>
      {notice && <p className="turns-audio-notice" role="status">Pulsa «Escuchar instrucción» para escuchar las instrucciones.</p>}
      <footer className="turns-footer"><button type="button" className="beat-listen asha-press asha-press-light" disabled={step === 2} onClick={() => play(step === null ? 0 : step + 1, false)}>Siguiente paso <ArrowRight/></button><Btn variant="cta" size="lg" onClick={() => { stop(); onStart(); }}>¡Vamos a jugar! <ArrowRight/></Btn></footer>
    </section>
  </main>;
}
