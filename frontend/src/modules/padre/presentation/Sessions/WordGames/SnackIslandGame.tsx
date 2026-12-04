import { useRef, useState, type PointerEvent } from 'react';
import { Check, Lightbulb, RotateCcw, Star, Volume2 } from 'lucide-react';
import { WordIslandTutorialShell } from './WordIslandTutorialShell';
import { shuffle } from './wordContent';
import type { WordSpeech } from './WordParts';
import './snack-island-game.css';

type Props = { speech: WordSpeech; muted: boolean; volume: number; onVolume: (n: number) => void; onMute: () => void; onBack: () => void; onComplete: () => void; onRestart: () => void; saveState: string; onRetrySave: () => void };
const animals = [
  { id: 'rabbit', name: 'Conejito', sprite: true }, { id: 'monkey', name: 'Monito', sprite: true },
  { id: 'turtle', name: 'Tortuguita', sprite: true }, { id: 'cat', name: 'Gatito', sprite: false },
  { id: 'dog', name: 'Perrito', sprite: false },
] as const;
const fruits = [
  { id: 'apple', name: 'Manzana' }, { id: 'banana', name: 'Plátano' },
  { id: 'orange', name: 'Naranja' }, { id: 'strawberry', name: 'Fresa' }, { id: 'grapes', name: 'Uvas' },
] as const;
const levels = ['Mi primer picnic', 'Compartimos juntos', 'Una gran merienda', 'Fiesta en la isla'];
type Fruit = typeof fruits[number];
type Pick = { fruit: number; from: number | null };
type Drag = Pick & { pointer: number; startX: number; startY: number; moved: boolean };
function makeRound(level: number) {
  const count = level + 2;
  return { guests: level === 0 ? [animals[0], animals[1]] : shuffle(animals).slice(0, count), food: level === 0 ? [fruits[0], fruits[1], fruits[2]] : shuffle(fruits).slice(0, Math.min(count + 1, fruits.length)), plates: Array<number | null>(count).fill(null) };
}
function FruitArt({ fruit }: { fruit: Fruit }) {
  return fruit.id === 'orange' || fruit.id === 'strawberry'
    ? <span aria-hidden="true" className={`picnic-fruit-sprite picnic-fruit-sprite--${fruit.id}`} />
    : <img src={`/words/island/${fruit.id}.webp`} alt="" draggable={false} />;
}

