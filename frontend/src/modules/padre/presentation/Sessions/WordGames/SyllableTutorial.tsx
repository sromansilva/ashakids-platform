import { NarratorNotice } from '../shared/NarratorNotice';
import { useEffect, useRef, useState } from 'react';
import { Check, Play, Volume2 } from 'lucide-react';
import type { WordSpeech } from './WordParts';
import { WordIslandTutorialShell } from './WordIslandTutorialShell';
import { FamilyGameNotice } from '../FamilyGameNotice';
import './syllable-tutorial.css';
type Props = { speech: WordSpeech; muted: boolean; volume: number; onVolume: (n: number) => void; onMute: () => void; onBack: () => void; onStart: () => void };
const narration = 'Escucha las palabras y juega con sus trocitos. Escucha una palabra por partes. Da una palmada por cada trocito. Comprueba tus palmadas.';
export function SyllableTutorial({ speech, muted, volume, onVolume, onMute, onBack, onStart }: Props) {
 const [highlight,setHighlight]=useState<number|null>(null); const timers=useRef<number[]>([]);
 const clear=()=>{timers.current.forEach(window.clearTimeout);timers.current=[];setHighlight(null);};
 useEffect(()=>()=>{timers.current.forEach(window.clearTimeout);speech.stop();},[speech.stop]);
 const speak=()=>{if(muted)return;clear();setHighlight(0);timers.current=[window.setTimeout(()=>setHighlight(1),5000),window.setTimeout(()=>setHighlight(2),8000)];speech.speak(narration,clear);};
 const stopAnd=(action:()=>void)=>{clear();speech.stop();action();};
 return <div className="syllable-tutorial"><WordIslandTutorialShell plainSubtitle title="El taller de sílabas" subtitle="Juega con los trocitos de las palabras" volume={volume} muted={muted} onVolume={onVolume} onMute={()=>stopAnd(onMute)} onBack={()=>stopAnd(onBack)} onSpeak={speak}>
 <FamilyGameNotice optional/>
    <div className="island-tutorial-steps syllable-steps">
 <article className={highlight===0?'is-speaking':''}><b>1</b><h3>Escucha la palabra</h3><div className="syllable-art syllable-cat"><img src="/words/island/cat.webp" alt="Gato"/><Volume2 className="syllable-sound" aria-hidden="true"/></div><strong className="syllable-word">GATO</strong><p>Escucha una palabra</p></article>
 <article className={highlight===1?'is-speaking':''}><b>2</b><h3>Da una palmada</h3><div className="syllable-art syllable-hands" aria-hidden="true"><span>👏</span></div><div className="syllable-blocks" aria-label="GA, TO"><span>GA</span><span>TO</span></div><p>Una palmada por cada sílaba</p></article>
 <article className={highlight===2?'is-speaking':''}><b>3</b><h3>Comprueba tus palmadas</h3><div className="syllable-art syllable-check" aria-hidden="true"><span>👏 👏</span><Check/><i>✦ ✦ ✦</i></div><p>Comprueba tus palmadas</p></article>
 </div><div className="syllable-actions"><button type="button" className="syllable-listen" onClick={speak} disabled={muted}><Volume2/> Escuchar instrucción</button><button type="button" className="syllable-start" onClick={()=>stopAnd(onStart)}><Play fill="currentColor"/> ¡Vamos a jugar!</button></div><NarratorNotice message={speech.notice}/></WordIslandTutorialShell></div>;
}
