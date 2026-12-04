import { ArrowRight, Volume2 } from 'lucide-react';
import type { WordSpeech } from './WordParts';
import { WordIslandTutorialShell } from './WordIslandTutorialShell';
import './story-tutorial.css';

type Props={speech:WordSpeech;muted:boolean;volume:number;onVolume:(n:number)=>void;onMute:()=>void;onBack:()=>void;onStart:()=>void};
const instructions='Descubre qué pasa primero, después y al final. Mira las tres imágenes. Tócalas en el orden de la historia. Escucha la historia que has creado.';
const scenes=[{name:'Semilla',key:'seed',order:'Primero'},{name:'Regadera',key:'water',order:'Después'},{name:'Flor',key:'flower',order:'Al final'}] as const;
function Scenes({ordered=false}:{ordered?:boolean}){return <div className={`story-scenes${ordered?' is-ordered':''}`} aria-label="Semilla, regadera y flor">{scenes.map((scene,i)=><div className="story-scene-wrap" key={scene.key}>{ordered&&<span className="story-scene-number">{i+1}</span>}<span className={`story-scene story-scene--${scene.key}`} role="img" aria-label={scene.name}/>{ordered&&<span className="story-scene-label">{scene.order}</span>}</div>)}</div>}
export function StoryTutorial({speech,muted,volume,onVolume,onMute,onBack,onStart}:Props){
 const speak=()=>speech.speak(instructions);
 return <div className="story-tutorial"><WordIslandTutorialShell title="Una pequeña historia" subtitle="¡Cada imagen tiene algo que contar!" volume={volume} muted={muted} onVolume={onVolume} onMute={onMute} onBack={onBack} onSpeak={speak}>
  <div className="island-tutorial-steps story-steps">
   <article><b>1</b><h3>Mira<br/> las imágenes.</h3><Scenes/><p>Observa lo que sucede en cada dibujo.</p></article>
   <article><b>2</b><h3>Ordena<br/> la historia.</h3><Scenes ordered/><p>Coloca cada dibujo en su lugar.</p></article>
   <article><b>3</b><h3>Escucha<br/> tu historia.</h3><div className="story-book"><img src="/words/games/story-v104.webp" alt="Libro abierto con la historia de una flor"/><Volume2 className="story-book-sound" aria-hidden="true"/></div><p>¡Escucha la historia que creaste!</p></article>
  </div>
  <div className="story-actions"><button type="button" className="story-listen" onClick={speak} disabled={muted}><Volume2/> Escuchar instrucción</button><button type="button" className="story-start" onClick={onStart}>¡Vamos a jugar! <ArrowRight/></button></div>
 </WordIslandTutorialShell></div>;
}
