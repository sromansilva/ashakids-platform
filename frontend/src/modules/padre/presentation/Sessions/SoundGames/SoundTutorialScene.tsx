import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowRight, AudioLines, Check, Equal, Hand, Music2, Volume2 } from 'lucide-react';
import { AnimalCard } from './SoundParts';
import { animalById, animals, type AnimalId } from './soundContent';
import type { SoundGameId } from './soundGames';
import { SoundCountTutorialScene } from './SoundCountTutorialScene';
import { SoundTrainTutorialScene } from './SoundTrainTutorialScene';
import type { SoundAudio } from './useSoundAudio';

const animalsForPairing: AnimalId[] = ['cow', 'cat', 'dog'];
const animalOptions: AnimalId[] = ['dog', 'cow', 'chick', 'cat'];
const withArticle = (id: AnimalId) => id === 'cow' ? 'a la vaca' : `al ${animalById(id).name.toLowerCase()}`;
const demoCues: Record<SoundGameId, readonly [string, string, string]> = {
  explore: ['Toca a la vaca.', 'Escucha su sonido.', 'Prueba con los demás.'],
  identify: ['Escucha la pista.', 'Busca a tu amigo.', 'Toca una respuesta.'],
  pairs2: ['Elige una ficha.', 'Escucha su sonido.', 'Busca a su amigo.'],
  pairs3: ['Elige una ficha.', 'Escucha su sonido.', 'Busca a su amigo.'],
  same: ['Escucha el primero.', 'Escucha el segundo.', 'Compara los sonidos.'],
  sequence: ['Escucha el tren.', 'Recuerda el orden.', 'Llena los vagones.'],
  count: ['Escucha al pollito.', 'Cuenta sus sonidos.', 'Elige cuántos oíste.'],
  memory: ['Voltea una ficha.', 'Escucha su sonido.', 'Busca su pareja.'],
  missing: ['Mira a los amigos.', 'Escucha la ronda.', 'Busca quién falta.'],
  order: ['Escucha la fila.', 'Mira el lugar.', 'Elige quién sonó.'],
  odd: ['Escucha el coro.', 'Compara los sonidos.', 'Encuentra al distinto.'],
};

function Creature({ id, audio, label, ...props }: {
  id: AnimalId; audio: SoundAudio; label?: string; completed?: boolean; active?: boolean; disabled?: boolean; onClick?: () => void;
}) {
  return <AnimalCard animal={animalById(id)} label={label} active={props.active ?? audio.active === id} completed={props.completed} disabled={!!props.disabled || audio.muted || audio.loading || !!audio.active} onClick={props.onClick ?? (() => void audio.play(id))}/>;
}

function SmallPrompt({ children }: { children: ReactNode }) {
  return <p className="sound-tutorial-demo-prompt" aria-live="polite">{children}</p>;
}

function ExploreScene({ audio, onStepChange, onComplete }: { audio: SoundAudio; onStepChange: (step: 0 | 1 | 2) => void; onComplete: () => void }) {
  const [visited, setVisited] = useState<AnimalId[]>([]);
  return <>
    <SmallPrompt>{visited.length === animals.length ? '¡Ya conoces a todos!' : visited.length === 0 ? 'Toca la vaca para escucharla.' : 'Ahora prueba con los demás amigos.'}</SmallPrompt>
    <div className="sound-tutorial-animal-grid">{animals.map(animal => <span key={animal.id} className="sound-tutorial-explore-target">
      <Creature id={animal.id} audio={audio} disabled={visited.length === 0 && animal.id !== 'cow'} completed={visited.includes(animal.id)} onClick={async () => {
        if (animal.id === 'cow') onStepChange(1);
        const heard = await audio.play(animal.id);
        if (!heard) return;
        if (animal.id === 'cow') onStepChange(2);
        if (!visited.includes(animal.id)) {
          setVisited(current => [...current, animal.id]);
          if (visited.length + 1 === animals.length) onComplete();
        }
      }}/>
      {visited.length === 0 && animal.id === 'cow' && <Hand className="sound-tutorial-demo-hand" size={30} aria-hidden="true" />}
    </span>)}</div>
    <span className="sound-tutorial-progress-note">{visited.length === animals.length ? '¡Ya conoces a todos!' : `${visited.length} de ${animals.length} amigos escuchados`}</span>
  </>;
}

