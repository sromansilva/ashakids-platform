import { NarratorNotice } from '../shared/NarratorNotice';
import { FamilyGameNotice } from '../FamilyGameNotice';
import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, MessageCircle, RotateCcw, RotateCw, UsersRound, Volume2 } from 'lucide-react';
import { SoundToggle } from '../shared/WorldJourney';
import { Btn } from '@/shared/presentation/components/common/Btn';
import { useFluencySpeech } from './useFluencySpeech';
import './beat-tutorial.css';
import './round-tutorial.css';

const intro = 'Acompaña una ronda donde cada amigo tiene su turno.';
const steps = ['Mira quién empieza la ronda.', 'Pasa el turno al siguiente amigo.', 'Escucha la última idea para cerrar.'];

export function RoundTutorial({ speech, onBack, onStart }: { speech: ReturnType<typeof useFluencySpeech>; onBack: () => void; onStart: () => void }) {
  const [step, setStep] = useState(0);
  useEffect(() => { speech.speak(`${intro} ${steps.join(' ')}`); return () => speech.stop(); }, [speech.speak, speech.stop]);
  const select = (index: number) => { setStep(index); speech.speak(steps[index]); };
  return <main className="beat-tutorial round-tutorial" aria-label="Tutorial de Ronda de amigos">
    <nav className="beat-nav" aria-label="Navegación del mundo">
      <button type="button" className="asha-press asha-press-light" onClick={onBack}><ArrowLeft/> Volver a los juegos</button>
      <img className="round-world-sign" src="/illustrations/fluency-menu/chat-world-sign.png" alt="Mundo de Fluidez"/>
      <SoundToggle/><button type="button" className="asha-press asha-press-light" onClick={() => speech.speak(`${intro} ${steps.join(' ')}`)}><Volume2/> Escuchar instrucción</button>
    </nav>
    <header className="beat-hero round-hero">
      <img className="round-bubbles" src="/illustrations/fluency-menu/chat-title-bubbles.png" alt=""/>
      <div><h1 className="font-display">Ronda de amigos</h1><p>Todos encuentran un momento para compartir.</p></div>
      <img className="beat-hero-puppy" src="/illustrations/fluency-menu/puppy-turns-header.png" alt="Perrito explorador saludando"/>
    </header>
    <section className="beat-panel round-panel" aria-labelledby="round-heading">
      <FamilyGameNotice optional/>
      <header className="round-heading"><div className="beat-panel-heading"><span>Antes de empezar</span><h2 id="round-heading" className="font-display">Así se juega: Ronda de amigos</h2></div><button className="beat-listen asha-press asha-press-light" type="button" onClick={() => speech.speak(`${intro} ${steps.join(' ')}`)}><Volume2/> Escuchar instrucción</button></header>
      <div className="round-content">
        <div className="round-example"><div className="round-scene">
          <img className="round-forest" src="/illustrations/fluency-menu/round-forest.png" alt="Un perrito explorador acompaña al conejo, el zorro y la tortuga en el bosque"/>
          <div className="round-speech">¡Acompaña una ronda donde cada amigo tiene su turno!</div>
          <div className="round-arrows" aria-hidden="true"><RotateCcw/><MessageCircle/><RotateCw/></div>
        </div><div className="round-caption"><UsersRound/> El turno pasa al amigo.</div></div>
        <div className="beat-guide round-guide"><h3>{intro}</h3><ol>{steps.map((text, index) => <li key={text}><button type="button" className={`beat-step beat-step-${index + 1} ${step === index ? 'is-speaking' : ''}`} aria-pressed={step === index} onClick={() => select(index)}><span className="beat-number">{index + 1}</span><span className="round-step-art" aria-hidden="true"><span className={`round-step-illustration round-step-illustration-${index + 1}`}/></span><span>{text}</span></button></li>)}</ol>
          <div className="round-actions"><button className="beat-listen asha-press asha-press-light" type="button" disabled={step === 0} onClick={() => select(step - 1)}>Atrás</button><button className="beat-listen asha-press asha-press-light" type="button" disabled={step === 2} onClick={() => select(step + 1)}>Siguiente paso <ArrowRight/></button><Btn variant="cta" size="lg" onClick={onStart}>¡Vamos a jugar! <ArrowRight/></Btn></div>
        </div>
      </div><NarratorNotice message={speech.notice}/>
    </section>
  </main>;
}
