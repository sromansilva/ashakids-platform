import { NarratorNotice } from '../shared/NarratorNotice';
import { useEffect, useState } from 'react';
import { ArrowRight, Mic, Square, Volume2 } from 'lucide-react';
import type { WordPlayMode } from './wordContent';
import type { WordSpeech } from './WordParts';
import { WordIslandTutorialShell } from './WordIslandTutorialShell';
import { FamilyGameNotice } from '../FamilyGameNotice';
import './naming-tutorial.css';

type Props = { speech: WordSpeech; mode: WordPlayMode; muted: boolean; volume: number; onVolume: (value: number) => void; onMute: () => void; onBack: () => void; onStart: () => void };
const instructions = 'Explora tres dibujos y di cómo se llaman. Mira el dibujo y escucha su nombre. Pulsa el micrófono y di la palabra. Escucha tu grabación y sigue a tu ritmo.';
const steps = ['Mira el dibujo y escucha su nombre.', 'Pulsa el micrófono y di la palabra.', 'Escucha tu grabación y sigue a tu ritmo.'];
export function NamingTutorial({speech,mode,muted,volume,onVolume,onMute,onBack,onStart}:Props) {
  const [playing,setPlaying] = useState(false);
  useEffect(()=>{if(muted)setPlaying(false);},[muted]);
  useEffect(()=>()=>speech.stop(),[speech.stop]);
  function listen(){
    if(muted)return;
    if(playing){speech.stop();setPlaying(false);return;}
    setPlaying(true);speech.speak(instructions,()=>setPlaying(false));
  }
  return <div className="naming-tutorial"><WordIslandTutorialShell title="Nombra el dibujo" subtitle="Escucha, habla y descubre tu propia voz" muted={muted} volume={volume} onVolume={onVolume} onMute={onMute} onBack={onBack} onSpeak={listen}>
    <FamilyGameNotice/>
    <div className="naming-tutorial-card">
      <div className="naming-tutorial-art" aria-hidden="true"><img src="/words/island/cat.webp" alt=""/><span className="naming-tutorial-mic"><Mic/></span><span className="naming-tutorial-spark naming-tutorial-spark--one">✦</span><span className="naming-tutorial-spark naming-tutorial-spark--two">✦</span></div>
      <div className="naming-tutorial-content"><p className="naming-tutorial-mode">{mode==='gentle'?'Primeros pasos':'Un poquito más'}</p><h2>Explora tres dibujos y di cómo se llaman.</h2><ol>{steps.map((step,i)=><li key={step} style={{animationDelay:`${i*.12}s`}}><span>{i+1}</span>{step}</li>)}</ol><p className="naming-tutorial-note">Sin prisa. Puedes pedir una pista cuando quieras.</p>
        <div className="naming-tutorial-actions"><button type="button" className="naming-tutorial-listen" onClick={listen} disabled={muted}>{playing?<Square/>:<Volume2/>}{playing?'Detener narración':'Escuchar instrucción'}</button><button type="button" className="naming-tutorial-start" onClick={()=>{speech.stop();onStart();}}>¡Vamos a jugar! <ArrowRight/></button></div>
        <NarratorNotice message={speech.notice}/>
      </div>
    </div>
  </WordIslandTutorialShell></div>;
}
