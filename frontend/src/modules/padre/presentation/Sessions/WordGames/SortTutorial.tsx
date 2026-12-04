import { ArrowRight, Lightbulb, Volume2 } from 'lucide-react';
import type { WordSpeech } from './WordParts';
import { words } from './wordContent';
import { WordIslandTutorialShell } from './WordIslandTutorialShell';
import './sort-tutorial.css';

type Props={speech:WordSpeech;muted:boolean;volume:number;onVolume:(n:number)=>void;onMute:()=>void;onBack:()=>void;onStart:()=>void};
const instructions='Mira un dibujo. Busca una cesta con dibujos parecidos. Toca la cesta o arrastra el dibujo.';

function AppleCard(){return <span className="sort-example-card"><img src={words.apple.image} alt=""/></span>;}
function Baskets(){return <img className="sort-baskets" src="/words/games/sort-v104.webp" alt=""/>;}

export function SortTutorial({speech,muted,volume,onVolume,onMute,onBack,onStart}:Props){
 return <div className="sort-tutorial"><WordIslandTutorialShell title="Cestas de colores" subtitle="Ayuda a ordenar la isla." volume={volume} muted={muted} onVolume={onVolume} onMute={onMute} onBack={onBack} onSpeak={()=>speech.speak(instructions)}>
  <div className="island-tutorial-steps sort-steps">
   <article><b>1</b><h3>Mira<br/> un dibujo.</h3><div className="sort-art"><AppleCard/></div></article>
   <article><b>2</b><h3>Busca una cesta<br/> con dibujos parecidos.</h3><div className="sort-art"><Baskets/></div></article>
   <article><b>3</b><h3>Toca la cesta<br/> o arrastra el dibujo.</h3><div className="sort-art sort-move"><AppleCard/><span className="sort-arrow" aria-hidden="true">↘</span><Baskets/></div></article>
  </div>
  <p className="sort-note"><Lightbulb aria-hidden="true"/> Sin prisa. Puedes pedir una pista cuando quieras.</p>
  <div className="sort-actions"><button type="button" className="sort-listen" onClick={()=>speech.speak(instructions)} disabled={muted}><Volume2/> Escuchar instrucción</button><button type="button" className="sort-start" onClick={onStart}>¡Vamos a jugar! <ArrowRight/></button></div>
 </WordIslandTutorialShell></div>;
}