/** Three-step, in-card version of the explore demo used by the immersive tutorial. */
export function ExploreTutorialSteps({ audio, step, onStepChange, onComplete }: {
  audio: SoundAudio;
  step: 0 | 1 | 2;
  onStepChange: (step: 0 | 1 | 2) => void;
  onComplete: () => void;
}) {
  const [heard, setHeard] = useState<AnimalId[]>([]);
  const heardRef = useRef(new Set<AnimalId>());
  const enabled = !audio.muted && !audio.loading && !audio.active;
  const cow = animalById('cow');

  const playFriend = async (id: AnimalId) => {
    if (id !== 'cow' && !heardRef.current.has('cow')) return;
    if (id === 'cow' && !heardRef.current.has('cow')) onStepChange(1);
    const played = await audio.play(id);
    if (!played) return;
    if (id === 'cow') onStepChange(2);
    if (!heardRef.current.has(id)) {
      heardRef.current.add(id);
      setHeard([...heardRef.current]);
      if (heardRef.current.size === animals.length) onComplete();
    }
  };

  const cardClass = (index: number) => `sound-tutorial-step sound-tutorial-step--explore${step === index ? ' is-active' : ''}${step > index ? ' is-complete' : ''}`;

  return <ol className="sound-tutorial-steps sound-tutorial-steps--interactive" aria-label="Pasos para descubrir los sonidos">
    <li className={cardClass(0)} aria-current={step === 0 ? 'step' : undefined}>
      <span className="sound-tutorial-step-number" aria-hidden="true">{step > 0 ? <Check size={20}/> : '1'}</span>
      <strong>Toca a un amigo<br/>del jardín.</strong>
      <button type="button" className="sound-tutorial-explore-art sound-tutorial-explore-art--touch" aria-label="Tocar a la vaca para escucharla" disabled={!enabled} onClick={() => void playFriend('cow')}>
        <img src={cow.image} alt="Vaca sonriente" width="320" height="320"/>
        {!heardRef.current.has('cow') && <Hand className="sound-tutorial-hand" size={44} aria-hidden="true"/>}
        {!heardRef.current.has('cow') && <span className="sound-tutorial-tap-ring" aria-hidden="true"/>}
      </button>
    </li>
    <li className={cardClass(1)} aria-current={step === 1 ? 'step' : undefined}>
      <span className="sound-tutorial-step-number" aria-hidden="true">{step > 1 ? <Check size={20}/> : '2'}</span>
      <strong>Escucha<br/>su sonido.</strong>
      <button type="button" className={`sound-tutorial-explore-art sound-tutorial-explore-art--listen${audio.active === 'cow' ? ' is-playing' : ''}`} aria-label="Volver a escuchar a la vaca" disabled={!heardRef.current.has('cow') || !enabled} onClick={() => void playFriend('cow')}>
        <img src={cow.image} alt="La vaca hace su sonido" width="320" height="320"/>
        <AudioLines className="sound-tutorial-waves" size={58} aria-hidden="true"/>
      </button>
    </li>
    <li className={cardClass(2)} aria-current={step === 2 ? 'step' : undefined}>
      <span className="sound-tutorial-step-number" aria-hidden="true">{heard.length === animals.length ? <Check size={20}/> : '3'}</span>
      <strong>Descubre<br/>cómo suena<br/>cada amigo.</strong>
      <div className="sound-tutorial-explore-friends" aria-label="Amigos del jardín">
        {animals.map((animal) => <button key={animal.id} type="button" className={`sound-tutorial-explore-friend sound-tutorial-explore-friend--${animal.id}${heard.includes(animal.id) ? ' is-heard' : ''}${audio.active === animal.id ? ' is-playing' : ''}`} aria-label={animal.id === 'cow' ? 'Escuchar a la vaca' : `Escuchar al ${animal.name.toLowerCase()}`} aria-pressed={heard.includes(animal.id)} disabled={!heardRef.current.has('cow') || !enabled} onClick={() => void playFriend(animal.id)}>
          <img src={animal.image} alt="" width="200" height="200"/>
          {heard.includes(animal.id) && <Check className="sound-tutorial-friend-check" size={20} aria-hidden="true"/>}
        </button>)}
      </div>
    </li>
    <ArrowRight className="sound-tutorial-arrow sound-tutorial-arrow--one" size={42} aria-hidden="true"/>
    <ArrowRight className="sound-tutorial-arrow sound-tutorial-arrow--two" size={42} aria-hidden="true"/>
  </ol>;
}

