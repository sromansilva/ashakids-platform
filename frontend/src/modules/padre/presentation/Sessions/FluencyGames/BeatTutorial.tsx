import { NarratorNotice } from '../shared/NarratorNotice';
import { FamilyGameNotice } from '../FamilyGameNotice';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, AudioLines, Ear, FastForward, Flower2, Heart, Volume2 } from 'lucide-react';
import { SoundToggle } from '../shared/WorldJourney';
import { useFluencySpeech } from './useFluencySpeech';
import './beat-tutorial.css';

const steps = ['Escucha la palabra completa.', 'Escucha o practica sus trocitos.', 'Continúa cuando estés listo.'];
const welcome = 'Hola. Bienvenido al Ritmo de las Palabras. Aquí compartimos ideas a nuestro propio ritmo.';
const instructions = 'Escucha las palabras y juega con sus trocitos.';
const puppy = '/illustrations/fluency-menu/puppy-explorer.png';
const puppyDrum = '/illustrations/fluency-menu/puppy-drum.png';
const drum = '/words/island/drum.webp';

export function BeatTutorial({ speech, onBack, onStart }: { speech: ReturnType<typeof useFluencySpeech>; onBack: () => void; onStart: () => void }) {
  const [activeStep, setActiveStep] = useState<number | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const sequence = useRef(0);
  const stop = () => { sequence.current++; speech.stop(); window.speechSynthesis?.cancel(); setActiveStep(null); };
  useEffect(() => {
    speech.speak(welcome);
    return () => { sequence.current++; speech.stop(); window.speechSynthesis?.cancel(); };
  }, [speech.speak, speech.stop]);

  function narrate(parts: string[], highlight: boolean) {
    stop(); setUnavailable(false);
    const token = sequence.current;
    const play = (index: number) => {
      if (token !== sequence.current) return;
      if (index >= parts.length) { setActiveStep(null); return; }
      setActiveStep(highlight ? index : null);
      const next = () => play(index + 1);
      speech.speak(parts[index], next);
    };
    play(0);
  }

  return <main className="beat-tutorial" aria-label="Tutorial de Tambor de sílabas">
    <nav className="beat-nav" aria-label="Navegación del mundo">
      <button onClick={() => { stop(); onBack(); }}><ArrowLeft/> Volver a los juegos</button>
      <div className="beat-sign"><Flower2/><span>Mundo de Fluidez</span><Flower2/></div>
      <SoundToggle/><button onClick={() => narrate([welcome], false)}><Volume2/> Escuchar instrucción</button>
    </nav>
    <header className="beat-hero">
      <img className="beat-hero-drum" src={drum} alt=""/>
      <div><h1>Tambor de sílabas</h1><p>Escucha cómo suenan las palabras por partes</p></div>
      <img className="beat-hero-puppy" src={puppy} alt="Perrito explorador saludando"/>
    </header>
    <section className="beat-panel" aria-labelledby="beat-heading">
      <FamilyGameNotice optional/>
      <header className="beat-panel-heading"><span>Antes de empezar</span><h2 id="beat-heading">Así se juega: Tambor de sílabas</h2></header>
      <div className="beat-content">
        <div className="beat-art">
          <img className="beat-puppy-drum" src={puppyDrum} alt="Perrito explorador tocando el tambor"/>
        </div>
        <div className="beat-guide"><h3>¡Escucha y descubre el ritmo de las palabras!</h3>
          <ol>{steps.map((step, index) => <li key={step} className={`beat-step beat-step-${index + 1} ${activeStep === index ? 'is-speaking' : ''}`}><span className="beat-number">{index + 1}</span><span className="beat-icon" aria-hidden="true">{index === 0 ? <Ear/> : index === 1 ? <img src={drum} alt=""/> : <FastForward/>}</span><span>{step}</span></li>)}</ol>
        </div>
      </div>
      <footer className="beat-footer"><p><Heart fill="currentColor"/> Escucha y disfruta. Puedes hacerlo a tu propio ritmo.</p><div><button className="beat-listen" onClick={() => narrate([instructions], false)}><Volume2/> Escuchar instrucción</button><button className="beat-start" onClick={() => { stop(); onStart(); }}>¡Vamos a jugar! <ArrowRight/></button></div></footer>
      <NarratorNotice message={speech.notice}/>{unavailable && <p className="beat-audio-notice" role="status"><AudioLines/> Puedes seguir las instrucciones en pantalla.</p>}
    </section>
  </main>;
}
