import { NarratorNotice } from '../shared/NarratorNotice';
import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, Hand, Play, Volume2 } from 'lucide-react';
import type { WordSpeech } from './WordParts';
import { WordIslandTutorialShell } from './WordIslandTutorialShell';
import './snack-tutorial.css';

type Props = { speech: WordSpeech; muted: boolean; volume: number; onVolume: (n: number) => void; onMute: () => void; onBack: () => void; onStart: () => void };
const instructions = ['Mira cuántos amigos vienen.', 'Pon una fruta para cada amigo.', 'Comprueba si todos tienen merienda.'];
const friends = [
  { id: 'rabbit', name: 'Conejo', fruit: 'apple', fruitName: 'manzana' },
  { id: 'monkey', name: 'Monito', fruit: 'banana', fruitName: 'plátano' },
  { id: 'turtle', name: 'Tortuga', fruit: 'orange', fruitName: 'naranja' },
] as const;

function Character({ id, name }: { id: typeof friends[number]['id']; name: string }) {
  return <span className={`snack-character snack-character--${id}`} role="img" aria-label={name} />;
}

function Friends({ matched = false }: { matched?: boolean }) {
  return <div className={`snack-friends${matched ? ' snack-friends--matched' : ''}`}>{friends.map(friend =>
    <div className="snack-friend" key={friend.id}>
      {matched && <span className="snack-check"><Check /></span>}
      <Character id={friend.id} name={matched ? `${friend.name} con ${friend.fruitName}` : friend.name} />
      {matched && <img className={`snack-fruit${friend.fruit === 'orange' ? ' snack-fruit--orange' : ''}`} src={`/words/island/${friend.fruit === 'orange' ? 'tomato' : friend.fruit}.webp`} alt="" />}
    </div>)}</div>;
}

export function SnackTutorial({ speech, muted, volume, onVolume, onMute, onBack, onStart }: Props) {
  const [highlight, setHighlight] = useState<number | null>(null);
  const timers = useRef<number[]>([]);
  const clear = () => { timers.current.forEach(window.clearTimeout); timers.current = []; setHighlight(null); };
  useEffect(() => () => { timers.current.forEach(window.clearTimeout); speech.stop(); }, [speech.stop]);
  const listen = () => { if (muted) return; clear(); setHighlight(0); timers.current = [window.setTimeout(() => setHighlight(1), 3500), window.setTimeout(() => setHighlight(2), 7000)]; speech.speak(`Prepara la merienda sin que falte ni sobre fruta. ${instructions.join(' ')}`, clear); };
  const leave = (fn: () => void) => { clear(); speech.stop(); fn(); };
  return <div className="snack-tutorial"><WordIslandTutorialShell title="La merienda de la isla" subtitle="Una fruta para cada amigo." muted={muted} volume={volume} onVolume={onVolume} onMute={() => leave(onMute)} onBack={() => leave(onBack)} onSpeak={() => speech.speak('Una fruta para cada amigo.')}>
    <div className="island-tutorial-steps snack-steps">
      <article className={highlight === 0 ? 'is-speaking' : ''}><b>1</b><h3>Mira cuántos<br /> amigos vienen.</h3><Friends /></article>
      <article className={highlight === 1 ? 'is-speaking' : ''}><b>2</b><h3>Pon una fruta<br /> para cada amigo.</h3><div className="snack-drag"><div className="snack-apple"><img src="/words/island/apple.webp" alt="Manzana" /><Hand aria-hidden="true" /></div><ArrowRight className="snack-drag-arrow" aria-hidden="true" /><div className="snack-target"><Character id="monkey" name="Monito" /></div></div></article>
      <article className={highlight === 2 ? 'is-speaking' : ''}><b>3</b><h3>Comprueba si todos<br /> tienen merienda.</h3><Friends matched /></article>
    </div><div className="snack-actions"><button type="button" className="snack-listen" disabled={muted} onClick={listen}><Volume2 /> Escuchar instrucción</button><button type="button" className="snack-start" onClick={() => leave(onStart)}><Play fill="currentColor" /> ¡Vamos a jugar!</button></div><NarratorNotice message={speech.notice}/>
  </WordIslandTutorialShell></div>;
}
