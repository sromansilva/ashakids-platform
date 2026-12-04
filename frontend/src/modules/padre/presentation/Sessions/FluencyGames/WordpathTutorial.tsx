import { NarratorNotice } from '../shared/NarratorNotice';
import { FamilyGameNotice } from '../FamilyGameNotice';
import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Flower2, Footprints, Hand, Smile, Volume2 } from 'lucide-react';
import { SoundToggle } from '../shared/WorldJourney';
import { Btn } from '@/shared/presentation/components/common/Btn';
import { useFluencySpeech } from './useFluencySpeech';
import './beat-tutorial.css';
import './wordpath-tutorial.css';

const goal = 'Recorre un camino de palabras sin correr.';
const steps = ['Mira las piedras del camino.', 'Avanza una palabra cada vez.', 'Haz una pausa cuando te apetezca.'];
const words = ['La', 'rana', 'salta', 'alto.'];
const art = '/illustrations/fluency-menu/';

export function WordpathTutorial({ speech, onBack, onStart }: {
  speech: ReturnType<typeof useFluencySpeech>; onBack: () => void; onStart: () => void;
}) {
  const [step, setStep] = useState(0);
  const [stone, setStone] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setStone(value => (value + 1) % words.length), 2200);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => { speech.speak(`${goal} ${steps.join(' ')}`); return () => speech.stop(); }, [speech.speak, speech.stop]);
  const selectStep = (index: number) => { setStep(index); speech.speak(steps[index]); };
  return <main className="beat-tutorial wordpath-tutorial" aria-label="Tutorial de Camino de palabras">
    <nav className="beat-nav" aria-label="Navegación del mundo">
      <button type="button" className="asha-press asha-press-light" onClick={() => { speech.stop(); onBack(); }}><ArrowLeft/> Volver a los juegos</button>
      <div className="beat-sign"><Flower2/><span>Mundo de Fluidez</span><Flower2/></div>
      <SoundToggle/><button type="button" className="asha-press asha-press-light" onClick={() => speech.speak(`${goal} ${steps.join(' ')}`)}><Volume2/> Escuchar instrucción</button>
    </nav>
    <header className="beat-hero wordpath-hero">
      <img className="wordpath-hero-stone" src={`${art}wordpath.webp`} alt=""/>
      <div><h1 className="font-display">Camino de palabras</h1><p>Un paso lleva a otro, a tu manera.</p></div>
      <img className="beat-hero-puppy" src={`${art}puppy-explorer.png`} alt=""/>
    </header>
    <section className="beat-panel wordpath-panel" aria-labelledby="wordpath-title">
      <FamilyGameNotice optional fallback/>
      <header className="wordpath-heading"><div className="beat-panel-heading"><span>Antes de empezar</span><h2 id="wordpath-title" className="font-display">Así se juega: Camino de palabras</h2></div>
        <button type="button" className="beat-listen asha-press asha-press-light" onClick={() => speech.speak(`${goal} ${steps.join(' ')}`)}><Volume2/> Escuchar instrucción</button>
      </header>
      <div className="wordpath-content">
        <div className="wordpath-example">
          <div className="wordpath-scene" aria-label="Ejemplo del camino de palabras">
            <span className="wordpath-speech">¡Recorre un camino de palabras sin correr!</span>
            <img className="wordpath-puppy" src={`${art}puppy-explorer.png`} alt="Perrito explorador"/>
            <span className="wordpath-finish" aria-hidden="true">🏁</span>
            {words.map((word, index) => <button type="button" key={word} className={`wordpath-stone wordpath-stone-${index} ${stone === index ? 'is-active' : ''}`} onClick={() => { setStone(index); speech.speak(word); }} aria-pressed={stone === index}>{word}</button>)}
          </div>
          <p className="wordpath-caption"><Footprints/> <span>Se muestra automáticamente.<br/>Puedes tocar cuando quieras.</span></p>
        </div>
        <div className="wordpath-guide beat-guide"><h3>{goal}</h3>
          <ol>{steps.map((text, index) => <li key={text}><button type="button" className={`beat-step beat-step-${index + 1} ${step === index ? 'is-speaking' : ''}`} aria-pressed={step === index} onClick={() => selectStep(index)}><span className="beat-number">{index + 1}</span><span className="beat-icon" aria-hidden="true">{index === 0 ? <Footprints/> : index === 1 ? <Hand/> : <Smile/>}</span><span>{text}</span></button></li>)}</ol>
          <div className="wordpath-actions"><button type="button" className="beat-listen asha-press asha-press-light" disabled={step === 0} onClick={() => selectStep(step - 1)}>Atrás</button><button type="button" className="beat-listen asha-press asha-press-light" disabled={step === steps.length - 1} onClick={() => selectStep(step + 1)}>Siguiente paso <ArrowRight/></button><Btn variant="cta" size="lg" onClick={() => { speech.stop(); onStart(); }}>¡Vamos a jugar! <ArrowRight/></Btn></div>
        </div>
      </div>
      <NarratorNotice message={speech.notice}/>
    </section>
  </main>;
}
