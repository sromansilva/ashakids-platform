import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Eye, RotateCcw, Star, Volume2, VolumeX } from 'lucide-react';
import { animals, animalById, shuffled, type AnimalId } from './soundContent';
import type { SoundAudio } from './useSoundAudio';
import { ForestProgress } from './ForestProgress';
import './sound-memory-game.css';

export function SoundMemory({ audio, challenge, next, onComplete, volume, onVolumeChange, onToggleMuted }: { audio: SoundAudio; challenge: boolean; next: () => void; onComplete: () => void; volume: number; onVolumeChange: (value: number) => void; onToggleMuted: () => void }) {
  const makeCards = () => { const set = shuffled(animals).slice(0, challenge ? 3 : 2).map(animal => animal.id); return shuffled([...set, ...set]); };
  const [cards, setCards] = useState<AnimalId[]>(makeCards);
  const [opened, setOpened] = useState<number[]>([]), [matched, setMatched] = useState<AnimalId[]>([]), [peek, setPeek] = useState(false), [message, setMessage] = useState('Toca una ficha para empezar.');
  const [busy, setBusy] = useState(false);
  const epoch = useRef(0), locked = useRef(false), complete = useRef(false);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null), peekTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearTimers = () => { if (hideTimer.current) clearTimeout(hideTimer.current); if (peekTimer.current) clearTimeout(peekTimer.current); hideTimer.current = null; peekTimer.current = null; };
  useEffect(() => () => { epoch.current++; clearTimers(); audio.stop(); }, [audio.stop]);
  const reset = () => { epoch.current++; clearTimers(); audio.stop(); locked.current = false; complete.current = false; setBusy(false); setCards(makeCards()); setOpened([]); setMatched([]); setPeek(false); setMessage('Toca una ficha para empezar.'); };
  const flip = async (index: number) => {
    if (locked.current || audio.muted || opened.includes(index) || matched.includes(cards[index])) return;
    const current = epoch.current; locked.current = true; setBusy(true); setPeek(false); if (peekTimer.current) clearTimeout(peekTimer.current);
    const selection = [...opened, index]; setOpened(selection);
    const ok = await audio.play(cards[index]); if (current !== epoch.current) return;
    if (!ok) { setOpened(opened); locked.current = false; setBusy(false); setMessage('No se pudo escuchar. Inténtalo otra vez.'); return; }
    if (selection.length === 1) { locked.current = false; setBusy(false); setMessage('Ahora escucha otra ficha.'); return; }
    if (cards[selection[0]] === cards[selection[1]]) {
      const found = [...matched, cards[index]]; setMatched(found); setOpened([]); locked.current = false; setBusy(false);
      setMessage(found.length === cards.length / 2 ? '¡Encontraste todas las parejas!' : '¡Encontraste una pareja!');
      if (found.length === cards.length / 2 && !complete.current) { complete.current = true; onComplete(); }
    } else { setMessage('¡Escuchemos otra vez!'); hideTimer.current = setTimeout(() => { if (current !== epoch.current) return; setOpened([]); setBusy(false); locked.current = false; setMessage('Prueba con otras fichas.'); }, 1200); }
  };
  const hint = () => { if (busy || audio.muted) return; setPeek(true); if (peekTimer.current) clearTimeout(peekTimer.current); peekTimer.current = setTimeout(() => setPeek(false), 1800); };
  const finished = matched.length === cards.length / 2;
  return <section className="memory-game" aria-label="Juego: Parejas que se escuchan">
    <div className="memory-game-toolbar"><button type="button" onClick={() => { audio.stop(); next(); }}><ArrowLeft/> Volver a los juegos</button><div className="memory-game-audio"><button type="button" onClick={onToggleMuted} aria-label={audio.muted ? 'Sonido desactivado' : 'Sonido activado'} aria-pressed={!audio.muted}>{audio.muted ? <VolumeX/> : <Volume2/>} Sonido {audio.muted ? 'desactivado' : 'activado'}</button><label>Volumen <input type="range" min="0" max="100" step="5" aria-label="Volumen general" value={Math.round(volume*100)} onChange={event => onVolumeChange(Number(event.currentTarget.value)/100)}/> {Math.round(volume*100)}%</label></div></div>
    <header className="memory-game-header"><div className="memory-game-plaque"><h1>Parejas que<br/>se escuchan</h1></div><p><Volume2/> Una memoria llena de sonidos.</p></header>
    <ForestProgress className="memory-game-progress" label="Parejas sonoras" value={matched.length} total={cards.length/2}/>
    <main className="memory-game-panel"><img className="memory-game-owl" src="/illustrations/sound-garden/echo-owl-reference.png" alt=""/>
      {finished ? <div className="memory-game-finish" role="status"><div aria-hidden="true">★ ★ ★</div><h2>¡Encontraste las parejas sonoras!</h2><p>¡Muy bien! Escuchaste y recordaste a todos los amigos.</p><button type="button" onClick={reset}>¡Jugar otra vez!</button><button type="button" onClick={next}>Volver a los juegos</button></div> : <><h2>Toca una ficha, escucha y busca su pareja.</h2><div className="memory-game-cards" aria-label="Memoria de sonidos">{cards.map((id,index)=>{const isMatched=matched.includes(id), visible=peek || opened.includes(index) || isMatched;return <button key={index} type="button" className={`memory-game-card${visible?' is-visible':''}${opened.includes(index)?' is-selected':''}${isMatched?' is-matched':''}`} aria-label={visible ? `Ficha ${index+1}: ${animalById(id).name}${isMatched?', pareja encontrada':''}` : `Escuchar carta ${index+1}`} aria-pressed={visible} disabled={audio.muted || busy || isMatched || opened.includes(index)} onClick={()=>void flip(index)}><span className="memory-game-face memory-game-back-face" aria-hidden="true"/><span className="memory-game-face memory-game-front-face"><img src={animalById(id).image} alt=""/>{isMatched && <Star className="memory-game-match-star" fill="currentColor" aria-hidden="true"/>}</span></button>})}</div><div className="memory-game-actions"><button type="button" onClick={reset}><RotateCcw/> Empezar otra vez</button><button type="button" className="memory-game-hint" disabled={busy || audio.muted} onClick={hint}><Eye/> Ver una pista</button><p role="status"><Volume2/> {audio.error || message}</p></div></>}
    </main>
  </section>;
}
