import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { ArrowLeft, Lightbulb, RotateCcw, Star, Volume2 } from 'lucide-react';
import { animalById, type AnimalId } from './soundContent';
import { soundRounds } from './soundRounds';
import { SoundCelebration } from './SoundParts';
import type { SoundAudio } from './useSoundAudio';
import './sound-train-game.css';

export function SoundTrainGame({ audio, challenge, volume, onVolumeChange, onBack, onComplete }: {
  audio: SoundAudio; challenge: boolean; volume: number; onVolumeChange: (value: number) => void; onBack: () => void; onComplete: () => void;
}) {
  const [rounds] = useState(() => soundRounds('sequence', challenge));
  const [roundIndex, setRoundIndex] = useState(0);
  const [chosen, setChosen] = useState<(AnimalId | undefined)[]>([]);
  const [selected, setSelected] = useState<AnimalId | null>(null);
  const [drag, setDrag] = useState<{ id: AnimalId; x: number; y: number } | null>(null);
  const [heard, setHeard] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [solved, setSolved] = useState(false);
  const [hint, setHint] = useState(false);
  const [message, setMessage] = useState('');
  const generation = useRef(0);
  const trainSound = useRef<HTMLAudioElement | null>(null);
  const started = useRef<{ id: AnimalId; x: number; y: number } | null>(null);
  const moved = useRef(false);
  useEffect(() => () => { generation.current++; audio.stop(); }, [audio.stop]);
  useEffect(() => {
    const player = trainSound.current;
    if (!player) return;
    player.volume = Math.max(0, Math.min(1, volume));
    if (audio.muted) player.pause();
  }, [audio.muted, volume]);
  useEffect(() => {
    const player = trainSound.current;
    const stopWhenHidden = () => { if (document.hidden) player?.pause(); };
    document.addEventListener('visibilitychange', stopWhenHidden);
    return () => { document.removeEventListener('visibilitychange', stopWhenHidden); player?.pause(); };
  }, []);
  const round = rounds[roundIndex];
  const listen = async () => {
    if (playing || solved) return;
    const token = ++generation.current;
    setPlaying(true); setHeard(false); setMessage('');
    let revision = audio.revision();
    let success = true;
    for (const id of round.sounds) {
      if (token !== generation.current || revision !== audio.revision()) { success = false; break; }
      const play = audio.play(id);
      revision = audio.revision();
      if (!await play || token !== generation.current || revision !== audio.revision()) { success = false; break; }
    }
    if (token === generation.current) { setPlaying(false); setHeard(success); if (!success) setMessage('El sonido se detuvo. Puedes volver a escucharlo.'); }
  };
  const place = (id: AnimalId, index: number) => {
    if (!heard || playing || solved) return;
    setChosen(current => { const next = [...current]; const previous = next.indexOf(id); if (previous >= 0) next[previous] = undefined; next[index] = id; return next; });
    setSelected(null); setMessage('');
  };
  const release = (event: PointerEvent<HTMLButtonElement>) => {
    if (!started.current) return;
    if (moved.current) {
      const target = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('[data-wagon]');
      if (target) place(started.current.id, Number(target.dataset.wagon));
    }
    started.current = null; setDrag(null);
  };
  const check = () => {
    if (round.sounds.some((_, index) => !chosen[index])) return;
    if (chosen.join(',') === round.answer) {
      if (!audio.muted && trainSound.current) {
        trainSound.current.currentTime = 0;
        void trainSound.current.play().catch(() => {});
      }
      setSolved(true);
      setMessage('¡Muy bien! El tren está listo para avanzar.');
    }
    else setMessage('Escucha nuevamente y cambia los animalitos para intentarlo otra vez.');
  };
  const advance = () => {
    trainSound.current?.pause(); audio.stop(); setRoundIndex(value => value + 1); setChosen([]); setHeard(false); setSolved(false); setHint(false); setMessage('');
  };
  if (!round) return <SoundCelebration title="¡Completaste el tren de sonidos!" onComplete={onComplete} next={onBack} repeat={() => { setRoundIndex(0); setChosen([]); }}>¡Escuchaste y ordenaste todos los sonidos!</SoundCelebration>;
  return <section className="train-game" aria-label="Juego: El tren de sonidos">
    <audio ref={trainSound} src="/sounds/games/train-success.wav" preload="auto" />
    <button className="train-game-back asha-press asha-press-light" onClick={onBack}><ArrowLeft size={19}/> Volver a los juegos</button>
    <div className="train-game-audio"><button className="asha-press asha-press-light" onClick={audio.toggleMuted}><Volume2 size={19}/> Sonido {audio.muted ? 'desactivado' : 'activado'}</button><label>Volumen <input type="range" min="0" max="100" value={Math.round(volume * 100)} onChange={e => onVolumeChange(Number(e.target.value) / 100)}/></label></div>
    <header className="train-game-heading"><img src="/illustrations/sound-garden/title-plaque-v1.png" alt=""/><h1 className="font-display">El tren de sonidos</h1></header>
    <div className="train-game-station">La Estación Musical</div>
    <p className="train-game-description">Cada amigo tiene su vagón. Escucha el tren y colócalos en el mismo orden.</p>
    <div className="train-game-progress" role="progressbar" aria-label="Descubrimientos del taller" aria-valuemin={0} aria-valuemax={3} aria-valuenow={roundIndex + Number(solved)}>
      <strong>Descubrimientos del taller:</strong><span>{[0,1,2].map(i => <Star key={i} className={i < roundIndex + Number(solved) ? 'fill-warn text-warn' : 'fill-warn-soft text-warn-soft'}/>)}</span><b className="font-display">{roundIndex + Number(solved)}/3</b>
    </div>
    <main className="train-game-board">
      <img className="train-game-owl" src="/illustrations/sound-garden/owl-train-happy.png" alt=""/>
      <button className="train-game-listen" disabled={playing || solved || audio.muted} onClick={() => void listen()}><Volume2/> {playing ? 'Escuchando…' : 'Escuchar la ronda'}</button>
      <div className="train-game-track">
        <div className={`train-game-train ${solved ? 'is-moving' : ''}`}>
        <div className="train-game-engine">{playing && <span className="train-game-steam">☁</span>}<img src="/illustrations/sound-garden/train-locomotive.png" alt="Locomotora"/></div>
        {round.sounds.map((_, index) => <button key={index} type="button" data-wagon={index} className={`train-game-wagon wagon-${index} ${drag || selected ? 'is-available' : ''}`} aria-label={`Vagón ${index + 1}${chosen[index] ? ': ' + animalById(chosen[index]!).name : ''}`} disabled={!heard || playing || solved} onClick={() => selected ? place(selected, index) : setChosen(current => { const next = [...current]; next[index] = undefined; return next; })}>
          <span className="train-game-number">{index + 1}</span>{chosen[index] ? <img src={animalById(chosen[index]!).image} alt=""/> : <span className="train-game-question">?</span>}<i/><i/>
        </button>)}
        </div>
      </div>
      <p className="train-game-prompt">Arrastra a los amigos al vagón que corresponde</p>
      <div className="train-game-animals">{round.options.map((id, index) => { const animal = animalById(id as AnimalId); return <button key={id} className={`train-game-animal animal-${index} ${selected === id ? 'is-selected' : ''}`} disabled={!heard || playing || solved} aria-pressed={selected === id}
        onPointerDown={event => { if (!event.isPrimary) return; moved.current = false; started.current = { id: animal.id, x: event.clientX, y: event.clientY }; event.currentTarget.setPointerCapture(event.pointerId); }}
        onPointerMove={event => { if (started.current && (moved.current || Math.hypot(event.clientX-started.current.x, event.clientY-started.current.y) > 7)) { moved.current = true; setDrag({ id: animal.id, x: event.clientX, y: event.clientY }); } }}
        onPointerUp={release} onPointerCancel={() => { started.current = null; setDrag(null); }}
        onClick={() => { if (!moved.current) setSelected(animal.id); }}>
        <img src={animal.image} alt="" draggable={false} style={{ opacity: drag?.id === animal.id ? 0.3 : 1 }}/><strong>{animal.name}</strong>
      </button>; })}</div>
      {drag && <img className="train-game-drag-image" src={animalById(drag.id).image} alt="" aria-hidden="true" style={{ left: drag.x, top: drag.y }} />}
      <div className="train-game-actions"><button disabled={!chosen.some(Boolean) || playing || solved} onClick={() => setChosen(current => { const next = [...current]; for (let i = next.length - 1; i >= 0; i--) if (next[i]) { next[i] = undefined; break; } return next; })}><RotateCcw/> Quitar último vagón</button><button disabled={playing || solved} onClick={() => setHint(true)}><Lightbulb/> Dame una pista</button><button className="train-game-check" disabled={!heard || playing || solved || round.sounds.some((_, index) => !chosen[index])} onClick={check}>Comprobar mi tren</button></div>
      {hint && <p role="note" className="train-game-message">{round.hint}</p>}
      {message && <p role="status" className="train-game-message">{message}</p>}
      {solved && <button className="train-game-next" onClick={advance}>{roundIndex === 2 ? 'Terminar juego' : 'Continuar'}</button>}
    </main>
  </section>;
}