export function SnackIslandGame({ speech, muted, volume, onVolume, onMute, onBack, onComplete, onRestart, saveState, onRetrySave }: Props) {
  const [level, setLevel] = useState(0), [round, setRound] = useState(() => makeRound(0));
  const [selected, setSelected] = useState<Pick | null>(null), [dragPoint, setDragPoint] = useState<{ x: number; y: number; fruit: number } | null>(null);
  const [hover, setHover] = useState<number | null>(null), [solved, setSolved] = useState(false), [finished, setFinished] = useState(false), [message, setMessage] = useState('');
  const drag = useRef<Drag | null>(null), skipClick = useRef<Pick | null>(null);
  const count = round.plates.filter(value => value !== null).length;
  const say = (text: string) => { if (!muted) speech.speak(text); };
  function announce(text: string) { setMessage(text); say(text); }
  function reset() { speech.stop(); onRestart(); setLevel(0); setRound(makeRound(0)); setSelected(null); setSolved(false); setFinished(false); setMessage(''); }
  function place(pick: Pick, target: number) {
    if (solved || finished) return;
    if (pick.from === target) { setSelected(null); return; }
    if (round.plates[target] !== null) { announce('Este amiguito ya tiene su fruta. Busca otro plato.'); return; }
    setRound(old => { const plates = [...old.plates]; if (pick.from !== null) plates[pick.from] = null; plates[target] = pick.fruit; return { ...old, plates }; });
    setSelected(null); announce(`¡Una fruta para ${round.guests[target].name}! ¡Muy bien!`);
  }
  function returnFruit(pick: Pick) {
    if (pick.from === null || solved) return;
    setRound(old => { const plates = [...old.plates]; plates[pick.from!] = null; return { ...old, plates }; });
    setSelected(null); setMessage('La fruta volvió a la cesta.');
  }
  function down(event: PointerEvent<HTMLButtonElement>, pick: Pick) {
    if (solved || finished || event.button !== 0) return;
    drag.current = { ...pick, pointer: event.pointerId, startX: event.clientX, startY: event.clientY, moved: false };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  }
  function move(event: PointerEvent<HTMLButtonElement>) {
    const current = drag.current; if (!current || current.pointer !== event.pointerId) return;
    if (Math.hypot(event.clientX - current.startX, event.clientY - current.startY) > 7) current.moved = true;
    if (!current.moved) return;
    setDragPoint({ x: event.clientX, y: event.clientY, fruit: current.fruit });
    const target = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('[data-picnic-plate]');
    setHover(target ? Number(target.dataset.picnicPlate) : null);
  }
  function end(event: PointerEvent<HTMLButtonElement>, cancel = false) {
    const current = drag.current; if (!current || current.pointer !== event.pointerId) return;
    drag.current = null; setDragPoint(null); setHover(null);
    if (!current.moved) return;
    skipClick.current = { fruit: current.fruit, from: current.from };
    const target = cancel ? null : document.elementFromPoint(event.clientX, event.clientY);
    const plate = target?.closest<HTMLElement>('[data-picnic-plate]');
    if (plate) place(current, Number(plate.dataset.picnicPlate));
    else if (target?.closest('[data-picnic-basket]')) returnFruit(current);
  }
  function choose(pick: Pick) {
    const skipped = skipClick.current; skipClick.current = null;
    if (skipped && skipped.fruit === pick.fruit && skipped.from === pick.from) return;
    if (solved) return;
    if (selected && pick.from !== null && selected.fruit !== pick.fruit) { announce('Este amiguito ya tiene su fruta. Busca otro plato.'); return; }
    setSelected(pick); setMessage('Ahora toca un plato vacío.');
  }
  function check() {
    if (solved) return;
    if (count !== round.guests.length) { announce('Todavía hay un amiguito esperando.'); return; }
    setSolved(true); setSelected(null); announce('¡Todos tienen su merienda!');
    if (level === 3) { setFinished(true); onComplete(); }
  }
  function next() { if (!solved || level >= 3) return; const n = level + 1; setLevel(n); setRound(makeRound(n)); setSolved(false); setSelected(null); setMessage(''); }
  const handlers = (pick: Pick) => ({ onPointerDown: (event: PointerEvent<HTMLButtonElement>) => down(event, pick), onPointerMove: move, onPointerUp: (event: PointerEvent<HTMLButtonElement>) => end(event), onPointerCancel: (event: PointerEvent<HTMLButtonElement>) => end(event, true), onClick: () => choose(pick) });
  return <div className="snack-game"><WordIslandTutorialShell title="La merienda de la isla" subtitle="Una fruta para cada amigo." variant="game" muted={muted} volume={volume} onVolume={onVolume} onMute={onMute} onBack={() => { speech.stop(); onBack(); }} onSpeak={() => say('Una fruta para cada amigo.')}>
    <div className="picnic-top"><div className="picnic-level"><strong>Nivel {level + 1}</strong><span>{round.guests.length} amigos</span></div><h2 className="font-display">¡Reparte una fruta para cada amigo!</h2><div className="picnic-counter"><Star className="fill-warn text-warn" /> Meriendas preparadas: <strong className="font-display">{count}/{round.guests.length}</strong></div></div>
    <div className="picnic-title">{levels[level]}</div>
    <div className="picnic-scene"><div className="picnic-table" aria-hidden="true" /><div className={`picnic-guests picnic-guests--${round.guests.length}`}>{round.guests.map((guest, index) => {
      const fruitIndex = round.plates[index];
      return <div className={`picnic-guest ${fruitIndex !== null ? 'has-fruit' : ''}`} key={guest.id}>
        {guest.sprite ? <div className={`picnic-character picnic-character--${guest.id}`} role="img" aria-label={guest.name} /> : <img className="picnic-animal" src={`/words/island/${guest.id}.webp`} alt={guest.name} />}
        <div className={`picnic-plate ${hover === index ? 'is-hovered' : ''} ${selected && fruitIndex === null ? 'is-available' : ''}`} data-picnic-plate={index}>
          {fruitIndex === null ? <button type="button" className="picnic-empty-plate" aria-label={`Plato vacío de ${guest.name}`} onClick={() => selected && place(selected, index)} /> : <button type="button" className={`picnic-placed-fruit ${selected?.from === index ? 'is-selected' : ''}`} aria-pressed={selected?.from === index} aria-label={`${round.food[fruitIndex].name} en plato de ${guest.name}. Toca para seleccionar o arrastra a la cesta`} {...handlers({ fruit: fruitIndex, from: index })}><FruitArt fruit={round.food[fruitIndex]} /></button>}
        </div><strong className="picnic-name">{guest.name}</strong></div>;
    })}</div></div>
    <div className="picnic-tray" data-picnic-basket="true" onClick={event => { if (event.target === event.currentTarget && selected) returnFruit(selected); }}>
      <button type="button" className="picnic-basket" aria-label="Devolver fruta seleccionada a la cesta" onClick={() => selected && returnFruit(selected)}><img src="/words/island/snack-basket.png" alt="" /></button>
      <div className="picnic-fruit-section"><p>Toca una fruta y luego un plato vacío. También puedes arrastrarla.</p><div className="picnic-fruits">{round.food.map((fruit, index) => <button key={fruit.id} type="button" className={`picnic-fruit ${selected?.fruit === index && selected.from === null ? 'is-selected' : ''}`} aria-label={`Seleccionar ${fruit.name}`} aria-pressed={selected?.fruit === index && selected.from === null} disabled={round.plates.includes(index) || solved} {...handlers({ fruit: index, from: null })}><FruitArt fruit={fruit} /></button>)}</div></div>
      <div className="picnic-primary">{solved ? finished ? <button onClick={reset}>¡Jugar otra vez!</button> : <button onClick={next}>Siguiente nivel</button> : <button onClick={check}><Check /> Comprobar merienda</button>}</div>
    </div>
    <div className="picnic-controls"><button onClick={() => announce('Elige una fruta y llévala a un plato vacío.')}><Lightbulb /> Dame una pista</button><button disabled={muted} onClick={() => say('Arrastra una fruta a cada plato. También puedes tocar una fruta y después un plato.')}><Volume2 /> Escuchar instrucción</button><button onClick={reset}><RotateCcw /> Empezar otra vez</button></div>
    <p className="picnic-message" role="status">{finished ? '¡Fiesta en la isla! Todos los amigos tienen su merienda.' : message}</p>
    {finished && <div className="picnic-confetti" aria-hidden="true">✦ ✧ ✦ ✧ ✦</div>}
    {finished && <p className="picnic-save" role="status">{saveState === 'saving' ? 'Guardando…' : saveState === 'saved' ? 'Participación registrada.' : saveState === 'error' ? 'No se pudo guardar la participación.' : ''}{saveState === 'error' && <button onClick={onRetrySave}>Reintentar guardado</button>}</p>}
    {dragPoint && <div className="picnic-drag-ghost" style={{ left: dragPoint.x, top: dragPoint.y }}><FruitArt fruit={round.food[dragPoint.fruit]} /></div>}
  </WordIslandTutorialShell></div>;
}
