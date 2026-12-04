import { WorldCelebration } from '../shared/WorldJourney';
import { useEffect, useRef } from 'react';
import { words, type WordId } from './wordContent';
import { WordIslandTutorialShell } from './WordIslandTutorialShell';
import './treasure-celebration.css';
type Props={found:WordId[];muted:boolean;volume:number;onVolume:(n:number)=>void;onMute:()=>void;onBack:()=>void;onRepeat:()=>void;onSpeak:()=>void;saveState:'idle'|'saving'|'saved'|'error';onRetrySave:()=>void};
export function TreasureCelebration({found,muted,volume,onVolume,onMute,onBack,onRepeat,onSpeak,saveState,onRetrySave}:Props){
 const sound=useRef<HTMLAudioElement|null>(null),initial=useRef({muted,volume});
 useEffect(()=>{if(!initial.current.muted){const player=new Audio('/sounds/games/train-success.wav');sound.current=player;player.volume=initial.current.volume;void player.play().catch(()=>{});}return()=>{sound.current?.pause();sound.current=null;}},[]);
 useEffect(()=>{if(sound.current){sound.current.volume=muted?0:volume;if(muted)sound.current.pause();}},[muted,volume]);
 return <WordIslandTutorialShell title="El tesoro de palabras" subtitle="Encuentra tres tesoros con pistas." variant="game" volume={volume} muted={muted} onVolume={onVolume} onMute={onMute} onBack={onBack} onSpeak={onSpeak}>
  <WorldCelebration
   title="¡Misión completada!"
   message="¡Encontraste los tres tesoros de palabras!"
   state={saveState}
   retry={onRetrySave}
   replay={onRepeat}
   back={onBack}
   extras={<>
    <div className="treasure-celebration-prize">
     <div className="treasure-celebration-rays"/>
     <img className="treasure-celebration-chest" src="/illustrations/word-island/treasure-chest-open.png" alt=""/>
     <div className="treasure-celebration-words" aria-label="Tus tesoros encontrados">
      {found.map((id,index)=><div key={`${id}-${index}`}><img src={words[id].image} alt={words[id].name}/><span>{words[id].name}</span></div>)}
     </div>
    </div>
    <div className="treasure-confetti" aria-hidden="true">{Array.from({length:10},(_,i)=><i key={i}/>)}</div>
   </>}
  />
 </WordIslandTutorialShell>;
}