function IdentifyScene({ audio, onStepChange, onComplete }: { audio: SoundAudio; onStepChange: (step: 0 | 1 | 2) => void; onComplete: () => void }) {
  const [ready, setReady] = useState(false);
  const [answer, setAnswer] = useState<AnimalId | null>(null);
  return <>
    <SmallPrompt>{answer === 'cat' ? '¡Lo encontraste! Era el gato.' : answer ? 'Ese amigo hizo otro sonido. ¡Prueba de nuevo!' : 'Escucha la pista y encuentra al gato.'}</SmallPrompt>
    <button type="button" className="sound-tutorial-listen" disabled={audio.muted || audio.loading || !!audio.active} onClick={async () => { onStepChange(1); const heard = await audio.play('cat'); setReady(heard); if (heard) onStepChange(2); }}><Volume2 size={24}/> Escuchar la pista</button>
    <div className="sound-tutorial-animal-grid is-compact">{animalOptions.map(id => <Creature key={id} id={id} audio={audio} disabled={!ready || audio.muted} completed={answer === id && id === 'cat'} onClick={() => { setAnswer(id); if (id === 'cat') onComplete(); else void audio.play(id); }}/>)}</div>
  </>;
}

function PairingScene({ audio, count, onStepChange, onComplete }: { audio: SoundAudio; count: 2 | 3; onStepChange: (step: 0 | 1 | 2) => void; onComplete: () => void }) {
  const [selected, setSelected] = useState<AnimalId | null>(null);
  const [matched, setMatched] = useState<AnimalId[]>([]);
  const ids = animalsForPairing.slice(0, count);
  return <>
    <SmallPrompt>{matched.length === count ? '¡Todas las fichas llegaron a su amigo!' : selected ? `Ahora toca ${withArticle(selected)} para unir la pareja.` : 'Escucha una ficha y toca al amigo que hace ese sonido.'}</SmallPrompt>
    <div className="sound-tutorial-match-board"><svg className="sound-tutorial-match-thread" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M 37 26 C 47 18, 54 34, 64 28"/></svg><div className="sound-tutorial-token-list" aria-label="Fichas con sonido">{ids.map((id, index) => <button type="button" className={`sound-tutorial-token ${selected === id ? 'is-selected' : ''} ${matched.includes(id) ? 'is-complete' : ''}`} key={id} disabled={audio.muted || audio.loading || !!audio.active || matched.includes(id)} aria-pressed={selected === id} onClick={async () => { onStepChange(1); if (await audio.play(id)) { setSelected(id); onStepChange(2); } }}><Volume2 size={20}/><span>Ficha {index + 1}</span>{matched.includes(id) && <Check size={17}/>}</button>)}</div>
      <div className="sound-tutorial-animal-grid is-compact">{ids.map(id => <Creature key={id} id={id} audio={audio} disabled={audio.muted || !selected || matched.includes(id)} completed={matched.includes(id)} onClick={() => { if (!selected) return; if (selected === id) { setMatched(current => [...current, id]); setSelected(null); if (matched.length + 1 === count) onComplete(); } else { setSelected(null); void audio.play(id); } }}/>)}</div></div>
  </>;
}

