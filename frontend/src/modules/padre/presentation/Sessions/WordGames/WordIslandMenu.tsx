import { ArrowLeft, ArrowRight, Check, Shell, Sparkles, Sprout, Star, Volume2, VolumeX } from 'lucide-react';
import type { CSSProperties } from 'react';
import type { WordGameId, WordPlayMode } from './wordContent';
import type { selectWordGames } from './wordSelection';
import { GameArtwork } from './WordParts';
import './word-island-menu.css';

type Game = ReturnType<typeof selectWordGames>['games'][number];
type Props = { games:readonly Game[]; visited:readonly WordGameId[]; label:string; age:number|null; mode:WordPlayMode; muted:boolean; volume:number; notice:string; onVolume:(v:number)=>void; onMute:()=>void; onMode:(mode:WordPlayMode)=>void; onBack:()=>void; onSpeak:()=>void; onSelect:(id:WordGameId)=>void; onRef:(id:WordGameId,node:HTMLButtonElement|null)=>void; recommendation?:React.ReactNode; familyDetails?:React.ReactNode; catalog?:boolean; onReturnSelection?:()=>void };
export function WordIslandMenu({games,visited,label,age,mode,muted,volume,onVolume,onMute,onMode,onBack,onSpeak,onSelect,onRef,recommendation,familyDetails,catalog,onReturnSelection}:Props) {
 const progress=games.filter(g=>visited.includes(g.id)).length;
 return <section className="island-menu" aria-label="La Isla de las Palabras">
  <nav className="island-toolbar"><button onClick={onBack}><ArrowLeft/> Volver a Mi Mundo</button><div><button onClick={onMute} aria-label={muted?'Activar sonido':'Silenciar sonido'}>{muted?<VolumeX/>:<Volume2/>} Sonido: {muted?'Desactivado':'Activado'}</button><label>Volumen <input type="range" aria-label="Volumen general" min="0" max="100" step="5" value={Math.round(volume*100)} onChange={e=>onVolume(Number(e.target.value)/100)}/> {Math.round(volume*100)}%</label></div></nav>
  <header className="island-heading"><img className="island-parrot" src="/illustrations/word-island/explorer-parrot.png" alt=""/><div className="island-plaque"><h1>La Isla de las<br/>Palabras</h1></div><p>Escucha, juega y llena tu isla de pequeños descubrimientos.</p></header>
  <div className="island-options"><button className="island-voice" onClick={onSpeak} disabled={muted}><Volume2/> Escuchar voz de ASHA</button><span className="island-age"><Sprout/> {age===null?label:`Una selección para tus ${age} años`}</span><button className="island-mode" aria-pressed={mode==='gentle'} onClick={()=>onMode('gentle')}><Sprout/> Primeros pasos</button><button className="island-mode" aria-pressed={mode==='challenge'} onClick={()=>onMode('challenge')}><Sparkles/> Un poquito más</button></div>
  {catalog&&<button className="island-catalog-back" onClick={onReturnSelection}>Volver a mis nueve juegos</button>}
  <div className="island-progress" role="progressbar" aria-label="Aventuras completadas en esta visita" aria-valuemin={0} aria-valuemax={games.length} aria-valuenow={progress}><strong><Shell/> Tu isla de hoy:</strong><span aria-hidden="true">{games.map(g=><Star key={g.id} fill="currentColor" className={visited.includes(g.id)?'is-lit':''}/>)}</span><b>{progress}/{games.length} aventuras</b></div>
  {recommendation}
  <main className="island-board"><div className="island-grid">{games.map((item,i)=><button key={item.id} ref={node=>onRef(item.id,node)} className="island-card" style={{'--island-card-color':item.color} as CSSProperties} aria-label={`Jugar ${item.title}${visited.includes(item.id)?', completado en esta visita':''}`} onClick={()=>onSelect(item.id)}><span className="island-card-number">{i+1}</span><GameArtwork id={item.id} title={item.title}/><span className="island-card-copy"><span className="island-skill">{item.skill}</span><strong>{item.title}</strong><span className="island-description">{item.detail}</span>{visited.includes(item.id)&&<span className="island-complete"><Check/> Jugado en esta visita</span>}<span className="island-action">{item.action} <ArrowRight/></span></span></button>)}</div></main>
  {familyDetails}
 </section>;
}
