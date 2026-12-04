import { useRef, useState, type PointerEvent } from 'react';
import { AudioLines, Sparkles, Volume2 } from 'lucide-react';
import { animalById, type AnimalId } from './soundContent';
import type { SoundAudio } from './useSoundAudio';

const sequence = ['cow', 'cat', 'dog'] as const;
const choices = ['dog', 'cat', 'cow'] as const;
const tutorialEngine = '/sounds/games/sound-sequence-v108.webp';

function Wagon({ index, animal }: { index: number; animal?: AnimalId }) {
  return <span className="train-wagon" data-color={index} aria-hidden="true">
    {animal && <img src={animalById(animal).image} alt="" />}
    <span className="train-wagon-body">
      <span className="train-wagon-number">{index + 1}</span>
      {!animal && <span className="train-wagon-question">?</span>}
    </span>
    <i className="train-wheel" />
    <i className="train-wheel" />
  </span>;
}

export function TrainStepArt({ index }: { index: number }) {
  return <span className="train-step-art" aria-hidden="true">
    {index === 0 && <img src={tutorialEngine} alt="" />}
    {index === 1 && <><img src={animalById('cow').image} alt="" /><AudioLines /></>}
    {index === 2 && (['cow', 'dog', 'cat'] as const).map((animal, number) =>
      <Wagon key={animal} index={number} animal={animal} />)}
  </span>;
}

type Drag = { id: AnimalId; pointer: number; x: number; y: number };

export function SoundTrainTutorialScene({ audio, onStepChange, onComplete, onTrainProgress }: {
  audio: SoundAudio;
  onStepChange: (step: 0 | 1 | 2) => void;
  onComplete: () => void;
  onTrainProgress?: (count: number) => void;
}) {
  const [filled, setFilled] = useState<(AnimalId | undefined)[]>([]);
  const [heard, setHeard] = useState(false);
  const [playing, setPlaying] = useState<number | null>(null);
  const [selected, setSelected] = useState<AnimalId | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [feedback, setFeedback] = useState('');
  const origin = useRef<Drag | null>(null);
  const didDrag = useRef(false);
  const playingSequence = useRef(false);
  const row = useRef<HTMLOListElement>(null);
  const count = filled.filter(Boolean).length;
  const busy = playing !== null || audio.loading || !!audio.active;
  const canPlace = heard && !busy && count < sequence.length;

  const listen = async () => {
    if (playingSequence.current) return;
    playingSequence.current = true;
    setSelected(null);
    setFeedback('');
    onStepChange(1);
    try {
      for (const [index, id] of sequence.entries()) {
        setPlaying(index);
        if (!await audio.play(id)) return;
      }
      setHeard(true);
      onStepChange(2);
    } finally {
      playingSequence.current = false;
      setPlaying(null);
    }
  };

  const place = (id: AnimalId, index: number) => {
    if (!canPlace || filled[index] || filled.includes(id)) return false;
    setSelected(null);
    if (sequence[index] !== id) {
      setFeedback('Ese amigo va en otro vagón. ¡Inténtalo de nuevo!');
      return false;
    }
    const next = [...filled];
    next[index] = id;
    setFilled(next);
    setFeedback(count + 1 === sequence.length ? '¡Todos subieron al tren en el orden correcto!' : '¡Encontraste su vagón!');
    onTrainProgress?.(count + 1);
    if (count + 1 === sequence.length) onComplete();
    return true;
  };

  const move = (event: PointerEvent<HTMLButtonElement>) => {
    const start = origin.current;
    if (!start || start.pointer !== event.pointerId) return;
    if (!didDrag.current && Math.hypot(event.clientX - start.x, event.clientY - start.y) < 7) return;
    didDrag.current = true;
    setDrag({ ...start, x: event.clientX, y: event.clientY });
  };

  const release = (event: PointerEvent<HTMLButtonElement>) => {
    const start = origin.current;
    if (!start || start.pointer !== event.pointerId) return;
    origin.current = null;
    setDrag(null);
    if (!didDrag.current) return;
    const target = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('[data-train-target]');
    if (target && row.current?.contains(target) && place(start.id, Number(target.dataset.trainTarget))) return;
    setSelected(null);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const image = event.currentTarget.querySelector('img');
    const box = image?.getBoundingClientRect();
    if (box) image?.animate?.([
      { transform: `translate(${event.clientX - box.left - box.width / 2}px, ${event.clientY - box.top - box.height / 2}px)` },
      { transform: 'translate(0, 0)' },
    ], { duration: 240, easing: 'ease-out' });
  };

  return <>
    <p className="sound-tutorial-demo-prompt" aria-live="polite">{feedback || (heard
      ? 'Elige un amigo y llévalo al vagón donde sonó.'
      : 'Escucha el tren y luego acomoda a los amigos en sus vagones.')}</p>
    <button type="button" className="sound-tutorial-listen" disabled={audio.muted || busy} onClick={() => void listen()}>
      <Volume2 size={23} aria-hidden="true" />{playing !== null ? 'Escuchando…' : heard ? 'Volver a escuchar el tren' : 'Escuchar el tren'}
    </button>
    <div className="train-practice-track">
      <div className={playing === null ? 'train-engine' : 'train-engine is-sounding'}>
        <img src={tutorialEngine} alt="" /><span>El tren</span>
      </div>
      <ol ref={row} className={drag || selected ? 'train-practice-wagons has-passenger' : 'train-practice-wagons'} aria-label="Vagones del tren de sonidos">
        {sequence.map((_, index) => {
          const animal = filled[index];
          return <li key={index}>
            <button type="button" className={playing === index ? 'is-sounding' : undefined} data-train-target={index}
              aria-label={`Vagón ${index + 1}${animal ? `: ${animalById(animal).name}` : ''}`}
              disabled={!canPlace || !!animal || (!selected && !drag)} onClick={() => selected && place(selected, index)}>
              <Wagon index={index} animal={animal} />
              {animal && <Sparkles className="train-celebration" aria-hidden="true" />}
            </button>
          </li>;
        })}
      </ol>
    </div>
    {heard && count < sequence.length && <div className="train-passengers" aria-label="Animalitos para subir al tren">
      {choices.map(id => <button key={id} type="button" disabled={!canPlace || filled.includes(id)} aria-pressed={selected === id}
        data-seated={filled.includes(id) || undefined} data-dragged={drag?.id === id || undefined}
        onClick={event => {
          if (event.detail && didDrag.current) return;
          setFeedback('');
          setSelected(current => current === id ? null : id);
        }}
        onPointerDown={event => {
          if (!event.isPrimary || event.button !== 0 || !canPlace) return;
          didDrag.current = false;
          origin.current = { id, pointer: event.pointerId, x: event.clientX, y: event.clientY };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={move} onPointerUp={release}
        onLostPointerCapture={event => {
          if (origin.current?.pointer !== event.pointerId) return;
          origin.current = null;
          setDrag(null);
        }}>
        <img src={animalById(id).image} alt="" draggable={false} /><span>{animalById(id).name}</span>
      </button>)}
    </div>}
    {drag && <img className="train-drag-ghost" src={animalById(drag.id).image} alt=""
      style={{ left: drag.x, top: drag.y }} />}
  </>;
}