function SameScene({ audio, onStepChange, onComplete }: { audio: SoundAudio; onStepChange: (step: 0 | 1 | 2) => void; onComplete: () => void }) {
  const [heard, setHeard] = useState<AnimalId[]>([]);
  const [answer, setAnswer] = useState<'same' | 'different' | null>(null);
  const pair: AnimalId[] = ['cow', 'dog'];
  return <>
    <SmallPrompt>{answer === 'different' ? '¡Correcto! La vaca y el perro suenan diferente.' : answer ? 'Esta vez los sonidos son diferentes. Inténtalo otra vez.' : 'Escucha los dos amigos y decide si suenan igual.'}</SmallPrompt>
    <div className="sound-tutorial-sound-pair">{pair.map((id, index) => <button type="button" className={`sound-tutorial-listen ${heard.includes(id) ? 'is-heard' : ''} ${audio.active === id ? 'is-playing' : ''}`} key={id} disabled={audio.muted || audio.loading || !!audio.active} onClick={async () => { if (await audio.play(id)) { const next = heard.includes(id) ? heard : [...heard, id]; setHeard(next); onStepChange(next.length === 2 ? 2 : 1); } }}><Volume2 size={28}/><span>Sonido {index + 1}<strong>{animalById(id).name}</strong></span><img src={animalById(id).image} alt=""/>{heard.includes(id) && <Check size={18}/>}</button>)}</div>
    <div className="sound-tutorial-answer-row"><button type="button" className={`sound-tutorial-answer${answer === 'same' ? ' is-incorrect' : ''}`} disabled={heard.length < 2} aria-label="Suenan iguales" onClick={() => setAnswer('same')}><Equal size={26}/> Iguales</button><button type="button" className={`sound-tutorial-answer${answer === 'different' ? ' is-correct' : ''}`} disabled={heard.length < 2} onClick={() => { setAnswer('different'); onComplete(); }}><span aria-hidden="true">≠</span> Diferentes</button></div>
  </>;
}

function MemoryScene({ audio, onStepChange, onComplete }: { audio: SoundAudio; onStepChange: (step: 0 | 1 | 2) => void; onComplete: () => void }) {
  const cards: AnimalId[] = ['cow', 'cat', 'cow', 'cat'];
  const [opened, setOpened] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [message, setMessage] = useState('Toca una ficha para escuchar su sonido.');
  const [busy, setBusy] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const generation = useRef(0);
  useEffect(() => () => { generation.current++; if (timer.current) clearTimeout(timer.current); }, []);
  const reset = () => { generation.current++; if (timer.current) clearTimeout(timer.current); audio.stop(); setOpened([]); setMatched([]); setBusy(false); setMessage('Toca una ficha para escuchar su sonido.'); onStepChange(0); };
  const flip = async (index: number) => {
    if (busy || audio.muted || opened.includes(index) || matched.includes(index)) return;
    const current = generation.current;
    const next = [...opened, index];
    setBusy(true); setOpened(next); onStepChange(1); setMessage('Escucha con atención.');
    const played = await audio.play(cards[index]);
    if (current !== generation.current) return;
    if (!played) { setOpened(opened); setBusy(false); setMessage('No se pudo escuchar. Inténtalo otra vez.'); return; }
    if (next.length === 1) { setBusy(false); onStepChange(2); setMessage('Toca otra ficha y escucha si suena igual.'); return; }
    if (cards[next[0]] === cards[next[1]]) {
      const found = [...matched, ...next]; setMatched(found); setOpened([]); setBusy(false); setMessage(found.length === cards.length ? '¡Encontraste todas las parejas!' : '¡Encontraste una pareja! Busca la siguiente.'); if (found.length === cards.length) onComplete();
    } else { setMessage('¡Escuchemos otra vez!'); timer.current = setTimeout(() => { timer.current = null; setOpened([]); setBusy(false); setMessage('Inténtalo otra vez: toca una ficha.'); onStepChange(0); }, 1100); }
  };
  return <><div className="memory-practice-prompt"><b>¡Practica!</b><SmallPrompt>{message}</SmallPrompt></div><div className="sound-tutorial-memory-grid">{cards.map((id,index) => {
    const visible = opened.includes(index) || matched.includes(index), complete = matched.includes(index);
    return <button type="button" key={index} className={`sound-tutorial-memory-card ${visible ? 'is-visible' : ''} ${complete ? 'is-complete' : ''}`} aria-label={visible ? `Ficha ${index + 1}: ${animalById(id).name}` : `Voltear ficha ${index + 1}`} aria-pressed={visible} disabled={audio.muted || busy || visible} onClick={() => void flip(index)}><span className="memory-face memory-back"><Music2 aria-hidden="true"/></span><span className="memory-face memory-front"><img src={animalById(id).image} alt=""/>{complete && <Check className="memory-check" aria-hidden="true"/>}</span></button>;
  })}</div><button type="button" className="memory-reset" onClick={reset}>↻ Repetir demostración</button></>;
}

