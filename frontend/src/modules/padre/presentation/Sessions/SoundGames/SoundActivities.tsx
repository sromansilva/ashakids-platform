import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, Check, Hand, Headphones, Music2, Play, RotateCcw, Sparkles, Star, Volume2, VolumeX, Waves } from 'lucide-react';
import { animals, shuffled, type AnimalId } from './soundContent';
import { AnimalCard, AnimalPicture, MatchDemo, SoundCelebration, SoundFeedback, SoundProgress } from './SoundParts';
import type { SoundAudio } from './useSoundAudio';
import './sound-explore-screen.css';
import './sound-pairs3-celebration.css';
import './sound-pairs3-game.css';

interface ActivityProps { audio: SoundAudio; next: () => void; onComplete?: () => void }
interface ExploreActivityProps extends ActivityProps {
  muted: boolean;
  practiceState: 'idle' | 'saving' | 'saved' | 'error';
  onToggleMuted: () => void;
  onReplayInstructions: () => void;
  onRestart: () => void;
  onRetrySave: () => void;
}

export function ExploreSounds({ audio, next, onComplete, muted, practiceState, onToggleMuted, onReplayInstructions, onRestart, onRetrySave }: ExploreActivityProps) {
  const [explored, setExplored] = useState<AnimalId[]>([]);
  const [last, setLast] = useState<AnimalId | null>(null);
  const [celebrate, setCelebrate] = useState(false);
  const current = useRef(true);
  const heading = useRef<HTMLHeadingElement>(null);
  const celebrationHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { current.current = true; return () => { current.current = false; }; }, []);
  useEffect(() => {
    if (celebrate) celebrationHeading.current?.focus({ preventScroll: true });
    else heading.current?.focus({ preventScroll: true });
  }, [celebrate]);
  async function explore(id: AnimalId) {
    setLast(id);
    if (!await audio.play(id) || !current.current) return;
    setExplored(previous => previous.includes(id) ? previous : [...previous, id]);
  }
  useEffect(() => { if (explored.length === animals.length) setCelebrate(true); }, [explored]);
  useEffect(() => { if (celebrate) onComplete?.(); }, [celebrate, onComplete]);

  function restart() {
    audio.stop();
    setExplored([]);
    setLast(null);
    setCelebrate(false);
    onRestart();
  }

  return <div className="sound-explore-viewport">
    <section className={`sound-explore-screen${celebrate ? ' is-celebrating' : ''}`} aria-labelledby="sound-explore-title">
      <div className="sound-explore-landscape" aria-hidden="true" />

      <button type="button" className="sound-explore-back" onClick={next}>
        <ArrowLeft size={21} aria-hidden="true" />
        Volver a los juegos
      </button>
      <button
        type="button"
        className="sound-explore-audio-toggle"
        aria-pressed={!muted}
        aria-label={muted ? 'Activar sonido' : 'Silenciar'}
        onClick={onToggleMuted}
      >
        {muted ? <VolumeX size={22} aria-hidden="true" /> : <Volume2 size={22} aria-hidden="true" />}
        <span>Sonido: {muted ? 'Desactivado' : 'Activado'}</span>
      </button>

      <header className="sound-explore-heading">
        <img className="sound-explore-plaque" src="/illustrations/sound-garden/title-plaque-v1.png" alt="" aria-hidden="true" />
        <img className="sound-explore-xylophone" src="/illustrations/sound-garden/xylophone-v1.png" alt="" aria-hidden="true" />
        <h1 id="sound-explore-title" ref={heading} tabIndex={-1}>Toca y descubre</h1>
      </header>

      <p className="sound-explore-subtitle"><Star size={29} fill="currentColor" aria-hidden="true" /><span>Cuatro amigos tienen algo que contarte.</span><Star size={29} fill="currentColor" aria-hidden="true" /></p>
      <div className="sound-explore-instruction">
        <span className="sound-explore-instruction-icon" aria-hidden="true"><Volume2 size={23} /></span>
        <p>Toca a un amigo para escucharlo; también puedes moverlo por el taller.</p>
      </div>

      <div className="sound-explore-progress" role="progressbar" aria-label="Amigos escuchados" aria-valuemin={0} aria-valuemax={animals.length} aria-valuenow={explored.length} aria-valuetext={`${explored.length} de ${animals.length}`}>
        <strong>Amigos escuchados:</strong>
        <span className="sound-explore-stars" aria-hidden="true">
          {animals.map((animal, index) => <Star key={animal.id} className={index < explored.length ? 'is-lit' : ''} size={46} fill="currentColor" />)}
        </span>
        <span className="sound-explore-count" aria-live="polite">{explored.length} de {animals.length}</span>
      </div>

      <div className="sound-explore-grid" role="group" aria-label="Amigos del jardín">
        {animals.map(animal => <ExplorationCard
          key={animal.id}
          animal={animal}
          onClick={() => void explore(animal.id)}
          active={audio.active === animal.id}
          completed={explored.includes(animal.id)}
          voice={last === animal.id}
        />)}
      </div>

      <div className="sound-explore-actions">
        <button type="button" className="sound-explore-action" onClick={restart}><RotateCcw size={21} aria-hidden="true" /> Empezar otra vez</button>
        <button type="button" className="sound-explore-action" disabled={muted} onClick={onReplayInstructions}><Volume2 size={21} aria-hidden="true" /> Repetir instrucciones</button>
      </div>

      {audio.error && <p className="sound-explore-error" role="alert">{audio.error}</p>}
      {practiceState === 'error' && <p className="sound-explore-save-error" role="alert">No se pudo guardar la participación. <button type="button" onClick={onRetrySave}>Reintentar</button></p>}
      {practiceState === 'saving' && <p className="sound-explore-save-status" role="status">Guardando tu participación…</p>}

      {celebrate && <div className="sound-explore-celebration-backdrop">
        <section className="sound-explore-celebration" role="dialog" aria-modal="true" aria-labelledby="sound-explore-celebration-title">
          <div className="sound-explore-celebration-stars" aria-hidden="true"><Sparkles size={35} /><Star size={63} fill="currentColor" /><Sparkles size={35} /></div>
          <p className="sound-explore-celebration-kicker">¡Cuatro sonidos descubiertos!</p>
          <h2 id="sound-explore-celebration-title" ref={celebrationHeading} tabIndex={-1}>¡Ya conoces sus sonidos!</h2>
          <p>Tus cuatro amigos te esperan cuando quieras volver.</p>
          {practiceState === 'saving' && <p className="sound-explore-celebration-save" role="status">Guardando tu participación…</p>}
          {practiceState === 'saved' && <p className="sound-explore-celebration-save" role="status">Tu participación quedó guardada.</p>}
          {practiceState === 'error' && <p className="sound-explore-celebration-save is-error" role="alert">No se pudo guardar la participación. <button type="button" onClick={onRetrySave}>Reintentar</button></p>}
          <div className="sound-explore-celebration-actions">
            <button type="button" className="sound-explore-action is-primary" onClick={restart}><RotateCcw size={20} aria-hidden="true" /> Otra vez</button>
            <button type="button" className="sound-explore-action" onClick={next}>Elegir otro juego <ArrowRight size={20} aria-hidden="true" /></button>
          </div>
        </section>
      </div>}
    </section>
  </div>;
}

