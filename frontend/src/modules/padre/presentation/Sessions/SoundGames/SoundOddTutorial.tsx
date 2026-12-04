import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Play, Volume2, VolumeX } from 'lucide-react';
import { Btn } from '@/shared/presentation/components/common/Btn';
import { animalById, type AnimalId } from './soundContent';
import type { SoundAudio } from './useSoundAudio';
import './sound-odd-tutorial.css';

type Props = { audio: SoundAudio; volume: number; onVolumeChange: (value: number) => void; onBack: () => void; onToggleMuted: () => void; onSpeak: () => void; onStart: () => void };
const artwork = '/illustrations/sound-garden/';
const chooseDemo = () => {
  const animals: AnimalId[] = ['cow', 'dog', 'cat', 'chick'];
  const first = Math.floor(Math.random() * animals.length);
  const different = (first + 1 + Math.floor(Math.random() * (animals.length - 1))) % animals.length;
  const answer = Math.floor(Math.random() * 3);
  return { answer, sounds: Array.from({ length: 3 }, (_, index) => animals[index === answer ? different : first]) };
};
export function SoundOddTutorial({ audio, volume, onVolumeChange, onBack, onToggleMuted, onSpeak, onStart }: Props) {
  const [demo] = useState(chooseDemo);
  const [playing, setPlaying] = useState(false);
  const [heard, setHeard] = useState(false);
  const [solved, setSolved] = useState(false);
  const [message, setMessage] = useState('Escucha y encuentra el sonido diferente.');
  const operation = useRef(0);
  const busy = useRef(false);
  const timer = useRef<{ id: ReturnType<typeof setTimeout>; resolve: () => void } | null>(null);
  const cancel = () => { operation.current++; audio.stop(); if (timer.current) { clearTimeout(timer.current.id); timer.current.resolve(); timer.current = null; } busy.current = false; setPlaying(false); };
  useEffect(() => () => { operation.current++; audio.stop(); if (timer.current) { clearTimeout(timer.current.id); timer.current.resolve(); timer.current = null; } }, [audio.stop]);
  const listen = async () => {
    if (busy.current || audio.muted || solved) return;
    busy.current = true; setPlaying(true); setHeard(false); setMessage('Escucha con atención.');
    const current = ++operation.current;
    let ok = true;
    for (let index = 0; index < demo.sounds.length; index++) {
      if (current !== operation.current) { ok = false; break; }
      const sound = audio.play(demo.sounds[index]);
      const revision = audio.revision();
      if (!await sound || current !== operation.current || revision !== audio.revision()) { ok = false; break; }
      if (index < demo.sounds.length - 1) await new Promise<void>(resolve => { timer.current = { id: setTimeout(() => { timer.current = null; resolve(); }, 250), resolve }; });
    }
    if (current !== operation.current) return;
    busy.current = false; setPlaying(false); setHeard(ok);
    setMessage(ok ? '¿Cuál sonido es diferente?' : 'Puedes volver a escuchar el coro.');
  };
  const select = async (index: number) => {
    if (!heard || playing || solved || audio.muted || busy.current) return;
    busy.current = true; setPlaying(true);
    const current = ++operation.current;
    const clip = audio.play(demo.sounds[index]); const revision = audio.revision();
    const ok = await clip;
    if (current !== operation.current) return;
    busy.current = false; setPlaying(false);
    if (!ok || revision !== audio.revision()) { setMessage('Puedes escuchar la ficha otra vez.'); return; }
    if (index === demo.answer) { setSolved(true); setMessage('¡Muy bien! Encontraste el sonido diferente.'); }
    else setMessage('¡Sigamos escuchando! Prueba otra ficha.');
  };
  const back = () => { cancel(); onBack(); };
  const start = () => { cancel(); onStart(); };
  return <section className="odd-tutorial" aria-label="Tutorial: El intruso del coro">
    <nav className="odd-toolbar"><button className="asha-press asha-press-light" onClick={back}><ArrowLeft/> Volver a los juegos</button><div><button className="asha-press asha-press-light" onClick={() => { cancel(); onToggleMuted(); }} aria-label={audio.muted ? 'Sonido desactivado' : 'Sonido activado'}>{audio.muted ? <VolumeX/> : <Volume2/>} Sonido {audio.muted ? 'desactivado' : 'activado'}</button><label>Volumen <input aria-label="Volumen general" type="range" min="0" max="100" step="5" value={Math.round(volume * 100)} onChange={event => onVolumeChange(Number(event.target.value) / 100)}/> {Math.round(volume * 100)}%</label></div></nav>
    <header className="odd-header"><div className="odd-plaque"><h1 className="font-display">El intruso<br/>del coro</h1></div><button className="odd-subtitle asha-press asha-press-light" onClick={() => { cancel(); onSpeak(); }} disabled={audio.muted}><Volume2/> En el coro hay un sonido diferente.</button></header>
    <main className="odd-panel"><img className="odd-owl" src={`${artwork}echo-owl-reference.png`} alt=""/><h2 className="odd-panel-title font-display">Así se juega</h2><div className="odd-steps">
      <article><b>1</b><h3>Escucha el coro</h3><div className="odd-animals">{(['cow','cat','dog'] as AnimalId[]).map((id,i)=><img key={i} src={animalById(id).image} alt=""/>)}</div></article>
      <article><b>2</b><h3>Compara los sonidos</h3><div className="odd-speakers" aria-hidden="true"><span><Volume2/></span><span><Volume2/></span><span><Volume2/></span></div></article>
      <article><b>3</b><h3>Encuentra al distinto</h3><div className="odd-animals">{(['cow','dog','cow'] as AnimalId[]).map((id,i)=><span key={i} className={i===1?'example-selected':''}><img src={animalById(id).image} alt=""/></span>)}</div></article>
    </div><div className="odd-demo"><button className="odd-listen" disabled={playing || audio.muted || solved} onClick={() => void listen()}><Volume2/> {playing ? 'Escuchando...' : 'Escuchar el coro'}</button><div className="odd-tiles">{demo.sounds.map((_,index)=><button key={index} className={`odd-tile${solved && index===demo.answer ? ' is-correct' : ''}`} disabled={!heard || playing || solved || audio.muted} aria-label={`Escuchar y elegir ficha ${index+1}`} onClick={() => void select(index)}><img src={`${artwork}memory-tile-back.png`} alt=""/></button>)}</div><p className="odd-feedback" role="status">{audio.error || message}</p></div><Btn variant="cta" size="lg" onClick={start}><Play fill="currentColor"/> ¡Vamos a jugar!</Btn></main>
  </section>;
}