function MissingScene({ audio, onStepChange, onComplete }: { audio: SoundAudio; onStepChange: (step: 0 | 1 | 2) => void; onComplete: () => void }) {
  const [heard, setHeard] = useState(false);
  const [answer, setAnswer] = useState<AnimalId | null>(null);
  return <>
    <SmallPrompt>{answer === 'dog' ? '¡Lo descubriste! El perro no sonó.' : answer ? 'Ese amigo sí hizo un sonido. ¿Quién falta?' : 'Escucha a los amigos y descubre quién se quedó callado.'}</SmallPrompt>
    <button type="button" className="sound-tutorial-listen" disabled={audio.muted || audio.loading || !!audio.active} onClick={async () => { onStepChange(1); const first = await audio.play('cow'); if (first) { const second = await audio.play('cat'); setHeard(second); if (second) onStepChange(2); } }}><Volume2 size={23}/> Escuchar a los amigos</button>
    <div className="sound-tutorial-animal-grid is-compact">{animalOptions.map(id => <Creature key={id} id={id} audio={audio} disabled={!heard || audio.muted} completed={answer === 'dog' && id === answer} onClick={() => { setAnswer(id); if (id === 'dog') onComplete(); else void audio.play(id); }}/>)}</div>
  </>;
}

function OrderScene({ audio, onStepChange, onComplete }: { audio: SoundAudio; onStepChange: (step: 0 | 1 | 2) => void; onComplete: () => void }) {
  const sequence: AnimalId[] = ['cat', 'cow', 'dog'];
  const [position, setPosition] = useState<0 | 2>(0);
  const [answer, setAnswer] = useState<AnimalId | null>(null);
  const [heard, setHeard] = useState(false);
  return <>
    <SmallPrompt>{answer === sequence[position] ? `¡Sí! ${animalById(answer).name} sonó ${position === 0 ? 'primero' : 'al final'}.` : answer ? 'Mira la fila de sonidos y vuelve a probar.' : 'Escucha la fila y busca quién sonó en ese lugar.'}</SmallPrompt>
    <button type="button" className="sound-tutorial-listen" disabled={audio.muted || audio.loading || !!audio.active} onClick={async () => { for (const id of sequence) if (!await audio.play(id)) return; setHeard(true); onStepChange(1); }}><Volume2 size={23}/> Escuchar la fila</button>
    <div className="sound-tutorial-order-row" aria-label="Fila de sonidos">{sequence.map((id, index) => <div className="sound-tutorial-order-place" key={id}><span>{index === 0 ? 'Primero' : index === 2 ? 'Al final' : 'En medio'}</span><img src={animalById(id).image} alt={animalById(id).name}/></div>)}</div>
    <div className="sound-tutorial-answer-row"><button type="button" className={`sound-tutorial-position ${position === 0 ? 'is-selected' : ''}`} aria-pressed={position === 0} onClick={() => { setPosition(0); setAnswer(null); onStepChange(2); }}>¿Quién fue primero?</button><button type="button" className={`sound-tutorial-position ${position === 2 ? 'is-selected' : ''}`} aria-pressed={position === 2} onClick={() => { setPosition(2); setAnswer(null); onStepChange(2); }}>¿Quién fue al final?</button></div>
    <div className="sound-tutorial-choice-row">{(['cat', 'cow', 'dog'] as AnimalId[]).map(id => <Creature key={id} id={id} audio={audio} disabled={!heard} completed={answer === id && answer === sequence[position]} onClick={() => { setAnswer(id); if (id === sequence[position]) onComplete(); else void audio.play(id); }}/>)}</div>
  </>;
}