function ExplorationCard({ animal, onClick, active, completed, voice }: {
  animal: (typeof animals)[number]; onClick: () => void; active: boolean; completed: boolean; voice: boolean;
}) {
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const drag = useRef<{ pointer: number; x: number; y: number; left: number; top: number } | null>(null);
  function start(event: PointerEvent<HTMLButtonElement>) {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    drag.current = { pointer: event.pointerId, x: event.clientX, y: event.clientY, left: offset.x, top: offset.y };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function move(event: PointerEvent<HTMLButtonElement>) {
    if (drag.current?.pointer !== event.pointerId) return;
    setOffset({ x: Math.max(-44, Math.min(44, drag.current.left + event.clientX - drag.current.x)), y: Math.max(-30, Math.min(30, drag.current.top + event.clientY - drag.current.y)) });
  }
  return <div className="sound-explore-piece" style={{ transform: `translate(${offset.x}px, ${offset.y}px)` }}>
    <button
      type="button"
      className={`sound-explore-card${active ? ' is-active' : ''}${completed ? ' is-complete' : ''}`}
      style={{ '--animal-soft': animal.color } as React.CSSProperties}
      aria-label={animal.name}
      aria-pressed={completed}
      onClick={onClick}
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={() => { drag.current = null; }}
      onPointerCancel={() => { drag.current = null; }}
    >
      <span className="sound-explore-card-speaker" aria-hidden="true"><Volume2 size={23} /></span>
      <AnimalPicture animal={animal} />
      <strong>{animal.name}</strong>
      {completed && <span className="sound-explore-sr">Sonido escuchado</span>}
      {voice && <span className="sound-explore-sr">{animal.voice}</span>}
    </button>
  </div>;
}

interface PairGamePresentation {
  muted: boolean;
  onBack: () => void;
  onToggleMuted: () => void;
  onRepeatInstructions: () => void;
  onSuccess: (levelComplete: boolean) => void;
  onRetry: () => void;
}

function createPairLevels(count: 2 | 3, presentation?: PairGamePresentation) {
  if (!presentation || count !== 3 || animals.length < 4) return [shuffled(animals).slice(0, count)];
  // With four animal friends, each level is a different three-animal combination.
  return shuffled(animals.map(excluded => shuffled(animals.filter(animal => animal.id !== excluded.id))));
}

export function MatchSounds({ audio, next, count, onComplete, presentation }: ActivityProps & { count: 2 | 3; presentation?: PairGamePresentation }) {
  const [levels, setLevels] = useState(() => createPairLevels(count, presentation));
  const [levelIndex, setLevelIndex] = useState(0);
  const set = levels[levelIndex] ?? levels[0];
  const [tokens, setTokens] = useState(() => shuffled(levels[0]));
  const [selected, setSelected] = useState<AnimalId | null>(null);
  const [heard, setHeard] = useState<AnimalId[]>([]);
  const [matched, setMatched] = useState<AnimalId[]>([]);
  const [feedback, setFeedback] = useState(() => presentation ? 'Toma una ficha y llévala hasta su animal.' : 'Elige una ficha y escucha su sonido.');
  const [feedbackTone, setFeedbackTone] = useState<'neutral' | 'success' | 'retry'>('neutral');
  const [wrongTarget, setWrongTarget] = useState<AnimalId | null>(null);
  const [dragging, setDragging] = useState<{ id: AnimalId; x: number; y: number } | null>(null);
  const [dragOverTarget, setDragOverTarget] = useState<AnimalId | null>(null);
  const [demoActive, setDemoActive] = useState(Boolean(presentation));
  const current = useRef(true);
  const heardRef = useRef<AnimalId[]>([]);
  const pointerDrag = useRef<{ id: AnimalId; pointer: number; x: number; y: number; dx: number; dy: number; moved: boolean } | null>(null);
  const suppressClick = useRef<AnimalId | null>(null);
  const boardRef = useRef<HTMLElement | null>(null);
  useEffect(() => { current.current = true; return () => { current.current = false; }; }, []);
  async function listen(id: AnimalId) {
    setDemoActive(false);
    setSelected(id); setFeedback('Escucha y busca su animal.'); setFeedbackTone('neutral'); setWrongTarget(null);
    if (await audio.play(id) && current.current) { heardRef.current = [...new Set([...heardRef.current, id])]; setHeard(heardRef.current); }
  }
  function match(target: AnimalId, token: AnimalId | null = selected) {
    setDemoActive(false);
    if (!token || (!presentation && !heardRef.current.includes(token))) {
      setFeedback(token ? 'Escucha la ficha primero.' : 'Toca una ficha para escucharla y elegirla.');
      setFeedbackTone('retry'); setWrongTarget(null); return;
    }
    if (matched.includes(token) || matched.includes(target)) return;
    audio.stop();
    if (token === target) {
      const nextMatched = [...matched, target];
      const levelComplete = nextMatched.length === set.length;
      setMatched(nextMatched); setSelected(null); setWrongTarget(null); setFeedback(presentation ? (levelComplete ? '¡Nivel completado! ¡Muy bien!' : '¡Muy bien!') : '¡Una pareja más!'); setFeedbackTone('success');
      if (presentation) presentation.onSuccess(levelComplete);
    } else {
      setSelected(null); setWrongTarget(target); setFeedback(presentation ? '¡Inténtalo otra vez!' : 'Casi… Busca otra.'); setFeedbackTone('retry');
      if (presentation) presentation.onRetry();
    }
  }
  function findSoundDropTarget(clientX: number, clientY: number): AnimalId | null {
    const zones = Array.from(boardRef.current?.querySelectorAll<HTMLElement>('[data-sound-drop-target]') ?? []);
    for (const zone of zones) {
      const bounds = zone.getBoundingClientRect();
      const radiusX = bounds.width / 2, radiusY = bounds.height / 2;
      const dx = (clientX - (bounds.left + radiusX)) / radiusX;
      const dy = (clientY - (bounds.top + radiusY)) / radiusY;
      if (dx * dx + dy * dy <= 1) return zone.dataset.soundDropTarget as AnimalId;
    }
    return null;
  }
  function findAnimalCard(clientX: number, clientY: number): AnimalId | null {
    const cards = Array.from((boardRef.current ?? document).querySelectorAll<HTMLButtonElement>('[data-sound-animal]'));
    const target = cards.find(node => {
      const bounds = node.getBoundingClientRect();
      return clientX >= bounds.left && clientX <= bounds.right && clientY >= bounds.top && clientY <= bounds.bottom;
    });
    return (target?.dataset.soundAnimal as AnimalId | undefined) ?? null;
  }
  function beginTokenDrag(event: PointerEvent<HTMLButtonElement>, id: AnimalId) {
    if ((!presentation && event.pointerType === 'mouse') || (!presentation && !heardRef.current.includes(id)) || matched.includes(id)) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    setDemoActive(false);
    pointerDrag.current = { id, pointer: event.pointerId, x: event.clientX, y: event.clientY, dx: 0, dy: 0, moved: false };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  }
  function moveTokenDrag(event: PointerEvent<HTMLButtonElement>) {
    const drag = pointerDrag.current;
    if (!drag || drag.pointer !== event.pointerId) return;
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
    const moved = drag.moved || Math.hypot(dx, dy) > 8;
    pointerDrag.current = { ...drag, dx, dy, moved };
    if (moved) setDragging({ id: drag.id, x: dx, y: dy });
    setDragOverTarget(moved && presentation ? findSoundDropTarget(event.clientX, event.clientY) : null);
  }
  function endTokenDrag(event: PointerEvent<HTMLButtonElement>) {
    const drag = pointerDrag.current;
    if (!drag || drag.pointer !== event.pointerId) return;
    if (drag.moved) {
      const target = presentation ? findSoundDropTarget(event.clientX, event.clientY) : findAnimalCard(event.clientX, event.clientY);
      if (target) match(target, drag.id);
      else if (presentation) { setSelected(drag.id); setFeedback('Suelta la ficha dentro del círculo punteado.'); setFeedbackTone('neutral'); }
      suppressClick.current = drag.id;
      window.setTimeout(() => { if (suppressClick.current === drag.id) suppressClick.current = null; }, 300);
    }
    pointerDrag.current = null; setDragging(null); setDragOverTarget(null);
  }
  const beginTouchDrag = beginTokenDrag;
  const moveTouchDrag = moveTokenDrag;
  const endTouchDrag = endTokenDrag;
  function nextLevel() {
    const nextIndex = levelIndex + 1;
    if (nextIndex >= levels.length) return;
    audio.stop(); setLevelIndex(nextIndex); setTokens(shuffled(levels[nextIndex])); setSelected(null); setHeard([]); heardRef.current = []; setMatched([]); setWrongTarget(null); setDragging(null); setDragOverTarget(null); setDemoActive(false); pointerDrag.current = null; suppressClick.current = null; setFeedback('Toma una ficha y llévala hasta su animal.'); setFeedbackTone('neutral');
  }
  function reset() {
    audio.stop(); const freshLevels = createPairLevels(count, presentation); setLevels(freshLevels); setLevelIndex(0); setTokens(shuffled(freshLevels[0])); setSelected(null); setHeard([]); heardRef.current = []; setMatched([]); setWrongTarget(null); setDragging(null); setDragOverTarget(null); setDemoActive(Boolean(presentation)); pointerDrag.current = null; suppressClick.current = null; setFeedback(presentation ? 'Toma una ficha y llévala hasta su animal.' : 'Elige una ficha y escucha su sonido.'); setFeedbackTone('neutral');
  }
  const done = matched.length === set.length;
  if (done && presentation && levelIndex === levels.length - 1) return <GardenPairsCelebration onComplete={onComplete} repeat={reset} next={presentation.onBack} totalLevels={levels.length}/>;
  if (done && !presentation) return <SoundCelebration onComplete={onComplete} title="¡Cada sonido encontró su lugar!" repeat={reset} next={next}>Uniste {count === 2 ? 'dos' : 'tres'} parejas. ¡Bien hecho!</SoundCelebration>;
  if (presentation) return <section className="sound-pairs3-game-screen" aria-label="Juego: El reto de tres parejas">
    <div className="sound-pairs3-landscape" aria-hidden="true" />
    <button type="button" className="sound-pairs3-back" onClick={presentation.onBack}>
      <ArrowLeft size={21} aria-hidden="true" /><span>Volver a los juegos</span>
    </button>
    <button
      type="button"
      className="sound-pairs3-audio-toggle"
      aria-pressed={!presentation.muted}
      aria-label={presentation.muted ? 'Activar sonido' : 'Silenciar sonido'}
      onClick={presentation.onToggleMuted}
    >
      {presentation.muted ? <VolumeX size={22} aria-hidden="true" /> : <Volume2 size={22} aria-hidden="true" />}
      <span>Sonido: {presentation.muted ? 'Desactivado' : 'Activado'}</span>
    </button>

    <header className="sound-pairs3-heading">
      <img src="/illustrations/sound-garden/title-plaque-v1.png" alt="" aria-hidden="true" />
      <h1><span>El reto de</span><span>tres parejas</span></h1>
    </header>

    <div className="sound-pairs3-subtitle">
      <Music2 className="sound-pairs3-note" size={27} aria-hidden="true" />
      <p>Escucha con calma y encuentra cada pareja.</p>
      <button type="button" aria-label="Repetir instrucciones" onClick={presentation.onRepeatInstructions}>
        <Volume2 size={23} aria-hidden="true" />
      </button>
    </div>

    <div className="sound-pairs3-progress" role="progressbar" aria-label="Progreso de niveles" aria-valuemin={0} aria-valuemax={levels.length * count} aria-valuenow={levelIndex * count + matched.length} aria-valuetext={`Nivel ${levelIndex + 1} de ${levels.length}; ${matched.length} de ${set.length} parejas`}>
      <strong>Nivel {levelIndex + 1} de {levels.length}</strong>
      <span className="sound-pairs3-stars" aria-hidden="true">{levels.map((_, index) => <Star key={index} className={index < levelIndex || (done && index === levelIndex) ? 'is-lit' : index === levelIndex ? 'is-current' : ''} fill="currentColor" />)}</span>
      <span className="sound-pairs3-count" aria-live="polite">{matched.length}/{set.length}</span>
    </div>

    <main ref={boardRef} className="sound-pairs3-panel" aria-label="Une cada sonido con su animal. Puedes arrastrar una ficha o tocar primero la ficha y después el animal.">
      {demoActive && <span className="sound-pairs3-demo-hand" aria-hidden="true"><Hand size={58} strokeWidth={2.4}/><Sparkles size={24}/></span>}
      <div className="sound-pairs3-token-row" role="group" aria-label="Fichas de sonido">
        {tokens.map((animal, index) => {
          const isPlaying = audio.active === animal.id || (audio.loading && audio.last === animal.id);
          const isMatched = matched.includes(animal.id);
          return <button
            type="button"
            key={animal.id}
            className={`sound-pairs3-token${selected === animal.id ? ' is-selected' : ''}${isPlaying ? ' is-playing' : ''}${dragging?.id === animal.id ? ' is-dragging' : ''}${isMatched ? ' is-matched' : ''}`}
            style={dragging?.id === animal.id ? { transform: `translate(${dragging.x}px, ${dragging.y}px) scale(1.08)` } : undefined}
            aria-label={`${isPlaying ? 'Reproduciendo' : 'Escuchar'} sonido misterioso ${index + 1}${isMatched ? ', pareja encontrada' : ''}`}
            aria-pressed={selected === animal.id}
            disabled={isMatched}
            draggable={!presentation && heard.includes(animal.id) && !isMatched}
            onPointerDown={event => beginTokenDrag(event, animal.id)}
            onPointerMove={moveTokenDrag}
            onPointerUp={endTokenDrag}
            onPointerCancel={() => { pointerDrag.current = null; setDragging(null); setDragOverTarget(null); }}
            onDragStart={presentation ? undefined : event => { event.dataTransfer.setData('application/x-asha-sound', animal.id); event.dataTransfer.effectAllowed = 'move'; setSelected(animal.id); }}
            onClick={() => { if (suppressClick.current === animal.id) { suppressClick.current = null; return; } void listen(animal.id); }}
          >
            <span className="sound-pairs3-medallion" aria-hidden="true">
              <span className="sound-pairs3-medallion-disc" />
              <Headphones className="sound-pairs3-headphones" strokeWidth={2.8} />
              {isMatched ? <img className="sound-pairs3-revealed-animal" src={animal.image} alt="" draggable={false} /> : <span className="sound-pairs3-question">?</span>}
              <span className="sound-pairs3-play">{isMatched ? <Check size={24} aria-hidden="true"/> : <Play size={25} fill="currentColor" />}</span>
              <Music2 className="sound-pairs3-music sound-pairs3-music--left" />
              <Music2 className="sound-pairs3-music sound-pairs3-music--right" />
              <Waves className="sound-pairs3-waves" />
            </span>
            <span className="sound-pairs3-sr">{isMatched ? 'Pareja encontrada' : 'Toca para escuchar'}</span>
          </button>;
        })}
      </div>

      <div className={`sound-pairs3-instruction${feedbackTone === 'success' ? ' is-success' : feedbackTone === 'retry' ? ' is-retry' : ''}`} role="status" aria-live="polite">
        <ArrowDown size={26} /><strong>{feedback}</strong><ArrowDown size={26} />
      </div>

      <div className="sound-pairs3-animal-grid" role="group" aria-label="Animales para encontrar">
        {set.map(animal => <div className="sound-pairs3-card-wrap" key={animal.id}>
          <AnimalCard
            animal={animal}
            dataSoundAnimalId={animal.id}
            dataSoundDropTargetId={animal.id}
            dropLabel="¡Trae aquí su sonido!"
            dropActive={dragOverTarget === animal.id}
            label={`Relacionar con ${animal.name}`}
            incorrect={wrongTarget === animal.id}
            active={matched.includes(animal.id)}
            completed={matched.includes(animal.id)}
            onClick={() => matched.includes(animal.id) ? void listen(animal.id) : match(animal.id)}
          />
          {matched.includes(animal.id) && <span className="sound-pairs3-match-sparkles" aria-hidden="true"><Sparkles/><Star fill="currentColor"/><Star fill="currentColor"/></span>}
        </div>)}
      </div>

      <div className="sound-pairs3-feedback-row">
        {audio.error && <p className="sound-pairs3-audio-error" role="alert">{audio.error}</p>}
        {presentation.muted && <span className="sound-pairs3-muted-note" role="status">Activa el sonido para escuchar las fichas.</span>}
      </div>
    </main>
    {done && presentation && <GardenPairsLevelComplete level={levelIndex + 1} totalLevels={levels.length} onContinue={nextLevel} onBack={presentation.onBack}/>}
    <img className="sound-pairs3-owl" src="/illustrations/sound-garden/owl-stump-tutorial-v1.png" alt="" aria-hidden="true" />
  </section>;
  return <>
    <SoundProgress label="Parejas encontradas" value={matched.length} total={set.length}/>
    <MatchDemo/>
    <div className="sound-tokens" aria-label="Fichas de sonido">{tokens.map((animal, index) => <button type="button" key={animal.id} className={`sound-token ${selected === animal.id ? 'is-selected' : ''} ${dragging?.id === animal.id ? 'is-dragging' : ''}`} style={dragging?.id === animal.id ? { transform: `translate(${dragging.x}px, ${dragging.y}px) scale(1.04)` } : undefined} aria-label={`Escuchar ficha ${index + 1}`} aria-pressed={selected === animal.id} disabled={matched.includes(animal.id)}
      draggable={heard.includes(animal.id) && !matched.includes(animal.id)} onPointerDown={event => beginTouchDrag(event, animal.id)} onPointerMove={moveTouchDrag} onPointerUp={endTouchDrag} onPointerCancel={() => { pointerDrag.current = null; setDragging(null); }} onDragStart={event => { event.dataTransfer.setData('application/x-asha-sound', animal.id); event.dataTransfer.effectAllowed = 'move'; setSelected(animal.id); }} onClick={() => { if (suppressClick.current === animal.id) { suppressClick.current = null; return; } void listen(animal.id); }}>
      {matched.includes(animal.id) ? <Check size={32} aria-hidden="true"/> : <Volume2 size={32} aria-hidden="true"/>}<span>Sonido {index + 1}</span>{selected === animal.id && <small>Ahora toca su animal</small>}
    </button>)}</div>
    <div className="sound-animal-grid is-choices">{set.map(animal => <AnimalCard key={animal.id} animal={animal} dataSoundAnimalId={animal.id} label={`Relacionar con ${animal.name}`} incorrect={wrongTarget === animal.id} active={matched.includes(animal.id)} completed={matched.includes(animal.id)} disabled={matched.includes(animal.id)} onClick={() => match(animal.id)}
      onDrop={event => { event.preventDefault(); const id = event.dataTransfer.getData('application/x-asha-sound'); if (tokens.some(t => t.id === id)) match(animal.id, id as AnimalId); }}/>)}</div>
    <SoundFeedback message={feedback} tone={feedbackTone}/>
  </>;
}

function GardenPairsLevelComplete({ level, totalLevels, onContinue, onBack }: { level: number; totalLevels: number; onContinue: () => void; onBack: () => void }) {
  return <div className="sound-pairs3-round-backdrop">
    <section className="sound-pairs3-round-dialog" role="dialog" aria-modal="true" aria-labelledby="sound-pairs3-round-title">
      <div className="sound-pairs3-celebration-stars" aria-hidden="true"><Sparkles /><Star fill="currentColor"/><Star fill="currentColor"/><Star fill="currentColor"/><Sparkles /></div>
      <p>¡Nivel {level} completado!</p>
      <h2 id="sound-pairs3-round-title">¡Nuevos amigos te esperan!</h2>
      <span className="sound-pairs3-round-count">Nivel {level} de {totalLevels}</span>
      <div className="sound-pairs3-celebration-actions">
        <button type="button" className="sound-pairs3-action is-primary" onClick={onContinue}><ArrowRight size={21} aria-hidden="true"/> ¡Siguiente nivel!</button>
        <button type="button" className="sound-pairs3-action" onClick={onBack}><ArrowLeft size={21} aria-hidden="true"/> Volver a los juegos</button>
      </div>
    </section>
  </div>;
}

function GardenPairsCelebration({ onComplete, repeat, next, totalLevels }: { onComplete?: () => void; repeat: () => void; next: () => void; totalLevels: number }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { onComplete?.(); heading.current?.focus({ preventScroll: true }); }, [onComplete]);
  return <section className="sound-pairs3-game-screen is-celebrating" aria-label="Actividad completada">
    <div className="sound-pairs3-landscape" aria-hidden="true" />
    <div className="sound-pairs3-confetti" aria-hidden="true">{Array.from({ length: 18 }, (_, index) => <i key={index} style={{ '--confetti-index': index } as React.CSSProperties}/>)}</div>
    <div className="sound-pairs3-celebration" role="dialog" aria-modal="true" aria-labelledby="sound-pairs3-celebration-title">
      <div className="sound-pairs3-celebration-stars" aria-hidden="true"><Sparkles />{Array.from({ length: totalLevels }, (_, index) => <Star key={index} fill="currentColor"/>)}<Sparkles /></div>
      <p>¡Superaste los {totalLevels} niveles!</p>
      <h2 id="sound-pairs3-celebration-title" ref={heading} tabIndex={-1}>¡Qué buenos oídos!</h2>
      <div className="sound-pairs3-celebration-actions">
        <button type="button" className="sound-pairs3-action is-primary" onClick={repeat}><RotateCcw size={21} aria-hidden="true"/> ¡Jugar otra vez!</button>
        <button type="button" className="sound-pairs3-action" onClick={next}><ArrowLeft size={21} aria-hidden="true"/> Volver a los juegos</button>
      </div>
    </div>
  </section>;
}
