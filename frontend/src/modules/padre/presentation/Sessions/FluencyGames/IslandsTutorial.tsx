import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Flower2, Heart, Volume2 } from 'lucide-react';
import { SoundToggle } from '../shared/WorldJourney';
import { useFluencySpeech } from './useFluencySpeech';
import { fluencyVoiceFiles } from './fluencyVoiceIndex';
import { voiceKey } from '../gameNarrator';
import './beat-tutorial.css';
import './islands-tutorial.css';

const steps = ['Mira la frase y sus dos ideas.', 'Pon una isla entre las ideas.', 'Cruza cuando estés listo.'];
const welcomeText = 'Hola. Bienvenido al Ritmo de las Palabras. Aquí compartimos ideas a nuestro propio ritmo.';
const intro = 'Descubre dónde una idea termina y otra puede comenzar.';
const artwork = '/illustrations/fluency-menu/';

export function IslandsTutorial({ speech, onBack, onStart }: {
  speech: ReturnType<typeof useFluencySpeech>; onBack: () => void; onStart: () => void;
}) {
  const [activeStep, setActiveStep] = useState<number | null>(null);
  const [audioUnavailable, setAudioUnavailable] = useState(false);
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
    setActiveStep(null);
  }, [speech.stop]);

  const narrate = useCallback((welcome: boolean) => {
    stop();
    setAudioUnavailable(false);
    const token = sequence.current;
    const parts = welcome ? [welcomeText, intro, ...steps] : steps;
    const play = (index: number) => {
      if (token !== sequence.current) return;
      if (index >= parts.length) { setActiveStep(null); return; }
      setActiveStep(welcome ? (index >= 2 && index <= 4 ? index - 2 : null) : index);
      const file = fluencyVoiceFiles[voiceKey(parts[index])];
      if (!file || typeof Audio === 'undefined') { setActiveStep(null); setAudioUnavailable(true); return; }
      const player = new Audio(`/words/voice/fluency-v1/${file}`);
      audio.current = player;
      const failed = () => {
        if (token === sequence.current) { setActiveStep(null); setAudioUnavailable(true); }
      };
      player.onended = () => { if (token === sequence.current) { audio.current = null; play(index + 1); } };
      player.onerror = failed;
      try { void player.play().catch(failed); } catch { failed(); }
    };
    play(0);
  }, [stop]);

  useEffect(() => {
    narrate(true);
    const hide = () => { if (document.hidden) stop(); };
    document.addEventListener('visibilitychange', hide);
    return () => {
      sequence.current += 1;
      speech.stop();
      if (audio.current) { audio.current.onended = null; audio.current.onerror = null; audio.current.pause(); audio.current = null; }
      document.removeEventListener('visibilitychange', hide);
    };
  }, [narrate, speech.stop, stop]);

  return <main className="beat-tutorial islands-tutorial" aria-label="Tutorial de Islas para hacer una pausa">
    <nav className="beat-nav" aria-label="Navegación del mundo">
      <button type="button" onClick={() => { stop(); onBack(); }}><ArrowLeft/> Volver a los juegos</button>
      <div className="beat-sign"><Flower2/><span>Mundo de Fluidez</span><Flower2/></div>
      <SoundToggle/><button type="button" onClick={() => narrate(true)}><Volume2/> Escuchar instrucción</button>
    </nav>
    <header className="islands-hero">
      <img src={artwork + 'islands.webp'} alt="" />
      <div><h1>Islas para hacer una pausa</h1><p>Un pequeño espacio entre ideas</p></div>
    </header>
    <section className="beat-panel islands-panel" aria-labelledby="islands-heading">
      <header className="beat-panel-heading"><span>Antes de empezar</span><h2 id="islands-heading">Así se juega: Islas para hacer una pausa</h2></header>
      <div className="islands-content">
        <div className="islands-art">
          <img className="islands-scene" src={artwork + 'islands-puppy-scene.png'} alt="Perrito explorador junto a dos islas y una bandera" />
        </div>
        <div className="beat-guide islands-guide">
          <h3>Descubre dónde una idea termina y otra puede comenzar.</h3>
          <ol>{steps.map((step, index) => <li key={step} className={`beat-step beat-step-${index + 1} ${activeStep === index ? 'is-speaking' : ''}`}>
            <span className="beat-number">{index + 1}</span>
            <span className="beat-icon" aria-hidden="true">{index === 0
              ? <span className="islands-bubbles"><i>•••</i><i>•••</i></span>
              : <img src={artwork + (index === 1 ? 'islands.webp' : 'bridge.webp')} alt=""/>}</span>
            <span>{step}</span>
          </li>)}</ol>
        </div>
      </div>
      <footer className="beat-footer islands-footer">
        <p><Heart fill="currentColor"/> Escucha y disfruta. Puedes hacerlo a tu propio ritmo.</p>
        <div><button type="button" className="beat-listen" onClick={() => narrate(false)}><Volume2/> Escuchar instrucción</button>
          <button type="button" className="beat-start" onClick={() => { stop(); onStart(); }}>¡Vamos a jugar! <ArrowRight/></button></div>
      </footer>
      {audioUnavailable && <p className="islands-audio-notice" role="status">Pulsa «Escuchar instrucción» para escuchar la bienvenida.</p>}
    </section>
  </main>;
}