function OddScene({ audio, onStepChange, onComplete }: { audio: SoundAudio; onStepChange: (step: 0 | 1 | 2) => void; onComplete: () => void }) {
  const chorus: AnimalId[] = ['cow', 'dog', 'cow'];
  const [heard, setHeard] = useState(false);
  const [answer, setAnswer] = useState<AnimalId | null>(null);
  return <>
    <SmallPrompt>{answer === 'dog' ? '¡Encontraste al intruso! El perro suena diferente.' : answer ? 'Ese amigo sí se repite en el coro. Busca el sonido distinto.' : 'Escucha el coro: dos amigos suenan igual y uno diferente.'}</SmallPrompt>
    <button type="button" className="sound-tutorial-listen" disabled={audio.muted || audio.loading || !!audio.active} onClick={async () => { onStepChange(1); for (const id of chorus) if (!await audio.play(id)) return; setHeard(true); onStepChange(2); }}><Volume2 size={23}/> Escuchar el coro</button>
    <div className="sound-tutorial-chorus" aria-label="Tres sonidos del coro">{chorus.map((id, index) => <span key={index}>{index + 1}<img src={animalById(id).image} alt={animalById(id).name}/></span>)}</div>
    <div className="sound-tutorial-choice-row">{animalOptions.slice(0, 3).map(id => <Creature key={id} id={id} audio={audio} disabled={!heard || audio.muted} completed={answer === 'dog' && id === answer} onClick={() => { setAnswer(id); if (id === 'dog') onComplete(); else void audio.play(id); }}/>)}</div>
  </>;
}

export function SoundTutorialScene({ gameId, audio, step = 0, onStepChange = () => {}, onComplete = () => {}, onTrainProgress }: { gameId: SoundGameId; audio: SoundAudio; step?: 0 | 1 | 2; onStepChange?: (step: 0 | 1 | 2) => void; onComplete?: () => void; onTrainProgress?: (count: number) => void }) {
  let scene: ReactNode;
  switch (gameId) {
    case 'explore': scene = <ExploreScene audio={audio} onStepChange={onStepChange} onComplete={onComplete}/>; break;
    case 'identify': scene = <IdentifyScene audio={audio} onStepChange={onStepChange} onComplete={onComplete}/>; break;
    case 'pairs2': scene = <PairingScene key={gameId} audio={audio} count={2} onStepChange={onStepChange} onComplete={onComplete}/>; break;
    case 'pairs3': scene = <PairingScene key={gameId} audio={audio} count={3} onStepChange={onStepChange} onComplete={onComplete}/>; break;
    case 'same': scene = <SameScene audio={audio} onStepChange={onStepChange} onComplete={onComplete}/>; break;
    case 'sequence': scene = <SoundTrainTutorialScene audio={audio} onStepChange={onStepChange} onComplete={onComplete} onTrainProgress={onTrainProgress}/>; break;
    case 'count': scene = <SoundCountTutorialScene audio={audio} onStepChange={onStepChange} onComplete={onComplete}/>; break;
    case 'memory': scene = <MemoryScene audio={audio} onStepChange={onStepChange} onComplete={onComplete}/>; break;
    case 'missing': scene = <MissingScene audio={audio} onStepChange={onStepChange} onComplete={onComplete}/>; break;
    case 'order': scene = <OrderScene audio={audio} onStepChange={onStepChange} onComplete={onComplete}/>; break;
    case 'odd': scene = <OddScene audio={audio} onStepChange={onStepChange} onComplete={onComplete}/>; break;
  }
  return <div className={`sound-tutorial-demo sound-tutorial-demo-${gameId}`} data-demo-phase={step} data-testid="sound-tutorial-scene">
    <span className="sound-tutorial-auto-cue" aria-hidden="true"><span>Paso {step + 1}</span>{demoCues[gameId][step]}</span>
    {scene}
  </div>;
}
