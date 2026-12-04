import { useRef, useState, type PointerEvent } from 'react';
import { CheckCircle2, Lightbulb, Moon, Move, RotateCcw, Utensils, Volume2, Wind } from 'lucide-react';
import { pickRounds, sentenceRounds, shuffle, words, type WordPlayMode } from './wordContent';
import type { WordSpeech } from './WordParts';
import { WordIslandTutorialShell } from './WordIslandTutorialShell';
import './sentence-island-game.css';

type Props = { speech: WordSpeech; mode: WordPlayMode; muted: boolean; volume: number; onVolume: (n:number)=>void; onMute:()=>void; onBack:()=>void; onRestart:()=>void; onComplete:()=>void };
type Round = typeof sentenceRounds[number];
const labels = ['¿Quién?', '¿Qué hace?', '¿Dónde o qué?'];
const actionIcons = [Moon, Wind, Utensils, Move];
function Picture({round,index}:{round:Round;index:number}) {
  if (index === 1) { const Icon = actionIcons[sentenceRounds.indexOf(round)]; return <Icon className="sentence-game-action-icon" aria-hidden="true"/>; }
  const image = index === 3 ? words.book.image : words[round.pictures[index]].image;
  return <img src={image} alt="" draggable={false}/>;
}
export function SentenceIslandGame({speech,mode,muted,volume,onVolume,onMute,onBack,onRestart,onComplete}:Props) {
  const [rounds] = useState(()=>pickRounds(sentenceRounds));
  const [roundIndex,setRoundIndex] = useState(0);
  const [placed,setPlaced] = useState<Array<number|null>>([null,null,null]);
  const [history,setHistory] = useState<number[]>([]);
  const [order,setOrder] = useState(()=>shuffle(mode==='gentle'?[0,1,2]:[0,1,2,3]));
  const [message,setMessage] = useState('');
  const [hint,setHint] = useState(false);
  const [solved,setSolved] = useState(false);
  const [selected,setSelected] = useState<number|null>(null);
  const [dragging,setDragging] = useState<number|null>(null);
  const [dragPoint,setDragPoint] = useState({x:0,y:0});
  const pointer = useRef<{id:number;index:number;x:number;y:number;moved:boolean}|null>(null);
  const suppressClick = useRef(false);
  const round=rounds[roundIndex];
  const label=(index:number)=>index===3?'con un libro':round.words[index];
  function place(index:number,slot:number) {
    if(solved || placed.includes(index) || placed[slot]!==null) return;
    setPlaced(previous=>previous.map((item,i)=>i===slot?index:item));
    setHistory(previous=>[...previous,slot]); setSelected(null); setMessage('');
  }
  function pointerDown(event:PointerEvent<HTMLButtonElement>,index:number) {
    if(event.button!==0 || solved) return;
    pointer.current={id:event.pointerId,index,x:event.clientX,y:event.clientY,moved:false};
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function pointerMove(event:PointerEvent<HTMLButtonElement>) {
    const active=pointer.current;
    if(!active || active.id!==event.pointerId) return;
    if(Math.hypot(event.clientX-active.x,event.clientY-active.y)>8){active.moved=true;setDragging(active.index);setDragPoint({x:event.clientX,y:event.clientY});}
  }
  function pointerUp(event:PointerEvent<HTMLButtonElement>) {
    const active=pointer.current; if(!active || active.id!==event.pointerId)return;
    if(active.moved){
      const target=document.elementFromPoint(event.clientX,event.clientY)?.closest<HTMLElement>('[data-sentence-slot]');
      const slot=target?.dataset.sentenceSlot;
      if(slot!==undefined) place(active.index,Number(slot));
      suppressClick.current=true;
      window.setTimeout(()=>{suppressClick.current=false;},0);
    }
    pointer.current=null;setDragging(null);
  }
  function next() {
    if(roundIndex===rounds.length-1){onComplete();return;}
    setSelected(null);setRoundIndex(index=>index+1);setPlaced([null,null,null]);setHistory([]);setHint(false);setSolved(false);setMessage('');setOrder(shuffle(mode==='gentle'?[0,1,2]:[0,1,2,3]));
  }
  function undo(){const last=history[history.length-1];if(last===undefined||solved)return;setPlaced(old=>old.map((value,i)=>i===last?null:value));setHistory(old=>old.slice(0,-1));setMessage('');}
  function check(){if(placed.some(value=>value===null))return;if(placed.every((value,i)=>value===i)){setSolved(true);setMessage('¡Muy bien! Tu tren cuenta lo que pasa.');if(!muted)speech.speak(round.phrase);}else setMessage('Prueba otra vez. Puedes quitar el último vagón.');}
  return <div className="sentence-game"><WordIslandTutorialShell variant="game" title="El tren de las frases" subtitle="Dibujos que cuentan lo que pasa" volume={volume} muted={muted} onVolume={onVolume} onMute={onMute} onBack={onBack} onSpeak={()=>{if(!muted)speech.speak(round.phrase);}}>
    <div className="sentence-game-top"><div className="sentence-game-progress" aria-label={`${roundIndex+(solved?1:0)} de ${rounds.length} frases completadas`}><span>Frases en el tren:</span>{rounds.map((_,i)=><b className={i<roundIndex+(solved?1:0)?'is-done':''} key={i}>{i+1}</b>)}<strong>{roundIndex+(solved?1:0)}/{rounds.length}</strong></div><button type="button" onClick={onRestart}><RotateCcw/> Empezar otra vez</button></div>
    <div className="sentence-game-instruction"><p>Escucha y construye: <strong>{round.phrase}</strong></p><button type="button" disabled={muted} onClick={()=>speech.speak(round.phrase)}><Volume2/> Escuchar</button></div>
    <p className="sentence-game-help">Toca un dibujo y luego el vagón donde va. También puedes arrastrarlo.</p>
    <div className="sentence-game-train"><img className="sentence-game-engine" src="/illustrations/sound-garden/train-locomotive.png" alt=""/><div className="sentence-game-wagons">{placed.map((item,i)=><div className={`sentence-game-wagon wagon-${i}${dragging!==null && item===null?' can-drop':''}`} data-sentence-slot={i} key={i} aria-label={`${labels[i]} ${item===null?'vacío':label(item)}`}><strong className="sentence-game-wagon-label">{labels[i]}</strong><button type="button" className="sentence-game-slot" aria-label={`Vagón ${labels[i]} ${item===null?'vacío':label(item)}`} disabled={item!==null||solved} onClick={()=>{if(selected!==null)place(selected,i)}}>{item===null?<span aria-hidden="true">•••</span>:<><Picture round={round} index={item}/><b>{label(item)}</b></>}</button><span className="sentence-game-wheel left"/><span className="sentence-game-wheel right"/></div>)}</div></div>
    <div className="sentence-game-choices" aria-label="Dibujos para construir la frase">{order.map(index=><button type="button" key={index} disabled={solved||placed.includes(index)} className={`sentence-game-choice${dragging===index?' is-dragging':''}${selected===index?' is-selected':''}`} aria-pressed={selected===index} onPointerDown={event=>pointerDown(event,index)} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={()=>{pointer.current=null;setDragging(null);}} onClick={()=>{if(suppressClick.current){suppressClick.current=false;return;}setSelected(selected===index?null:index);}}><Picture round={round} index={index}/><strong>{label(index)}</strong></button>)}</div>
    {dragging!==null&&<div className="sentence-game-drag-preview" style={{left:dragPoint.x,top:dragPoint.y}} aria-hidden="true"><Picture round={round} index={dragging}/><strong>{label(dragging)}</strong></div>}
    <div className="sentence-game-controls"><button type="button" disabled={solved||history.length===0} onClick={undo}><RotateCcw/> Quitar último vagón</button>{solved?<button type="button" className="sentence-game-check" onClick={next}>{roundIndex===rounds.length-1?'Terminar juego':'Continuar'} <CheckCircle2/></button>:<button type="button" className="sentence-game-check" disabled={placed.some(value=>value===null)} onClick={check}><CheckCircle2/> Comprobar frase</button>}<button type="button" className="sentence-game-hint" onClick={()=>setHint(true)}><Lightbulb/> Dame una pista</button></div>
    <div className="sentence-game-feedback" role="status">{message}{hint&&<p>Primero {round.words[0].toLowerCase()}, después {round.words[1]} y al final {round.words[2]}.</p>}</div>
  </WordIslandTutorialShell></div>;
}
