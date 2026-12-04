import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Flower2, MessageCircle, Repeat2, Volume2 } from 'lucide-react';
import { SoundToggle } from '../shared/WorldJourney';
import { voiceKey } from '../gameNarrator';
import { fluencyVoiceFiles } from './fluencyVoiceIndex';
import { useFluencySpeech } from './useFluencySpeech';
import './beat-tutorial.css';
import './turns-tutorial.css';
import './echo-tutorial.css';

const intro = 'Acompaña una frase corta siguiendo sus burbujas.';
const steps = ['Escucha la frase completa.', 'Toca cada burbuja en orden.', 'Repite si quieres, sin apuro.'];
const words = ['Hoy', 'fui al', 'parque'];
const icons = [Volume2, MessageCircle, Repeat2];

export function EchoTutorial({ speech, onBack, onStart }: { speech: ReturnType<typeof useFluencySpeech>; onBack: () => void; onStart: () => void }) {
  const [step, setStep] = useState(0);
  const [bubble, setBubble] = useState(-1);
  const [notice, setNotice] = useState(false);
  const player = useRef<HTMLAudioElement | null>(null);
  const run = useRef(0);
  const stop = useCallback(() => {
    run.current++;
    speech.stop();
    if (player.current) { player.current.onended = null; player.current.onerror = null; player.current.ontimeupdate = null; player.current.pause(); player.current = null; }
    setBubble(-1);
  }, [speech.stop]);
  const play = useCallback((start: number, continuous: boolean) => {
    stop(); setNotice(false);
    const token = run.current;
    const next = (index: number) => {
      if (run.current !== token || index > 2) return;
      setStep(index); setBubble(index === 2 ? 3 : index === 0 ? -1 : 0);
      const file = fluencyVoiceFiles[voiceKey(steps[index])];
      if (!file) { setNotice(true); return; }
      const audio = new Audio(`/words/voice/fluency-v1/${file}`); player.current = audio;
      audio.ontimeupdate = () => { if (index === 1 && audio.duration) setBubble(Math.min(2, Math.floor(audio.currentTime / audio.duration * 3))); };
      audio.onended = () => {
        player.current = null;
        if ((index === 0 || index === 2) && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined') {
          const voice = window.speechSynthesis.getVoices().find(item => /^es[-_]/i.test(item.lang) && /female|mujer|dalia|sabina|helena|paloma|paulina|camila|elvira|google español/i.test(item.name));
          if (voice) {
            const phrase = new SpeechSynthesisUtterance('Hoy fui al parque.'); phrase.lang = voice.lang; phrase.voice = voice; phrase.rate = .85;
            phrase.onboundary = event => { if (run.current === token && index === 0) setBubble(event.charIndex < 4 ? 0 : event.charIndex < 11 ? 1 : 2); };
            phrase.onend = () => { if (run.current === token) { setBubble(index === 2 ? 3 : -1); if (continuous) next(index + 1); } };
            phrase.onerror = () => { if (run.current === token && continuous) next(index + 1); };
            window.speechSynthesis.speak(phrase); return;
          }
        }
        setBubble(index === 2 ? 3 : -1); if (continuous) next(index + 1);
      };
      audio.onerror = () => setNotice(true);
      void audio.play().catch(() => { if (run.current === token) setNotice(true); });
    };
    next(start);
  }, [stop]);
  useEffect(() => { play(0, true); const hide = () => { if (document.hidden) stop(); }; document.addEventListener('visibilitychange', hide); return () => { stop(); document.removeEventListener('visibilitychange', hide); }; }, [play, stop]);
  return <main className="beat-tutorial turns-tutorial echo-tutorial" aria-label="Tutorial de Eco de palabras">
    <nav className="beat-nav" aria-label="Navegación del mundo"><button type="button" onClick={() => { stop(); onBack(); }}><ArrowLeft/> Volver a los juegos</button><div className="beat-sign"><Flower2/><span>Mundo de Fluidez</span><Flower2/></div><SoundToggle/><button type="button" onClick={() => player.current ? stop() : play(0, true)}><Volume2/> Escuchar instrucción</button></nav>
    <header className="beat-hero turns-hero echo-hero"><span className="turns-hero-bubbles" aria-hidden="true"><i>•••</i><i>•••</i></span><div><h1>Eco de palabras<span className="turns-title-rays" aria-hidden="true"><i/><i/><i/></span></h1><p>Una frase salta de burbuja en burbuja.</p></div><img className="beat-hero-puppy" src="/illustrations/fluency-menu/puppy-turns-header.png" alt="Perrito explorador saludando"/></header>
    <section className="beat-panel turns-panel echo-panel" aria-labelledby="echo-heading"><header className="turns-panel-top"><div className="beat-panel-heading"><span>Antes de empezar</span><h2 id="echo-heading">Así se juega: Eco de palabras</h2></div><button type="button" className="beat-listen" onClick={() => play(0, true)}><Volume2/> Escuchar instrucción</button></header>
      <div className="turns-content echo-content"><div className="turns-scene echo-scene"><div className="echo-illustration"><img src="/illustrations/fluency-menu/puppy-turns-header.png" alt="Perrito explorador siguiendo una frase"/><div className="echo-trail" aria-hidden="true"/>{words.map((word, index) => <span key={word} className={`echo-bubble echo-bubble-${index} ${bubble === index || bubble === 3 ? 'is-lit' : ''}`}>{word}</span>)}</div><p>Sigue las burbujas y repite la frase completa.</p></div>
        <div className="beat-guide turns-guide echo-guide"><h3>{intro}</h3><ol>{steps.map((text, index) => { const Icon = icons[index]; return <li key={text}><button type="button" className={`beat-step beat-step-${index + 1} ${step === index ? 'is-speaking' : ''}`} aria-pressed={step === index} onClick={() => play(index, false)}><span className="beat-number">{index + 1}</span><span className="beat-icon" aria-hidden="true"><Icon/></span><span>{text}</span></button></li>; })}</ol></div></div>
      {notice && <p className="turns-audio-notice" role="status">Pulsa «Escuchar instrucción» para escuchar las instrucciones.</p>}
      <footer className="turns-footer echo-footer"><button type="button" className="beat-listen" disabled={step === 0} onClick={() => play(step - 1, false)}>Atrás</button><button type="button" className="beat-listen" disabled={step === 2} onClick={() => play(step + 1, false)}>Siguiente paso <ArrowRight/></button><button type="button" className="beat-start" onClick={() => { stop(); onStart(); }}>¡Vamos a jugar! <ArrowRight/></button></footer>
    </section>
  </main>;
}
