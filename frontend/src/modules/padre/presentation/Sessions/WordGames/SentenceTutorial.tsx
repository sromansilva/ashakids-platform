import { NarratorNotice } from '../shared/NarratorNotice';
import { useEffect, useState } from 'react';
import { ArrowRight, Headphones, Play, Square, Volume2 } from 'lucide-react';
import type { WordSpeech } from './WordParts';
import { WordIslandTutorialShell } from './WordIslandTutorialShell';
import './sentence-tutorial.css';

type Props = { speech: WordSpeech; muted: boolean; volume: number; onVolume: (value: number) => void; onMute: () => void; onBack: () => void; onStart: () => void };
const narration = 'Construye tres frases en el tren. Escucha lo que pasa. Elige quién, qué hace y dónde o qué. Escucha tu frase completa.';
export function SentenceTutorial({ speech, muted, volume, onVolume, onMute, onBack, onStart }: Props) {
  const [step, setStep] = useState<number | null>(null);
  useEffect(() => { if (muted) setStep(null); }, [muted]);
  useEffect(() => () => speech.stop(), [speech.stop]);
  function stop() { speech.stop(); setStep(null); }
  function listen() {
    if (muted) return;
    if (step !== null) { stop(); return; }
    setStep(0);
    speech.speak(narration, () => setStep(null), progress => setStep(progress < .43 ? 0 : progress < .78 ? 1 : 2));
  }
  return <div className="sentence-tutorial"><WordIslandTutorialShell title="El tren de las frases" subtitle="Dibujos que cuentan lo que pasa" volume={volume} muted={muted} onVolume={onVolume} onMute={onMute} onBack={onBack} onSpeak={listen}>
    <h2 className="sentence-heading">¿Cómo se juega?</h2>
    <div className="sentence-steps">
      <article className={`sentence-step sentence-step--one${step === 0 ? ' is-active' : ''}`}><b>1</b><h3>Escucha<br/>lo que pasa.</h3><div className="sentence-art"><img src="/illustrations/sound-garden/count-megaphone.png" alt=""/></div><ArrowRight className="sentence-arrow" aria-hidden="true"/></article>
      <article className={`sentence-step sentence-step--two${step === 1 ? ' is-active' : ''}`}><b>2</b><h3>Elige quién, qué<br/>hace y dónde o qué.</h3><div className="sentence-pictures"><span><img src="/words/island/dog.webp" alt="Un perro"/></span><span><img src="/words/island/ball.webp" alt="Una pelota"/></span><span><img src="/words/island/house.webp" alt="Una casa"/></span></div><ArrowRight className="sentence-arrow" aria-hidden="true"/></article>
      <article className={`sentence-step sentence-step--three${step === 2 ? ' is-active' : ''}`}><b>3</b><h3>Escucha<br/>tu frase completa.</h3><div className="sentence-headphones"><Headphones aria-hidden="true"/><span><Volume2 aria-hidden="true"/></span></div></article>
    </div>
    <div className="sentence-train" aria-hidden="true"><img className="sentence-engine" src="/illustrations/sound-garden/train-locomotive.png" alt=""/>{['sun','flower','house'].map((item,i)=><div className={`sentence-wagon sentence-wagon--${i}`} key={item}><img src={`/words/island/${item}.webp`} alt=""/><span className="sentence-wheels"/></div>)}</div>
    <div className="sentence-actions"><button type="button" className="sentence-listen" disabled={muted} onClick={listen}>{step === null ? <Volume2/> : <Square/>}{step === null ? 'Escuchar instrucción' : 'Detener narración'}</button><button type="button" className="sentence-start" onClick={()=>{stop();onStart();}}><Play fill="currentColor"/> ¡Vamos a jugar!</button></div>
    <NarratorNotice message={speech.notice}/>
  </WordIslandTutorialShell></div>;
}
