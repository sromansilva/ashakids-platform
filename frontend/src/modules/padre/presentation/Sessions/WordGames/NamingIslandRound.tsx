import { useEffect, useRef, useState } from 'react';
import { Lightbulb, Mic, Play, Square, Volume2 } from 'lucide-react';
import { words, type WordId } from './wordContent';
import type { WordSpeech } from './WordParts';
import { useWordRecorder } from './useWordRecorder';
import './naming-island-game.css';

export function similarity(a:string,b:string) {
  const normalize=(s:string)=>s.toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^\p{L}\p{N}\s]/gu,'').trim().replace(/\s+/g,' ');
  const x=Array.from(normalize(a)),y=Array.from(normalize(b));
  if(!x.length || !y.length)return 0;
  let row=Array.from({length:y.length+1},(_,i)=>i);
  for(let i=0;i<x.length;i++){const next=[i+1];for(let j=0;j<y.length;j++)next.push(Math.min(next[j]+1,row[j+1]+1,row[j]+(x[i]===y[j]?0:1)));row=next;}
  return Math.round((1-row[y.length]/Math.max(x.length,y.length))*100);
}
type Props={target:WordId;speech:WordSpeech;muted:boolean;volume?:number;patientId:number;saving:boolean;solved:boolean;onFinish:(matched:boolean)=>void;onAdvance:()=>void};
export function NamingIslandRound({target,speech,muted,volume=0.7,patientId,saving,solved,onFinish,onAdvance}:Props){
  const recording=useWordRecorder(words[target].name,speech.stop,patientId);
  const [hint,setHint]=useState(false);
  const [playbackError,setPlaybackError]=useState('');
  const audio=useRef<HTMLAudioElement>(null);
  const text=recording.result?.transcripcion;
  const score=text?similarity(words[target].name,text):null;
  const matched=recording.result?.comparacion?.es_coincidente===true;
  useEffect(()=>{if(audio.current){audio.current.volume=Math.min(1,Math.max(0,Number.isFinite(volume)?volume:.7));audio.current.muted=muted;}},[volume,muted,recording.recordingUrl]);
  function start(){audio.current?.pause();setPlaybackError('');void recording.start();}
  async function playRecording(){
    const player=audio.current;
    if(!player)return;
    if(muted||volume<=0){setPlaybackError('Activa el sonido y sube el volumen para escuchar tu grabación.');return;}
    setPlaybackError('');speech.stop();
    try{player.currentTime=0;await player.play();}
    catch{setPlaybackError('No se pudo reproducir la grabación. Intenta grabar otra vez y revisa los altavoces.');}
  }
  return <><p className="naming-game-instruction">Mira, escucha y prueba con tu voz.</p><div className="naming-game-layout">
    <div className="naming-game-picture"><div className="naming-game-picture-scene"><img src={words[target].image} alt=""/></div><strong>{words[target].name}</strong><button type="button" disabled={muted||recording.busy} onClick={()=>{audio.current?.pause();speech.speak(words[target].name);}}><Volume2/> Escuchar la palabra</button></div>
    <div className="naming-game-main"><div className="naming-game-recorder"><button type="button" className={`naming-game-mic${recording.phase==='recording'?' is-recording':''}`} disabled={saving||solved||(recording.busy&&recording.phase!=='recording')} onClick={()=>recording.phase==='recording'?recording.stop():start()} aria-label={recording.phase==='recording'?'Detener grabación':'Grabar palabra'}>{recording.phase==='recording'?<Square/>:<Mic/>}</button><div className="naming-game-wave-area"><strong>{recording.phase==='recording'?'Te escuchamos. Pulsa para terminar.':'Pulsa el micrófono y di la palabra.'}</strong><div className="naming-game-wave" aria-label="Intensidad del audio">{recording.levels.map((level,i)=><span key={i} style={{height:`${Math.max(5,Math.round(level*45))}px`}}/>)}</div></div><span className="naming-game-timer">0:{String(recording.elapsed).padStart(2,'0')} / 0:10</span></div>
      <div className="naming-game-results"><section><h3>Lo que dijiste</h3><p>{text||'Tu transcripción aparecerá aquí'}</p></section><section><h3>Similitud textual con la palabra</h3>{score===null?<p>Esperando tu grabación</p>:<div className="naming-game-score"><span style={{background:`conic-gradient(#13c655 ${score}%, #d6eddd 0)`}}><b>{score}%</b></span><p>¡Gracias por intentarlo!<small>Comparamos textos; no evaluamos tu pronunciación.</small></p></div>}</section></div>
      <div className="naming-game-actions"><button type="button" disabled={!recording.recordingUrl} onClick={()=>void playRecording()}><Play/> Escuchar mi grabación</button><button type="button" className="naming-game-purple" disabled={recording.busy||saving||solved} onClick={start}><Mic/> Grabar otra vez</button><button type="button" className="naming-game-hint" onClick={()=>{setHint(true);audio.current?.pause();if(!muted&&!recording.busy)speech.speak(words[target].name);}}><Lightbulb/> Dame una pista</button></div>
      {recording.recordingUrl&&<audio ref={audio} controls aria-label="Reproductor de mi grabación" src={recording.recordingUrl} onPlay={speech.stop} onError={()=>setPlaybackError('No se pudo reproducir la grabación. Intenta grabar otra vez.')}/>}
      <p className="naming-game-status" role="status">{playbackError || (recording.phase==='processing'?'Estamos transcribiendo tu grabación…':recording.message)}{hint&&` Mira el dibujo y escucha: ${words[target].name}.`}</p>
      {recording.busy&&<button type="button" className="naming-game-cancel" onClick={recording.cancel}>Cancelar grabación</button>}
      <button type="button" className="naming-game-next" disabled={recording.busy||saving} onClick={()=>solved?onAdvance():onFinish(matched)}>{saving?'Guardando…':solved?'Continuar':'Siguiente palabra'} →</button>
      <p className="naming-game-privacy">La transcripción puede contener errores. El audio se procesa para reconocer palabras y no se conserva permanentemente.</p>
    </div></div></>;
}
